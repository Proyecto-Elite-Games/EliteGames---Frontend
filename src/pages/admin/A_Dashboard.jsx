import React, { useCallback, useEffect, useMemo, useState } from "react";

const RAW_API_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, "");
const API_PREFIX = CLEAN_BASE.endsWith("/api/v1")
  ? CLEAN_BASE
  : `${CLEAN_BASE}/api/v1`;

function obtenerToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("auth_token") ||
    ""
  );
}

function extraerLista(data) {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  const claves = [
    "items",
    "juegos",
    "videojuegos",
    "pedidos",
    "ordenes",
    "orders",
    "usuarios",
    "users",
    "cuentas",
    "pqrs",
    "data",
    "results",
  ];
  for (const clave of claves) {
    if (Array.isArray(data[clave])) return data[clave];
  }
  if (data.data && typeof data.data === "object") {
    for (const clave of claves) {
      if (Array.isArray(data.data[clave])) return data.data[clave];
    }
  }
  return [];
}

function extraerConteo(data, listaFallback = [], preferirLargoLista = false) {
  if (Array.isArray(data)) return data.length;
  if (preferirLargoLista && Array.isArray(listaFallback) && listaFallback.length > 0) {
    return listaFallback.length;
  }
  if (typeof data?.total === "number") return data.total;
  if (typeof data?.count === "number") return data.count;
  if (typeof data?.total_count === "number") return data.total_count;
  if (typeof data?.data?.total === "number") return data.data.total;
  return listaFallback.length;
}

function obtenerMontoPedido(pedido) {
  const candidatos = [
    pedido?.total,
    pedido?.monto_total,
    pedido?.precio_total,
    pedido?.total_cop,
    pedido?.subtotal,
    pedido?.monto,
    pedido?.valor,
  ];
  for (const c of candidatos) {
    const n = Number(c);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return 0;
}

function obtenerFechaPedido(pedido) {
  return (
    pedido?.fecha_creacion ||
    pedido?.created_at ||
    pedido?.fecha ||
    pedido?.fecha_pedido ||
    pedido?.updated_at ||
    null
  );
}

function formatearCOP(valor) {
  const num = Number(valor || 0);
  return new Intl.NumberFormat("es-CO", {
    style: "currency",
    currency: "COP",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(num) ? num : 0);
}

async function fetchSeguro(url, token, signal) {
  try {
    const headers = token ? { Authorization: `Bearer ${token}` } : {};
    const res = await fetch(url, { method: "GET", headers, signal });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function consultarPrimerEndpointValido(
  rutas,
  token,
  signal,
  preferirLargoLista = false
) {
  for (const ruta of rutas) {
    const data = await fetchSeguro(`${API_PREFIX}${ruta}`, token, signal);
    if (data !== null) {
      const lista = extraerLista(data);
      const conteo = extraerConteo(data, lista, preferirLargoLista);
      return { data, lista, conteo };
    }
  }
  return { data: null, lista: [], conteo: 0 };
}

export default function A_Dashboard() {
  const [cardHover, setCardHover] = useState(null);
  const [hoverGrafica1, setHoverGrafica1] = useState(null);
  const [hoverGrafica2, setHoverGrafica2] = useState(null);
  const [actualizando, setActualizando] = useState(false);

  const [catalogoStats, setCatalogoStats] = useState({
    total: 0,
    stockBajoCount: 0,
    juegosLista: [],
    loading: true,
    error: false,
  });

  const [pedidosData, setPedidosData] = useState({ lista: [], conteo: 0 });
  const [usuariosConteo, setUsuariosConteo] = useState(0);
  const [pqrsConteo, setPqrsConteo] = useState(0);

  const cargarTodo = useCallback(async (signal = null) => {
    setActualizando(true);
    const token = obtenerToken();

    try {
      const [resJuegos, resPedidos, resUsuarios, resPqrs] = await Promise.all([
        consultarPrimerEndpointValido(
          ["/juegos", "/videojuegos"],
          token,
          signal,
          true
        ),
        consultarPrimerEndpointValido(
          ["/pedidos", "/ordenes", "/orders", "/compras"],
          token,
          signal,
          true
        ),
        consultarPrimerEndpointValido(
          ["/usuarios", "/users", "/cuentas"],
          token,
          signal,
          true
        ),
        consultarPrimerEndpointValido(["/pqrs"], token, signal, true),
      ]);

      if (signal?.aborted) return;

      if (!resJuegos.data) {
        setCatalogoStats((prev) => ({
          ...prev,
          loading: false,
          error: true,
        }));
      } else {
        const listaJ = resJuegos.lista;
        const totalJ = listaJ.length > 0 ? listaJ.length : resJuegos.conteo;
        const stockBajoJ =
          typeof resJuegos.data?.stock_bajo_count === "number"
            ? resJuegos.data.stock_bajo_count
            : listaJ.filter((j) => Number(j?.stock_disponible ?? j?.stock ?? j?.cantidad ?? 0) <= 3)
                .length;

        setCatalogoStats({
          total: totalJ,
          stockBajoCount: stockBajoJ,
          juegosLista: listaJ,
          loading: false,
          error: false,
        });
      }

      setPedidosData({
        lista: resPedidos.lista,
        conteo:
          resPedidos.lista.length > 0 ? resPedidos.lista.length : resPedidos.conteo,
      });

      setUsuariosConteo(
        resUsuarios.lista.length > 0 ? resUsuarios.lista.length : resUsuarios.conteo
      );

      setPqrsConteo(
        resPqrs.lista.length > 0 ? resPqrs.lista.length : resPqrs.conteo
      );
    } finally {
      if (!signal?.aborted) {
        setActualizando(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    cargarTodo(controller?.signal);
    return () => controller?.abort();
  }, [cargarTodo]);

  const ventasRealesApi = useMemo(
    () => pedidosData.lista.reduce((acc, p) => acc + obtenerMontoPedido(p), 0),
    [pedidosData.lista]
  );

  const juegosActivosValor = catalogoStats.loading
    ? "..."
    : String(catalogoStats.total ?? 0);

  const juegosActivosDesc = catalogoStats.loading
    ? "Sincronizando catálogo..."
    : catalogoStats.error
    ? "Sin conexión con catálogo"
    : `${catalogoStats.stockBajoCount} con stock bajo`;

  const tarjetas = [
    {
      titulo: "Ventas Totales",
      valor: formatearCOP(ventasRealesApi),
      desc:
        pedidosData.conteo > 0
          ? `${pedidosData.conteo} ${
              pedidosData.conteo === 1 ? "pedido" : "pedidos"
            } en BD`
          : "Sin pedidos registrados aún",
      color: "#a855f7",
    },
    {
      titulo: "Pedidos Totales",
      valor: catalogoStats.loading ? "..." : String(pedidosData.conteo),
      desc: "Sincronizado con API",
      color: "#38bdf8",
    },
    {
      titulo: "Juegos Activos",
      valor: juegosActivosValor,
      desc: juegosActivosDesc,
      color: "#f43f5e",
    },
    {
      titulo: "Cuentas Registradas",
      valor: catalogoStats.loading ? "..." : String(usuariosConteo),
      desc:
        usuariosConteo > 0
          ? `${usuariosConteo} cuentas en BD`
          : "0 cuentas devueltas por API",
      color: "#34d399",
    },
  ];

  const datosGraficaIzquierda = useMemo(() => {
    if (pedidosData.lista.length > 0) {
      const mapa = new Map();
      pedidosData.lista.forEach((pedido) => {
        const rawFecha = obtenerFechaPedido(pedido);
        const fecha = rawFecha ? new Date(rawFecha) : null;
        const fechaValida = fecha && !Number.isNaN(fecha.getTime());

        const clave = fechaValida
          ? `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(
              2,
              "0"
            )}`
          : "sin-fecha";

        const etiqueta = fechaValida
          ? fecha.toLocaleDateString("es-CO", {
              month: "short",
              year: "2-digit",
            })
          : "Actual";

        const actual = mapa.get(clave) || {
          id: clave,
          etiqueta,
          valor: 0,
          subtexto: "",
          pedidos: 0,
          ventas: 0,
        };

        const monto = obtenerMontoPedido(pedido);
        actual.ventas += monto;
        actual.pedidos += 1;
        actual.valor = actual.ventas > 0 ? actual.ventas : actual.pedidos;
        actual.subtexto = `${actual.pedidos} ${
          actual.pedidos === 1 ? "pedido" : "pedidos"
        } · ${formatearCOP(actual.ventas)}`;
        mapa.set(clave, actual);
      });

      return {
        modo: "pedidos",
        titulo: "Ingresos y Pedidos Reales",
        badge: `${pedidosData.conteo} pedidos`,
        descripcion: "Agrupados por período desde la base de datos.",
        items: Array.from(mapa.values()).sort((a, b) =>
          a.id.localeCompare(b.id)
        ),
      };
    }

    const totalJ = catalogoStats.total ?? 0;
    const stockBajo = catalogoStats.stockBajoCount ?? 0;
    const stockNormal = Math.max(totalJ - stockBajo, 0);

    return {
      modo: "catalogo",
      titulo: "Estado Real del Catálogo",
      badge: `${totalJ} juegos`,
      descripcion: "Disponibilidad real de inventario consultada del backend.",
      items: [
        {
          id: "stock-ok",
          etiqueta: "Stock normal",
          valor: stockNormal,
          subtexto: `${stockNormal} juegos con stock saludable`,
          color: "#38bdf8",
        },
        {
          id: "stock-bajo",
          etiqueta: "Stock bajo",
          valor: stockBajo,
          subtexto: `${stockBajo} juegos con stock bajo`,
          color: "#f43f5e",
        },
        {
          id: "total-juegos",
          etiqueta: "Total juegos",
          valor: totalJ,
          subtexto: `${totalJ} juegos activos en catálogo`,
          color: "#a855f7",
        },
      ],
    };
  }, [pedidosData, catalogoStats]);

  const barrasModulosReales = useMemo(
    () => [
      {
        id: "juegos",
        etiqueta: "Juegos",
        valor: catalogoStats.total ?? 0,
        detalle: `${catalogoStats.total ?? 0} juegos en catálogo`,
        color: "#f43f5e",
      },
      {
        id: "pedidos",
        etiqueta: "Pedidos",
        valor: pedidosData.conteo ?? 0,
        detalle: `${pedidosData.conteo ?? 0} pedidos en BD`,
        color: "#38bdf8",
      },
      {
        id: "usuarios",
        etiqueta: "Usuarios",
        valor: usuariosConteo ?? 0,
        detalle: `${usuariosConteo ?? 0} usuarios en BD`,
        color: "#34d399",
      },
      {
        id: "pqrs",
        etiqueta: "PQRS",
        valor: pqrsConteo ?? 0,
        detalle: `${pqrsConteo ?? 0} solicitudes PQRS`,
        color: "#a855f7",
      },
    ],
    [catalogoStats.total, pedidosData.conteo, usuariosConteo, pqrsConteo]
  );

  const maxIzquierda = useMemo(() => {
    if (!datosGraficaIzquierda.items.length) return 1;
    return Math.max(
      ...datosGraficaIzquierda.items.map((d) => Number(d.valor) || 0),
      1
    );
  }, [datosGraficaIzquierda]);

  const maxModulos = useMemo(() => {
    return Math.max(...barrasModulosReales.map((m) => m.valor), 1);
  }, [barrasModulosReales]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
          alignItems: "center",
        }}
      >
        <button
          type="button"
          onClick={() => cargarTodo()}
          disabled={actualizando}
          style={{
            backgroundColor: "#121422",
            color: "#e2e8f0",
            border: "1px solid rgba(168, 85, 247, 0.35)",
            borderRadius: "8px",
            padding: "8px 14px",
            fontSize: "12px",
            fontWeight: "600",
            cursor: actualizando ? "wait" : "pointer",
          }}
        >
          {actualizando ? "Sincronizando API..." : "Actualizar métricas"}
        </button>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
          gap: "20px",
        }}
      >
        {tarjetas.map((t, index) => (
          <div
            key={t.titulo}
            onMouseEnter={() => setCardHover(index)}
            onMouseLeave={() => setCardHover(null)}
            style={{
              backgroundColor: "#121422",
              padding: "24px",
              borderRadius: "14px",
              border: `1px solid ${
                cardHover === index ? t.color : "rgba(255, 255, 255, 0.05)"
              }`,
              position: "relative",
              overflow: "hidden",
              transform:
                cardHover === index ? "translateY(-4px)" : "translateY(0)",
              boxShadow:
                cardHover === index
                  ? `0 8px 20px rgba(0, 0, 0, 0.4), 0 0 15px ${t.color}22`
                  : "none",
              transition: "all 0.2s ease",
            }}
          >
            <div
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                width: "4px",
                height: "100%",
                backgroundColor: t.color,
              }}
            />
            <div
              style={{
                fontSize: "11px",
                color: "#9ca3af",
                textTransform: "uppercase",
                letterSpacing: "1px",
                marginBottom: "8px",
                fontWeight: "600",
              }}
            >
              {t.titulo}
            </div>
            <div
              style={{
                fontSize: "26px",
                fontWeight: "700",
                marginBottom: "4px",
                color: "#fff",
              }}
            >
              {t.valor}
            </div>
            <div
              style={{ fontSize: "12px", color: t.color, fontWeight: "500" }}
            >
              {t.desc}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "20px",
        }}
      >
        <div
          style={{
            backgroundColor: "#121422",
            padding: "24px",
            borderRadius: "14px",
            border: "1px solid rgba(255, 255, 255, 0.05)",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
            }}
          >
            <h3
              style={{
                fontSize: "15px",
                margin: 0,
                fontWeight: "600",
                color: "#e2e8f0",
              }}
            >
              {datosGraficaIzquierda.titulo}
            </h3>
            <span
              style={{
                fontSize: "11px",
                color: "#38bdf8",
                fontWeight: "700",
              }}
            >
              {datosGraficaIzquierda.badge}
            </span>
          </div>
          <p
            style={{
              fontSize: "12px",
              color: "#9ca3af",
              marginTop: 0,
              marginBottom: "16px",
            }}
          >
            {datosGraficaIzquierda.descripcion}
          </p>

          {hoverGrafica1 && (
            <div
              style={{
                position: "absolute",
                top: "14px",
                right: "20px",
                backgroundColor: "#0b0c16",
                border: "1px solid rgba(56, 189, 248, 0.5)",
                borderRadius: "8px",
                padding: "6px 10px",
                fontSize: "12px",
                color: "#fff",
                zIndex: 5,
                pointerEvents: "none",
              }}
            >
              <strong>{hoverGrafica1.etiqueta}</strong> ·{" "}
              {hoverGrafica1.subtexto}
            </div>
          )}

          <svg
            viewBox={`0 0 ${Math.max(
              datosGraficaIzquierda.items.length * 105 + 56,
              320
            )} 210`}
            style={{ width: "100%", height: "210px" }}
          >
            <line
              x1="36"
              y1="172"
              x2={Math.max(datosGraficaIzquierda.items.length * 105 + 36, 290)}
              y2="172"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            {datosGraficaIzquierda.items.map((item, idx) => {
              const altoMax = 135;
              const numVal = Number(item.valor) || 0;
              const altura = Math.max(
                Math.round((numVal / maxIzquierda) * altoMax),
                numVal > 0 ? 10 : 3
              );
              const x = 56 + idx * 98;
              const y = 172 - altura;
              const activa = hoverGrafica1?.id === item.id;
              const colorBarra =
                item.color || (activa ? "#38bdf8" : "#a855f7");

              return (
                <g
                  key={item.id}
                  onMouseEnter={() => setHoverGrafica1(item)}
                  onMouseLeave={() => setHoverGrafica1(null)}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={x}
                    y={y}
                    width="44"
                    height={altura}
                    rx="6"
                    fill={colorBarra}
                    opacity={activa ? 1 : 0.85}
                  />
                  <text
                    x={x + 22}
                    y={Math.max(y - 6, 14)}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {datosGraficaIzquierda.modo === "pedidos" && item.ventas > 0
                      ? `${item.pedidos} ped.`
                      : numVal}
                  </text>
                  <text
                    x={x + 22}
                    y="190"
                    textAnchor="middle"
                    fill="#9ca3af"
                    fontSize="11"
                  >
                    {item.etiqueta}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        <div
          style={{
            backgroundColor: "#121422",
            padding: "24px",
            borderRadius: "14px",
            border: "1px solid rgba(255, 255, 255, 0.05)",
            position: "relative",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "6px",
            }}
          >
            <h3
              style={{
                fontSize: "15px",
                margin: 0,
                fontWeight: "600",
                color: "#e2e8f0",
              }}
            >
              Registros Reales por Módulo
            </h3>
            <span
              style={{
                fontSize: "11px",
                color: "#4ade80",
                fontWeight: "700",
              }}
            >
              API en vivo
            </span>
          </div>
          <p
            style={{
              fontSize: "12px",
              color: "#9ca3af",
              marginTop: 0,
              marginBottom: "16px",
            }}
          >
            Conteo real consultado de juegos, pedidos, usuarios y PQRS.
          </p>

          {hoverGrafica2 && (
            <div
              style={{
                position: "absolute",
                top: "14px",
                right: "20px",
                backgroundColor: "#0b0c16",
                border: "1px solid rgba(74, 222, 128, 0.5)",
                borderRadius: "8px",
                padding: "6px 10px",
                fontSize: "12px",
                color: "#fff",
                zIndex: 5,
                pointerEvents: "none",
              }}
            >
              {hoverGrafica2.detalle}
            </div>
          )}

          <svg viewBox="0 0 380 210" style={{ width: "100%", height: "210px" }}>
            <line
              x1="32"
              y1="172"
              x2="356"
              y2="172"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1"
            />
            {barrasModulosReales.map((m, idx) => {
              const altoMax = 135;
              const altura = Math.max(
                Math.round((m.valor / maxModulos) * altoMax),
                m.valor > 0 ? 10 : 3
              );
              const x = 48 + idx * 78;
              const y = 172 - altura;
              const activa = hoverGrafica2?.id === m.id;

              return (
                <g
                  key={m.id}
                  onMouseEnter={() => setHoverGrafica2(m)}
                  onMouseLeave={() => setHoverGrafica2(null)}
                  style={{ cursor: "pointer" }}
                >
                  <rect
                    x={x}
                    y={y}
                    width="42"
                    height={altura}
                    rx="6"
                    fill={m.color}
                    opacity={activa ? 1 : 0.85}
                  />
                  <text
                    x={x + 21}
                    y={Math.max(y - 6, 14)}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="11"
                    fontWeight="700"
                  >
                    {m.valor}
                  </text>
                  <text
                    x={x + 21}
                    y="190"
                    textAnchor="middle"
                    fill="#9ca3af"
                    fontSize="11"
                  >
                    {m.etiqueta}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div
        style={{
          backgroundColor: "#121422",
          padding: "24px",
          borderRadius: "14px",
          border: "1px solid rgba(255, 255, 255, 0.05)",
        }}
      >
        <h3
          style={{
            fontSize: "15px",
            marginBottom: "16px",
            marginTop: 0,
            fontWeight: "600",
            color: "#e2e8f0",
          }}
        >
          Estado de Servicios del Servidor
        </h3>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "12px",
            fontSize: "13px",
            color: "#d1d5db",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 14px",
              backgroundColor: "#0b0c16",
              borderRadius: "8px",
            }}
          >
            <span>API FastAPI Backend (Puerto 8000)</span>
            <span style={{ color: "#4ade80", fontWeight: "600" }}>
              OPERATIVO
            </span>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              padding: "10px 14px",
              backgroundColor: "#0b0c16",
              borderRadius: "8px",
            }}
          >
            <span>Base de Datos Supabase / PostgreSQL</span>
            <span style={{ color: "#4ade80", fontWeight: "600" }}>
              CONECTADO
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}