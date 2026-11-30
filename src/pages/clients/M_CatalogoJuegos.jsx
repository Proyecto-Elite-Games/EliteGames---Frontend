import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';
import '../../assets/css/pages/client.css';

const RAW_API_URL =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  'http://127.0.0.1:8000';

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, '');
const JUEGOS_API_URL = CLEAN_BASE.endsWith('/api/v1')
  ? `${CLEAN_BASE}/juegos`
  : `${CLEAN_BASE}/api/v1/juegos`;

const CATEGORIAS_MAP = {
  1: 'RPG',
  2: 'ACCIÓN',
  3: 'CARRERAS',
  4: 'DEPORTES',
  5: 'ESTRATEGIA',
  6: 'INDIE',
};

const cop = (v) =>
  '$' +
  Number(v || 0).toLocaleString('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

function extraerPrecioDesdeDescripcion(descripcion) {
  if (!descripcion) return null;
  const match = String(descripcion).match(/precio\s*:\s*\$?\s*([\d.,]+)/i);
  if (!match) return null;
  const limpio = match[1].replace(/\./g, '').replace(',', '.');
  const valor = Number(limpio);
  return Number.isFinite(valor) && valor > 0 ? valor : null;
}

function normalizarJuegoBackend(item) {
  const precioDetectado =
    typeof item.precio === 'number'
      ? item.precio
      : extraerPrecioDesdeDescripcion(item.descripcion);

  return {
    id: item.idJuego ?? item.id,
    titulo: item.nombre ?? item.titulo ?? 'Juego sin título',
    categoria:
      item.categoria ??
      CATEGORIAS_MAP[item.idCategoria] ??
      (item.idCategoria ? `CAT. ${item.idCategoria}` : 'GENERAL'),
    estudio: (item.desarrollador ?? item.estudio ?? 'ELITE GAMES').toUpperCase(),
    precio: precioDetectado ?? 149900,
    stock: item.stock_disponible ?? item.stock ?? 0,
    imagenUrl: item.imagen_url ?? item.imagenUrl ?? '',
    descripcion: item.descripcion ?? '',
  };
}

export default function M_CatalogoJuegos() {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todas');
  const [juegos, setJuegos] = useState(() => {
    try {
      const guardados = localStorage.getItem('elite_juegos_catalogo');
      const parsed = guardados ? JSON.parse(guardados) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [cargando, setCargando] = useState(() => {
    try {
      const guardados = localStorage.getItem('elite_juegos_catalogo');
      const parsed = guardados ? JSON.parse(guardados) : [];
      return !(Array.isArray(parsed) && parsed.length > 0);
    } catch {
      return true;
    }
  });
  const [errorCarga, setErrorCarga] = useState('');
  const [alertaTop, setAlertaTop] = useState(null);

  const ultimoAgregarRef = useRef(0);
  const timerAlertaRef = useRef(null);
  const COOLDOWN_MS = 1500;

  useEffect(() => {
    let cancelado = false;

    async function cargarCatalogo() {
      setCargando(true);
      setErrorCarga('');

      try {
        const res = await fetch(JUEGOS_API_URL, {
          headers: { Accept: 'application/json' },
        });

        if (!res.ok) {
          throw new Error(`Error ${res.status} al consultar el catálogo`);
        }

        const data = await res.json();
        const listaRaw = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : [];

        const normalizados = listaRaw.map(normalizarJuegoBackend);

        if (!cancelado) {
          setJuegos(normalizados);
          localStorage.setItem(
            'elite_juegos_catalogo',
            JSON.stringify(normalizados)
          );
        }
      } catch (err) {
        if (!cancelado) {
          setErrorCarga(
            'No se pudo conectar con el servidor de juegos; mostrando respaldo local.'
          );
          const guardados = localStorage.getItem('elite_juegos_catalogo');
          if (guardados) {
            try {
              setJuegos(JSON.parse(guardados));
            } catch {
              setJuegos([]);
            }
          }
        }
      } finally {
        if (!cancelado) {
          setCargando(false);
        }
      }
    }

    cargarCatalogo();

    return () => {
      cancelado = true;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (timerAlertaRef.current) clearTimeout(timerAlertaRef.current);
    };
  }, []);

  const mostrarAlertaSuperior = (tipo, mensaje, duracion = 2200) => {
    setAlertaTop({ tipo, mensaje });
    if (timerAlertaRef.current) {
      clearTimeout(timerAlertaRef.current);
    }
    timerAlertaRef.current = setTimeout(() => {
      setAlertaTop(null);
    }, duracion);
  };

  const handleAgregarJuego = (juego) => {
    const ahora = Date.now();

    if (ahora - ultimoAgregarRef.current < COOLDOWN_MS) {
      mostrarAlertaSuperior(
        'espera',
        'Espera unos segundos antes de volver a agregar juegos.',
        1800
      );
      return;
    }

    ultimoAgregarRef.current = ahora;

    const carritoActual = JSON.parse(localStorage.getItem('elite_carrito') || '[]');
    const idx = carritoActual.findIndex((item) => item.id === juego.id);
    if (idx >= 0) {
      carritoActual[idx].cantidad = (carritoActual[idx].cantidad || 1) + 1;
    } else {
      carritoActual.push({ ...juego, cantidad: 1 });
    }
    localStorage.setItem('elite_carrito', JSON.stringify(carritoActual));

    mostrarAlertaSuperior(
      'ok',
      `¡${juego.titulo} agregado al carrito!`,
      2200
    );
  };

  const juegosFiltrados = juegos.filter((j) => {
    const coincideTexto =
      j.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
      (j.categoria && j.categoria.toLowerCase().includes(busqueda.toLowerCase())) ||
      (j.estudio && j.estudio.toLowerCase().includes(busqueda.toLowerCase()));

    const coincideCategoria =
      categoriaFiltro === 'Todas' ||
      String(j.categoria).toLowerCase() === categoriaFiltro.toLowerCase();

    return coincideTexto && coincideCategoria;
  });

  return (
    <div className="client-page-root">
      {alertaTop && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(92vw, 920px)',
            zIndex: 9999,
            pointerEvents: 'none',
            padding: '12px 20px',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            fontWeight: 600,
            fontSize: '0.95rem',
            boxShadow: '0 10px 25px rgba(0, 0, 0, 0.45)',
            border:
              alertaTop.tipo === 'espera'
                ? '1px solid rgba(251, 191, 36, 0.65)'
                : '1px solid rgba(34, 197, 94, 0.6)',
            background:
              alertaTop.tipo === 'espera'
                ? 'rgba(69, 26, 3, 0.96)'
                : 'rgba(6, 46, 26, 0.96)',
            color: alertaTop.tipo === 'espera' ? '#fde68a' : '#dcfce7',
          }}
        >
          <span>{alertaTop.mensaje}</span>
          <span style={{ fontSize: '0.8rem', opacity: 0.85 }}>
            {alertaTop.tipo === 'espera' ? 'Espera unos segundos' : 'Carrito'}
          </span>
        </div>
      )}

      <aside className="client-sidebar">
        <div>
          <div className="client-brand">
            <span className="client-brand-white">ELITE</span>
            <span className="client-brand-accent">GAMES</span>
          </div>

          <div className="client-nav-label">Mi Cuenta</div>

          <div className="client-nav-list">
            <button onClick={() => navigate('/catalogo')} className="client-nav-btn is-active">
              Catálogo
            </button>
            <button onClick={() => alert('Módulo de Carrito en desarrollo')} className="client-nav-btn">
              Carrito
            </button>
            <button onClick={() => navigate('/pedidos')} className="client-nav-btn">
              Mis pedidos
            </button>
            <button onClick={() => alert('Módulo de Favoritos en desarrollo')} className="client-nav-btn">
              Favoritos
            </button>
            <button onClick={() => alert('Módulo de Perfil en desarrollo')} className="client-nav-btn">
              Perfil
            </button>
          </div>
        </div>

        <button onClick={() => navigate('/')} className="client-logout-btn">
          Cerrar sesión
        </button>
      </aside>

      <main className="client-main">
        <div className="client-topbar">
          <div>
            <div className="client-kicker">Tienda</div>
            <h1 className="client-title">Catálogo de juegos</h1>
            <p className="client-subtitle-compact">Explora y agrega tus juegos favoritos al carrito.</p>
          </div>

          <div className="client-user-badge">
            <span className="client-user-badge-avatar">C</span>
            <div className="client-user-badge-text">
              <strong className="client-user-badge-name">Carlos</strong>{' '}
              <span className="client-user-badge-meta">• USUARIO • LV. 1</span>
            </div>
          </div>
        </div>

        <div className="client-filters-row">
          <input
            type="text"
            placeholder="Buscar juegos..."
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            className="client-search-input"
          />
          <select
            value={categoriaFiltro}
            onChange={(e) => setCategoriaFiltro(e.target.value)}
            className="client-select-filter"
          >
            <option value="Todas">Todas las categorías</option>
            <option value="RPG">RPG</option>
            <option value="Acción">Acción</option>
            <option value="Carreras">Carreras</option>
          </select>
        </div>

        {errorCarga && (
          <p style={{ color: '#fbbf24', marginBottom: '12px' }}>{errorCarga}</p>
        )}

        {cargando ? (
          <p style={{ opacity: 0.8 }}>Cargando juegos desde el catálogo...</p>
        ) : juegosFiltrados.length === 0 ? (
          <p style={{ opacity: 0.8 }}>No hay juegos que coincidan con tu búsqueda.</p>
        ) : (
          <div className="client-games-grid">
            {juegosFiltrados.map((juego) => (
              <div key={juego.id} className="client-game-card">
                <div>
                  {juego.imagenUrl ? (
                    <img
                      src={juego.imagenUrl}
                      alt={juego.titulo}
                      className="client-game-thumb"
                      style={{ objectFit: 'cover', width: '100%', display: 'block' }}
                    />
                  ) : (
                    <div className="client-game-thumb" />
                  )}
                  <div className="client-game-meta">
                    {juego.categoria || 'GENERAL'}{' '}
                    {juego.estudio ? `• ${juego.estudio}` : ''}
                  </div>
                  <h3 className="client-game-title">{juego.titulo}</h3>
                </div>

                <div className="client-game-footer">
                  <span className="client-game-price">
                    {typeof juego.precio === 'number' ? cop(juego.precio) : juego.precio}
                  </span>
                  <button
                    type="button"
                    disabled={juego.stock <= 0}
                    onClick={() => handleAgregarJuego(juego)}
                    className="client-btn-add"
                  >
                    {juego.stock > 0 ? '+ Agregar' : 'Agotado'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}