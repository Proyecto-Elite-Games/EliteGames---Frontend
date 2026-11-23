import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import '../../assets/css/elite-dark.css';

const JUEGOS_EJEMPLO = [
  { id: 1, titulo: 'Starforge Odyssey', categoria: 'RPG', estudio: 'NOVA STUDIOS', precio: 259900 },
  { id: 2, titulo: 'Shadow Circuit', categoria: 'ACCION', estudio: 'CYBER FORGE', precio: 189900 },
  { id: 3, titulo: 'Pixel Kart League', categoria: 'CARRERAS', estudio: 'RETRO PIXEL', precio: 99900 },
  { id: 4, titulo: 'Apex Legends Warfare', categoria: 'ACCION', estudio: 'TITAN GAMES', precio: 219900 },
  { id: 5, titulo: 'Chronos Rift', categoria: 'RPG', estudio: 'CHRONO LABS', precio: 289900 },
  { id: 6, titulo: 'Global Soccer Manager', categoria: 'DEPORTES', estudio: 'BALL STUDIOS', precio: 149900 },
  { id: 7, titulo: 'Neon Tactics', categoria: 'ESTRATEGIA', estudio: 'GRID GAMES', precio: 129900 },
  { id: 8, titulo: 'Void Survival', categoria: 'INDIE', estudio: 'LONE DEV', precio: 79900 },
];

const cop = (v) => '$' + v.toLocaleString('es-CO', { minimumFractionDigits: 3 });

const obtenerSesionUsuario = () => {
  try {
    return JSON.parse(localStorage.getItem('usuario_elite') || 'null');
  } catch {
    return null;
  }
};

export default function M_index() {
  const navigate = useNavigate();
  const sesionActual = obtenerSesionUsuario();
  const estaLogueado = Boolean(sesionActual || localStorage.getItem('token'));

  const [vistaActual, setVistaActual] = useState('catalogo');
  const [carrito, setCarrito] = useState([]);
  const [pedidos, setPedidos] = useState([]);
  const [favoritos, setFavoritos] = useState([]);
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todas');

  const [pqrsLista, setPqrsLista] = useState([]);
  const [tipoPqrs, setTipoPqrs] = useState('Peticion');
  const [asuntoPqrs, setAsuntoPqrs] = useState('');
  const [mensajePqrs, setMensajePqrs] = useState('');

  const [menuArriba, setMenuArriba] = useState(false);

  const [perfil, setPerfil] = useState({
    nombre: sesionActual?.usuario || 'Invitado',
    email: sesionActual ? 'usuario@elitegames.com' : 'Sin sesión iniciada',
    rol: sesionActual?.rol ? String(sesionActual.rol).toUpperCase() : 'INVITADO',
    miembroDesde: 'Noviembre 2026',
  });

  const [editando, setEditando] = useState(false);
  const [nombreTemp, setNombreTemp] = useState(perfil.nombre);

  const solicitarSesionConOpciones = (motivo = 'agregar o comprar juegos') => {
    Swal.fire({
      icon: 'info',
      title: 'Inicia sesión para continuar',
      text: `Debes iniciar sesión primero para ${motivo}. Si no tienes cuenta, puedes crear una ahora.`,
      background: '#131826',
      color: '#ffffff',
      showCancelButton: true,
      showCloseButton: true,
      confirmButtonColor: '#7c3aed',
      cancelButtonColor: '#00ff66',
      confirmButtonText: 'Iniciar sesión',
      cancelButtonText: '<span style="color:#070a12;font-weight:800;">Registrarse</span>',
    }).then((result) => {
      if (result.isConfirmed) {
        navigate('/login');
      } else if (result.dismiss === Swal.DismissReason.cancel) {
        navigate('/registro');
      }
    });
  };

  const obtenerNivel = (numPedidos) => {
    if (numPedidos >= 5) return 'LV. 5 (Elite Master)';
    if (numPedidos >= 3) return 'LV. 3 (Veterano)';
    if (numPedidos >= 1) return 'LV. 2 (Aventurero)';
    return 'LV. 1 (Novato)';
  };

  const nivelActual = obtenerNivel(pedidos.length);

  const guardarPerfil = (e) => {
    e.preventDefault();
    if (!estaLogueado) {
      solicitarSesionConOpciones('editar tu perfil');
      return;
    }
    setPerfil({ ...perfil, nombre: nombreTemp });
    setEditando(false);
    Swal.fire({
      icon: 'success',
      title: 'Perfil actualizado',
      text: 'Perfil actualizado con éxito.',
      background: '#131826',
      color: '#ffffff',
      confirmButtonColor: '#00ff66',
    });
  };

  const enviarPqrs = (e) => {
    e.preventDefault();
    if (!estaLogueado) {
      solicitarSesionConOpciones('enviar una solicitud PQRS');
      return;
    }
    if (!asuntoPqrs.trim() || !mensajePqrs.trim()) {
      Swal.fire({
        icon: 'warning',
        title: 'Campos incompletos',
        text: 'Por favor completa todos los campos del PQRS.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#7c3aed',
      });
      return;
    }

    const nuevaPqrs = {
      id: 'PQRS-' + Math.floor(100000 + Math.random() * 900000),
      tipo: tipoPqrs,
      asunto: asuntoPqrs,
      mensaje: mensajePqrs,
      fecha: new Date().toLocaleDateString(),
      estado: 'EnRevision',
    };

    setPqrsLista([nuevaPqrs, ...pqrsLista]);
    setAsuntoPqrs('');
    setMensajePqrs('');
    Swal.fire({
      icon: 'success',
      title: 'Solicitud enviada',
      text: 'Tu solicitud PQRS ha sido enviada con éxito.',
      background: '#131826',
      color: '#ffffff',
      confirmButtonColor: '#00ff66',
    });
  };

  const agregarAlCarrito = (juego) => {
    if (!estaLogueado) {
      solicitarSesionConOpciones(`agregar "${juego.titulo}" al carrito o comprarlo`);
      return;
    }

    setCarrito([...carrito, juego]);
    Swal.fire({
      icon: 'success',
      title: 'Agregado al carrito',
      text: `${juego.titulo} agregado al carrito.`,
      background: '#131826',
      color: '#ffffff',
      confirmButtonColor: '#00ff66',
      timer: 1400,
      showConfirmButton: false,
    });
  };

  const eliminarDelCarrito = (index) => {
    const nuevo = carrito.filter((_, i) => i !== index);
    setCarrito(nuevo);
  };

  const toggleFavorito = (juego) => {
    if (!estaLogueado) {
      solicitarSesionConOpciones('guardar juegos en favoritos');
      return;
    }
    const existe = favoritos.some((f) => f.id === juego.id);
    if (existe) {
      setFavoritos(favoritos.filter((f) => f.id !== juego.id));
    } else {
      setFavoritos([...favoritos, juego]);
    }
  };

  const totalCarrito = carrito.reduce((acc, item) => acc + item.precio, 0);

  const procesarPago = () => {
    if (!estaLogueado) {
      solicitarSesionConOpciones('realizar esta compra');
      return;
    }
    if (carrito.length === 0) return;

    const nuevoPedido = {
      id: 'PED-' + Math.floor(100000 + Math.random() * 900000),
      fecha: new Date().toLocaleDateString(),
      items: [...carrito],
      total: totalCarrito,
      estado: 'Completado (Clave Digital Generada)',
    };

    const nuevosPedidos = [nuevoPedido, ...pedidos];
    setPedidos(nuevosPedidos);
    setCarrito([]);
    const nuevoLv = obtenerNivel(nuevosPedidos.length);
    Swal.fire({
      icon: 'success',
      title: 'Compra realizada',
      text: `Compra realizada con éxito. Has subido a ${nuevoLv}.`,
      background: '#131826',
      color: '#ffffff',
      confirmButtonColor: '#00ff66',
    });
    setVistaActual('pedidos');
  };

  const cerrarSesionYSale = () => {
    localStorage.removeItem('usuario_elite');
    localStorage.removeItem('token');
    navigate('/login');
  };

  const juegosFiltrados = JUEGOS_EJEMPLO.filter((j) => {
    const coincideTexto =
      j.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||
      j.categoria.toLowerCase().includes(busqueda.toLowerCase()) ||
      j.estudio.toLowerCase().includes(busqueda.toLowerCase());

    const coincideCategoria =
      categoriaSeleccionada === 'Todas' ||
      j.categoria.toUpperCase() === categoriaSeleccionada.toUpperCase();

    return coincideTexto && coincideCategoria;
  });

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: menuArriba ? 'column' : 'row',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: '#0b0f19',
        color: '#fff',
        fontFamily: 'Inter, sans-serif',
      }}
    >
      <style>{`
        @keyframes gradientGlow {
          0% { filter: hue-rotate(0deg); }
          50% { filter: hue-rotate(90deg); }
          100% { filter: hue-rotate(0deg); }
        }
        .elite-glow-title {
          background: linear-gradient(135deg, #00ff66, #00bfff, #00ff66);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: gradientGlow 6s infinite;
        }
        .hover-scale {
          transition: transform 0.25s ease, box-shadow 0.25s ease, background-color 0.25s ease;
        }
        .hover-scale:hover {
          transform: translateY(-4px) scale(1.02);
          box-shadow: 0 10px 25px rgba(0,255,102,0.25);
        }
        .btn-hover:hover {
          transform: scale(1.05);
          transition: transform 0.2s ease;
        }
      `}</style>

      {/* MENÚ DE NAVEGACIÓN FIJO */}
      <div
        style={{
          width: menuArriba ? '100%' : '260px',
          height: menuArriba ? 'auto' : '100vh',
          backgroundColor: '#131826',
          borderRight: menuArriba ? 'none' : '1px solid rgba(255,255,255,0.08)',
          borderBottom: menuArriba ? '1px solid rgba(255,255,255,0.08)' : 'none',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '24px',
          boxSizing: 'border-box',
          flexShrink: 0,
        }}
      >
        <div>
          <div
            onClick={() => setVistaActual('catalogo')}
            className="btn-hover"
            title="Ir al inicio de la tienda"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              marginBottom: menuArriba ? '0' : '24px',
              cursor: 'pointer',
            }}
          >
            <img
              src="/elite-games-32.svg"
              alt="Elite Games"
              width="38"
              height="38"
              style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}
            />
            <span style={{ fontSize: '1.25rem', fontWeight: '900', letterSpacing: '1px' }}>
              <span style={{ color: '#fff' }}>ELITE</span>
              <span className="elite-glow-title">GAMES</span>
            </span>
          </div>

          <div style={{ display: menuArriba ? 'none' : 'block' }}>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#94a3b8',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '12px',
              }}
            >
              Mi Cuenta
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => setVistaActual('catalogo')}
                className="btn-hover"
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  backgroundColor: vistaActual === 'catalogo' ? 'rgba(0,255,102,0.1)' : 'transparent',
                  color: vistaActual === 'catalogo' ? '#00ff66' : '#cbd5e1',
                  border: vistaActual === 'catalogo' ? '1px solid rgba(0,255,102,0.3)' : 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Catalogo
              </button>

              <button
                onClick={() => setVistaActual('carrito')}
                className="btn-hover"
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  backgroundColor: vistaActual === 'carrito' ? 'rgba(0,255,102,0.1)' : 'transparent',
                  color: vistaActual === 'carrito' ? '#00ff66' : '#cbd5e1',
                  border: vistaActual === 'carrito' ? '1px solid rgba(0,255,102,0.3)' : 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Carrito {carrito.length > 0 && `(${carrito.length})`}
              </button>

              <button
                onClick={() => setVistaActual('pedidos')}
                className="btn-hover"
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  backgroundColor: vistaActual === 'pedidos' ? 'rgba(0,255,102,0.1)' : 'transparent',
                  color: vistaActual === 'pedidos' ? '#00ff66' : '#cbd5e1',
                  border: vistaActual === 'pedidos' ? '1px solid rgba(0,255,102,0.3)' : 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Mis pedidos {pedidos.length > 0 && `(${pedidos.length})`}
              </button>

              <button
                onClick={() => setVistaActual('favoritos')}
                className="btn-hover"
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  backgroundColor: vistaActual === 'favoritos' ? 'rgba(0,255,102,0.1)' : 'transparent',
                  color: vistaActual === 'favoritos' ? '#00ff66' : '#cbd5e1',
                  border: vistaActual === 'favoritos' ? '1px solid rgba(0,255,102,0.3)' : 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Favoritos {favoritos.length > 0 && `(${favoritos.length})`}
              </button>

              <button
                onClick={() => setVistaActual('pqrs')}
                className="btn-hover"
                style={{
                  textAlign: 'left',
                  padding: '10px 14px',
                  backgroundColor: vistaActual === 'pqrs' ? 'rgba(0,255,102,0.1)' : 'transparent',
                  color: vistaActual === 'pqrs' ? '#00ff66' : '#cbd5e1',
                  border: vistaActual === 'pqrs' ? '1px solid rgba(0,255,102,0.3)' : 'none',
                  borderRadius: '8px',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                PQRS {pqrsLista.length > 0 && `(${pqrsLista.length})`}
              </button>
            </div>
          </div>
        </div>

        {/* BOTONES INFERIORES FIJOS EN EL MENÚ */}
        <div
          style={{
            display: 'flex',
            gap: '12px',
            alignItems: 'center',
            paddingTop: '16px',
            borderTop: '1px solid rgba(255,255,255,0.06)',
            width: '100%',
            justifyContent: 'space-between',
          }}
        >
          <button
            onClick={() => setMenuArriba(!menuArriba)}
            className="btn-hover"
            style={{
              padding: '6px 10px',
              backgroundColor: 'transparent',
              color: '#94a3b8',
              border: '1px solid rgba(255,255,255,0.1)',
              borderRadius: '6px',
              fontWeight: '500',
              cursor: 'pointer',
              fontSize: '0.75rem',
              whiteSpace: 'nowrap',
            }}
            title="Alternar diseño de pantalla"
          >
            {menuArriba ? 'Vista Lateral' : 'Expandir Ancho'}
          </button>

          <button
            onClick={cerrarSesionYSale}
            className="btn-hover"
            style={{
              padding: '6px 10px',
              backgroundColor: 'transparent',
              color: estaLogueado ? '#ef4444' : '#00ff66',
              border: estaLogueado
                ? '1px solid rgba(239,68,68,0.2)'
                : '1px solid rgba(0,255,102,0.3)',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
              fontSize: '0.75rem',
              whiteSpace: 'nowrap',
            }}
            title={estaLogueado ? 'Cerrar sesión' : 'Ir a iniciar sesión'}
          >
            {estaLogueado ? 'Salir' : 'Iniciar sesión'}
          </button>
        </div>
      </div>

      {/* CONTENIDO PRINCIPAL CON SCROLL INDEPENDIENTE */}
      <div
        style={{
          flex: 1,
          height: '100vh',
          padding: '40px',
          boxSizing: 'border-box',
          overflowY: 'auto',
          maxWidth: menuArriba ? '100%' : 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '32px',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.75rem',
                color: '#00ff66',
                fontWeight: '700',
                textTransform: 'uppercase',
                letterSpacing: '1px',
                marginBottom: '4px',
              }}
            >
              Tienda Oficial
            </div>
            <h1 className="elite-glow-title" style={{ fontSize: '2rem', fontWeight: '900', marginBottom: '4px' }}>
              {vistaActual === 'catalogo' && 'Catalogo de Juegos'}
              {vistaActual === 'carrito' && 'Carrito de Compras'}
              {vistaActual === 'pedidos' && 'Mis Pedidos'}
              {vistaActual === 'favoritos' && 'Juegos Favoritos'}
              {vistaActual === 'pqrs' && 'Modulo PQRS'}
              {vistaActual === 'perfil' && 'Perfil de Usuario'}
            </h1>
            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
              {vistaActual === 'catalogo' && 'Explora, busca y añade tus videojuegos favoritos.'}
              {vistaActual === 'carrito' && 'Revisa y procesa el pago de tus productos seleccionados.'}
              {vistaActual === 'pedidos' && 'Consulta el estado de tus compras y claves digitales.'}
              {vistaActual === 'favoritos' && 'Tus títulos guardados con acceso rápido.'}
              {vistaActual === 'pqrs' && 'Envíanos tus peticiones, quejas, reclamos o sugerencias.'}
              {vistaActual === 'perfil' && 'Gestiona tu información personal y nivel de cuenta.'}
            </p>
          </div>

          <div
            onClick={() => (estaLogueado ? setVistaActual('perfil') : navigate('/login'))}
            className="btn-hover"
            style={{
              backgroundColor: '#131826',
              border:
                vistaActual === 'perfil'
                  ? '1px solid #00ff66'
                  : '1px solid rgba(0,255,102,0.3)',
              padding: '8px 18px',
              borderRadius: '30px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              cursor: 'pointer',
              boxShadow: '0 0 15px rgba(0,255,102,0.1)',
            }}
            title={estaLogueado ? 'Ver perfil de usuario' : 'Iniciar sesión'}
          >
            <span
              style={{
                width: '32px',
                height: '32px',
                backgroundColor: '#00ff66',
                color: '#0b0f19',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '900',
                fontSize: '0.95rem',
              }}
            >
              {perfil.nombre.charAt(0)}
            </span>
            <div style={{ fontSize: '0.85rem' }}>
              <strong style={{ color: '#fff' }}>{perfil.nombre}</strong>{' '}
              <span style={{ color: '#00ff66', fontWeight: '700' }}>
                • {estaLogueado ? nivelActual : 'Invitado'}
              </span>
            </div>
          </div>
        </div>

        {/* VISTA 1: CATÁLOGO */}
        {vistaActual === 'catalogo' && (
          <>
            <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', flex: 1, minWidth: '280px', maxWidth: '400px' }}>
                <input
                  type="text"
                  placeholder="Buscar juegos por título o categoría..."
                  value={busqueda}
                  onChange={(e) => setBusqueda(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 40px 12px 18px',
                    backgroundColor: '#131826',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '10px',
                    color: '#fff',
                    outline: 'none',
                    fontSize: '0.9rem',
                    boxSizing: 'border-box',
                  }}
                />
                {busqueda && (
                  <button
                    onClick={() => setBusqueda('')}
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'transparent',
                      border: 'none',
                      color: '#94a3b8',
                      cursor: 'pointer',
                      fontSize: '1rem',
                      fontWeight: '700',
                      padding: '4px 8px',
                    }}
                    title="Limpiar búsqueda"
                  >
                    ✕
                  </button>
                )}
              </div>

              <select
                value={categoriaSeleccionada}
                onChange={(e) => setCategoriaSeleccionada(e.target.value)}
                style={{
                  padding: '12px 18px',
                  backgroundColor: '#131826',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: '10px',
                  color: '#fff',
                  outline: 'none',
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                }}
              >
                <option value="Todas">Todas las categorías</option>
                <option value="RPG">RPG</option>
                <option value="ACCION">Accion</option>
                <option value="CARRERAS">Carreras</option>
                <option value="DEPORTES">Deportes</option>
                <option value="ESTRATEGIA">Estrategia</option>
                <option value="INDIE">Indie</option>
              </select>
            </div>

            {juegosFiltrados.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#131826',
                  padding: '50px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.08)',
                  textAlign: 'center',
                }}
              >
                <p style={{ color: '#94a3b8', fontSize: '1.1rem' }}>
                  No se encontraron juegos que coincidan con tu búsqueda.
                </p>
              </div>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))',
                  gap: '24px',
                  paddingBottom: '40px',
                }}
              >
                {juegosFiltrados.map((juego) => {
                  const esFavorito = favoritos.some((f) => f.id === juego.id);
                  return (
                    <div
                      key={juego.id}
                      className="hover-scale"
                      style={{
                        backgroundColor: '#131826',
                        borderRadius: '14px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        overflow: 'hidden',
                        padding: '24px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative',
                        boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                      }}
                    >
                      <button
                        onClick={() => toggleFavorito(juego)}
                        className="btn-hover"
                        style={{
                          position: 'absolute',
                          top: '20px',
                          right: '20px',
                          background: 'rgba(19, 24, 38, 0.9)',
                          border: '1px solid rgba(255,255,255,0.15)',
                          borderRadius: '50%',
                          width: '40px',
                          height: '40px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          cursor: 'pointer',
                        }}
                        title="Marcar como favorito"
                      >
                        <svg
                          width="20"
                          height="20"
                          viewBox="0 0 24 24"
                          fill={esFavorito ? '#00ff66' : 'none'}
                          stroke={esFavorito ? '#00ff66' : '#94a3b8'}
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                      </button>

                      <div>
                        <div
                          style={{
                            width: '100%',
                            height: '150px',
                            background: 'linear-gradient(135deg, #1a2236, #0b0f19)',
                            borderRadius: '10px',
                            marginBottom: '16px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: '#94a3b8',
                            fontSize: '0.8rem',
                            fontWeight: '700',
                          }}
                        >
                          VISTA PREVIA
                        </div>
                        <div
                          style={{
                            fontSize: '0.75rem',
                            color: '#00ff66',
                            fontWeight: '700',
                            textTransform: 'uppercase',
                            marginBottom: '6px',
                            letterSpacing: '0.5px',
                          }}
                        >
                          {juego.categoria} • {juego.estudio}
                        </div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#fff', marginBottom: '16px' }}>
                          {juego.titulo}
                        </h3>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginTop: '16px',
                          paddingTop: '16px',
                          borderTop: '1px solid rgba(255,255,255,0.06)',
                        }}
                      >
                        <span style={{ fontSize: '1.2rem', fontWeight: '900', color: '#00ff66' }}>
                          {cop(juego.precio)}
                        </span>
                        <button
                          onClick={() => agregarAlCarrito(juego)}
                          className="btn-hover"
                          style={{
                            padding: '10px 20px',
                            backgroundColor: '#00ff66',
                            color: '#0b0f19',
                            border: 'none',
                            borderRadius: '8px',
                            fontWeight: '800',
                            fontSize: '0.85rem',
                            cursor: 'pointer',
                            boxShadow: '0 4px 12px rgba(0,255,102,0.3)',
                          }}
                        >
                          + Agregar
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* VISTA 2: CARRITO */}
        {vistaActual === 'carrito' && (
          <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '40px' }}>
            {carrito.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#131826',
                  padding: '50px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.08)',
                  textAlign: 'center',
                }}
              >
                <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>
                  Tu carrito está vacío actualmente.
                </p>
                <button
                  onClick={() => setVistaActual('catalogo')}
                  className="btn-hover"
                  style={{
                    padding: '12px 24px',
                    backgroundColor: '#00ff66',
                    color: '#0b0f19',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  Ir al Catalogo
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                {carrito.map((item, index) => (
                  <div
                    key={index}
                    className="hover-scale"
                    style={{
                      backgroundColor: '#131826',
                      padding: '20px 24px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.08)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.75rem', color: '#00ff66', fontWeight: '700' }}>
                        {item.categoria}
                      </div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#fff', margin: '4px 0' }}>
                        {item.titulo}
                      </h3>
                      <div style={{ color: '#fff', fontWeight: '800' }}>{cop(item.precio)}</div>
                    </div>
                    <button
                      onClick={() => eliminarDelCarrito(index)}
                      className="btn-hover"
                      style={{
                        padding: '8px 16px',
                        backgroundColor: 'rgba(239,68,68,0.1)',
                        color: '#ef4444',
                        border: '1px solid rgba(239,68,68,0.3)',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontWeight: '700',
                      }}
                    >
                      Eliminar
                    </button>
                  </div>
                ))}

                <div
                  style={{
                    backgroundColor: '#131826',
                    padding: '28px',
                    borderRadius: '14px',
                    border: '1px solid rgba(0,255,102,0.3)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginTop: '20px',
                    boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
                  }}
                >
                  <div>
                    <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Total a pagar:</span>
                    <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#00ff66' }}>
                      {cop(totalCarrito)}
                    </div>
                  </div>
                  <button
                    onClick={procesarPago}
                    className="btn-hover"
                    style={{
                      padding: '14px 32px',
                      backgroundColor: '#00ff66',
                      color: '#0b0f19',
                      border: 'none',
                      borderRadius: '10px',
                      fontWeight: '900',
                      cursor: 'pointer',
                      fontSize: '1.05rem',
                      boxShadow: '0 4px 20px rgba(0,255,102,0.4)',
                    }}
                  >
                    Proceder al Pago
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* VISTA 3: MIS PEDIDOS */}
        {vistaActual === 'pedidos' && (
          <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '40px' }}>
            {pedidos.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#131826',
                  padding: '50px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.08)',
                  textAlign: 'center',
                }}
              >
                <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>
                  No tienes ningún pedido registrado todavía.
                </p>
                <button
                  onClick={() => setVistaActual('catalogo')}
                  className="btn-hover"
                  style={{
                    padding: '12px 24px',
                    backgroundColor: '#00ff66',
                    color: '#0b0f19',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  Ir a Comprar Juegos
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {pedidos.map((pedido) => (
                  <div
                    key={pedido.id}
                    className="hover-scale"
                    style={{
                      backgroundColor: '#131826',
                      padding: '28px',
                      borderRadius: '14px',
                      border: '1px solid rgba(255,255,255,0.08)',
                      boxShadow: '0 8px 24px rgba(0,0,0,0.3)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: '16px',
                        borderBottom: '1px solid rgba(255,255,255,0.06)',
                        paddingBottom: '14px',
                      }}
                    >
                      <div>
                        <strong style={{ color: '#00ff66', fontSize: '1.1rem' }}>{pedido.id}</strong>
                        <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>Fecha: {pedido.fecha}</div>
                      </div>
                      <span
                        style={{
                          backgroundColor: 'rgba(0,255,102,0.12)',
                          color: '#00ff66',
                          padding: '6px 14px',
                          borderRadius: '20px',
                          fontSize: '0.8rem',
                          fontWeight: '700',
                        }}
                      >
                        {pedido.estado}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
                      {pedido.items.map((item, idx) => (
                        <div
                          key={idx}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            color: '#e2e8f0',
                            fontSize: '0.95rem',
                          }}
                        >
                          <span>
                            {item.titulo} ({item.categoria})
                          </span>
                          <strong>{cop(item.precio)}</strong>
                        </div>
                      ))}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        paddingTop: '12px',
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <span style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Total pagado:</span>
                      <strong style={{ color: '#00ff66', fontSize: '1.25rem' }}>{cop(pedido.total)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VISTA 4: FAVORITOS */}
        {vistaActual === 'favoritos' && (
          <div style={{ paddingBottom: '40px' }}>
            {favoritos.length === 0 ? (
              <div
                style={{
                  backgroundColor: '#131826',
                  padding: '50px',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.08)',
                  textAlign: 'center',
                  maxWidth: '800px',
                  margin: '0 auto',
                }}
              >
                <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>
                  Aún no tienes juegos marcados como favoritos.
                </p>
                <button
                  onClick={() => setVistaActual('catalogo')}
                  className="btn-hover"
                  style={{
                    padding: '12px 24px',
                    backgroundColor: '#00ff66',
                    color: '#0b0f19',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  Explorar Catálogo
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
                {favoritos.map((juego) => (
                  <div
                    key={juego.id}
                    className="hover-scale"
                    style={{
                      backgroundColor: '#131826',
                      borderRadius: '14px',
                      border: '1px solid rgba(255,255,255,0.08)',
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontSize: '0.75rem',
                          color: '#00ff66',
                          fontWeight: '700',
                          textTransform: 'uppercase',
                          marginBottom: '6px',
                        }}
                      >
                        {juego.categoria} • {juego.estudio}
                      </div>
                      <h3 style={{ fontSize: '1.2rem', fontWeight: '800', color: '#fff', marginBottom: '12px' }}>
                        {juego.titulo}
                      </h3>
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginTop: '12px',
                        paddingTop: '12px',
                        borderTop: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <span style={{ fontSize: '1.15rem', fontWeight: '900', color: '#00ff66' }}>
                        {cop(juego.precio)}
                      </span>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => toggleFavorito(juego)}
                          className="btn-hover"
                          style={{
                            padding: '8px 12px',
                            backgroundColor: 'rgba(239,68,68,0.1)',
                            color: '#ef4444',
                            border: '1px solid rgba(239,68,68,0.3)',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: '700',
                          }}
                        >
                          Quitar
                        </button>
                        <button
                          onClick={() => agregarAlCarrito(juego)}
                          className="btn-hover"
                          style={{
                            padding: '8px 14px',
                            backgroundColor: '#00ff66',
                            color: '#0b0f19',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: '800',
                          }}
                        >
                          + Agregar
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VISTA 5: PQRS */}
        {vistaActual === 'pqrs' && (
          <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '40px', display: 'flex', flexDirection: 'column', gap: '28px' }}>
            <form
              onSubmit={enviarPqrs}
              style={{
                backgroundColor: '#131826',
                padding: '28px',
                borderRadius: '14px',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}
            >
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: '600' }}>
                  Tipo de solicitud
                </label>
                <select
                  value={tipoPqrs}
                  onChange={(e) => setTipoPqrs(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: '#0b0f19',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                >
                  <option value="Peticion">Petición</option>
                  <option value="Queja">Queja</option>
                  <option value="Reclamo">Reclamo</option>
                  <option value="Sugerencia">Sugerencia</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: '600' }}>
                  Asunto
                </label>
                <input
                  type="text"
                  placeholder="Ej. Problema con clave digital o consulta de pedido"
                  value={asuntoPqrs}
                  onChange={(e) => setAsuntoPqrs(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: '#0b0f19',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#fff',
                    boxSizing: 'border-box',
                  }}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.85rem', color: '#cbd5e1', marginBottom: '6px', fontWeight: '600' }}>
                  Mensaje
                </label>
                <textarea
                  rows="4"
                  placeholder="Describe tu solicitud con detalle..."
                  value={mensajePqrs}
                  onChange={(e) => setMensajePqrs(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    backgroundColor: '#0b0f19',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#fff',
                    boxSizing: 'border-box',
                    resize: 'vertical',
                  }}
                />
              </div>
              <button
                type="submit"
                className="btn-hover"
                style={{
                  alignSelf: 'flex-start',
                  padding: '12px 24px',
                  backgroundColor: '#00ff66',
                  color: '#0b0f19',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                Enviar PQRS
              </button>
            </form>

            {pqrsLista.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {pqrsLista.map((item) => (
                  <div
                    key={item.id}
                    style={{
                      backgroundColor: '#131826',
                      padding: '20px',
                      borderRadius: '12px',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <strong style={{ color: '#00ff66' }}>{item.id} • {item.tipo}</strong>
                      <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>{item.fecha}</span>
                    </div>
                    <div style={{ fontWeight: '700', marginBottom: '6px' }}>{item.asunto}</div>
                    <p style={{ color: '#cbd5e1', margin: 0, fontSize: '0.9rem' }}>{item.mensaje}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* VISTA 6: PERFIL */}
        {vistaActual === 'perfil' && estaLogueado && (
          <div
            style={{
              maxWidth: '700px',
              margin: '0 auto',
              backgroundColor: '#131826',
              padding: '32px',
              borderRadius: '14px',
              border: '1px solid rgba(255,255,255,0.08)',
            }}
          >
            <div style={{ marginBottom: '20px' }}>
              <div style={{ fontSize: '1.3rem', fontWeight: '800' }}>{perfil.nombre}</div>
              <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>
                {perfil.email} • Rol: {perfil.rol} • {nivelActual}
              </div>
              <div style={{ color: '#94a3b8', fontSize: '0.82rem', marginTop: '4px' }}>
                Miembro desde: {perfil.miembroDesde}
              </div>
            </div>

            {!editando ? (
              <button
                type="button"
                onClick={() => {
                  setNombreTemp(perfil.nombre);
                  setEditando(true);
                }}
                className="btn-hover"
                style={{
                  padding: '10px 20px',
                  backgroundColor: '#00ff66',
                  color: '#0b0f19',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '800',
                  cursor: 'pointer',
                }}
              >
                Editar nombre
              </button>
            ) : (
              <form onSubmit={guardarPerfil} style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  value={nombreTemp}
                  onChange={(e) => setNombreTemp(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: '220px',
                    padding: '10px 14px',
                    backgroundColor: '#0b0f19',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#00ff66',
                    color: '#0b0f19',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: '800',
                    cursor: 'pointer',
                  }}
                >
                  Guardar
                </button>
                <button
                  type="button"
                  onClick={() => setEditando(false)}
                  style={{
                    padding: '10px 16px',
                    backgroundColor: 'transparent',
                    color: '#94a3b8',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '8px',
                    cursor: 'pointer',
                  }}
                >
                  Cancelar
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}