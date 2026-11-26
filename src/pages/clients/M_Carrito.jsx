import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';
import '../../assets/css/pages/client.css';

const cop = (v) => '$' + v.toLocaleString('es-CO', { minimumFractionDigits: 3 });

export default function M_Carrito({ carrito = [], onEliminar, onVaciar }) {
  const navigate = useNavigate();
  const total = carrito.reduce((acc, item) => acc + item.precio, 0);

  const procesarCompra = () => {
    if (carrito.length === 0) {
      alert('Tu carrito está vacío.');
      return;
    }
    alert('¡Compra realizada con éxito! Se ha generado tu pedido.');
    onVaciar();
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

        {carrito.length === 0 ? (
          <div className="client-empty-box">
            <p className="client-empty-text">Tu carrito está vacío actualmente.</p>
            <button onClick={() => navigate('/tienda')} className="client-btn-primary">
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <div className="client-cart-list">
            {carrito.map((item, index) => (
              <div key={index} className="client-cart-item">
                <div>
                  <div className="client-cart-category">{item.categoria}</div>
                  <h3 className="client-cart-item-title">{item.titulo}</h3>
                  <div className="client-cart-item-price">{cop(item.precio)}</div>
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
