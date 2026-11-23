import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import '../../assets/css/elite-dark.css';

export default function OlvidoContra() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);

  const manejarRecuperacion = (e) => {
    e.preventDefault();
    if (email) {
      setEnviado(true);
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', backgroundColor: '#0b0f19', fontFamily: 'Inter, sans-serif', width: '100%' }}>
      <div style={{ width: '100%', maxWidth: '480px', backgroundColor: '#131826', padding: '40px', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
        
        <div style={{ fontSize: '1.4rem', fontWeight: '900', letterSpacing: '1px', marginBottom: '8px', textAlign: 'center' }}>
          <span style={{ color: '#fff' }}>ELITE</span><span style={{ color: '#00ff66' }}>GAMES</span>
        </div>
        <h2 style={{ color: '#fff', fontSize: '1.2rem', fontWeight: '700', textAlign: 'center', marginBottom: '4px' }}>Recuperar contraseña</h2>
        <p style={{ color: '#94a3b8', fontSize: '0.82rem', textAlign: 'center', marginBottom: '24px' }}>Te enviaremos las instrucciones a tu correo</p>

        {!enviado ? (
          <form onSubmit={manejarRecuperacion} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', color: '#cbd5e1', fontSize: '0.78rem', marginBottom: '6px' }}>Correo electrónico registrado</label>
              <input 
                type="email" 
                required 
                placeholder="correo@ejemplo.com"
                value={email} 
                onChange={(e) => setEmail(e.target.value)} 
                style={{ width: '100%', padding: '10px 14px', backgroundColor: '#1a2236', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#fff', outline: 'none', fontSize: '0.9rem' }}
              />
            </div>
            <button type="submit" style={{ width: '100%', padding: '12px', background: 'linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', cursor: 'pointer', marginTop: '6px', fontSize: '0.9rem' }}>
              Enviar instrucciones
            </button>
          </form>
        ) : (
          <div style={{ textAlign: 'center', color: '#00ff66', fontSize: '0.9rem', padding: '12px', background: 'rgba(0,255,102,0.1)', borderRadius: '8px' }}>
            Hemos enviado un enlace de recuperación a <strong>{email}</strong>. Revisa tu bandeja de entrada.
          </div>
        )}

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '0.82rem', color: '#94a3b8' }}>
          <Link to="/login" style={{ color: '#00ff66', textDecoration: 'none', fontWeight: '600' }}>Volver al inicio de sesión</Link>
        </div>

      </div>
    </div>
  );
}