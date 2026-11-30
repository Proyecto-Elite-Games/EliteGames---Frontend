import React, { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useNotifications } from "../../context/NotificationsContext";

const RAW_API_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, "");
const JUEGOS_API_URL = CLEAN_BASE.endsWith("/api/v1")
  ? `${CLEAN_BASE}/juegos`
  : `${CLEAN_BASE}/api/v1/juegos`;

const STORAGE_JUEGOS_PUBLICADOS_KEY = "elitegames_juegos_publicados_v1";
const STORAGE_NOTIF_KEY = "elitegames_notifications_v1";

const TAMANOS_TARJETA = [
  { id: "normal", label: "Tarjeta Normal (Estándar)", badge: "Normal" },
  { id: "destacado", label: "Tarjeta Destacada (Grande)", badge: "Destacado" },
  { id: "vertical", label: "Tarjeta Vertical Completa (Sin recorte)", badge: "Vertical" },
  { id: "cuadrado", label: "Tarjeta Cuadrada (1:1)", badge: "Cuadrado" },
];

const TAMANOS_VALIDOS = new Set(TAMANOS_TARJETA.map((t) => t.id));

const CATEGORIAS_MAPA = {
  1: "RPG",
  2: "ACCION",
  3: "CARRERAS",
  4: "DEPORTES",
  5: "ESTRATEGIA",
  6: "INDIE",
};

function normalizarTamanoTarjeta(valor, fallback = "normal") {
  const limpio = String(valor || "").trim().toLowerCase();
  if (TAMANOS_VALIDOS.has(limpio)) return limpio;
  if (fallback && TAMANOS_VALIDOS.has(String(fallback).toLowerCase())) {
    return String(fallback).toLowerCase();
  }
  return "normal";
}

function leerJson(clave, fallback) {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function guardarJson(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function parsearPrecioNumero(valor) {
  if (typeof valor === "number" && !Number.isNaN(valor)) return Math.round(valor);
  const str = String(valor || "").trim();
  if (!str) return 0;
  const sinSimbolos = str.replace(/[^\d.,-]/g, "");
  let normalizado = sinSimbolos;
  if (/^-?\d{1,3}(\.\d{3})+$/.test(sinSimbolos)) {
    normalizado = sinSimbolos.replace(/\./g, "");
  } else if (sinSimbolos.includes(",") && sinSimbolos.includes(".")) {
    normalizado = sinSimbolos.replace(/\./g, "").replace(",", ".");
  } else if (sinSimbolos.includes(",")) {
    normalizado = sinSimbolos.replace(",", ".");
  }
  const num = Number(normalizado);
  return Number.isNaN(num) ? 0 : Math.round(num);
}

function extraerPrecioLimpio(texto = "") {
  const match = String(texto).match(/precio\s*:\s*\$?\s*([\d.,]+)/i);
  if (!match) return "";
  const num = parsearPrecioNumero(match[1]);
  return num > 0 ? String(num) : "";
}

function obtenerTokenAuth() {
  const keys = [
    "access_token",
    "token",
    "auth_token",
    "elite_token",
    "jwt",
  ];

  for (const k of keys) {
    const val = localStorage.getItem(k) || sessionStorage.getItem(k);
    if (val && typeof val === "string" && val.trim()) {
      return val.replace(/^Bearer\s+/i, "").trim();
    }
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const found =
          parsed.access_token ||
          parsed.token ||
          parsed.accessToken ||
          parsed?.session?.access_token;
        if (found && typeof found === "string") {
          return found.replace(/^Bearer\s+/i, "").trim();
        }
      }
    } catch {
      // Ignorar entradas que no sean JSON
    }
  }

  return null;
}

function MiniaturaJuego({ url, titulo }) {
  const [errorCarga, setErrorCarga] = useState(false);

  useEffect(() => {
    setErrorCarga(false);
  }, [url]);

  const srcLimpia = String(url || "").trim();

  if (!srcLimpia || errorCarga) {
    return (
      <div
        title={titulo}
        style={{
          width: "44px",
          height: "58px",
          borderRadius: "8px",
          backgroundColor: "#0b0c16",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#64748b",
          fontSize: "10px",
          fontWeight: "700",
          textAlign: "center",
          lineHeight: 1.15,
          flexShrink: 0,
        }}
      >
        Sin img
      </div>
    );
  }

  return (
    <img
      src={srcLimpia}
      alt={titulo}
      loading="lazy"
      onError={() => setErrorCarga(true)}
      style={{
        width: "44px",
        height: "58px",
        objectFit: "cover",
        borderRadius: "8px",
        backgroundColor: "#0b0c16",
        border: "1px solid rgba(255, 255, 255, 0.12)",
        display: "block",
        flexShrink: 0,
      }}
    />
  );
}

const inputEstilo = {
  width: "100%",
  boxSizing: "border-box",
  padding: "11px 14px",
  backgroundColor: "#0b0c16",
  border: "1px solid rgba(255, 255, 255, 0.1)",
  borderRadius: "10px",
  color: "#fff",
  fontSize: "13px",
  outline: "none",
};

const labelEstilo = {
  display: "block",
  fontSize: "11px",
  fontWeight: "600",
  color: "#9ca3af",
  marginBottom: "6px",
  letterSpacing: "0.03em",
};

const FORM_INICIAL = {
  titulo: "",
  genero: "",
  precio: "",
  stock: "",
  idProveedor: "1",
  idCategoria: "1",
  imagenUrl: "",
  tamanoTarjeta: "normal",
};

export default function A_Videojuegos() {
  const { agregarNotificacionCatalogo } = useNotifications();
  const [juegos, setJuegos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

  const [modoEdicion, setModoEdicion] = useState(false);
  const [idEditando, setIdEditando] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [hoverRow, setHoverRow] = useState(null);
  const [hoverBtnAdd, setHoverBtnAdd] = useState(false);

  const contenedorRef = useRef(null);
  const formCardRef = useRef(null);

  const subirArribaAlEditar = useCallback(() => {
    requestAnimationFrame(() => {
      if (formCardRef.current && typeof formCardRef.current.scrollIntoView === "function") {
        formCardRef.current.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
        return;
      }

      const scrollPadre = contenedorRef.current?.closest(".elite-modal-scroll");
      if (scrollPadre && typeof scrollPadre.scrollTo === "function") {
        scrollPadre.scrollTo({ top: 0, behavior: "smooth" });
      }
      if (typeof window !== "undefined" && typeof window.scrollTo === "function") {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  }, []);

  const cargarJuegos = useCallback(async () => {
    setCargando(true);
    setMensajeError("");
    try {
      const res = await fetch(JUEGOS_API_URL, { cache: "no-store" });
      if (!res.ok) {
        throw new Error(`Error al cargar catálogo (${res.status})`);
      }
      const data = await res.json();
      const lista = Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data)
        ? data
        : [];

      const publicadosLocal = leerJson(STORAGE_JUEGOS_PUBLICADOS_KEY, []);
      const mapaLocal = new Map(
        publicadosLocal.map((item) => [String(item.id ?? item.idJuego), item])
      );

      const normalizados = lista
        .map((item) => {
          const id = item.idJuego ?? item.id;
          const localMatch = mapaLocal.get(String(id));
          const stockNum =
            typeof item.stock_disponible === "number"
              ? item.stock_disponible
              : 0;
          const precioDesc = extraerPrecioLimpio(item.descripcion);
          const precioNum =
            parsearPrecioNumero(localMatch?.precio) ||
            parsearPrecioNumero(precioDesc) ||
            parsearPrecioNumero(item.descripcion);

          return {
            id,
            titulo: localMatch?.titulo || item.nombre || "Sin título",
            genero:
              item.desarrollador ||
              localMatch?.estudio ||
              `Cat. #${item.idCategoria ?? 1}`,
            detalle: item.descripcion || "Catálogo activo",
            stock: stockNum,
            idProveedor: item.idProveedor ?? 1,
            idCategoria: item.idCategoria ?? 1,
            descripcion: item.descripcion || "",
            desarrollador: item.desarrollador || localMatch?.estudio || "",
            fecha_lanzamiento: item.fecha_lanzamiento || null,
            imagen_url:
              localMatch?.imagen || localMatch?.imagen_url || item.imagen_url || "",
            tamanoTarjeta: normalizarTamanoTarjeta(
              localMatch?.tamanoTarjeta,
              localMatch?.destacado ? "destacado" : "normal"
            ),
            precioNumerico: precioNum,
          };
        })
        .sort((a, b) =>
          a.titulo.localeCompare(b.titulo, "es", { sensitivity: "base" })
        );

      setJuegos(normalizados);
    } catch (err) {
      setMensajeError(
        err?.message || "No se pudo conectar con el servidor de catálogo."
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarJuegos();
  }, [cargarJuegos]);

  const enStockCount = useMemo(
    () => juegos.filter((j) => j.stock > 0).length,
    [juegos]
  );

  const sincronizarPublicadosLocal = (juegoCatalogo, esCreacion = false) => {
    const actuales = leerJson(STORAGE_JUEGOS_PUBLICADOS_KEY, []);
    const sinDuplicado = actuales.filter(
      (j) => String(j.id ?? j.idJuego) !== String(juegoCatalogo.id)
    );
    const actualizada = [juegoCatalogo, ...sinDuplicado];
    guardarJson(STORAGE_JUEGOS_PUBLICADOS_KEY, actualizada);

    if (esCreacion) {
      const notifsActuales = leerJson(STORAGE_NOTIF_KEY, []);
      const notifId = `notif-cliente-nuevo-juego-${juegoCatalogo.id}`;
      const sinMismaNotif = notifsActuales.filter(
        (n) => String(n.id) !== String(notifId)
      );
      const nuevaNotif = {
        id: notifId,
        pqrs_id: `JUEGO-${juegoCatalogo.id}`,
        destinatario: "CLIENTE",
        titulo: "Nuevo juego publicado en el catálogo",
        asunto_pqrs: juegoCatalogo.titulo,
        mensaje_respuesta: `Ya está disponible "${juegoCatalogo.titulo}" (${juegoCatalogo.categoria}) en la tienda.`,
        respondido_por: "Administrador",
        fecha: new Date().toISOString(),
        leida: false,
      };
      guardarJson(STORAGE_NOTIF_KEY, [nuevaNotif, ...sinMismaNotif]);
    }

    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("elitegames:nuevo-juego", {
          detail: juegoCatalogo,
        })
      );
    }
  };

  const guardarJuego = async (e) => {
    e.preventDefault();
    setMensajeError("");
    setMensajeExito("");

    if (!form.titulo.trim() || form.stock === "") {
      setMensajeError("Completa al menos el título y el stock del juego.");
      return;
    }

    const stockNum = Number(form.stock);
    if (Number.isNaN(stockNum) || stockNum < 0) {
      setMensajeError("El stock debe ser un número mayor o igual a 0.");
      return;
    }

    const token = obtenerTokenAuth();
    if (!token) {
      setMensajeError(
        "No se encontró sesión activa. Inicia sesión como administrador para guardar cambios."
      );
      return;
    }

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    const categoriaNombre = CATEGORIAS_MAPA[Number(form.idCategoria)] || "ACCION";
    const precioLimpioNum = parsearPrecioNumero(form.precio);
    const estudioLimpio = (form.genero || "ELITE GAMES").trim().toUpperCase();
    const imagenLimpia = form.imagenUrl.trim() || null;
    const tamanoLimpio = normalizarTamanoTarjeta(form.tamanoTarjeta);
    const esDestacado = tamanoLimpio === "destacado";

    const detallesTexto =
      precioLimpioNum > 0
        ? `${form.genero.trim() ? `${form.genero.trim()} · ` : ""}Precio: $${precioLimpioNum.toLocaleString("es-CO")}`
        : form.precio.trim();

    setGuardando(true);
    try {
      if (modoEdicion && idEditando !== null) {
        const bodyUpdate = {
          nombre: form.titulo.trim(),
          stock_disponible: stockNum,
          idProveedor: Number(form.idProveedor) || 1,
          idCategoria: Number(form.idCategoria) || 1,
          imagen_url: imagenLimpia,
          descripcion:
            detallesTexto ||
            `${form.titulo.trim()} (${categoriaNombre}) disponible en la tienda oficial de Elite Games.`,
          desarrollador: form.genero.trim() || "Elite Games",
        };

        const res = await fetch(`${JUEGOS_API_URL}/${idEditando}`, {
          method: "PUT",
          headers,
          body: JSON.stringify(bodyUpdate),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.detail || `No se pudo actualizar (${res.status})`
          );
        }

        const actuales = leerJson(STORAGE_JUEGOS_PUBLICADOS_KEY, []);
        const previoLocal = actuales.find(
          (j) => String(j.id ?? j.idJuego) === String(idEditando)
        );

        const juegoActualizadoCatalogo = {
          ...(previoLocal || {}),
          id: idEditando,
          idJuego: idEditando,
          titulo: form.titulo.trim(),
          categoria: categoriaNombre,
          estudio: estudioLimpio,
          precio:
            precioLimpioNum > 0
              ? precioLimpioNum
              : previoLocal?.precio || 149900,
          destacado: esDestacado,
          tamanoTarjeta: tamanoLimpio,
          imagen: imagenLimpia || previoLocal?.imagen || "",
          descripcion: bodyUpdate.descripcion,
          actualizadoEn: new Date().toISOString(),
        };

        sincronizarPublicadosLocal(juegoActualizadoCatalogo, false);

        setMensajeExito(
          "Videojuego actualizado en la base de datos y sincronizado con el catálogo."
        );
        setModoEdicion(false);
        setIdEditando(null);
      } else {
        const bodyCreate = {
          nombre: form.titulo.trim(),
          descripcion:
            detallesTexto || "Registrado desde panel de administración",
          desarrollador: form.genero.trim() || "Elite Games",
          fecha_lanzamiento: null,
          imagen_url: imagenLimpia,
          idProveedor: Number(form.idProveedor) || 1,
          idCategoria: Number(form.idCategoria) || 1,
          stock_disponible: stockNum,
        };

        const res = await fetch(JUEGOS_API_URL, {
          method: "POST",
          headers,
          body: JSON.stringify(bodyCreate),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(
            data?.detail || `No se pudo crear el juego (${res.status})`
          );
        }

        const creadoId =
          data?.idJuego ?? data?.id ?? data?.data?.idJuego ?? `pub-${Date.now()}`;
        const precioFinal = precioLimpioNum > 0 ? precioLimpioNum : 149900;

        const juegoCatalogo = {
          id: creadoId,
          idJuego: creadoId,
          titulo: form.titulo.trim(),
          categoria: categoriaNombre,
          estudio: estudioLimpio,
          precio: precioFinal,
          destacado: esDestacado,
          tamanoTarjeta: tamanoLimpio,
          imagen: imagenLimpia || "",
          descripcion:
            detallesTexto ||
            `${form.titulo.trim()} (${categoriaNombre}) desarrollado por ${estudioLimpio}, disponible en la tienda oficial de Elite Games.`,
          modosJuego: {
            online: true,
            multijugadorLinea: true,
            amigos: true,
            local: true,
            detalle: "Disponible en catálogo oficial de Elite Games",
          },
          especificaciones: {
            plataforma: "PC Digital (Clave activable)",
            idioma: "Español, Inglés y más",
            almacenamiento: "Consultar requisitos",
            jugadores: "1 - 4 jugadores",
            entrega: "Inmediata tras compra",
          },
          esPublicadoAdmin: true,
          creadoEn: new Date().toISOString(),
        };

        sincronizarPublicadosLocal(juegoCatalogo, true);
        if (typeof agregarNotificacionCatalogo === "function") {
          agregarNotificacionCatalogo(juegoCatalogo);
        }

        setMensajeExito(
          "Videojuego guardado en el catálogo y notificado a los usuarios."
        );
      }

      setForm(FORM_INICIAL);
      await cargarJuegos();
    } catch (err) {
      setMensajeError(err?.message || "Error al guardar el videojuego.");
    } finally {
      setGuardando(false);
    }
  };

  const prepararEdicion = (juego) => {
    setMensajeError("");
    setMensajeExito("");
    setModoEdicion(true);
    setIdEditando(juego.id);

    const precioExtraido =
      juego.precioNumerico > 0
        ? String(juego.precioNumerico)
        : extraerPrecioLimpio(juego.descripcion);

    setForm({
      titulo: juego.titulo || "",
      genero: juego.desarrollador || juego.genero || "",
      precio: precioExtraido || juego.descripcion || "",
      stock: String(juego.stock ?? 0),
      idProveedor: String(juego.idProveedor || 1),
      idCategoria: String(juego.idCategoria || 1),
      imagenUrl: juego.imagen_url || "",
      tamanoTarjeta: normalizarTamanoTarjeta(juego.tamanoTarjeta),
    });

    subirArribaAlEditar();
  };

  const eliminarJuego = async (id) => {
    if (
      !window.confirm(
        "¿Estás seguro de eliminar este videojuego del catálogo?"
      )
    ) {
      return;
    }

    setMensajeError("");
    setMensajeExito("");
    const token = obtenerTokenAuth();
    if (!token) {
      setMensajeError(
        "No se encontró sesión activa. Inicia sesión como administrador para eliminar."
      );
      return;
    }

    try {
      const res = await fetch(`${JUEGOS_API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || `No se pudo eliminar (${res.status})`);
      }

      const actuales = leerJson(STORAGE_JUEGOS_PUBLICADOS_KEY, []);
      guardarJson(
        STORAGE_JUEGOS_PUBLICADOS_KEY,
        actuales.filter((j) => String(j.id ?? j.idJuego) !== String(id))
      );

      setMensajeExito("Videojuego eliminado del catálogo.");
      await cargarJuegos();
    } catch (err) {
      setMensajeError(err?.message || "Error al eliminar el videojuego.");
    }
  };

  const tamanoActual = normalizarTamanoTarjeta(form.tamanoTarjeta);
  const infoTamanoActual =
    TAMANOS_TARJETA.find((t) => t.id === tamanoActual) || TAMANOS_TARJETA[0];

  const previewDims =
    tamanoActual === "vertical"
      ? { width: "54px", height: "76px", fit: "contain" }
      : tamanoActual === "cuadrado"
      ? { width: "68px", height: "68px", fit: "cover" }
      : tamanoActual === "destacado"
      ? { width: "96px", height: "54px", fit: "cover" }
      : { width: "78px", height: "48px", fit: "cover" };

  return (
    <div
      ref={contenedorRef}
      style={{ display: "flex", flexDirection: "column", gap: "24px" }}
    >
      {/* Tarjetas Resumen */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px",
        }}
      >
        <div
          style={{
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid rgba(168, 85, 247, 0.22)",
            background: "linear-gradient(135deg, #121422 0%, #17192d 100%)",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              color: "#a855f7",
              textTransform: "uppercase",
              fontWeight: "700",
              letterSpacing: "1px",
            }}
          >
            Total Títulos
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "800",
              color: "#fff",
              marginTop: "4px",
            }}
          >
            {cargando ? "..." : juegos.length}
          </div>
        </div>

        <div
          style={{
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid rgba(56, 189, 248, 0.22)",
            background: "linear-gradient(135deg, #121422 0%, #17192d 100%)",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              color: "#38bdf8",
              textTransform: "uppercase",
              fontWeight: "700",
              letterSpacing: "1px",
            }}
          >
            En Stock
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "800",
              color: "#fff",
              marginTop: "4px",
            }}
          >
            {cargando ? "..." : enStockCount}
          </div>
        </div>
      </div>

      {/* Mensajes de estado */}
      {mensajeError && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "rgba(239, 68, 68, 0.12)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            color: "#fca5a5",
            fontSize: "13px",
          }}
        >
          {mensajeError}
        </div>
      )}
      {mensajeExito && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "rgba(74, 222, 128, 0.12)",
            border: "1px solid rgba(74, 222, 128, 0.35)",
            color: "#4ade80",
            fontSize: "13px",
          }}
        >
          {mensajeExito}
        </div>
      )}

      {/* Formulario */}
      <div
        ref={formCardRef}
        style={{
          scrollMarginTop: "16px",
          backgroundColor: "#121422",
          padding: "24px",
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.06)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        }}
      >
        <h3
          style={{
            fontSize: "16px",
            marginBottom: "6px",
            marginTop: 0,
            color: "#fff",
            fontWeight: "700",
          }}
        >
          {modoEdicion
            ? "Modificar Videojuego Existente"
            : "Registro de Nuevo Videojuego"}
        </h3>
        <p
          style={{
            color: "#9ca3af",
            fontSize: "13px",
            marginTop: 0,
            marginBottom: "20px",
          }}
        >
          {modoEdicion
            ? "Actualiza los campos para guardar los cambios en la base de datos."
            : "Completa la información del título para agregarlo al catálogo y notificar a los usuarios."}
        </p>

        <form onSubmit={guardarJuego}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "14px",
            }}
          >
            <div>
              <label style={labelEstilo}>Título del juego *</label>
              <input
                type="text"
                autoComplete="off"
                placeholder="Ej. Hollow Knight"
                value={form.titulo}
                onChange={(e) => setForm({ ...form, titulo: e.target.value })}
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>Género / Desarrollador</label>
              <input
                type="text"
                autoComplete="off"
                placeholder="Ej. Team Cherry"
                value={form.genero}
                onChange={(e) => setForm({ ...form, genero: e.target.value })}
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>Detalle / Precio</label>
              <input
                type="text"
                autoComplete="off"
                placeholder="Ej. 149900 o $149.900"
                value={form.precio}
                onChange={(e) => setForm({ ...form, precio: e.target.value })}
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>Stock (unidades) *</label>
              <input
                type="number"
                min="0"
                autoComplete="off"
                placeholder="Ej. 50"
                value={form.stock}
                onChange={(e) => setForm({ ...form, stock: e.target.value })}
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>ID Proveedor</label>
              <input
                type="number"
                min="1"
                autoComplete="off"
                placeholder="1"
                value={form.idProveedor}
                onChange={(e) =>
                  setForm({ ...form, idProveedor: e.target.value })
                }
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>ID Categoría</label>
              <input
                type="number"
                min="1"
                autoComplete="off"
                placeholder="1"
                value={form.idCategoria}
                onChange={(e) =>
                  setForm({ ...form, idCategoria: e.target.value })
                }
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>URL Imagen (Cloudinary)</label>
              <input
                type="url"
                autoComplete="off"
                placeholder="https://res.cloudinary.com/.../juego.jpg"
                value={form.imagenUrl}
                onChange={(e) =>
                  setForm({ ...form, imagenUrl: e.target.value })
                }
                style={inputEstilo}
              />
            </div>

            <div>
              <label style={labelEstilo}>Tamaño en Catálogo</label>
              <select
                value={tamanoActual}
                onChange={(e) =>
                  setForm({
                    ...form,
                    tamanoTarjeta: normalizarTamanoTarjeta(e.target.value),
                  })
                }
                style={inputEstilo}
              >
                {TAMANOS_TARJETA.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {form.imagenUrl.trim() && (
            <div
              style={{
                marginTop: "14px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                backgroundColor: "#0b0c16",
                padding: "10px 14px",
                borderRadius: "10px",
                border: "1px solid rgba(255,255,255,0.08)",
              }}
            >
              <img
                src={form.imagenUrl.trim()}
                alt="Vista previa del juego"
                style={{
                  width: previewDims.width,
                  height: previewDims.height,
                  objectFit: previewDims.fit,
                  backgroundColor: "#121422",
                  borderRadius: "6px",
                  border: "1px solid rgba(0,255,102,0.35)",
                  flexShrink: 0,
                }}
              />
              <span style={{ fontSize: "12px", color: "#cbd5e1" }}>
                Vista previa de portada ({infoTamanoActual.badge})
              </span>
            </div>
          )}

          <div
            style={{
              display: "flex",
              gap: "10px",
              flexWrap: "wrap",
              marginTop: "18px",
            }}
          >
            <button
              type="submit"
              disabled={guardando}
              onMouseEnter={() => setHoverBtnAdd(true)}
              onMouseLeave={() => setHoverBtnAdd(false)}
              style={{
                padding: "11px 22px",
                backgroundColor: hoverBtnAdd ? "#9333ea" : "#7c3aed",
                color: "#fff",
                border: "none",
                borderRadius: "10px",
                fontWeight: "700",
                cursor: guardando ? "not-allowed" : "pointer",
                fontSize: "13px",
                whiteSpace: "nowrap",
                opacity: guardando ? 0.7 : 1,
                boxShadow: hoverBtnAdd
                  ? "0 0 15px rgba(168, 85, 247, 0.45)"
                  : "none",
                transition: "all 0.2s ease",
              }}
            >
              {guardando
                ? "Guardando..."
                : modoEdicion
                ? "Actualizar Registro"
                : "+ Añadir al Catálogo"}
            </button>

            {modoEdicion && (
              <button
                type="button"
                onClick={() => {
                  setModoEdicion(false);
                  setIdEditando(null);
                  setForm(FORM_INICIAL);
                }}
                style={{
                  padding: "11px 20px",
                  backgroundColor: "#1e293b",
                  color: "#cbd5e1",
                  border: "1px solid #334155",
                  borderRadius: "10px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13px",
                  whiteSpace: "nowrap",
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tabla Interactiva */}
      <div
        style={{
          backgroundColor: "#121422",
          padding: "24px",
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.06)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <h3
            style={{
              fontSize: "16px",
              margin: 0,
              color: "#fff",
              fontWeight: "700",
            }}
          >
            Inventario Sincronizado ({juegos.length})
          </h3>
          <button
            type="button"
            onClick={() => cargarJuegos()}
            style={{
              backgroundColor: "#0b0c16",
              color: "#cbd5e1",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderRadius: "8px",
              padding: "7px 14px",
              fontSize: "12px",
              fontWeight: "600",
              cursor: "pointer",
              whiteSpace: "nowrap",
            }}
          >
            Actualizar
          </button>
        </div>

        {cargando ? (
          <div style={{ color: "#9ca3af", fontSize: "13px", padding: "12px 0" }}>
            Cargando catálogo desde el servidor...
          </div>
        ) : juegos.length === 0 ? (
          <div style={{ color: "#9ca3af", fontSize: "13px", padding: "12px 0" }}>
            No hay videojuegos registrados en el catálogo.
          </div>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: "13px",
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                    color: "#9ca3af",
                    fontSize: "11px",
                    textTransform: "uppercase",
                    letterSpacing: "0.06em",
                  }}
                >
                  <th style={{ padding: "12px 10px", width: "44px" }}>#</th>
                  <th style={{ padding: "12px 10px", width: "64px" }}>Portada</th>
                  <th style={{ padding: "12px 14px" }}>Título</th>
                  <th style={{ padding: "12px 14px" }}>Género / Info</th>
                  <th style={{ padding: "12px 14px" }}>Detalle</th>
                  <th style={{ padding: "12px 14px" }}>Stock</th>
                  <th style={{ padding: "12px 14px", textAlign: "center" }}>
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody>
                {juegos.map((j, index) => (
                  <tr
                    key={j.id}
                    onMouseEnter={() => setHoverRow(index)}
                    onMouseLeave={() => setHoverRow(null)}
                    style={{
                      borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
                      backgroundColor:
                        hoverRow === index
                          ? "rgba(168, 85, 247, 0.06)"
                          : "transparent",
                      transition: "background-color 0.18s ease",
                    }}
                  >
                    <td
                      style={{
                        padding: "14px 10px",
                        color: "#64748b",
                        fontWeight: "600",
                        verticalAlign: "middle",
                      }}
                    >
                      {index + 1}
                    </td>

                    <td
                      style={{
                        padding: "12px 10px",
                        verticalAlign: "middle",
                      }}
                    >
                      <MiniaturaJuego url={j.imagen_url} titulo={j.titulo} />
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        fontWeight: "700",
                        color: "#f8fafc",
                        verticalAlign: "middle",
                      }}
                    >
                      {j.titulo}
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        color: "#94a3b8",
                        verticalAlign: "middle",
                      }}
                    >
                      {j.genero}
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        color: "#cbd5e1",
                        lineHeight: "1.45",
                        maxWidth: "340px",
                        verticalAlign: "middle",
                      }}
                    >
                      {j.detalle}
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        verticalAlign: "middle",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <span
                        style={{
                          display: "inline-block",
                          padding: "5px 11px",
                          borderRadius: "999px",
                          fontSize: "11px",
                          fontWeight: "700",
                          whiteSpace: "nowrap",
                          backgroundColor:
                            j.stock > 0
                              ? "rgba(74, 222, 128, 0.12)"
                              : "rgba(239, 68, 68, 0.14)",
                          border:
                            j.stock > 0
                              ? "1px solid rgba(74, 222, 128, 0.28)"
                              : "1px solid rgba(239, 68, 68, 0.3)",
                          color: j.stock > 0 ? "#4ade80" : "#fca5a5",
                        }}
                      >
                        {j.stock > 0 ? `${j.stock} unidades` : "Agotado"}
                      </span>
                    </td>

                    <td
                      style={{
                        padding: "14px",
                        textAlign: "center",
                        verticalAlign: "middle",
                        whiteSpace: "nowrap",
                      }}
                    >
                      <div
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          gap: "8px",
                          flexWrap: "nowrap",
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => prepararEdicion(j)}
                          style={{
                            backgroundColor: "#181c32",
                            color: "#38bdf8",
                            border: "1px solid rgba(56, 189, 248, 0.3)",
                            padding: "7px 13px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontWeight: "700",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarJuego(j.id)}
                          style={{
                            backgroundColor: "#181c32",
                            color: "#f87171",
                            border: "1px solid rgba(248, 113, 113, 0.3)",
                            padding: "7px 13px",
                            borderRadius: "8px",
                            cursor: "pointer",
                            fontSize: "11px",
                            fontWeight: "700",
                            whiteSpace: "nowrap",
                          }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}