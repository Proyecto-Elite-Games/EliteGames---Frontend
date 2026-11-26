import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../../assets/css/elite-dark.css';
import '../../assets/css/pages/client.css';

const cop = (v) => '$' + Number(v).toLocaleString('es-CO', { minimumFractionDigits: 3 });

export default function M_CatalogoJuegos() {
  const navigate = useNavigate();
  const [busqueda, setBusqueda] = useState('');
  const [juegos, setJuegos] = useState([]);

  useEffect(() => {
    const guardados = localStorage.getItem("elite_juegos_catalogo");
    if (guardados) {
      setJuegos(JSON.parse(guardados));
    } else {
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
    <div className="client-page-root">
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
          <select className="client-select-filter">
            <option>Todas las categorías</option>
            <option>RPG</option>
            <option>Acción</option>
            <option>Carreras</option>
          </select>
        </div>

        <div className="client-games-grid">
          {juegosFiltrados.map((juego) => (
            <div key={juego.id} className="client-game-card">
              <div>
                <div className="client-game-thumb" />
                <div className="client-game-meta">
                  {juego.categoria || juego.genero || 'GENERAL'}{' '}
                  {juego.estudio ? `• ${juego.estudio}` : ''}
                </div>
                <h3 className="client-game-title">{juego.titulo}</h3>
              </div>

              <div className="client-game-footer">
                <span className="client-game-price">
                  {typeof juego.precio === 'number' ? cop(juego.precio) : juego.precio}
                </span>
                <button
                  onClick={() => alert(`¡${juego.titulo} agregado al carrito!`)}
                  className="client-btn-add"
                >
                  + Agregar
                </button>
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
