import React, { useEffect, useMemo, useState, useCallback } from 'react';

const API_BASE =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  'http://127.0.0.1:8000';

const CATEGORIAS_POR_DEFECTO = [
  {
    id: 'accion-cyberpunk',
    nombre: 'Acción / Cyberpunk',
    participacion: 45,
    monto: 305800,
    unidades: 14,
    color: '#00ff66',
    acentoBg: 'rgba(0, 255, 102, 0.12)',
    borde: 'rgba(0, 255, 102, 0.28)',
  },
  {
    id: 'realidad-virtual',
    nombre: 'Realidad Virtual (VR)',
    participacion: 30,
    monto: 203880,
    unidades: 9,
    color: '#38bdf8',
    acentoBg: 'rgba(56, 189, 248, 0.12)',
    borde: 'rgba(56, 189, 248, 0.28)',
  },
  {
    id: 'shooter-estrategia',
    nombre: 'Shooter / Estrategia',
    participacion: 25,
    monto: 169920,
    unidades: 11,
    color: '#a855f7',
    acentoBg: 'rgba(168, 85, 247, 0.12)',
    borde: 'rgba(168, 85, 247, 0.28)',
  },
];

const PALETA_CATEGORIAS = [
  { color: '#00ff66', acentoBg: 'rgba(0, 255, 102, 0.12)', borde: 'rgba(0, 255, 102, 0.28)' },
  { color: '#38bdf8', acentoBg: 'rgba(56, 189, 248, 0.12)', borde: 'rgba(56, 189, 248, 0.28)' },
  { color: '#a855f7', acentoBg: 'rgba(168, 85, 247, 0.12)', borde: 'rgba(168, 85, 247, 0.28)' },
  { color: '#fbbf24', acentoBg: 'rgba(251, 191, 36, 0.12)', borde: 'rgba(251, 191, 36, 0.28)' },
];

const formatCOP = (valor = 0) =>
  '$' + Number(valor || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 });

const obtenerToken = () => {
  try {
    return (
      localStorage.getItem('access_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('auth_token') ||
      ''
    );
  } catch {
    return '';
  }
};

function construirCategoriasDesdePedidos(pedidos = [], juegos = []) {
  if (!Array.isArray(pedidos) || pedidos.length === 0) {
    return null;
  }

  const mapaJuegos = new Map();
  if (Array.isArray(juegos)) {
    juegos.forEach((j) => {
      const idClave = String(j?.id ?? j?.juego_id ?? '').trim().toLowerCase();
      const tituloClave = String(j?.titulo ?? j?.nombre ?? '').trim().toLowerCase();
      if (idClave) mapaJuegos.set(idClave, j);
      if (tituloClave) mapaJuegos.set(tituloClave, j);
    });
  }

  const acumuladorCat = new Map();
  const acumuladorJuegos = new Map();

  pedidos.forEach((pedido) => {
    const lineas = Array.isArray(pedido?.items)
      ? pedido.items
      : Array.isArray(pedido?.lineas)
      ? pedido.lineas
      : Array.isArray(pedido?.detalles)
      ? pedido.detalles
      : Array.isArray(pedido?.detalle_pedido)
      ? pedido.detalle_pedido
      : [];

    if (lineas.length === 0) {
      const tituloPedido = String(
        pedido?.titulo ?? pedido?.juego ?? pedido?.juego_nombre ?? ''
      ).trim();
      const matchJuegoSingle =
        mapaJuegos.get(String(pedido?.juegoId ?? pedido?.juego_id ?? '').toLowerCase()) ||
        mapaJuegos.get(tituloPedido.toLowerCase()) ||
        null;
      const catNombre =
        String(pedido?.categoria || matchJuegoSingle?.categoria || 'General').trim() ||
        'General';
      const unidades = Number(pedido?.cantidad ?? 1) || 1;
      const montoRaw = Number(pedido?.total ?? pedido?.monto ?? 0) || 0;
      const precioSingle =
        Number(
          pedido?.precio ??
            pedido?.precio_unitario ??
            matchJuegoSingle?.precio ??
            matchJuegoSingle?.precio_cop ??
            matchJuegoSingle?.valor ??
            0
        ) || 0;
      const monto = montoRaw > 0 ? montoRaw : precioSingle * unidades;

      const prev = acumuladorCat.get(catNombre) || { nombre: catNombre, monto: 0, unidades: 0 };
      acumuladorCat.set(catNombre, {
        nombre: catNombre,
        monto: prev.monto + monto,
        unidades: prev.unidades + unidades,
      });

      if (tituloPedido || matchJuegoSingle) {
        const nombreJuego = tituloPedido || matchJuegoSingle?.titulo || matchJuegoSingle?.nombre || 'Juego';
        const juegoKey = String(pedido?.juegoId ?? pedido?.juego_id ?? nombreJuego).toLowerCase();
        const jPrev = acumuladorJuegos.get(juegoKey) || {
          id: juegoKey,
          titulo: nombreJuego,
          categoria: catNombre,
          unidades: 0,
          monto: 0,
        };
        acumuladorJuegos.set(juegoKey, {
          ...jPrev,
          unidades: jPrev.unidades + unidades,
          monto: jPrev.monto + monto,
        });
      }
      return;
    }

    lineas.forEach((linea) => {
      const juegoId = linea?.juegoId ?? linea?.juego_id ?? linea?.id;
      const titulo =
        linea?.titulo ??
        linea?.nombre ??
        linea?.juego_nombre ??
        `Juego #${juegoId || ''}`;
      const matchJuego =
        mapaJuegos.get(String(juegoId || '').toLowerCase()) ||
        mapaJuegos.get(String(titulo || '').toLowerCase()) ||
        null;

      const categoriaNombre =
        String(linea?.categoria || matchJuego?.categoria || 'General').trim() || 'General';
      const cantidad = Number(linea?.cantidad ?? 1) || 1;

      const precioCatalogo =
        Number(
          matchJuego?.precio ?? matchJuego?.precio_cop ?? matchJuego?.valor ?? 0
        ) || 0;
      const precioLineaRaw =
        Number(
          linea?.precioUnitario ?? linea?.precio_unitario ?? linea?.precio ?? 0
        ) || 0;
      const precioUnitario = precioLineaRaw > 0 ? precioLineaRaw : precioCatalogo;

      const subtotalRaw =
        Number(
          linea?.subtotalLinea ?? linea?.subtotal_linea ?? linea?.subtotal ?? 0
        ) || 0;
      const subtotal = subtotalRaw > 0 ? subtotalRaw : precioUnitario * cantidad;

      const catPrev = acumuladorCat.get(categoriaNombre) || {
        nombre: categoriaNombre,
        monto: 0,
        unidades: 0,
      };
      acumuladorCat.set(categoriaNombre, {
        nombre: categoriaNombre,
        monto: catPrev.monto + subtotal,
        unidades: catPrev.unidades + cantidad,
      });

      const juegoKey = String(juegoId ?? titulo).toLowerCase();
      const jPrev = acumuladorJuegos.get(juegoKey) || {
        id: juegoId ?? juegoKey,
        titulo,
        categoria: categoriaNombre,
        unidades: 0,
        monto: 0,
      };
      acumuladorJuegos.set(juegoKey, {
        ...jPrev,
        unidades: jPrev.unidades + cantidad,
        monto: jPrev.monto + subtotal,
      });
    });
  });

  const totalGeneral = Array.from(acumuladorCat.values()).reduce((acc, c) => acc + c.monto, 0);

  const categoriasFormateadas = Array.from(acumuladorCat.values())
    .sort((a, b) => b.monto - a.monto || b.unidades - a.unidades)
    .map((c, idx) => {
      const paleta = PALETA_CATEGORIAS[idx % PALETA_CATEGORIAS.length];
      const participacion =
        totalGeneral > 0 ? Math.round((c.monto / totalGeneral) * 100) : 0;
      return {
        id: `${c.nombre.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${idx}`,
        nombre: c.nombre,
        monto: c.monto,
        unidades: c.unidades,
        participacion,
        ...paleta,
      };
    });

  const topJuegos = Array.from(acumuladorJuegos.values())
    .sort((a, b) => b.monto - a.monto || b.unidades - a.unidades)
    .slice(0, 5);

  return {
    categorias: categoriasFormateadas.length > 0 ? categoriasFormateadas : CATEGORIAS_POR_DEFECTO,
    topJuegos,
    fuente: 'Usuarios, pedidos y catálogo cargados',
  };
}

export default function ReportesAdmin({
  categorias: categoriasProp,
  onExportarCSV,
  onGenerarPDF,
}) {
  const [exportando, setExportando] = useState(null);
  const [cargandoDatos, setCargandoDatos] = useState(false);
  const [origenDatos, setOrigenDatos] = useState('Datos de referencia (sin pedidos registrados aún)');
  const [categoriasDinamicas, setCategoriasDinamicas] = useState(null);
  const [topJuegos, setTopJuegos] = useState([]);

  const cargarDatosReales = useCallback(async () => {
    if (Array.isArray(categoriasProp) && categoriasProp.length > 0) {
      setCategoriasDinamicas(categoriasProp);
      setOrigenDatos('Datos enviados desde el panel');
      return;
    }

    setCargandoDatos(true);
    const token = obtenerToken();
    const baseUrl = String(API_BASE).replace(/\/+$/, '');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    let usuariosBackend = [];
    let pedidosBackend = [];
    let juegosBackend = [];

    try {
      const [resUsuarios, resPedidos, resJuegos] = await Promise.allSettled([
        fetch(`${baseUrl}/api/v1/usuarios`, { headers }),
        fetch(`${baseUrl}/api/v1/pedidos`, { headers }),
        fetch(`${baseUrl}/api/v1/juegos`, { headers }),
      ]);

      if (resUsuarios.status === 'fulfilled' && resUsuarios.value.ok) {
        const rawU = await resUsuarios.value.json().catch(() => null);
        usuariosBackend = Array.isArray(rawU)
          ? rawU
          : Array.isArray(rawU?.items)
          ? rawU.items
          : Array.isArray(rawU?.usuarios)
          ? rawU.usuarios
          : [];
      }

      if (resPedidos.status === 'fulfilled' && resPedidos.value.ok) {
        const rawP = await resPedidos.value.json().catch(() => null);
        pedidosBackend = Array.isArray(rawP)
          ? rawP
          : Array.isArray(rawP?.items)
          ? rawP.items
          : Array.isArray(rawP?.pedidos)
          ? rawP.pedidos
          : [];
      }

      if (resJuegos.status === 'fulfilled' && resJuegos.value.ok) {
        const rawJ = await resJuegos.value.json().catch(() => null);
        juegosBackend = Array.isArray(rawJ)
          ? rawJ
          : Array.isArray(rawJ?.items)
          ? rawJ.items
          : Array.isArray(rawJ?.juegos)
          ? rawJ.juegos
          : [];
      }
    } catch {
      // Continúa con respaldo local si el backend no responde
    }

    if (pedidosBackend.length === 0) {
      try {
        const mapaPedidos = JSON.parse(
          localStorage.getItem('elitegames_pedidos_usuario_v1') || '{}'
        );
        pedidosBackend = Object.values(mapaPedidos).flat().filter(Boolean);
      } catch {
        pedidosBackend = [];
      }
    }

    if (Array.isArray(usuariosBackend) && usuariosBackend.length > 0 && pedidosBackend.length === 0) {
      const extraidosDesdeUsuarios = usuariosBackend.flatMap((u) => {
        const pList = Array.isArray(u?.pedidos)
          ? u.pedidos
          : Array.isArray(u?.ordenes)
          ? u.ordenes
          : Array.isArray(u?.compras)
          ? u.compras
          : [];
        return pList.map((p) => ({
          ...p,
          usuarioId: p?.usuarioId ?? p?.usuario_id ?? u?.id,
          usuarioNombre: p?.usuarioNombre ?? u?.nombre ?? u?.correo ?? u?.email,
        }));
      });
      if (extraidosDesdeUsuarios.length > 0) {
        pedidosBackend = extraidosDesdeUsuarios;
      }
    }

    const totalUsuariosCount = Array.isArray(usuariosBackend) ? usuariosBackend.length : 0;

    const construido = construirCategoriasDesdePedidos(pedidosBackend, juegosBackend);
    if (construido) {
      setCategoriasDinamicas(construido.categorias);
      setTopJuegos(construido.topJuegos);
      const etiquetaUsuarios = totalUsuariosCount > 0 ? ` • ${totalUsuariosCount} usuario(s)` : '';
      setOrigenDatos(`${construido.fuente} (${pedidosBackend.length} pedido(s)${etiquetaUsuarios})`);
    } else if (totalUsuariosCount > 0) {
      setCategoriasDinamicas(null);
      setTopJuegos([]);
      setOrigenDatos(`Usuarios cargados (${totalUsuariosCount} usuario(s)) • Sin pedidos registrados`);
    } else {
      setCategoriasDinamicas(null);
      setTopJuegos([]);
      setOrigenDatos('Datos de referencia (sin ventas registradas todavía)');
    }

    setCargandoDatos(false);
  }, [categoriasProp]);

  useEffect(() => {
    cargarDatosReales();
  }, [cargarDatosReales]);

  const datosProcesados = useMemo(() => {
    const lista =
      Array.isArray(categoriasDinamicas) && categoriasDinamicas.length > 0
        ? categoriasDinamicas
        : CATEGORIAS_POR_DEFECTO;

    const totalIngresos = lista.reduce((acc, item) => acc + Number(item.monto || 0), 0);
    const totalUnidades = lista.reduce((acc, item) => acc + Number(item.unidades || 0), 0);

    const itemsNormalizados = lista.map((item, idx) => {
      const monto = Number(item.monto || 0);
      const participacionCalculada =
        typeof item.participacion === 'number'
          ? item.participacion
          : totalIngresos > 0
          ? Math.round((monto / totalIngresos) * 100)
          : 0;

      const fallbackPalette = PALETA_CATEGORIAS[idx % PALETA_CATEGORIAS.length];

      return {
        ...item,
        id: item.id ?? `cat-${idx}`,
        monto,
        unidades: Number(item.unidades || 0),
        participacion: Math.max(0, Math.min(100, participacionCalculada)),
        color: item.color || fallbackPalette.color,
        acentoBg: item.acentoBg || fallbackPalette.acentoBg,
        borde: item.borde || fallbackPalette.borde,
      };
    });

    return {
      items: itemsNormalizados,
      totalIngresos,
      totalUnidades,
      categoriaLider: [...itemsNormalizados].sort((a, b) => b.monto - a.monto)[0] || null,
    };
  }, [categoriasDinamicas]);

  const descargarCSVLocal = () => {
    const filas = [
      ['Categoria', 'Participacion (%)', 'Unidades Vendidas', 'Ingresos (COP)'],
      ...datosProcesados.items.map((c) => [
        `"${String(c.nombre).replace(/"/g, '""')}"`,
        c.participacion,
        c.unidades,
        c.monto,
      ]),
      ['TOTAL', 100, datosProcesados.totalUnidades, datosProcesados.totalIngresos],
    ];
    const csvContent = filas.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute(
      'download',
      `elitegames-reporte-ventas-${new Date().toISOString().slice(0, 10)}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const manejarCSV = async () => {
    try {
      setExportando('csv');
      if (typeof onExportarCSV === 'function') {
        await onExportarCSV(datosProcesados);
      } else {
        descargarCSVLocal();
      }
    } finally {
      setExportando(null);
    }
  };

  const manejarPDF = async () => {
    try {
      setExportando('pdf');
      if (typeof onGenerarPDF === 'function') {
        await onGenerarPDF(datosProcesados);
      } else {
        window.print();
      }
    } finally {
      setExportando(null);
    }
  };

  return (
    <section
      className="elite-reportes-print-area"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '22px',
        color: '#f8fafc',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      <style>{`
        .pdf-only-header {
          display: none;
        }
        @media print {
          @page {
            margin: 14mm;
          }
          body * {
            visibility: hidden;
          }
          .elite-reportes-print-area,
          .elite-reportes-print-area * {
            visibility: visible;
          }
          .elite-reportes-print-area {
            position: fixed;
            inset: 0;
            width: 100% !important;
            background: #ffffff !important;
            color: #0f172a !important;
            padding: 0 !important;
            margin: 0 !important;
            gap: 14px !important;
          }
          .pdf-only-header {
            display: flex !important;
            justify-content: space-between;
            align-items: flex-end;
            border-bottom: 2px solid #0f172a;
            padding-bottom: 10px;
            margin-bottom: 6px;
          }
          .no-print,
          .export-card {
            display: none !important;
          }
          .report-card,
          .category-row-card {
            background: #ffffff !important;
            color: #0f172a !important;
            border: 1px solid #cbd5e1 !important;
            box-shadow: none !important;
          }
          .report-card div,
          .report-card span,
          .category-row-card div,
          .category-row-card span,
          .category-row-card strong {
            color: #0f172a !important;
            background: transparent !important;
          }
        }
      `}</style>

      {/* ENCABEZADO LIMPIO EXCLUSIVO PARA EL PDF */}
      <div className="pdf-only-header">
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: '800',
              letterSpacing: '0.8px',
              textTransform: 'uppercase',
            }}
          >
            ELITE GAMES • REPORTE FINANCIERO Y DE VENTAS
          </div>
          <h1 style={{ margin: '4px 0 0', fontSize: '1.35rem', fontWeight: '900' }}>
            Resumen de Rendimiento por Categoría
          </h1>
        </div>
        <div style={{ fontSize: '0.8rem', textAlign: 'right' }}>
          Fecha de emisión: <strong>{new Date().toLocaleDateString('es-CO')}</strong>
        </div>
      </div>

      {/* BARRA DE ESTADO DE CONEXIÓN / ACTUALIZACIÓN */}
      <div
        className="no-print"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          backgroundColor: 'rgba(15, 23, 42, 0.72)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '12px',
          padding: '10px 16px',
          fontSize: '0.82rem',
          color: '#cbd5e1',
        }}
      >
        <span>
          Estado de datos: <strong style={{ color: '#00ff66' }}>{origenDatos}</strong>
        </span>
        <button
          type="button"
          onClick={cargarDatosReales}
          disabled={cargandoDatos}
          style={{
            padding: '6px 14px',
            borderRadius: '8px',
            border: '1px solid rgba(0, 255, 102, 0.35)',
            backgroundColor: 'rgba(0, 255, 102, 0.1)',
            color: '#00ff66',
            fontWeight: '700',
            fontSize: '0.8rem',
            cursor: cargandoDatos ? 'not-allowed' : 'pointer',
          }}
        >
          {cargandoDatos ? 'Actualizando...' : 'Actualizar métricas'}
        </button>
      </div>

      {/* RESUMEN RÁPIDO SUPERIOR */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '14px',
        }}
      >
        <div
          className="report-card"
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(0, 255, 102, 0.22)',
            borderRadius: '14px',
            padding: '18px 20px',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              color: '#94a3b8',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Ingresos Reportados
          </div>
          <div
            style={{
              fontSize: '1.55rem',
              fontWeight: '900',
              color: '#00ff66',
              marginTop: '6px',
            }}
          >
            {formatCOP(datosProcesados.totalIngresos)}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
            Acumulado por categorías activas
          </div>
        </div>

        <div
          className="report-card"
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.22)',
            borderRadius: '14px',
            padding: '18px 20px',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              color: '#94a3b8',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Categoría Líder
          </div>
          <div
            style={{
              fontSize: '1.15rem',
              fontWeight: '800',
              color: '#ffffff',
              marginTop: '8px',
            }}
          >
            {datosProcesados.categoriaLider?.nombre || 'N/A'}
          </div>
          <div
            style={{
              fontSize: '0.78rem',
              color: '#38bdf8',
              fontWeight: '700',
              marginTop: '4px',
            }}
          >
            {datosProcesados.categoriaLider?.participacion ?? 0}% de participación
          </div>
        </div>

        <div
          className="report-card"
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(168, 85, 247, 0.22)',
            borderRadius: '14px',
            padding: '18px 20px',
          }}
        >
          <div
            style={{
              fontSize: '0.75rem',
              color: '#94a3b8',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
            }}
          >
            Unidades Registradas
          </div>
          <div
            style={{
              fontSize: '1.55rem',
              fontWeight: '900',
              color: '#e9d5ff',
              marginTop: '6px',
            }}
          >
            {datosProcesados.totalUnidades}
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: '4px' }}>
            Claves / copias contabilizadas
          </div>
        </div>
      </div>

      {/* CENTRO DE EXPORTACIÓN DE DATOS */}
      <div
        className="export-card"
        style={{
          background: 'linear-gradient(145deg, rgba(18, 24, 40, 0.92), rgba(11, 15, 26, 0.96))',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '18px',
          flexWrap: 'wrap',
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div style={{ maxWidth: '520px' }}>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: '800',
              color: '#00ff66',
              textTransform: 'uppercase',
              letterSpacing: '0.6px',
              marginBottom: '4px',
            }}
          >
            Centro de Exportación de Datos
          </div>
          <h2 style={{ fontSize: '1.2rem', fontWeight: '800', margin: '0 0 6px', color: '#fff' }}>
            Balance Financiero y Ventas
          </h2>
          <p style={{ margin: 0, fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.5 }}>
            Descarga el historial de ventas en hoja de cálculo CSV o genera un resumen imprimible / fiscal en PDF.
          </p>
        </div>

        <div
          className="no-print"
          style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}
        >
          <button
            type="button"
            disabled={exportando !== null}
            onClick={manejarCSV}
            style={{
              padding: '11px 18px',
              borderRadius: '10px',
              border: 'none',
              backgroundColor: '#00ff66',
              color: '#070b14',
              fontWeight: '800',
              fontSize: '0.86rem',
              cursor: exportando !== null ? 'not-allowed' : 'pointer',
              opacity: exportando !== null && exportando !== 'csv' ? 0.6 : 1,
              boxShadow: '0 6px 18px rgba(0, 255, 102, 0.22)',
              transition: 'transform 0.15s ease, opacity 0.15s ease',
            }}
          >
            {exportando === 'csv'
              ? 'Exportando CSV...'
              : 'Exportar Historial de Ventas (CSV)'}
          </button>

          <button
            type="button"
            disabled={exportando !== null}
            onClick={manejarPDF}
            style={{
              padding: '11px 18px',
              borderRadius: '10px',
              border: '1px solid rgba(148, 163, 184, 0.28)',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              color: '#e2e8f0',
              fontWeight: '700',
              fontSize: '0.86rem',
              cursor: exportando !== null ? 'not-allowed' : 'pointer',
              opacity: exportando !== null && exportando !== 'pdf' ? 0.6 : 1,
              transition: 'border-color 0.15s ease, background-color 0.15s ease',
            }}
          >
            {exportando === 'pdf' ? 'Generando PDF...' : 'Generar Reporte Fiscal PDF'}
          </button>
        </div>
      </div>

      {/* RENDIMIENTO POR CATEGORÍA DE VIDEOJUEGOS */}
      <div
        className="report-card"
        style={{
          background: 'linear-gradient(145deg, rgba(18, 24, 40, 0.92), rgba(11, 15, 26, 0.96))',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '16px',
          padding: '24px',
          boxShadow: '0 12px 28px rgba(0, 0, 0, 0.35)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}
        >
          <div>
            <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: '800', color: '#fff' }}>
              Rendimiento por Categoría de Videojuegos
            </h3>
            <p style={{ margin: '4px 0 0', fontSize: '0.84rem', color: '#94a3b8' }}>
              Distribución de ingresos y participación porcentual en el catálogo
            </p>
          </div>
          <span
            style={{
              fontSize: '0.78rem',
              fontWeight: '700',
              color: '#cbd5e1',
              backgroundColor: 'rgba(255, 255, 255, 0.05)',
              padding: '5px 12px',
              borderRadius: '999px',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            {datosProcesados.items.length} categorías
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {datosProcesados.items.map((cat) => (
            <div
              key={cat.id}
              className="category-row-card"
              style={{
                backgroundColor: 'rgba(9, 13, 23, 0.85)',
                border: `1px solid ${cat.borde}`,
                borderRadius: '13px',
                padding: '16px 20px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '1rem', fontWeight: '800', color: '#ffffff' }}>
                    {cat.nombre}
                  </div>
                  <div style={{ fontSize: '0.82rem', color: '#94a3b8', marginTop: '3px' }}>
                    Participación en mercado:{' '}
                    <strong style={{ color: cat.color }}>{cat.participacion}%</strong>
                    {cat.unidades > 0 ? ` • ${cat.unidades} ventas` : ''}
                  </div>
                </div>

                <div
                  style={{
                    fontSize: '1.15rem',
                    fontWeight: '900',
                    color: cat.color,
                    backgroundColor: cat.acentoBg,
                    padding: '6px 14px',
                    borderRadius: '10px',
                    border: `1px solid ${cat.borde}`,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {formatCOP(cat.monto)}
                </div>
              </div>

              <div
                style={{
                  width: '100%',
                  height: '7px',
                  borderRadius: '999px',
                  backgroundColor: 'rgba(255, 255, 255, 0.07)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, cat.participacion))}%`,
                    height: '100%',
                    borderRadius: '999px',
                    backgroundColor: cat.color,
                    transition: 'width 0.35s ease',
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* JUEGOS CON MAYOR MOVIMIENTO CUANDO HAY VENTAS REALES */}
      {topJuegos.length > 0 && (
        <div
          className="report-card"
          style={{
            background: 'linear-gradient(145deg, rgba(18, 24, 40, 0.92), rgba(11, 15, 26, 0.96))',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '16px',
            padding: '22px 24px',
          }}
        >
          <h3 style={{ margin: '0 0 12px', fontSize: '1.05rem', fontWeight: '800', color: '#fff' }}>
            Juegos con Mayor Rendimiento
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {topJuegos.map((j, idx) => (
              <div
                key={j.id || idx}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '10px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'rgba(9, 13, 23, 0.78)',
                  border: '1px solid rgba(255, 255, 255, 0.06)',
                  fontSize: '0.88rem',
                }}
              >
                <div>
                  <strong style={{ color: '#fff' }}>
                    {idx + 1}. {j.titulo}
                  </strong>
                  <span style={{ color: '#94a3b8', marginLeft: '10px' }}>
                    {j.categoria} • {j.unidades} und.
                  </span>
                </div>
                <strong style={{ color: '#00ff66' }}>{formatCOP(j.monto)}</strong>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}