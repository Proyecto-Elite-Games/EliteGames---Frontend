import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';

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
    <div style={{ display: 'flex', minHeight: '100vh', backgroundColor: '#0b0f19', color: '#fff', fontFamily: 'Inter, sans-serif' }}>
      
      {/* Menú Lateral */}
      <div style={{ width: '260px', backgroundColor: '#131826', borderRight: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '24px' }}>
        <div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', letterSpacing: '1px', marginBottom: '32px' }}>
            <span style={{ color: '#fff' }}>ELITE</span><span style={{ color: '#00ff66' }}>GAMES</span>
          </div>
          
          <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '12px' }}>Mi Cuenta</div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <button onClick={() => navigate('/tienda')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'transparent', color: '#cbd5e1', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
              Catálogo
            </button>
            <button onClick={() => navigate('/carrito')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'rgba(0,255,102,0.1)', color: '#00ff66', border: '1px solid rgba(0,255,102,0.3)', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>
              Carrito
            </button>
            <button onClick={() => navigate('/pedidos')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'transparent', color: '#cbd5e1', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
              Mis pedidos
            </button>
            <button onClick={() => alert('Módulo de Favoritos en desarrollo')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'transparent', color: '#cbd5e1', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
              Favoritos
            </button>
            <button onClick={() => alert('Módulo de Perfil en desarrollo')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'transparent', color: '#cbd5e1', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
              Perfil
            </button>
          </div>
        </div>

        <button onClick={() => navigate('/')} style={{ padding: '10px', backgroundColor: 'transparent', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>
          Cerrar sesión
        </button>
      </div>

      {/* Contenido del Carrito */}
      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '4px' }}>Carrito de Compras</h1>
        <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '32px' }}>Revisa tus juegos seleccionados antes de procesar el pago.</p>

        {carrito.length === 0 ? (
          <div style={{ backgroundColor: '#131826', padding: '40px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'center', maxWidth: '600px' }}>
            <p style={{ color: '#94a3b8', marginBottom: '16px' }}>Tu carrito está vacío actualmente.</p>
            <button onClick={() => navigate('/tienda')} style={{ padding: '10px 20px', backgroundColor: '#00ff66', color: '#0b0f19', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer' }}>
              Explorar Catálogo
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxWidth: '800px' }}>
            {carrito.map((item, index) => (
              <div key={index} style={{ backgroundColor: '#131826', padding: '20px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: '700' }}>{item.categoria}</div>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#fff', margin: '4px 0' }}>{item.titulo}</h3>
                  <div style={{ color: '#00ff66', fontWeight: '800' }}>{cop(item.precio)}</div>
                </div>
                <button onClick={() => onEliminar(index)} style={{ padding: '8px 14px', backgroundColor: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}>
                  Eliminar
                </button>
              </div>
            ))}

            <div style={{ backgroundColor: '#131826', padding: '24px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
              <div>
                <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Total a pagar:</span>
                <div style={{ fontSize: '1.6rem', fontWeight: '900', color: '#00ff66' }}>{cop(total)}</div>
              </div>
              <button onClick={procesarCompra} style={{ padding: '12px 28px', backgroundColor: '#00ff66', color: '#0b0f19', border: 'none', borderRadius: '8px', fontWeight: '800', cursor: 'pointer', fontSize: '1rem' }}>
                Proceder al Pago
              </button>
            </div>
          </div>
        )}
      </div>

    </div>
  );
}