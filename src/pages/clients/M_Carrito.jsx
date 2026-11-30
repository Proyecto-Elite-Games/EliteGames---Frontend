import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';
import '../../assets/css/pages/client.css';

const STORAGE_KEY_PEDIDOS_GLOBAL = 'elitegames_pedidos_admin_v1';
const STORAGE_KEY_PEDIDOS_USUARIO = 'elitegames_pedidos_usuario_v1';
const CLAVES_NOTIFICACIONES = [
  'elitegames_notificaciones_pedidos_v1',
  'notificaciones',
  'notificaciones_usuario',
  'elitegames_notificaciones',
  'notifications',
];
const EVENTO_PEDIDOS_ACTUALIZADOS = 'elitegames:pedidos-actualizados';
const EVENTO_NOTIFICACION_USUARIO = 'elitegames:notificacion-pedido-usuario';

const PRECIOS_FALLBACK = {
  cuphead: 49900,
  'gta vi': 299900,
  minecraft: 119900,
};

const cop = (v) =>
  '$' + Number(v || 0).toLocaleString('es-CO', { minimumFractionDigits: 3 });

function parsearNumeroPrecio(val) {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') {
    return Number.isFinite(val) && val > 0 ? val : 0;
  }
  const texto = String(val).trim();
  if (!texto) return 0;
  const limpio = texto.replace(/[^0-9.,-]/g, '');
  if (!limpio) return 0;
  const sinMiles = limpio.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const num = Number(sinMiles);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

function obtenerPrecioItem(item) {
  if (!item || typeof item !== 'object') return 0;

  const camposDirectos = [
    item.precio,
    item.precio_cop,
    item.precioCOP,
    item.precioUnitario,
    item.precio_unitario,
    item.valor,
    item.valor_cop,
    item.monto,
    item.price,
    item.subtotal,
  ];

  for (const campo of camposDirectos) {
    const parsed = parsearNumeroPrecio(campo);
    if (parsed > 0) return parsed;
  }

  const subObjetos = [item.juego, item.videojuego, item.producto, item.item];
  for (const sub of subObjetos) {
    if (sub && typeof sub === 'object') {
      const parsedSub = obtenerPrecioItem(sub);
      if (parsedSub > 0) return parsedSub;
    }
  }

  const claveNombre = String(
    item.titulo ?? item.nombre ?? item.juego_nombre ?? item.name ?? ''
  )
    .trim()
    .toLowerCase();

  if (claveNombre && PRECIOS_FALLBACK[claveNombre]) {
    return PRECIOS_FALLBACK[claveNombre];
  }

  for (const [clave, precioRef] of Object.entries(PRECIOS_FALLBACK)) {
    if (claveNombre.includes(clave)) {
      return precioRef;
    }
  }

  return 0;
}

function registrarOrdenYNotificacion(items, totalCompra) {
  const idNum = Date.now();
  const codigo = `PED-${String(idNum).slice(-6)}`;
  const fecha = new Date().toISOString().slice(0, 10);
  const pedidoNuevo = {
    id: idNum,
    codigo,
    cliente: 'usuario',
    total: totalCompra,
    total_cop: totalCompra,
    monto: totalCompra,
    fecha,
    estado: 'PENDIENTE',
    items,
  };

  try {
    const globales = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_GLOBAL) || '[]');
    const listaGlob = Array.isArray(globales) ? globales : [];
    localStorage.setItem(STORAGE_KEY_PEDIDOS_GLOBAL, JSON.stringify([pedidoNuevo, ...listaGlob]));
  } catch {
    // Ignorar error de localStorage
  }

  try {
    const mapaUsuario = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_USUARIO) || '{}');
    const objMapa = mapaUsuario && typeof mapaUsuario === 'object' ? mapaUsuario : {};
    const prev = Array.isArray(objMapa.usuario) ? objMapa.usuario : [];
    objMapa.usuario = [pedidoNuevo, ...prev];
    localStorage.setItem(STORAGE_KEY_PEDIDOS_USUARIO, JSON.stringify(objMapa));
  } catch {
    // Ignorar error de localStorage
  }

  const notif = {
    id: `notif-${idNum}`,
    pedidoId: idNum,
    codigo,
    mensaje: 'Tu pedido fue enviado correctamente',
    leida: false,
    fecha: new Date().toLocaleString('es-CO'),
  };

  CLAVES_NOTIFICACIONES.forEach((clave) => {
    try {
      const actual = JSON.parse(localStorage.getItem(clave) || '[]');
      const arr = Array.isArray(actual) ? actual : [];
      localStorage.setItem(clave, JSON.stringify([notif, ...arr]));
    } catch {
      // Ignorar error de localStorage
    }
  });

  try {
    window.dispatchEvent(new CustomEvent(EVENTO_PEDIDOS_ACTUALIZADOS, { detail: pedidoNuevo }));
    window.dispatchEvent(new CustomEvent(EVENTO_NOTIFICACION_USUARIO, { detail: notif }));
    window.dispatchEvent(new CustomEvent('elitegames:notificaciones-actualizadas', { detail: notif }));
  } catch {
    // Ignorar
  }
}

export default function M_Carrito({ carrito = [], onEliminar, onVaciar }) {
  const navigate = useNavigate();

  const itemsConPrecio = useMemo(
    () =>
      (Array.isArray(carrito) ? carrito : []).map((item) => {
        const precioUnitario = obtenerPrecioItem(item);
        const cantidad = Math.max(1, Number(item?.cantidad ?? item?.qty ?? 1) || 1);
        return {
          ...item,
          cantidad,
          precioCalculado: precioUnitario * cantidad,
        };
      }),
    [carrito]
  );

  const total = useMemo(
    () => itemsConPrecio.reduce((acc, item) => acc + Number(item.precioCalculado || 0), 0),
    [itemsConPrecio]
  );

  const procesarCompra = () => {
    if (itemsConPrecio.length === 0) {
      alert('Tu carrito está vacío.');
      return;
    }
    registrarOrdenYNotificacion(itemsConPrecio, total);
    alert('¡Compra realizada con éxito! Se ha generado tu pedido.');
    if (typeof onVaciar === 'function') {
      onVaciar();
    }
    navigate('/pedidos');
  };

  return (
    <div className="client-page-root">
      <aside className="client-sidebar">
        <div>
          <div className="client-brand">
            <span className="client-brand-white">ELITE</span>
            <span className="client-brand-accent">GAMES</span>
          </div>

          <div className="client-nav-label">Mi Cuenta</div>

          <div className="client-nav-list">
            <button onClick={() => navigate('/tienda')} className="client-nav-btn">
              Catálogo
            </button>
            <button onClick={() => navigate('/carrito')} className="client-nav-btn is-active">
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
        <h1 className="client-title">Carrito de Compras</h1>
        <p className="client-subtitle">Revisa tus juegos seleccionados antes de procesar el pago.</p>

        {itemsConPrecio.length === 0 ? (
          <div className="client-empty-box">
            <p className="client-empty-text">Tu carrito está vacío actualmente.</p>
            <button onClick={() => navigate('/tienda')} className="client-btn-primary">
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <div className="client-cart-list">
            {itemsConPrecio.map((item, index) => (
              <div key={index} className="client-cart-item">
                <div>
                  <div className="client-cart-category">{item.categoria}</div>
                  <h3 className="client-cart-item-title">
                    {item.titulo} {item.cantidad > 1 ? `(x${item.cantidad})` : ''}
                  </h3>
                  <div className="client-cart-item-price">{cop(item.precioCalculado)}</div>
                </div>
                <button onClick={() => onEliminar(index)} className="client-btn-remove">
                  Eliminar
                </button>
              </div>
            ))}

            <div className="client-cart-summary">
              <div>
                <span className="client-cart-total-label">Total a pagar:</span>
                <div className="client-cart-total-value">{cop(total)}</div>
              </div>
              <button onClick={procesarCompra} className="client-btn-checkout">
                Proceder al Pago
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}