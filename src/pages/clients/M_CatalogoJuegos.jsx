import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';

const cop = (v) => '$' + Number(v).toLocaleString('es-CO', { minimumFractionDigits: 3 });

export default function M_CatalogoJuegos() {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [juegos, setJuegos] = useState([]);

  // Cargar los juegos desde localStorage (sincronizados con el Panel Admin)
  useEffect(() => {
    const guardados = localStorage.getItem("elite_juegos_catalogo");
    if (guardados) {
      setJuegos(JSON.parse(guardados));
    } else {
      // Datos por defecto si el admin no ha creado ninguno
      const iniciales = [
        { id: 1, titulo: 'Starforge Odyssey', categoria: 'RPG', estudio: 'NOVA STUDIOS', precio: 259900, stock: 10 },
        { id: 2, titulo: 'Shadow Circuit', categoria: 'ACCIÓN', estudio: 'NOVA STUDIOS', precio: 189900, stock: 7 },
        { id: 3, titulo: 'Pixel Kart League', categoria: 'CARRERAS', estudio: 'RETRO FORGE', precio: 99900, stock: 12 },
      ];
      setJuegos(iniciales);
      localStorage.setItem("elite_juegos_catalogo", JSON.stringify(iniciales));
    }
  }, []);

  const juegosFiltrados = juegos.filter(j => 
    j.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
    (j.categoria && j.categoria.toLowerCase().includes(busqueda.toLowerCase()))
  );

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
            <button onClick={() => navigate('/catalogo')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'rgba(0,255,102,0.1)', color: '#00ff66', border: '1px solid rgba(0,255,102,0.3)', borderRadius: '8px', fontWeight: '600', cursor: 'pointer' }}>
              Catálogo
            </button>
            <button onClick={() => alert('Módulo de Carrito en desarrollo')} style={{ textAlign: 'left', padding: '10px 14px', backgroundColor: 'transparent', color: '#cbd5e1', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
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

      {/* Contenido Principal */}
      <div style={{ flex: 1, padding: '40px', overflowY: 'auto' }}>
        
        {/* Barra superior con info de usuario */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div>
            <div style={{ fontSize: '0.75rem', color: '#00ff66', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '1px', marginBottom: '4px' }}>Tienda</div>
            <h1 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '4px' }}>Catálogo de juegos</h1>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Explora y agrega tus juegos favoritos al carrito.</p>
          </div>

          <div style={{ backgroundColor: '#131826', border: '1px solid rgba(255,255,255,0.08)', padding: '8px 16px', borderRadius: '30px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '28px', height: '28px', backgroundColor: '#00ff66', color: '#0b0f19', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800', fontSize: '0.85rem' }}>C</span>
            <div style={{ fontSize: '0.82rem' }}>
              <strong style={{ color: '#fff' }}>Carlos</strong> <span style={{ color: '#94a3b8' }}>• USUARIO • LV. 1</span>
            </div>
          </div>
        </div>

        {/* Buscador y Filtros */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px' }}>
          <input 
            type="text" 
            placeholder="Buscar juegos..." 
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            style={{ flex: 1, maxWidth: '320px', padding: '10px 16px', backgroundColor: '#131826', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#fff', outline: 'none', fontSize: '0.88rem' }}
          />
          <select style={{ padding: '10px 16px', backgroundColor: '#131826', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#fff', outline: 'none', fontSize: '0.88rem' }}>
            <option>Todas las categorías</option>
            <option>RPG</option>
            <option>Acción</option>
            <option>Carreras</option>
          </select>
        </div>

        {/* Cuadrícula de Juegos */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '24px' }}>
          {juegosFiltrados.map((juego) => (
            <div key={juego.id} style={{ backgroundColor: '#131826', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)', overflow: 'hidden', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ width: '100%', height: '140px', backgroundColor: '#1a2236', borderRadius: '8px', marginBottom: '16px' }}></div>
                
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase', marginBottom: '4px' }}>
                  {juego.categoria || juego.genero || 'GENERAL'} {juego.estudio ? `• ${juego.estudio}` : ''}
                </div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#fff', marginBottom: '12px' }}>{juego.titulo}</h3>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '16px' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: '800', color: '#00ff66' }}>
                  {typeof juego.precio === 'number' ? cop(juego.precio) : juego.precio}
                </span>
                <button 
                  onClick={() => alert(`¡${juego.titulo} agregado al carrito!`)}
                  style={{ padding: '8px 16px', backgroundColor: '#00ff66', color: '#0b0f19', border: 'none', borderRadius: '8px', fontWeight: '700', fontSize: '0.85rem', cursor: 'pointer' }}
                >
                  + Agregar
                </button>
              </div>
            </div>
          ))}
        </div>

      </div>

    </div>
  );
}