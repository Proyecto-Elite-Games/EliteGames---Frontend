import React from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';

export default function M_SeguimientoPedidos() {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#0b0f19', color: '#fff', fontFamily: 'Inter, sans-serif', padding: '36px 48px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: '20px' }}>
        <div style={{ fontSize: '1.6rem', fontWeight: '900', letterSpacing: '1px' }}>
          <span style={{ color: '#fff' }}>ELITE</span><span style={{ color: '#00ff66' }}>GAMES</span>
        </div>
        <button 
          onClick={() => navigate('/tienda')} 
          style={{ padding: '8px 16px', backgroundColor: '#1a2236', color: '#fff', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', cursor: 'pointer', fontSize: '0.85rem' }}
        >
          Volver al Dashboard
        </button>
      </div>

      <h1 style={{ fontSize: '1.6rem', fontWeight: '800', marginBottom: '8px' }}>Seguimiento de Pedidos</h1>
      <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '24px' }}>Monitorea el estado de tus entregas en tiempo real.</p>

      <div style={{ backgroundColor: '#131826', padding: '32px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', textAlign: 'center' }}>
        <p style={{ color: '#cbd5e1' }}>No hay pedidos activos en este momento.</p>
      </div>
    </div>
  );
}