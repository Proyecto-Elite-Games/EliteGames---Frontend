import React, { useEffect, useState } from 'react';

import { useNavigate } from 'react-router-dom';

import Swal from 'sweetalert2';

import '../../assets/css/elite-dark.css';

import PatternWaves from '../../components/PatternWaves';

import logoEliteGames from '../../assets/img/logo.png';


const API_BASE =

  (typeof import.meta !== 'undefined' &&

    import.meta.env &&

    import.meta.env.VITE_API_URL) ||

  'http://127.0.0.1:8000';

const STORAGE_CATALOGO_KEY = 'catalogo_elite_games';

const AVATARES_CLOUDINARY = [

  {

    id: 'avatar-1',

    nombre: 'Avatar 1',

    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653263/Gemini_Generated_Image_f3mf25f3mf25f3mf.jpg',

  },

  {

    id: 'avatar-2',

    nombre: 'Avatar 2',

    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653237/Gemini_Generated_Image_432wl4432wl4432w.jpg',

  },

  {

    id: 'avatar-3',

    nombre: 'Avatar 3',

    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653224/Gemini_Generated_Image_syb9m5syb9m5syb9.jpg',

  },

  {

    id: 'avatar-4',

    nombre: 'Avatar 4',

    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653217/Gemini_Generated_Image_bbe38mbbe38mbbe3.jpg',

  },

  {

    id: 'avatar-5',

    nombre: 'Avatar 5',

    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653214/Gemini_Generated_Image_oq8m2joq8m2joq8m.jpg',

  },

  {

    id: 'avatar-6',

    nombre: 'Avatar 6',

    url: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795653208/Gemini_Generated_Image_40vt2t40vt2t40vt.jpg',

  },

];

const AVATAR_INICIAL = AVATARES_CLOUDINARY[0].url;

const CATEGORIAS_FILTRO = [

  { id: 'Todas', label: 'Todas' },

  { id: 'RPG', label: 'RPG' },

  { id: 'ACCION', label: 'AcciÃ³n' },

  { id: 'CARRERAS', label: 'Carreras' },

  { id: 'DEPORTES', label: 'Deportes' },

  { id: 'ESTRATEGIA', label: 'Estrategia' },

  { id: 'INDIE', label: 'Indie' },

];

const JUEGOS_BASE = [

  {

    id: 1,

    titulo: 'Cyberpunk 2077',

    categoria: 'RPG',

    estudio: 'CD PROJEKT RED',

    precio: 189900,

    destacado: true,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795652100/Cyberpunk_2077.jpg',

    descripcion:

      'RPG de acciÃ³n y aventura en mundo abierto ambientado en Night City, una megalÃ³polis obsesionada con el poder, el glamour y las modificaciones corporales.',

    modosJuego: {

      online: false,

      multijugadorLinea: false,

      amigos: false,

      local: true,

      detalle: 'Un jugador (Offline / Local)',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '70 GB SSD recomendados',

      jugadores: '1 jugador',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 2,

    titulo: 'Elden Ring',

    categoria: 'RPG',

    estudio: 'FROMSOFTWARE',

    precio: 249900,

    destacado: true,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795652161/Elden_Ring.jpg',

    descripcion:

      'Aventura de fantasÃ­a oscura en un vasto mundo interconectado con combates exigentes, jefes Ã©picos y exploraciÃ³n libre.',

    modosJuego: {

      online: true,

      multijugadorLinea: true,

      amigos: true,

      local: true,

      detalle: 'Un jugador + Cooperativo / PvP en lÃ­nea con amigos',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '60 GB disponibles',

      jugadores: '1 - 4 jugadores (Co-op / PvP)',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 3,

    titulo: 'God of War RagnarÃ¶k',

    categoria: 'ACCION',

    estudio: 'SANTA MONICA STUDIO',

    precio: 229900,

    destacado: false,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795650854/a1849baa4d6ccda5098080ad5097e359.jpg',

    descripcion:

      'Kratos y Atreus emprenden un viaje por los nueve reinos mientras se acerca el RagnarÃ¶k, con combates viscerales y narrativa cinematogrÃ¡fica.',

    modosJuego: {

      online: false,

      multijugadorLinea: false,

      amigos: false,

      local: true,

      detalle: 'Un jugador (Historia principal / Local)',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol latino / Castellano',

      almacenamiento: '190 GB SSD',

      jugadores: '1 jugador',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 4,

    titulo: 'Grand Theft Auto V',

    categoria: 'ACCION',

    estudio: 'ROCKSTAR GAMES',

    precio: 119900,

    destacado: false,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651059/1fbbde827fd01ad7c65495dd61895644.jpg',

    descripcion:

      'Mundo abierto en Los Santos y el condado de Blaine con historia para tres protagonistas y acceso a GTA Online.',

    modosJuego: {

      online: true,

      multijugadorLinea: true,

      amigos: true,

      local: true,

      detalle: 'Modo historia local + Multijugador en lÃ­nea con amigos',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '110 GB disponibles',

      jugadores: '1 jugador / Hasta 30 online',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 5,

    titulo: 'Forza Horizon 5',

    categoria: 'CARRERAS',

    estudio: 'PLAYGROUND GAMES',

    precio: 199900,

    destacado: false,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651063/98361ca76f315178e0ed212bfb0fd29b.jpg',

    descripcion:

      'ConducciÃ³n en mundo abierto ambientado en paisajes variados de MÃ©xico con cientos de autos y eventos dinÃ¡micos.',

    modosJuego: {

      online: true,

      multijugadorLinea: true,

      amigos: true,

      local: true,

      detalle: 'Un jugador + Convoys y carreras en lÃ­nea con amigos',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '110 GB SSD',

      jugadores: '1 jugador / Multijugador online',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 6,

    titulo: 'EA Sports FC 25',

    categoria: 'DEPORTES',

    estudio: 'EA SPORTS',

    precio: 239900,

    destacado: false,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651067/4c5773997eaba96fe1bbae242667ffb7.jpg',

    descripcion:

      'FÃºtbol competitivo con modos carrera, clubes y partidas rÃ¡pidas para jugar solo, en el mismo equipo local o en lÃ­nea.',

    modosJuego: {

      online: true,

      multijugadorLinea: true,

      amigos: true,

      local: true,

      detalle: 'Multijugador local (mismo equipo/rival) y en lÃ­nea con amigos',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '100 GB disponibles',

      jugadores: '1 - 4 local / Online con amigos',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 7,

    titulo: 'Age of Empires IV',

    categoria: 'ESTRATEGIA',

    estudio: 'RELIC ENTERTAINMENT',

    precio: 139900,

    destacado: false,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651072/01d746eef97532f8db1141ce769fc99a.jpg',

    descripcion:

      'Estrategia en tiempo real histÃ³rica con campaÃ±as Ã©picas, gestiÃ³n de recursos y batallas tÃ¡cticas.',

    modosJuego: {

      online: true,

      multijugadorLinea: true,

      amigos: true,

      local: true,

      detalle: 'CampaÃ±as local + Batallas en lÃ­nea con amigos',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '50 GB disponibles',

      jugadores: '1 - 8 jugadores (Local / Online)',

      entrega: 'Inmediata tras compra',

    },

  },

  {

    id: 8,

    titulo: 'Hollow Knight',

    categoria: 'INDIE',

    estudio: 'TEAM CHERRY',

    precio: 69900,

    destacado: false,

    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651073/6e24b0ab10971eb2affa91484af59161.jpg',

    descripcion:

      'Aventura de acciÃ³n y plataformas en un reino subterrÃ¡neo dibujado a mano con exploraciÃ³n profunda y combates precisos.',

    modosJuego: {

      online: false,

      multijugadorLinea: false,

      amigos: false,

      local: true,

      detalle: 'Un jugador (Offline / Local)',

    },

    especificaciones: {

      plataforma: 'PC Digital (Clave activable)',

      idioma: 'EspaÃ±ol, InglÃ©s y mÃ¡s',

      almacenamiento: '9 GB disponibles',

      jugadores: '1 jugador',

      entrega: 'Inmediata tras compra',

    },

  },

];

const obtenerCatalogoConImagenes = (juegosBase) => {

  let overrides = {};

  try {

    overrides = JSON.parse(localStorage.getItem(STORAGE_CATALOGO_KEY) || '{}');

  } catch {

    overrides = {};

  }

  return juegosBase.map((juego) => {

    const custom = overrides?.[juego.id] || {};

    return {

      ...juego,

      titulo: custom.titulo || juego.titulo,

      imagen: custom.imagen || juego.imagen,

      descripcion: custom.descripcion || juego.descripcion,

      modosJuego: custom.modosJuego || juego.modosJuego,

      especificaciones: custom.especificaciones || juego.especificaciones,

    };

  });

};

const cop = (v) => '$' + Number(v || 0).toLocaleString('es-CO', { minimumFractionDigits: 0 });

const obtenerToken = () =>

  localStorage.getItem('access_token') ||

  localStorage.getItem('token') ||

  localStorage.getItem('auth_token') ||

  '';

const decodificarJwt = (token) => {

  try {

    const partes = String(token || '').split('.');

    if (partes.length < 2) return {};

    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');

    return JSON.parse(atob(base64));

  } catch {

    return {};

  }

};

const obtenerSesionUsuario = () => {

  let guardada = null;

  try {

    guardada = JSON.parse(localStorage.getItem('usuario_elite') || 'null');

  } catch {

    guardada = null;

  }

  const token = obtenerToken();

  const jwt = decodificarJwt(token);

  if (!guardada && !token && !jwt?.sub && !jwt?.email) {

    return null;

  }

  const nombre =

    guardada?.avatarNombre ||

    guardada?.usuario ||

    guardada?.nombre ||

    guardada?.first_name ||

    jwt?.nombre ||

    jwt?.usuario ||

    'Usuario';

  return {

    id: guardada?.id ?? jwt?.id ?? jwt?.user_id ?? null,

    usuario: nombre,

    nombre,

    avatarNombre: nombre,

    avatarUrl: guardada?.avatarUrl || AVATAR_INICIAL,

    email: guardada?.email || jwt?.email || jwt?.sub || 'Sin correo',

    rol: guardada?.rol || guardada?.role || jwt?.rol || jwt?.role || 'CLIENTE',

  };

};

function BotonAlternarNavegacion({ menuArriba, onClick }) {

  const titulo = menuArriba ? 'Mover menÃº al lateral' : 'Subir menÃº arriba';

  return (

    <button

      type="button"

      onClick={onClick}

      className="btn-hover"

      title={titulo}

      aria-label={titulo}

      style={{

        width: '38px',

        height: '38px',

        borderRadius: '10px',

        backgroundColor: menuArriba ? 'rgba(0,255,102,0.14)' : '#0b0f19',

        color: '#00ff66',

        border: '1px solid rgba(0,255,102,0.35)',

        display: 'inline-flex',

        alignItems: 'center',

        justifyContent: 'center',

        cursor: 'pointer',

        flexShrink: 0,

        boxShadow: '0 0 12px rgba(0,255,102,0.12)',

      }}

    >

      <svg

        width="19"

        height="19"

        viewBox="0 0 24 24"

        fill="none"

        stroke="currentColor"

        strokeWidth="2"

        strokeLinecap="round"

        strokeLinejoin="round"

      >

        <line x1="6" y1="12" x2="10" y2="12" />

        <line x1="8" y1="10" x2="8" y2="14" />

        <line x1="15" y1="13" x2="15.01" y2="13" />

        <line x1="18" y1="11" x2="18.01" y2="11" />

        <rect x="2" y="6" width="20" height="12" rx="4" />

      </svg>

    </button>

  );

}

function AvatarConLapiz({ src, alt = 'Avatar', size = 84, onClickLapiz, tituloLapiz = 'Editar avatar' }) {

  return (

    <div

      style={{

        position: 'relative',

        width: `${size}px`,

        height: `${size}px`,

        flexShrink: 0,

      }}

    >

      <img

        src={src || AVATAR_INICIAL}

        alt={alt}

        width={size}

        height={size}

        style={{

          width: `${size}px`,

          height: `${size}px`,

          borderRadius: '50%',

          objectFit: 'cover',

          border: '2px solid #00ff66',

          display: 'block',

          boxShadow: '0 0 18px rgba(0, 255, 102, 0.22)',

        }}

      />

      <button

        type="button"

        onClick={onClickLapiz}

        title={tituloLapiz}

        aria-label={tituloLapiz}

        style={{

          position: 'absolute',

          bottom: '0px',

          right: '0px',

          width: '30px',

          height: '30px',

          borderRadius: '50%',

          backgroundColor: '#00ff66',

          color: '#0b0f19',

          border: '2px solid #131826',

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'center',

          cursor: 'pointer',

          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.45)',

        }}

      >

        <svg

          width="14"

          height="14"

          viewBox="0 0 24 24"

          fill="none"

          stroke="currentColor"

          strokeWidth="2.5"

          strokeLinecap="round"

          strokeLinejoin="round"

        >

          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />

          <path d="m15 5 4 4" />

        </svg>

      </button>

    </div>

  );

}

function GaleriaAvataresCirculares({ avatarActual, onSeleccionarAvatar, titulo = 'Elige tu avatar' }) {

  const [hoverId, setHoverId] = useState(null);

  return (

    <div

      style={{

        backgroundColor: '#0b0f19',

        border: '1px solid rgba(0, 255, 102, 0.22)',

        borderRadius: '14px',

        padding: '20px',

      }}

    >

      <div

        style={{

          display: 'flex',

          alignItems: 'center',

          justifyContent: 'space-between',

          gap: '16px',

          flexWrap: 'wrap',

          marginBottom: '18px',

          paddingBottom: '14px',

          borderBottom: '1px solid rgba(255, 255, 255, 0.08)',

        }}

      >

        <div>

          <div

            style={{

              fontSize: '0.75rem',

              color: '#00ff66',

              fontWeight: '800',

              textTransform: 'uppercase',

              letterSpacing: '0.6px',

              marginBottom: '4px',

            }}

          >

            Opciones de avatar

          </div>

          <div style={{ fontSize: '1rem', fontWeight: '800', color: '#fff' }}>{titulo}</div>

        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>

          <span style={{ fontSize: '0.82rem', color: '#94a3b8' }}>Vista previa:</span>

          <img

            src={avatarActual || AVATAR_INICIAL}

            alt="Vista previa de avatar"

            width="52"

            height="52"

            style={{

              width: '52px',

              height: '52px',

              borderRadius: '50%',

              objectFit: 'cover',

              border: '2px solid #00ff66',

            }}

          />

        </div>

      </div>

      <div

        style={{

          display: 'grid',

          gridTemplateColumns: 'repeat(auto-fill, minmax(84px, 1fr))',

          gap: '16px',

          justifyItems: 'center',

        }}

      >

        {AVATARES_CLOUDINARY.map((av) => {

          const seleccionado = avatarActual === av.url;

          const estaHover = hoverId === av.id;

          return (

            <button

              key={av.id}

              type="button"

              onClick={() => onSeleccionarAvatar(av.url)}

              onMouseEnter={() => setHoverId(av.id)}

              onMouseLeave={() => setHoverId(null)}

              title={av.nombre}

              style={{

                background: 'transparent',

                border: 'none',

                padding: '4px',

                cursor: 'pointer',

                display: 'flex',

                flexDirection: 'column',

                alignItems: 'center',

                gap: '6px',

                transform: seleccionado || estaHover ? 'scale(1.06)' : 'scale(1)',

                transition: 'transform 0.2s ease',

              }}

            >

              <img

                src={av.url}

                alt={av.nombre}

                width="72"

                height="72"

                style={{

                  width: '72px',

                  height: '72px',

                  borderRadius: '50%',

                  objectFit: 'cover',

                  border: seleccionado

                    ? '3px solid #00ff66'

                    : estaHover

                    ? '2px solid rgba(0, 255, 102, 0.6)'

                    : '2px solid rgba(255, 255, 255, 0.16)',

                  boxShadow: seleccionado ? '0 0 16px rgba(0, 255, 102, 0.35)' : 'none',

                }}

              />

              <span

                style={{

                  fontSize: '0.74rem',

                  fontWeight: seleccionado ? '800' : '600',

                  color: seleccionado ? '#00ff66' : '#cbd5e1',

                }}

              >

                {av.nombre}

              </span>

            </button>

          );

        })}

      </div>

    </div>

  );

}

export default function M_index() {

  const navigate = useNavigate();

  const sesionInicial = obtenerSesionUsuario();

  const estaLogueado = Boolean(sesionInicial);

  const [juegosCatalogo] = useState(() => obtenerCatalogoConImagenes(JUEGOS_BASE));

  const [juegoSeleccionado, setJuegoSeleccionado] = useState(null);

  const [vistaActual, setVistaActual] = useState('catalogo');

  const [carrito, setCarrito] = useState([]);

  const [resumenCarrito, setResumenCarrito] = useState({

    pedidoId: null,

    subtotal: 0,

    descuentos: 0,

    iva: 0,

    total: 0,

    avisos: [],

    mensaje: null,

  });

  const [actualizandoCarrito, setActualizandoCarrito] = useState(false);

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

    id: sesionInicial?.id ?? null,

    nombre: sesionInicial?.usuario || 'Invitado',

    avatarUrl: sesionInicial?.avatarUrl || AVATAR_INICIAL,

    email: sesionInicial?.email || 'Sin sesiÃ³n iniciada',

    rol: sesionInicial?.rol ? String(sesionInicial.rol).toUpperCase() : 'INVITADO',

    miembroDesde: 'Noviembre 2026',

  });

  const rolNormalizado = String(perfil.rol || '').toUpperCase();

  const puedeUsarCarritoBackend =

    estaLogueado && (rolNormalizado === 'GAMER' || rolNormalizado === 'CLIENTE');

  const [editando, setEditando] = useState(false);

  const [mostrarSelectorEnPerfil, setMostrarSelectorEnPerfil] = useState(false);

  const [nombreTemp, setNombreTemp] = useState(perfil.nombre);

  const [avatarUrlTemp, setAvatarUrlTemp] = useState(perfil.avatarUrl);

  const [avatarApartadoTemp, setAvatarApartadoTemp] = useState(perfil.avatarUrl);

  const normalizarRespuestaCarrito = (data) => {

    const lineasBackend = Array.isArray(data?.lineas) ? data.lineas : [];

    const itemsMapeados = lineasBackend.map((linea) => {

      const juegoMatch = juegosCatalogo.find((j) => Number(j.id) === Number(linea.juegoId));

      const cantidad = Number(linea.cantidad || 1);

      const precioUnitario = Number(linea.precioUnitario ?? juegoMatch?.precio ?? 0);

      const subtotalLinea = Number(linea.subtotalLinea ?? precioUnitario * cantidad);

      return {

        id: linea.juegoId,

        juegoId: linea.juegoId,

        titulo: linea.nombre || juegoMatch?.titulo || `Juego #${linea.juegoId}`,

        categoria: juegoMatch?.categoria || 'JUEGO',

        estudio: juegoMatch?.estudio || 'ELITE GAMES',

        imagen: juegoMatch?.imagen || '',

        precio: precioUnitario,

        precioUnitario,

        cantidad,

        subtotalLinea,

      };

    });

    const subtotalCalculado =

      typeof data?.subtotal === 'number'

        ? data.subtotal

        : itemsMapeados.reduce((acc, it) => acc + Number(it.subtotalLinea || 0), 0);

    const descuentosCalculados = Number(data?.descuentos || 0);

    const ivaCalculado = Number(data?.iva || 0);

    const totalCalculado =

      typeof data?.total === 'number'

        ? data.total

        : Math.max(0, subtotalCalculado - descuentosCalculados + ivaCalculado);

    setCarrito(itemsMapeados);

    setResumenCarrito({

      pedidoId: data?.pedidoId ?? null,

      subtotal: subtotalCalculado,

      descuentos: descuentosCalculados,

      iva: ivaCalculado,

      total: totalCalculado,

      avisos: Array.isArray(data?.avisos) ? data.avisos : [],

      mensaje: data?.mensaje || null,

    });

  };

  const consultarCarritoBackend = async () => {

    const token = obtenerToken();

    if (!token || !puedeUsarCarritoBackend) return;

    const baseUrl = String(API_BASE).replace(/\/+$/, '');

    try {

      const res = await fetch(`${baseUrl}/api/v1/carrito`, {

        method: 'GET',

        headers: {

          Authorization: `Bearer ${token}`,

        },

      });

      if (res.status === 403 || !res.ok) return;

      const data = await res.json();

      normalizarRespuestaCarrito(data);

    } catch {

      // Mantiene el estado actual si el backend no responde

    }

  };

  useEffect(() => {

    const token = obtenerToken();

    if (!token) return;

    const baseUrl = String(API_BASE).replace(/\/+$/, '');

    fetch(`${baseUrl}/api/v1/auth/me`, {

      method: 'GET',

      headers: {

        Authorization: `Bearer ${token}`,

      },

    })

      .then((res) => (res.ok ? res.json() : null))

      .then((data) => {

        if (!data || typeof data !== 'object') return;

        const sesionGuardada = obtenerSesionUsuario();

        const nombreAvatar =

          sesionGuardada?.avatarNombre ||

          sesionGuardada?.nombre ||

          sesionGuardada?.usuario ||

          data.first_name ||

          data.nombre ||

          data.usuario ||

          perfil.nombre;

        const avatarImg = sesionGuardada?.avatarUrl || perfil.avatarUrl || AVATAR_INICIAL;

        const emailBackend = data.email || perfil.email;

        const rolBackend = String(data.role || data.rol || perfil.rol).toUpperCase();

        const idBackend = data.id ?? perfil.id;

        setPerfil((prev) => ({

          ...prev,

          id: idBackend,

          nombre: nombreAvatar,

          avatarUrl: avatarImg,

          email: emailBackend,

          rol: rolBackend,

        }));

        setNombreTemp(nombreAvatar);

        setAvatarUrlTemp(avatarImg);

        setAvatarApartadoTemp(avatarImg);

        localStorage.setItem(

          'usuario_elite',

          JSON.stringify({

            ...(sesionGuardada || {}),

            id: idBackend,

            usuario: nombreAvatar,

            nombre: nombreAvatar,

            avatarNombre: nombreAvatar,

            avatarUrl: avatarImg,

            email: emailBackend,

            rol: rolBackend,

          })

        );

      })

      .catch(() => {});

  }, []);

  useEffect(() => {

    if (puedeUsarCarritoBackend) {

      consultarCarritoBackend();

    }

  }, [puedeUsarCarritoBackend]);

  const solicitarSesionConOpciones = (motivo = 'agregar o comprar juegos') => {

    Swal.fire({

      icon: 'info',

      title: 'Inicia sesiÃ³n para continuar',

      text: `Debes iniciar sesiÃ³n primero para ${motivo}. Si no tienes cuenta, puedes crear una ahora.`,

      background: '#131826',

      color: '#ffffff',

      showCancelButton: true,

      showCloseButton: true,

      confirmButtonColor: '#7c3aed',

      cancelButtonColor: '#00ff66',

      confirmButtonText: 'Iniciar sesiÃ³n',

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

  const persistirAvatarYNombre = (nuevoNombre, nuevaUrl) => {

    setPerfil((prev) => ({

      ...prev,

      nombre: nuevoNombre,

      avatarUrl: nuevaUrl,

    }));

    setNombreTemp(nuevoNombre);

    setAvatarUrlTemp(nuevaUrl);

    setAvatarApartadoTemp(nuevaUrl);

    const sesionPrevia = obtenerSesionUsuario() || {};

    localStorage.setItem(

      'usuario_elite',

      JSON.stringify({

        ...sesionPrevia,

        usuario: nuevoNombre,

        nombre: nuevoNombre,

        avatarNombre: nuevoNombre,

        avatarUrl: nuevaUrl,

      })

    );

  };

  const guardarPerfil = (e) => {

    e.preventDefault();

    if (!estaLogueado) {

      solicitarSesionConOpciones('editar tu perfil');

      return;

    }

    const nombreLimpio = nombreTemp.trim();

    if (!nombreLimpio) {

      Swal.fire({

        icon: 'warning',

        title: 'Nombre vacÃ­o',

        text: 'Escribe un nombre de avatar vÃ¡lido antes de guardar.',

        background: '#131826',

        color: '#ffffff',

        confirmButtonColor: '#7c3aed',

      });

      return;

    }

    const urlFinal = (avatarUrlTemp || '').trim() || AVATAR_INICIAL;

    persistirAvatarYNombre(nombreLimpio, urlFinal);

    setEditando(false);

    setMostrarSelectorEnPerfil(false);

    Swal.fire({

      icon: 'success',

      title: 'Perfil actualizado',

      text: 'Tu avatar y nombre se guardaron correctamente.',

      background: '#131826',

      color: '#ffffff',

      confirmButtonColor: '#00ff66',

    });

  };

  const guardarSoloAvatarDesdeApartado = () => {

    if (!estaLogueado) {

      solicitarSesionConOpciones('cambiar tu avatar');

      return;

    }

    const urlFinal = (avatarApartadoTemp || '').trim() || AVATAR_INICIAL;

    persistirAvatarYNombre(perfil.nombre, urlFinal);

    Swal.fire({

      icon: 'success',

      title: 'Avatar actualizado',

      text: 'Tu nuevo avatar circular ya se muestra en tu perfil.',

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

      text: 'Tu solicitud PQRS ha sido enviada con Ã©xito.',

      background: '#131826',

      color: '#ffffff',

      confirmButtonColor: '#00ff66',

    });

  };

  const agregarAlCarrito = async (juego) => {

    if (!estaLogueado) {

      solicitarSesionConOpciones(`agregar "${juego.titulo}" al carrito o comprarlo`);

      return;

    }

    if (!puedeUsarCarritoBackend) {

      Swal.fire({

        icon: 'info',

        title: 'Rol no habilitado para carrito',

        text: 'Solo los usuarios con rol GAMER o CLIENTE pueden gestionar el carrito en la tienda.',

        background: '#131826',

        color: '#ffffff',

        confirmButtonColor: '#7c3aed',

      });

      return;

    }

    if (actualizandoCarrito) return;

    const token = obtenerToken();

    const baseUrl = String(API_BASE).replace(/\/+$/, '');

    setActualizandoCarrito(true);

    try {

      const res = await fetch(`${baseUrl}/api/v1/carrito`, {

        method: 'POST',

        headers: {

          'Content-Type': 'application/json',

          Authorization: `Bearer ${token}`,

        },

        body: JSON.stringify({

          juegoId: Number(juego.id),

          cantidad: 1,

        }),

      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {

        throw new Error(data?.detail || data?.message || 'No se pudo agregar al carrito.');

      }

      if (data && Array.isArray(data.lineas)) {

        normalizarRespuestaCarrito(data);

      }

      await consultarCarritoBackend();

      Swal.fire({

        icon: 'success',

        title: 'Agregado al carrito',

        text: data?.mensaje || `${juego.titulo} agregado al carrito.`,

        background: '#131826',

        color: '#ffffff',

        confirmButtonColor: '#00ff66',

        timer: 1400,

        showConfirmButton: false,

      });

    } catch (err) {

      Swal.fire({

        icon: 'error',

        title: 'Error al agregar',

        text: err.message || 'No se pudo agregar el juego al carrito.',

        background: '#131826',

        color: '#ffffff',

        confirmButtonColor: '#7c3aed',

      });

    } finally {

      setActualizandoCarrito(false);

    }

  };

  const cambiarCantidadItem = async (item, nuevaCantidad) => {

    if (nuevaCantidad < 1 || nuevaCantidad > 10 || actualizandoCarrito) return;

    const juegoId = Number(item.juegoId ?? item.id);

    const token = obtenerToken();

    const baseUrl = String(API_BASE).replace(/\/+$/, '');

    if (!puedeUsarCarritoBackend || !token) {

      setCarrito((prev) =>

        prev.map((it) =>

          Number(it.juegoId ?? it.id) === juegoId

            ? {

                ...it,

                cantidad: nuevaCantidad,

                subtotalLinea: Number(it.precio || 0) * nuevaCantidad,

              }

            : it

        )

      );

      return;

    }

    setActualizandoCarrito(true);

    try {

      const res = await fetch(`${baseUrl}/api/v1/carrito/${juegoId}`, {

        method: 'PUT',

        headers: {

          'Content-Type': 'application/json',

          Authorization: `Bearer ${token}`,

        },

        body: JSON.stringify({ cantidad: Number(nuevaCantidad) }),

      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {

        throw new Error(data?.detail || data?.message || 'No se pudo actualizar la cantidad.');

      }

      if (data && Array.isArray(data.lineas)) {

        normalizarRespuestaCarrito(data);

      }

      await consultarCarritoBackend();

    } catch (err) {

      Swal.fire({

        icon: 'error',

        title: 'Error al actualizar',

        text: err.message || 'No se pudo actualizar la cantidad del juego.',

        background: '#131826',

        color: '#ffffff',

        confirmButtonColor: '#7c3aed',

      });

    } finally {

      setActualizandoCarrito(false);

    }

  };

  const eliminarDelCarrito = async (item) => {

    if (actualizandoCarrito) return;

    const juegoId = Number(item.juegoId ?? item.id);

    const token = obtenerToken();

    const baseUrl = String(API_BASE).replace(/\/+$/, '');

    if (!puedeUsarCarritoBackend || !token) {

      setCarrito((prev) => prev.filter((it) => Number(it.juegoId ?? it.id) !== juegoId));

      return;

    }

    setActualizandoCarrito(true);

    try {

      const res = await fetch(`${baseUrl}/api/v1/carrito/${juegoId}`, {

        method: 'DELETE',

        headers: {

          Authorization: `Bearer ${token}`,

        },

      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {

        throw new Error(data?.detail || data?.message || 'No se pudo eliminar el juego.');

      }

      if (data && Array.isArray(data.lineas)) {

        normalizarRespuestaCarrito(data);

      }

      await consultarCarritoBackend();

    } catch (err) {

      Swal.fire({

        icon: 'error',

        title: 'Error al eliminar',

        text: err.message || 'No se pudo quitar el juego del carrito.',

        background: '#131826',

        color: '#ffffff',

        confirmButtonColor: '#7c3aed',

      });

    } finally {

      setActualizandoCarrito(false);

    }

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

  const totalCarrito =

    resumenCarrito.total > 0 || carrito.length === 0

      ? resumenCarrito.total

      : carrito.reduce(

          (acc, item) => acc + Number(item.subtotalLinea ?? item.precio * (item.cantidad || 1)),

          0

        );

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

    setResumenCarrito({

      pedidoId: null,

      subtotal: 0,

      descuentos: 0,

      iva: 0,

      total: 0,

      avisos: [],

      mensaje: null,

    });

    const nuevoLv = obtenerNivel(nuevosPedidos.length);

    Swal.fire({

      icon: 'success',

      title: 'Compra realizada',

      text: `Compra realizada con Ã©xito. Has subido a ${nuevoLv}.`,

      background: '#131826',

      color: '#ffffff',

      confirmButtonColor: '#00ff66',

    });

    setVistaActual('pedidos');

  };

  const cerrarSesionYSale = () => {

    localStorage.removeItem('usuario_elite');

    localStorage.removeItem('access_token');

    localStorage.removeItem('token');

    localStorage.removeItem('auth_token');

    navigate('/login');

  };

  const sinFiltroActivo = !busqueda.trim() && categoriaSeleccionada === 'Todas';

  const juegosFiltrados = juegosCatalogo.filter((j) => {

    const coincideTexto =

      j.titulo.toLowerCase().includes(busqueda.toLowerCase()) ||

      j.categoria.toLowerCase().includes(busqueda.toLowerCase()) ||

      j.estudio.toLowerCase().includes(busqueda.toLowerCase());

    const coincideCategoria =

      categoriaSeleccionada === 'Todas' ||

      j.categoria.toUpperCase() === categoriaSeleccionada.toUpperCase();

    return coincideTexto && coincideCategoria;

  });

  const opcionesNav = [

    { id: 'catalogo', label: 'Catalogo', badge: 0 },

    { id: 'carrito', label: 'Carrito', badge: carrito.length },

    { id: 'pedidos', label: 'Mis pedidos', badge: pedidos.length },

    { id: 'favoritos', label: 'Favoritos', badge: favoritos.length },

    { id: 'avatares', label: 'Avatares', badge: 0 },

    { id: 'pqrs', label: 'PQRS', badge: pqrsLista.length },

  ];

  const manejarClickNav = (id) => {

    if (id === 'avatares') {

      setAvatarApartadoTemp(perfil.avatarUrl || AVATAR_INICIAL);

    }

    setVistaActual(id);

  };

  return (

    <div

      style={{

        position: 'relative',

        display: 'flex',

        flexDirection: menuArriba ? 'column' : 'row',

        height: '100vh',

        width: '100vw',

        overflow: 'hidden',

        backgroundColor: 'transparent',

        color: '#fff',

        fontFamily: 'Inter, sans-serif',

      }}

    >

      {/* FONDO ANIMADO PATTERN WAVES */}
      <div
        style={{
          position: 'fixed',
          inset: 0,
          width: '100vw',
          height: '100vh',
          zIndex: 0,
          pointerEvents: 'none',
          backgroundColor: '#0b0f19',
        }}
      >
        <PatternWaves
          lineColor="rgba(56, 189, 248, 0.22)"
          accentColor="rgba(0, 255, 102, 0.28)"
          waveAmpX={36}
          waveAmpY={18}
          xGap={16}
          yGap={28}
        />
      </div>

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

          transform: translateY(-4px) scale(1.015);

          box-shadow: 0 12px 28px rgba(0,255,102,0.2);

        }

        .btn-hover:hover {

          transform: scale(1.04);

          transition: transform 0.2s ease;

        }

        .steam-grid {

          display: grid;

          grid-template-columns: repeat(4, minmax(0, 1fr));

          gap: 20px;

          padding-bottom: 40px;

        }

        .steam-card-featured {

          grid-column: span 2;

        }

        .steam-modal-layout {

          display: grid;

          grid-template-columns: minmax(0, 1.25fr) minmax(260px, 0.95fr);

          gap: 24px;

        }

        @media (max-width: 1100px) {

          .steam-grid {

            grid-template-columns: repeat(2, minmax(0, 1fr));

          }

        }

        @media (max-width: 780px) {

          .steam-modal-layout {

            grid-template-columns: 1fr;

          }

        }

        @media (max-width: 640px) {

          .steam-grid {

            grid-template-columns: 1fr;

          }

          .steam-card-featured {

            grid-column: span 1;

          }

        }

      `}</style>

      {/* MENÃš DE NAVEGACIÃ“N (LATERAL O SUPERIOR) */}

      <div

        style={{

          position: 'relative',

          zIndex: 1,

          width: menuArriba ? '100%' : '260px',

          height: menuArriba ? 'auto' : '100vh',

          backgroundColor: 'rgba(13, 18, 30, 0.46)',

          backdropFilter: 'blur(4px)',

          borderRight: menuArriba ? 'none' : '1px solid rgba(255,255,255,0.08)',

          borderBottom: menuArriba ? '1px solid rgba(255,255,255,0.08)' : 'none',

          display: 'flex',

          flexDirection: menuArriba ? 'row' : 'column',

          alignItems: menuArriba ? 'center' : 'stretch',

          justifyContent: 'space-between',

          gap: menuArriba ? '16px' : '0',

          padding: menuArriba ? '14px 28px' : '24px',

          boxSizing: 'border-box',

          flexShrink: 0,

          flexWrap: 'wrap',

        }}

      >

        {menuArriba ? (

          <>

            <div

              onClick={() => setVistaActual('catalogo')}

              className="btn-hover"

              title="Ir al inicio de la tienda"

              style={{

                display: 'flex',

                alignItems: 'center',

                gap: '10px',

                cursor: 'pointer',

                flexShrink: 0,

              }}

            >

              <img

                src="/elite-games-32.svg"

                alt="Elite Games"

                width="36"

                height="36"

                style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0 }}

              />

              <span style={{ fontSize: '1.2rem', fontWeight: '900', letterSpacing: '1px' }}>

                <span style={{ color: '#fff' }}>ELITE</span>

                <span className="elite-glow-title">GAMES</span>

              </span>

            </div>

            <nav

              style={{

                display: 'flex',

                alignItems: 'center',

                gap: '8px',

                flexWrap: 'wrap',

              }}

            >

              {opcionesNav.map((op) => {

                const activa = vistaActual === op.id;

                return (

                  <button

                    key={op.id}

                    type="button"

                    onClick={() => manejarClickNav(op.id)}

                    className="btn-hover"

                    style={{

                      padding: '8px 14px',

                      backgroundColor: activa ? 'rgba(0,255,102,0.12)' : 'transparent',

                      color: activa ? '#00ff66' : '#cbd5e1',

                      border: activa

                        ? '1px solid rgba(0,255,102,0.35)'

                        : '1px solid transparent',

                      borderRadius: '8px',

                      fontWeight: '700',

                      fontSize: '0.85rem',

                      cursor: 'pointer',

                      whiteSpace: 'nowrap',

                    }}

                  >

                    {op.label} {op.badge > 0 && `(${op.badge})`}

                  </button>

                );

              })}

            </nav>

            <div

              style={{

                display: 'flex',

                alignItems: 'center',

                gap: '10px',

                flexShrink: 0,

              }}

            >

              <BotonAlternarNavegacion

                menuArriba={menuArriba}

                onClick={() => setMenuArriba(false)}

              />

              <button

                type="button"

                onClick={cerrarSesionYSale}

                className="btn-hover"

                style={{

                  padding: '8px 14px',

                  backgroundColor: 'transparent',

                  color: estaLogueado ? '#ef4444' : '#00ff66',

                  border: estaLogueado

                    ? '1px solid rgba(239,68,68,0.3)'

                    : '1px solid rgba(0,255,102,0.35)',

                  borderRadius: '8px',

                  fontWeight: '700',

                  cursor: 'pointer',

                  fontSize: '0.8rem',

                  whiteSpace: 'nowrap',

                }}

              >

                {estaLogueado ? 'Cerrar sesiÃ³n' : 'Iniciar sesiÃ³n'}

              </button>

            </div>

          </>

        ) : (

          <>

            <div>

              <div

                onClick={() => setVistaActual('catalogo')}

                className="btn-hover"

                title="Ir al inicio de la tienda"

                style={{

                  display: 'flex',

                  alignItems: 'center',

                  gap: '10px',

                  marginBottom: '24px',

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

                {opcionesNav.map((op) => {

                  const activa = vistaActual === op.id;

                  return (

                    <button

                      key={op.id}

                      type="button"

                      onClick={() => manejarClickNav(op.id)}

                      className="btn-hover"

                      style={{

                        textAlign: 'left',

                        padding: '10px 14px',

                        backgroundColor: activa ? 'rgba(0,255,102,0.1)' : 'transparent',

                        color: activa ? '#00ff66' : '#cbd5e1',

                        border: activa ? '1px solid rgba(0,255,102,0.3)' : 'none',

                        borderRadius: '8px',

                        fontWeight: '600',

                        cursor: 'pointer',

                      }}

                    >

                      {op.label} {op.badge > 0 && `(${op.badge})`}

                    </button>

                  );

                })}

              </div>

            </div>

            <div

              style={{

                display: 'flex',

                gap: '10px',

                alignItems: 'center',

                paddingTop: '16px',

                borderTop: '1px solid rgba(255,255,255,0.06)',

                width: '100%',

                justifyContent: 'space-between',

              }}

            >

              <BotonAlternarNavegacion

                menuArriba={menuArriba}

                onClick={() => setMenuArriba(true)}

              />

              <button

                type="button"

                onClick={cerrarSesionYSale}

                className="btn-hover"

                style={{

                  flex: 1,

                  padding: '9px 12px',

                  backgroundColor: 'transparent',

                  color: estaLogueado ? '#ef4444' : '#00ff66',

                  border: estaLogueado

                    ? '1px solid rgba(239,68,68,0.28)'

                    : '1px solid rgba(0,255,102,0.35)',

                  borderRadius: '8px',

                  fontWeight: '700',

                  cursor: 'pointer',

                  fontSize: '0.78rem',

                  whiteSpace: 'nowrap',

                }}

              >

                {estaLogueado ? 'Cerrar sesiÃ³n' : 'Iniciar sesiÃ³n'}

              </button>

            </div>

          </>

        )}

      </div>

      {/* CONTENIDO PRINCIPAL CON SCROLL INDEPENDIENTE */}

      <div

        style={{

          position: 'relative',

          zIndex: 1,

          flex: 1,

          minHeight: 0,

          backgroundColor: 'transparent',

          padding: menuArriba ? '28px 40px 40px' : '40px',

          boxSizing: 'border-box',

          overflowY: 'auto',

          overflowX: 'hidden',

        }}

      >

        <div

          style={{

            display: 'flex',

            justifyContent: 'space-between',

            alignItems: 'center',

            marginBottom: '26px',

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

              {vistaActual === 'avatares' && 'Selector de Avatares'}

              {vistaActual === 'pqrs' && 'Modulo PQRS'}

              {vistaActual === 'perfil' && 'Perfil de Usuario'}

            </h1>

            <p style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>

              {vistaActual === 'catalogo' && 'Haz clic en cualquier juego para ver su ficha completa y especificaciones.'}

              {vistaActual === 'carrito' && 'Revisa y procesa el pago de tus productos seleccionados.'}

              {vistaActual === 'pedidos' && 'Consulta el estado de tus compras y claves digitales.'}

              {vistaActual === 'favoritos' && 'Tus tÃ­tulos guardados con acceso rÃ¡pido.'}

              {vistaActual === 'avatares' && 'Elige el avatar circular que representarÃ¡ tu cuenta en Elite Games.'}

              {vistaActual === 'pqrs' && 'EnvÃ­anos tus peticiones, quejas, reclamos o sugerencias.'}

              {vistaActual === 'perfil' && 'Gestiona tu avatar de tienda y nivel de cuenta.'}

            </p>

          </div>

          <div

            onClick={() => (estaLogueado ? setVistaActual('perfil') : navigate('/login'))}

            className="btn-hover"

            style={{

              backgroundColor: 'rgba(13, 18, 30, 0.54)',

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

            title={estaLogueado ? 'Ver perfil de usuario' : 'Iniciar sesiÃ³n'}

          >

            {estaLogueado && perfil.avatarUrl ? (

              <img

                src={perfil.avatarUrl}

                alt={perfil.nombre}

                width="34"

                height="34"

                style={{

                  width: '34px',

                  height: '34px',

                  borderRadius: '50%',

                  objectFit: 'cover',

                  border: '1px solid #00ff66',

                  flexShrink: 0,

                }}

              />

            ) : (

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

                {(perfil.nombre || 'U').charAt(0).toUpperCase()}

              </span>

            )}

            <div style={{ fontSize: '0.85rem' }}>

              <strong style={{ color: '#fff' }}>{perfil.nombre}</strong>{' '}

              <span style={{ color: '#00ff66', fontWeight: '700' }}>

                â€¢ {estaLogueado ? nivelActual : 'Invitado'}

              </span>

            </div>

          </div>

        </div>

        {/* VISTA 1: CATÃLOGO ESTILO VITRINA STEAM CON FILTROS EN BOTONES */}

        {vistaActual === 'catalogo' && (

          <>

            <div

              style={{

                display: 'flex',

                alignItems: 'center',

                gap: '12px',

                marginBottom: '26px',

                flexWrap: 'wrap',

                width: '100%',

              }}

            >

              <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: '380px' }}>

                <input

                  type="text"

                  placeholder="Buscar juegos por tÃ­tulo o categorÃ­a..."

                  value={busqueda}

                  onChange={(e) => setBusqueda(e.target.value)}

                  style={{

                    width: '100%',

                    padding: '11px 38px 11px 16px',

                    backgroundColor: 'rgba(13, 18, 30, 0.54)',

                    border: '1px solid rgba(255,255,255,0.12)',

                    borderRadius: '10px',

                    color: '#fff',

                    outline: 'none',

                    fontSize: '0.9rem',

                    boxSizing: 'border-box',

                  }}

                />

                {busqueda && (

                  <button

                    type="button"

                    onClick={() => setBusqueda('')}

                    style={{

                      position: 'absolute',

                      right: '10px',

                      top: '50%',

                      transform: 'translateY(-50%)',

                      background: 'transparent',

                      border: 'none',

                      color: '#94a3b8',

                      cursor: 'pointer',

                      fontSize: '0.95rem',

                      fontWeight: '700',

                      padding: '4px 6px',

                    }}

                    title="Limpiar bÃºsqueda"

                  >

                    âœ•

                  </button>

                )}

              </div>

              <div

                style={{

                  display: 'flex',

                  alignItems: 'center',

                  gap: '8px',

                  flexWrap: 'wrap',

                  maxWidth: '100%',

                }}

              >

                {CATEGORIAS_FILTRO.map((cat) => {

                  const activa =

                    categoriaSeleccionada.toUpperCase() === cat.id.toUpperCase();

                  return (

                    <button

                      key={cat.id}

                      type="button"

                      onClick={() => setCategoriaSeleccionada(cat.id)}

                      className="btn-hover"

                      style={{

                        padding: '9px 15px',

                        backgroundColor: activa

                          ? 'rgba(0,255,102,0.14)'

                          : 'rgba(19, 24, 38, 0.78)',

                        color: activa ? '#00ff66' : '#cbd5e1',

                        border: activa

                          ? '1px solid #00ff66'

                          : '1px solid rgba(255,255,255,0.1)',

                        borderRadius: '999px',

                        fontWeight: '700',

                        fontSize: '0.82rem',

                        cursor: 'pointer',

                        letterSpacing: '0.3px',

                        boxShadow: activa ? '0 0 12px rgba(0,255,102,0.18)' : 'none',

                      }}

                    >

                      {cat.label}

                    </button>

                  );

                })}

              </div>

            </div>

            {juegosFiltrados.length === 0 ? (

              <div

                style={{

                  backgroundColor: 'rgba(13, 18, 30, 0.54)',

                  padding: '50px',

                  borderRadius: '14px',

                  border: '1px solid rgba(255,255,255,0.08)',

                  textAlign: 'center',

                }}

              >

                <p style={{ color: '#94a3b8', fontSize: '1.1rem' }}>

                  No se encontraron juegos que coincidan con tu bÃºsqueda.

                </p>

              </div>

            ) : (

              <div className="steam-grid">

                {juegosFiltrados.map((juego) => {

                  const esFavorito = favoritos.some((f) => f.id === juego.id);

                  const esDestacado = sinFiltroActivo && Boolean(juego.destacado);

                  return (

                    <div

                      key={juego.id}

                      onClick={() => setJuegoSeleccionado(juego)}

                      className={`hover-scale ${esDestacado ? 'steam-card-featured' : ''}`}

                      style={{

                        backgroundColor: 'rgba(13, 18, 30, 0.54)',

                        borderRadius: '14px',

                        border: esDestacado

                          ? '1px solid rgba(0,255,102,0.3)'

                          : '1px solid rgba(255,255,255,0.08)',

                        overflow: 'hidden',

                        padding: 0,

                        display: 'flex',

                        flexDirection: 'column',

                        justifyContent: 'space-between',

                        position: 'relative',

                        cursor: 'pointer',

                        boxShadow: '0 8px 24px rgba(0,0,0,0.35)',

                      }}

                    >

                      <button

                        onClick={(e) => {

                          e.stopPropagation();

                          toggleFavorito(juego);

                        }}

                        className="btn-hover"

                        style={{

                          position: 'absolute',

                          top: '12px',

                          right: '12px',

                          zIndex: 2,

                          background: 'rgba(11, 15, 25, 0.85)',

                          border: '1px solid rgba(255,255,255,0.2)',

                          borderRadius: '50%',

                          width: '38px',

                          height: '38px',

                          display: 'flex',

                          alignItems: 'center',

                          justifyContent: 'center',

                          cursor: 'pointer',

                        }}

                        title="Marcar como favorito"

                      >

                        <svg

                          width="19"

                          height="19"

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

                            height: esDestacado ? '270px' : '215px',

                            overflow: 'hidden',

                            backgroundColor: '#131826',

                          }}

                        >

                          {juego.imagen ? (

                            <img

                              src={juego.imagen}

                              alt={juego.titulo}

                              style={{

                                width: '100%',

                                height: '100%',

                                objectFit: 'cover',

                                objectPosition: 'center',

                                display: 'block',

                              }}

                            />

                          ) : null}

                        </div>

                        <div style={{ padding: esDestacado ? '18px 22px 0' : '14px 18px 0' }}>

                          <div

                            style={{

                              display: 'flex',

                              alignItems: 'center',

                              gap: '8px',

                              flexWrap: 'wrap',

                              marginBottom: '6px',

                            }}

                          >

                            {esDestacado && (

                              <span

                                style={{

                                  fontSize: '0.68rem',

                                  fontWeight: '800',

                                  backgroundColor: 'rgba(0,255,102,0.16)',

                                  color: '#00ff66',

                                  padding: '2px 8px',

                                  borderRadius: '6px',

                                  textTransform: 'uppercase',

                                }}

                              >

                                Destacado

                              </span>

                            )}

                            <span

                              style={{

                                fontSize: '0.74rem',

                                color: '#00ff66',

                                fontWeight: '700',

                                textTransform: 'uppercase',

                                letterSpacing: '0.5px',

                              }}

                            >

                              {juego.categoria} â€¢ {juego.estudio}

                            </span>

                          </div>

                          <h3

                            style={{

                              fontSize: esDestacado ? '1.35rem' : '1.08rem',

                              fontWeight: '800',

                              color: '#fff',

                              marginBottom: '6px',

                            }}

                          >

                            {juego.titulo}

                          </h3>

                        </div>

                      </div>

                      <div

                        style={{

                          display: 'flex',

                          justifyContent: 'space-between',

                          alignItems: 'center',

                          gap: '10px',

                          margin: esDestacado ? '12px 22px 20px' : '10px 18px 18px',

                          paddingTop: '12px',

                          borderTop: '1px solid rgba(255,255,255,0.06)',

                        }}

                      >

                        <span

                          style={{

                            fontSize: esDestacado ? '1.25rem' : '1.05rem',

                            fontWeight: '900',

                            color: '#00ff66',

                          }}

                        >

                          {cop(juego.precio)}

                        </span>

                        <button

                          onClick={(e) => {

                            e.stopPropagation();

                            agregarAlCarrito(juego);

                          }}

                          className="btn-hover"

                          style={{

                            padding: '9px 16px',

                            backgroundColor: '#00ff66',

                            color: '#0b0f19',

                            border: 'none',

                            borderRadius: '8px',

                            fontWeight: '800',

                            fontSize: '0.82rem',

                            cursor: 'pointer',

                            boxShadow: '0 4px 12px rgba(0,255,102,0.28)',

                            whiteSpace: 'nowrap',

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

        {/* MODAL TIPO STEAM */}

        {juegoSeleccionado && (

          <div

            onClick={() => setJuegoSeleccionado(null)}

            style={{

              position: 'fixed',

              inset: 0,

              backgroundColor: 'rgba(5, 8, 15, 0.85)',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'center',

              padding: '20px',

              zIndex: 999,

            }}

          >

            <div

              onClick={(e) => e.stopPropagation()}

              style={{

                width: '100%',

                maxWidth: '960px',

                maxHeight: '90vh',

                overflowY: 'auto',

                backgroundColor: '#131826',

                borderRadius: '16px',

                border: '1px solid rgba(0,255,102,0.3)',

                boxShadow: '0 24px 60px rgba(0,0,0,0.65)',

                padding: '26px',

                position: 'relative',

              }}

            >

              <div

                style={{

                  display: 'flex',

                  justifyContent: 'space-between',

                  alignItems: 'center',

                  gap: '12px',

                  marginBottom: '20px',

                  paddingBottom: '14px',

                  borderBottom: '1px solid rgba(255,255,255,0.08)',

                }}

              >

                <div>

                  <span

                    style={{

                      fontSize: '0.75rem',

                      color: '#00ff66',

                      fontWeight: '800',

                      textTransform: 'uppercase',

                      letterSpacing: '0.6px',

                    }}

                  >

                    {juegoSeleccionado.categoria} â€¢ {juegoSeleccionado.estudio}

                  </span>

                  <h2 style={{ fontSize: '1.7rem', fontWeight: '900', margin: '4px 0 0' }}>

                    {juegoSeleccionado.titulo}

                  </h2>

                </div>

                <button

                  onClick={() => setJuegoSeleccionado(null)}

                  style={{

                    backgroundColor: '#0b0f19',

                    color: '#fff',

                    border: '1px solid rgba(255,255,255,0.18)',

                    borderRadius: '50%',

                    width: '38px',

                    height: '38px',

                    fontSize: '1rem',

                    fontWeight: '800',

                    cursor: 'pointer',

                    flexShrink: 0,

                  }}

                  title="Cerrar ficha"

                >

                  âœ•

                </button>

              </div>

              <div className="steam-modal-layout">

                <div>

                  <div

                    style={{

                      width: '100%',

                      borderRadius: '12px',

                      overflow: 'hidden',

                      marginBottom: '18px',

                      border: '1px solid rgba(255,255,255,0.08)',

                      backgroundColor: '#0b0f19',

                    }}

                  >

                    <img

                      src={juegoSeleccionado.imagen}

                      alt={juegoSeleccionado.titulo}

                      style={{

                        width: '100%',

                        maxHeight: '280px',

                        objectFit: 'cover',

                        display: 'block',

                      }}

                    />

                  </div>

                  <p

                    style={{

                      color: '#cbd5e1',

                      lineHeight: 1.6,

                      fontSize: '0.95rem',

                      marginBottom: '20px',

                    }}

                  >

                    {juegoSeleccionado.descripcion}

                  </p>

                  <div

                    style={{

                      display: 'flex',

                      justifyContent: 'space-between',

                      alignItems: 'center',

                      flexWrap: 'wrap',

                      gap: '14px',

                      backgroundColor: '#0b0f19',

                      padding: '16px 18px',

                      borderRadius: '12px',

                      border: '1px solid rgba(0,255,102,0.22)',

                    }}

                  >

                    <div>

                      <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>Precio</div>

                      <div style={{ fontSize: '1.65rem', fontWeight: '900', color: '#00ff66' }}>

                        {cop(juegoSeleccionado.precio)}

                      </div>

                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>

                      <button

                        type="button"

                        onClick={() => toggleFavorito(juegoSeleccionado)}

                        style={{

                          padding: '10px 16px',

                          backgroundColor: '#131826',

                          color: '#fff',

                          border: '1px solid rgba(255,255,255,0.16)',

                          borderRadius: '8px',

                          fontWeight: '700',

                          fontSize: '0.85rem',

                          cursor: 'pointer',

                        }}

                      >

                        {favoritos.some((f) => f.id === juegoSeleccionado.id)

                          ? 'En favoritos'

                          : 'Favorito'}

                      </button>

                      <button

                        type="button"

                        onClick={() => {

                          const item = juegoSeleccionado;

                          setJuegoSeleccionado(null);

                          agregarAlCarrito(item);

                        }}

                        style={{

                          padding: '11px 20px',

                          backgroundColor: '#00ff66',

                          color: '#0b0f19',

                          border: 'none',

                          borderRadius: '8px',

                          fontWeight: '900',

                          fontSize: '0.88rem',

                          cursor: 'pointer',

                        }}

                      >

                        + Agregar al carrito

                      </button>

                    </div>

                  </div>

                </div>

                <div

                  style={{

                    backgroundColor: '#0b0f19',

                    border: '1px solid rgba(255,255,255,0.08)',

                    borderRadius: '12px',

                    padding: '20px',

                    display: 'flex',

                    flexDirection: 'column',

                    justifyContent: 'space-between',

                    gap: '18px',

                  }}

                >

                  <div>

                    <div

                      style={{

                        fontSize: '0.8rem',

                        color: '#00ff66',

                        fontWeight: '800',

                        textTransform: 'uppercase',

                        letterSpacing: '0.6px',

                        marginBottom: '14px',

                        paddingBottom: '8px',

                        borderBottom: '1px solid rgba(255,255,255,0.08)',

                      }}

                    >

                      Especificaciones del juego

                    </div>

                    <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>

                      <span

                        style={{

                          padding: '4px 10px',

                          borderRadius: '7px',

                          fontSize: '0.76rem',

                          fontWeight: '700',

                          backgroundColor: juegoSeleccionado.modosJuego?.online

                            ? 'rgba(0,255,102,0.14)'

                            : 'rgba(148,163,184,0.12)',

                          color: juegoSeleccionado.modosJuego?.online ? '#00ff66' : '#94a3b8',

                        }}

                      >

                        {juegoSeleccionado.modosJuego?.online ? 'Online' : 'Sin online'}

                      </span>

                      <span

                        style={{

                          padding: '4px 10px',

                          borderRadius: '7px',

                          fontSize: '0.76rem',

                          fontWeight: '700',

                          backgroundColor: juegoSeleccionado.modosJuego?.amigos

                            ? 'rgba(0,191,255,0.15)'

                            : 'rgba(148,163,184,0.12)',

                          color: juegoSeleccionado.modosJuego?.amigos ? '#38bdf8' : '#94a3b8',

                        }}

                      >

                        {juegoSeleccionado.modosJuego?.amigos ? 'Con amigos' : 'Individual'}

                      </span>

                      <span

                        style={{

                          padding: '4px 10px',

                          borderRadius: '7px',

                          fontSize: '0.76rem',

                          fontWeight: '700',

                          backgroundColor: juegoSeleccionado.modosJuego?.local

                            ? 'rgba(124,58,237,0.2)'

                            : 'rgba(148,163,184,0.12)',

                          color: juegoSeleccionado.modosJuego?.local ? '#c4b5fd' : '#94a3b8',

                        }}

                      >

                        {juegoSeleccionado.modosJuego?.local ? 'Local / Offline' : 'En lÃ­nea'}

                      </span>

                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.86rem' }}>

                      <div>

                        <span style={{ color: '#94a3b8' }}>Modos: </span>

                        <strong style={{ color: '#fff' }}>{juegoSeleccionado.modosJuego?.detalle}</strong>

                      </div>

                      <div>

                        <span style={{ color: '#94a3b8' }}>Desarrollador: </span>

                        <strong style={{ color: '#fff' }}>{juegoSeleccionado.estudio}</strong>

                      </div>

                      <div>

                        <span style={{ color: '#94a3b8' }}>CategorÃ­a: </span>

                        <strong style={{ color: '#fff' }}>{juegoSeleccionado.categoria}</strong>

                      </div>

                      <div>

                        <span style={{ color: '#94a3b8' }}>Jugadores: </span>

                        <strong style={{ color: '#fff' }}>

                          {juegoSeleccionado.especificaciones?.jugadores || '1 jugador'}

                        </strong>

                      </div>

                      <div>

                        <span style={{ color: '#94a3b8' }}>Almacenamiento: </span>

                        <strong style={{ color: '#fff' }}>

                          {juegoSeleccionado.especificaciones?.almacenamiento || 'Consultar'}

                        </strong>

                      </div>

                      <div>

                        <span style={{ color: '#94a3b8' }}>Idiomas: </span>

                        <strong style={{ color: '#fff' }}>

                          {juegoSeleccionado.especificaciones?.idioma || 'EspaÃ±ol / InglÃ©s'}

                        </strong>

                      </div>

                      <div>

                        <span style={{ color: '#94a3b8' }}>Formato: </span>

                        <strong style={{ color: '#fff' }}>

                          {juegoSeleccionado.especificaciones?.plataforma || 'PC Digital'}

                        </strong>

                      </div>

                    </div>

                  </div>

                </div>

              </div>

            </div>

          </div>

        )}

        {/* VISTA 2: CARRITO CONECTADO AL BACKEND */}

        {vistaActual === 'carrito' && (

          <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '40px' }}>

            {estaLogueado && !puedeUsarCarritoBackend && (

              <div

                style={{

                  backgroundColor: 'rgba(124,58,237,0.14)',

                  border: '1px solid rgba(124,58,237,0.35)',

                  color: '#e2e8f0',

                  padding: '14px 18px',

                  borderRadius: '12px',

                  marginBottom: '18px',

                  fontSize: '0.88rem',

                }}

              >

                Tu sesiÃ³n actual tiene rol <strong>{rolNormalizado}</strong>. En Elite Games el carrito de compras estÃ¡ habilitado para cuentas <strong>GAMER</strong> o <strong>CLIENTE</strong>.

              </div>

            )}

            {resumenCarrito.avisos?.length > 0 && (

              <div

                style={{

                  backgroundColor: 'rgba(0,191,255,0.12)',

                  border: '1px solid rgba(0,191,255,0.3)',

                  color: '#bae6fd',

                  padding: '12px 16px',

                  borderRadius: '10px',

                  marginBottom: '16px',

                  fontSize: '0.86rem',

                }}

              >

                {resumenCarrito.avisos.map((aviso, idx) => (

                  <div key={idx}>{aviso}</div>

                ))}

              </div>

            )}

            {carrito.length === 0 ? (

              <div

                style={{

                  backgroundColor: 'rgba(13, 18, 30, 0.54)',

                  padding: '50px',

                  borderRadius: '14px',

                  border: '1px solid rgba(255,255,255,0.08)',

                  textAlign: 'center',

                }}

              >

                <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>

                  Tu carrito estÃ¡ vacÃ­o actualmente.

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

                {carrito.map((item) => {

                  const cant = Number(item.cantidad || 1);

                  const subtotalItem = Number(item.subtotalLinea ?? item.precio * cant);

                  return (

                    <div

                      key={item.juegoId ?? item.id}

                      className="hover-scale"

                      style={{

                        backgroundColor: 'rgba(13, 18, 30, 0.54)',

                        padding: '20px 24px',

                        borderRadius: '12px',

                        border: '1px solid rgba(255,255,255,0.08)',

                        display: 'flex',

                        justifyContent: 'space-between',

                        alignItems: 'center',

                        gap: '16px',

                        flexWrap: 'wrap',

                      }}

                    >

                      <div>

                        <div style={{ fontSize: '0.75rem', color: '#00ff66', fontWeight: '700' }}>

                          {item.categoria} â€¢ Unitario: {cop(item.precioUnitario ?? item.precio)}

                        </div>

                        <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: '#fff', margin: '4px 0' }}>

                          {item.titulo}

                        </h3>

                        <div style={{ color: '#00ff66', fontWeight: '800' }}>

                          Subtotal: {cop(subtotalItem)}

                        </div>

                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>

                        <button

                          type="button"

                          disabled={actualizandoCarrito || cant <= 1}

                          onClick={() => cambiarCantidadItem(item, cant - 1)}

                          style={{

                            width: '32px',

                            height: '32px',

                            borderRadius: '8px',

                            border: '1px solid rgba(255,255,255,0.16)',

                            backgroundColor: '#0b0f19',

                            color: '#fff',

                            fontWeight: '800',

                            cursor: actualizandoCarrito || cant <= 1 ? 'not-allowed' : 'pointer',

                          }}

                        >

                          -

                        </button>

                        <span style={{ minWidth: '24px', textAlign: 'center', fontWeight: '800' }}>

                          {cant}

                        </span>

                        <button

                          type="button"

                          disabled={actualizandoCarrito || cant >= 10}

                          onClick={() => cambiarCantidadItem(item, cant + 1)}

                          style={{

                            width: '32px',

                            height: '32px',

                            borderRadius: '8px',

                            border: '1px solid rgba(255,255,255,0.16)',

                            backgroundColor: '#0b0f19',

                            color: '#fff',

                            fontWeight: '800',

                            cursor: actualizandoCarrito || cant >= 10 ? 'not-allowed' : 'pointer',

                          }}

                        >

                          +

                        </button>

                        <button

                          type="button"

                          disabled={actualizandoCarrito}

                          onClick={() => eliminarDelCarrito(item)}

                          className="btn-hover"

                          style={{

                            padding: '8px 16px',

                            backgroundColor: 'rgba(239,68,68,0.1)',

                            color: '#ef4444',

                            border: '1px solid rgba(239,68,68,0.3)',

                            borderRadius: '8px',

                            cursor: actualizandoCarrito ? 'not-allowed' : 'pointer',

                            fontWeight: '700',

                          }}

                        >

                          Eliminar

                        </button>

                      </div>

                    </div>

                  );

                })}

                <div

                  style={{

                    backgroundColor: 'rgba(13, 18, 30, 0.54)',

                    padding: '28px',

                    borderRadius: '14px',

                    border: '1px solid rgba(0,255,102,0.3)',

                    marginTop: '16px',

                    display: 'flex',

                    justifyContent: 'space-between',

                    alignItems: 'center',

                    gap: '16px',

                    flexWrap: 'wrap',

                  }}

                >

                  <div>

                    <div style={{ color: '#94a3b8', fontSize: '0.82rem' }}>

                      Subtotal: {cop(resumenCarrito.subtotal)}

                      {resumenCarrito.descuentos > 0

                        ? ` â€¢ Descuentos: -${cop(resumenCarrito.descuentos)}`

                        : ''}

                      {resumenCarrito.iva > 0 ? ` â€¢ IVA: ${cop(resumenCarrito.iva)}` : ''}

                    </div>

                    <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '4px' }}>

                      Total a pagar

                    </div>

                    <div style={{ fontSize: '1.8rem', fontWeight: '900', color: '#00ff66' }}>

                      {cop(totalCarrito)}

                    </div>

                  </div>

                  <button

                    type="button"

                    disabled={actualizandoCarrito}

                    onClick={procesarPago}

                    className="btn-hover"

                    style={{

                      padding: '14px 28px',

                      backgroundColor: '#00ff66',

                      color: '#0b0f19',

                      border: 'none',

                      borderRadius: '10px',

                      fontWeight: '900',

                      fontSize: '1rem',

                      cursor: actualizandoCarrito ? 'not-allowed' : 'pointer',

                    }}

                  >

                    Procesar Pago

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

                  backgroundColor: 'rgba(13, 18, 30, 0.54)',

                  padding: '50px',

                  borderRadius: '14px',

                  border: '1px solid rgba(255,255,255,0.08)',

                  textAlign: 'center',

                }}

              >

                <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>

                  AÃºn no has realizado ningÃºn pedido.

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

                  Explorar Catalogo

                </button>

              </div>

            ) : (

              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                {pedidos.map((ped) => (

                  <div

                    key={ped.id}

                    className="hover-scale"

                    style={{

                      backgroundColor: 'rgba(13, 18, 30, 0.54)',

                      padding: '24px',

                      borderRadius: '14px',

                      border: '1px solid rgba(255,255,255,0.08)',

                    }}

                  >

                    <div

                      style={{

                        display: 'flex',

                        justifyContent: 'space-between',

                        alignItems: 'center',

                        marginBottom: '12px',

                        paddingBottom: '12px',

                        borderBottom: '1px solid rgba(255,255,255,0.06)',

                      }}

                    >

                      <div>

                        <span style={{ fontWeight: '800', color: '#00ff66' }}>{ped.id}</span>

                        <span style={{ color: '#94a3b8', fontSize: '0.85rem', marginLeft: '12px' }}>

                          {ped.fecha}

                        </span>

                      </div>

                      <span style={{ fontSize: '0.85rem', color: '#00ff66', fontWeight: '700' }}>

                        {ped.estado}

                      </span>

                    </div>

                    <div style={{ marginBottom: '12px', color: '#cbd5e1', fontSize: '0.9rem' }}>

                      {ped.items.map((it) => it.titulo).join(', ')}

                    </div>

                    <div style={{ fontWeight: '900', fontSize: '1.1rem', color: '#fff' }}>

                      Total: {cop(ped.total)}

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

        )}

        {/* VISTA 4: FAVORITOS */}

        {vistaActual === 'favoritos' && (

          <div style={{ maxWidth: '800px', margin: '0 auto', paddingBottom: '40px' }}>

            {favoritos.length === 0 ? (

              <div

                style={{

                  backgroundColor: 'rgba(13, 18, 30, 0.54)',

                  padding: '50px',

                  borderRadius: '14px',

                  border: '1px solid rgba(255,255,255,0.08)',

                  textAlign: 'center',

                }}

              >

                <p style={{ color: '#94a3b8', marginBottom: '20px', fontSize: '1.1rem' }}>

                  No tienes juegos en favoritos todavÃ­a.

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

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px' }}>

                {favoritos.map((juego) => (

                  <div

                    key={juego.id}

                    className="hover-scale"

                    style={{

                      backgroundColor: 'rgba(13, 18, 30, 0.54)',

                      padding: '20px',

                      borderRadius: '12px',

                      border: '1px solid rgba(255,255,255,0.08)',

                      display: 'flex',

                      flexDirection: 'column',

                      justifyContent: 'space-between',

                    }}

                  >

                    <div>

                      <div style={{ fontSize: '0.75rem', color: '#00ff66', fontWeight: '700' }}>

                        {juego.categoria}

                      </div>

                      <h3 style={{ fontSize: '1.1rem', fontWeight: '800', margin: '6px 0 12px' }}>

                        {juego.titulo}

                      </h3>

                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>

                      <span style={{ color: '#00ff66', fontWeight: '900' }}>{cop(juego.precio)}</span>

                      <button

                        onClick={() => agregarAlCarrito(juego)}

                        className="btn-hover"

                        style={{

                          padding: '8px 14px',

                          backgroundColor: '#00ff66',

                          color: '#0b0f19',

                          border: 'none',

                          borderRadius: '8px',

                          fontWeight: '800',

                          fontSize: '0.8rem',

                          cursor: 'pointer',

                        }}

                      >

                        + Agregar

                      </button>

                    </div>

                  </div>

                ))}

              </div>

            )}

          </div>

        )}

        {/* VISTA 5: APARTADO DEDICADO DE AVATARES */}

        {vistaActual === 'avatares' && (

          <div style={{ maxWidth: '760px', margin: '0 auto', paddingBottom: '40px' }}>

            <div

              style={{

                backgroundColor: 'rgba(13, 18, 30, 0.54)',

                padding: '28px',

                borderRadius: '14px',

                border: '1px solid rgba(255,255,255,0.08)',

                display: 'flex',

                flexDirection: 'column',

                gap: '20px',

              }}

            >

              <GaleriaAvataresCirculares

                avatarActual={avatarApartadoTemp}

                onSeleccionarAvatar={(url) => setAvatarApartadoTemp(url)}

                titulo="Selecciona tu avatar circular"

              />

              <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>

                <button

                  type="button"

                  onClick={guardarSoloAvatarDesdeApartado}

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

                  Guardar avatar

                </button>

                <button

                  type="button"

                  onClick={() => setVistaActual('perfil')}

                  className="btn-hover"

                  style={{

                    padding: '12px 20px',

                    backgroundColor: '#1e293b',

                    color: '#cbd5e1',

                    border: '1px solid rgba(255,255,255,0.12)',

                    borderRadius: '8px',

                    fontWeight: '700',

                    cursor: 'pointer',

                  }}

                >

                  Ir a Perfil

                </button>

              </div>

            </div>

          </div>

        )}

        {/* VISTA 6: PQRS */}

        {vistaActual === 'pqrs' && (

          <div style={{ maxWidth: '700px', margin: '0 auto', paddingBottom: '40px' }}>

            <form

              onSubmit={enviarPqrs}

              style={{

                backgroundColor: 'rgba(13, 18, 30, 0.54)',

                padding: '28px',

                borderRadius: '14px',

                border: '1px solid rgba(255,255,255,0.08)',

                display: 'flex',

                flexDirection: 'column',

                gap: '16px',

                marginBottom: '28px',

              }}

            >

              <div>

                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>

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

                  <option value="Peticion">PeticiÃ³n</option>

                  <option value="Queja">Queja</option>

                  <option value="Reclamo">Reclamo</option>

                  <option value="Sugerencia">Sugerencia</option>

                </select>

              </div>

              <div>

                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>

                  Asunto

                </label>

                <input

                  type="text"

                  placeholder="Ej. Consulta sobre clave digital"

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

                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>

                  Mensaje

                </label>

                <textarea

                  rows="4"

                  placeholder="Describe tu solicitud..."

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

                  padding: '12px 24px',

                  backgroundColor: '#00ff66',

                  color: '#0b0f19',

                  border: 'none',

                  borderRadius: '8px',

                  fontWeight: '800',

                  cursor: 'pointer',

                  alignSelf: 'flex-start',

                }}

              >

                Enviar PQRS

              </button>

            </form>

            {pqrsLista.length > 0 && (

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>

                {pqrsLista.map((p) => (

                  <div

                    key={p.id}

                    style={{

                      backgroundColor: 'rgba(13, 18, 30, 0.54)',

                      padding: '18px 22px',

                      borderRadius: '12px',

                      border: '1px solid rgba(255,255,255,0.08)',

                    }}

                  >

                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>

                      <strong style={{ color: '#00ff66' }}>{p.id} â€¢ {p.tipo}</strong>

                      <span style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{p.fecha}</span>

                    </div>

                    <div style={{ fontWeight: '700', marginBottom: '4px' }}>{p.asunto}</div>

                    <div style={{ color: '#cbd5e1', fontSize: '0.9rem' }}>{p.mensaje}</div>

                  </div>

                ))}

              </div>

            )}

          </div>

        )}

        {/* VISTA 7: PERFIL DE USUARIO CON LÃPIZ Y AVATARES CIRCULARES */}

        {vistaActual === 'perfil' && (

          <div style={{ maxWidth: '760px', margin: '0 auto', paddingBottom: '40px' }}>

            <div

              style={{

                backgroundColor: 'rgba(13, 18, 30, 0.54)',

                padding: '32px',

                borderRadius: '14px',

                border: '1px solid rgba(255,255,255,0.08)',

              }}

            >

              <div style={{ display: 'flex', alignItems: 'center', gap: '18px', marginBottom: '12px' }}>

                <AvatarConLapiz

                  src={editando ? avatarUrlTemp : perfil.avatarUrl || AVATAR_INICIAL}

                  alt={perfil.nombre}

                  size={84}

                  tituloLapiz="Cambiar avatar"

                  onClickLapiz={() => {

                    if (!estaLogueado) {

                      solicitarSesionConOpciones('editar tu avatar');

                      return;

                    }

                    if (!editando) {

                      setNombreTemp(perfil.nombre);

                      setAvatarUrlTemp(perfil.avatarUrl || AVATAR_INICIAL);

                      setEditando(true);

                      setMostrarSelectorEnPerfil(true);

                    } else {

                      setMostrarSelectorEnPerfil((prev) => !prev);

                    }

                  }}

                />

                <div>

                  <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '4px' }}>

                    {perfil.nombre}

                  </h2>

                  <div style={{ color: '#94a3b8', fontSize: '0.9rem' }}>

                    {perfil.email} â€¢ Rol: {perfil.rol} â€¢ {nivelActual}

                  </div>

                </div>

              </div>

              <div style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '24px' }}>

                Miembro desde: {perfil.miembroDesde}

              </div>

              {!editando ? (

                <button

                  type="button"

                  onClick={() => {

                    setNombreTemp(perfil.nombre);

                    setAvatarUrlTemp(perfil.avatarUrl || AVATAR_INICIAL);

                    setEditando(true);

                    setMostrarSelectorEnPerfil(false);

                  }}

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

                  Editar avatar y nombre

                </button>

              ) : (

                <form

                  onSubmit={guardarPerfil}

                  style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}

                >

                  <div>

                    <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>

                      Nombre de avatar

                    </label>

                    <input

                      type="text"

                      value={nombreTemp}

                      onChange={(e) => setNombreTemp(e.target.value)}

                      placeholder="Nombre visible en la tienda"

                      style={{

                        width: '100%',

                        padding: '12px 16px',

                        backgroundColor: '#0b0f19',

                        border: '1px solid rgba(255,255,255,0.16)',

                        borderRadius: '8px',

                        color: '#fff',

                        fontSize: '0.95rem',

                        boxSizing: 'border-box',

                      }}

                    />

                  </div>

                  {mostrarSelectorEnPerfil && (

                    <GaleriaAvataresCirculares

                      avatarActual={avatarUrlTemp}

                      onSeleccionarAvatar={(url) => setAvatarUrlTemp(url)}

                      titulo="Toca un avatar para previsualizarlo en tu foto"

                    />

                  )}

                  <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>

                    <button

                      type="submit"

                      className="btn-hover"

                      style={{

                        padding: '12px 22px',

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

                      onClick={() => {

                        setNombreTemp(perfil.nombre);

                        setAvatarUrlTemp(perfil.avatarUrl || AVATAR_INICIAL);

                        setEditando(false);

                        setMostrarSelectorEnPerfil(false);

                      }}

                      className="btn-hover"

                      style={{

                        padding: '12px 20px',

                        backgroundColor: '#1e293b',

                        color: '#cbd5e1',

                        border: '1px solid rgba(255,255,255,0.12)',

                        borderRadius: '8px',

                        fontWeight: '700',

                        cursor: 'pointer',

                      }}

                    >

                      Cancelar

                    </button>

                  </div>

                </form>

              )}

            </div>

          </div>

        )}

      </div>

    </div>

  );

}

