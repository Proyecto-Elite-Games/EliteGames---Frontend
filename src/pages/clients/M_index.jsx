import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import '../../assets/css/elite-dark.css';
import PatternWaves from '../../components/PatternWaves';
import NotificationBell from '../../components/NotificationBell';
import { useNotifications } from '../../context/NotificationsContext';
import isotipoEliteGames from '../../assets/img/elite_games_isotipo.svg';
import MisPedidos from './MisPedidos';
import '../../assets/css/pages/client.css';

const API_BASE =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  'http://127.0.0.1:8000';

const STORAGE_CATALOGO_KEY = 'catalogo_elite_games';
const STORAGE_JUEGOS_PUBLICADOS_KEY = 'elitegames_juegos_publicados_v1';
const STORAGE_PREFS_USUARIO_KEY = 'elitegames_preferencias_usuario';
const STORAGE_FAVORITOS_USUARIO_KEY = 'elitegames_favoritos_usuario_v1';
const STORAGE_PEDIDOS_USUARIO_KEY = 'elitegames_pedidos_usuario_v1';
const STORAGE_CATALOGO_CACHE_KEY = 'elitegames_catalogo_armado_cache_v1';
const STORAGE_IDS_JUEGOS_VISTOS_KEY = 'elitegames_ids_juegos_vistos_v1';

const LIMITE_PQRS_ASUNTO = 120;
const LIMITE_PQRS_MENSAJE = 500;

const TAMANOS_VALIDOS = new Set(['normal', 'destacado', 'vertical', 'cuadrado']);

const normalizarTamano = (juego) => {
  const raw = String(juego?.tamanoTarjeta || juego?.tamano_tarjeta || '')
    .trim()
    .toLowerCase();
  if (TAMANOS_VALIDOS.has(raw)) return raw;
  if (juego?.destacado) return 'destacado';
  return 'normal';
};

const PORTADA_RESPALDO = isotipoEliteGames;

function LogoEliteGames({ size = 38 }) {
  return (
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: '50%',
        background: 'radial-gradient(circle at 35% 30%, #1b1833, #090d16)',
        border: '1.5px solid rgba(168, 85, 247, 0.55)',
        boxShadow: '0 0 14px rgba(168, 85, 247, 0.25)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '3px',
        boxSizing: 'border-box',
        flexShrink: 0,
      }}
    >
      <img
        src={isotipoEliteGames}
        alt="Elite Games"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          display: 'block',
        }}
      />
    </div>
  );
}

const obtenerPortadaJuego = (juego) => {
  const url = String(juego?.imagen || juego?.imagen_url || '').trim();
  return url || PORTADA_RESPALDO;
};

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
  { id: 'ACCION', label: 'Acción' },
  { id: 'CARRERAS', label: 'Carreras' },
  { id: 'DEPORTES', label: 'Deportes' },
  { id: 'ESTRATEGIA', label: 'Estrategia' },
  { id: 'INDIE', label: 'Indie' },
];

const CATEGORIAS_POR_ID = {
  1: 'RPG',
  2: 'ACCION',
  3: 'CARRERAS',
  4: 'DEPORTES',
  5: 'ESTRATEGIA',
  6: 'INDIE',
};

const JUEGOS_BASE = [
  {
    id: 1,
    titulo: 'Cyberpunk 2077',
    categoria: 'RPG',
    estudio: 'CD PROJEKT RED',
    precio: 189900,
    destacado: true,
    tamanoTarjeta: 'destacado',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795652100/Cyberpunk_2077.jpg',
    descripcion:
      'RPG de acción y aventura en mundo abierto ambientado en Night City, una megalópolis obsesionada con el poder, el glamour y las modificaciones corporales.',
    modosJuego: {
      online: false,
      multijugadorLinea: false,
      amigos: false,
      local: true,
      detalle: 'Un jugador (Offline / Local)',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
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
    tamanoTarjeta: 'destacado',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795652161/Elden_Ring.jpg',
    descripcion:
      'Aventura de fantasía oscura en un vasto mundo interconectado con combates exigentes, jefes épicos y exploración libre.',
    modosJuego: {
      online: true,
      multijugadorLinea: true,
      amigos: true,
      local: true,
      detalle: 'Un jugador + Cooperativo / PvP en línea con amigos',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
      almacenamiento: '60 GB disponibles',
      jugadores: '1 - 4 jugadores (Co-op / PvP)',
      entrega: 'Inmediata tras compra',
    },
  },
  {
    id: 3,
    titulo: 'God of War Ragnarök',
    categoria: 'ACCION',
    estudio: 'SANTA MONICA STUDIO',
    precio: 229900,
    destacado: false,
    tamanoTarjeta: 'normal',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795650854/a1849baa4d6ccda5098080ad5097e359.jpg',
    descripcion:
      'Kratos y Atreus emprenden un viaje por los nueve reinos mientras se acerca el Ragnarök, con combates viscerales y narrativa cinematográfica.',
    modosJuego: {
      online: false,
      multijugadorLinea: false,
      amigos: false,
      local: true,
      detalle: 'Un jugador (Historia principal / Local)',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español latino / Castellano',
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
    tamanoTarjeta: 'normal',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651059/1fbbde827fd01ad7c65495dd61895644.jpg',
    descripcion:
      'Mundo abierto en Los Santos y el condado de Blaine con historia para tres protagonistas y acceso a GTA Online.',
    modosJuego: {
      online: true,
      multijugadorLinea: true,
      amigos: true,
      local: true,
      detalle: 'Modo historia local + Multijugador en línea con amigos',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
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
    tamanoTarjeta: 'normal',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651063/98361ca76f315178e0ed212bfb0fd29b.jpg',
    descripcion:
      'Conducción en mundo abierto ambientado en paisajes variados de México con cientos de autos y eventos dinámicos.',
    modosJuego: {
      online: true,
      multijugadorLinea: true,
      amigos: true,
      local: true,
      detalle: 'Un jugador + Convoys y carreras en línea con amigos',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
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
    tamanoTarjeta: 'normal',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651067/4c5773997eaba96fe1bbae242667ffb7.jpg',
    descripcion:
      'Fútbol competitivo con modos carrera, clubes y partidas rápidas para jugar solo, en el mismo equipo local o en línea.',
    modosJuego: {
      online: true,
      multijugadorLinea: true,
      amigos: true,
      local: true,
      detalle: 'Multijugador local (mismo equipo/rival) y en línea con amigos',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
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
    tamanoTarjeta: 'normal',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651072/01d746eef97532f8db1141ce769fc99a.jpg',
    descripcion:
      'Estrategia en tiempo real histórica con campañas épicas, gestión de recursos y batallas tácticas.',
    modosJuego: {
      online: true,
      multijugadorLinea: true,
      amigos: true,
      local: true,
      detalle: 'Campañas local + Batallas en línea con amigos',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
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
    tamanoTarjeta: 'normal',
    imagen: 'https://res.cloudinary.com/ghoav03o/image/upload/v1795651073/6e24b0ab10971eb2affa91484af59161.jpg',
    descripcion:
      'Aventura de acción y plataformas en un reino subterráneo dibujado a mano con exploración profunda y combates precisos.',
    modosJuego: {
      online: false,
      multijugadorLinea: false,
      amigos: false,
      local: true,
      detalle: 'Un jugador (Offline / Local)',
    },
    especificaciones: {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
      almacenamiento: '9 GB disponibles',
      jugadores: '1 jugador',
      entrega: 'Inmediata tras compra',
    },
  },
];

const cop = (v) => '$' + Number(v || 0).toLocaleString('es-CO', { minimumFractionDigits: 0 });

const PRECIOS_REFERENCIA_JUEGOS = {
  cuphead: 49900,
  'gta vi': 299900,
  minecraft: 119900,
  'halo infinite': 149900,
};

const parsearPrecioSeguro = (val) => {
  if (val === undefined || val === null || val === '') return 0;
  if (typeof val === 'number') {
    return Number.isFinite(val) && val > 0 ? val : 0;
  }
  const limpio = String(val).trim().replace(/[^0-9.,-]/g, '');
  if (!limpio) return 0;
  const sinMiles = limpio.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.');
  const num = Number(sinMiles);
  return Number.isFinite(num) && num > 0 ? num : 0;
};

const extraerPrecioDeTexto = (texto) => {
  if (!texto) return 0;
  const match = String(texto).match(/precio\s*:\s*\$?\s*([\d.,]+)/i);
  if (!match) return 0;
  return parsearPrecioSeguro(match[1]);
};

const normalizarEntradaJuego = (item, origen = 'local') => {
  if (!item) return null;
  const titulo = String(item.titulo || item.nombre || '').trim();
  if (!titulo) return null;

  const id = item.id ?? item.idJuego ?? `pub-${Date.now()}`;
  const categoriaRaw =
    item.categoria ||
    CATEGORIAS_POR_ID[Number(item.idCategoria)] ||
    (item.idCategoria ? `CAT. ${item.idCategoria}` : 'ACCION');
  const categoria = String(categoriaRaw).trim().toUpperCase();
  const estudio = String(item.estudio || item.desarrollador || 'ELITE GAMES')
    .trim()
    .toUpperCase();
  const descripcion =
    item.descripcion ||
    `${titulo} disponible en la tienda oficial de Elite Games.`;

  const precioDirecto = parsearPrecioSeguro(item.precio);
  const precioDesc = extraerPrecioDeTexto(descripcion);
  const claveTitulo = titulo.toLowerCase();
  const precioRef =
    PRECIOS_REFERENCIA_JUEGOS[claveTitulo] ||
    Object.entries(PRECIOS_REFERENCIA_JUEGOS).find(([k]) =>
      claveTitulo.includes(k)
    )?.[1] ||
    149900;

  const precio = precioDirecto > 0 ? precioDirecto : precioDesc > 0 ? precioDesc : precioRef;
  const tamanoResuelto = normalizarTamano(item);

  return {
    ...item,
    id,
    idJuego: item.idJuego ?? item.id,
    titulo,
    categoria,
    estudio,
    precio,
    stock_disponible: item.stock_disponible ?? item.stock ?? null,
    destacado: tamanoResuelto === 'destacado',
    tamanoTarjeta: tamanoResuelto,
    imagen: item.imagen_url || item.imagen || '',
    descripcion,
    modosJuego: item.modosJuego || {
      online: true,
      multijugadorLinea: true,
      amigos: true,
      local: true,
      detalle: 'Disponible en catálogo oficial de Elite Games',
    },
    especificaciones: item.especificaciones || {
      plataforma: 'PC Digital (Clave activable)',
      idioma: 'Español, Inglés y más',
      almacenamiento: 'Consultar requisitos',
      jugadores: '1 - 4 jugadores',
      entrega: 'Inmediata tras compra',
    },
    _origen: origen,
  };
};

const obtenerCatalogoConImagenes = (juegosBase) => {
  let overrides = {};
  try {
    overrides = JSON.parse(localStorage.getItem(STORAGE_CATALOGO_KEY) || '{}');
  } catch {
    overrides = {};
  }
  return juegosBase.map((juego) => {
    const custom = overrides?.[juego.id] || {};
    const tamanoResuelto = normalizarTamano({
      ...juego,
      ...custom,
    });
    return {
      ...juego,
      titulo: custom.titulo || juego.titulo,
      imagen: custom.imagen || juego.imagen,
      descripcion: custom.descripcion || juego.descripcion,
      modosJuego: custom.modosJuego || juego.modosJuego,
      especificaciones: custom.especificaciones || juego.especificaciones,
      tamanoTarjeta: tamanoResuelto,
      destacado: tamanoResuelto === 'destacado',
    };
  });
};

const construirCatalogoDesdeFuentes = (itemsBackend = []) => {
  const base = obtenerCatalogoConImagenes(JUEGOS_BASE);
  let publicados = [];
  try {
    publicados = JSON.parse(
      localStorage.getItem(STORAGE_JUEGOS_PUBLICADOS_KEY) || '[]'
    );
  } catch {
    publicados = [];
  }

  const mapaPublicados = new Map(
    (Array.isArray(publicados) ? publicados : []).map((p) => [
      String(p.id ?? p.idJuego),
      p,
    ])
  );

  const mapaBase = new Map(
    base.map((j) => {
      const localPub = mapaPublicados.get(String(j.id));
      const tamanoActualizado = localPub
        ? normalizarTamano(localPub)
        : normalizarTamano(j);
      return [
        String(j.id),
        {
          ...j,
          titulo: localPub?.titulo || j.titulo,
          estudio: localPub?.estudio || j.estudio,
          precio: parsearPrecioSeguro(localPub?.precio) || j.precio,
          imagen: localPub?.imagen || localPub?.imagen_url || j.imagen,
          tamanoTarjeta: tamanoActualizado,
          destacado: tamanoActualizado === 'destacado',
        },
      ];
    })
  );

  const extras = [];
  const idsAgregados = new Set();

  const agregarExtra = (rawItem, origen) => {
    const localMatch = mapaPublicados.get(
      String(rawItem?.idJuego ?? rawItem?.id)
    );
    const fusionado = localMatch
      ? {
          ...rawItem,
          ...localMatch,
          nombre: localMatch.titulo || rawItem.nombre || rawItem.titulo,
          imagen_url:
            localMatch.imagen ||
            localMatch.imagen_url ||
            rawItem.imagen_url ||
            rawItem.imagen,
          tamanoTarjeta: normalizarTamano(localMatch),
        }
      : rawItem;

    const norm = normalizarEntradaJuego(fusionado, origen);
    if (!norm) return;

    const claveId = String(norm.id);
    const claveTitulo = norm.titulo.toLowerCase();

    if (mapaBase.has(claveId)) {
      mapaBase.set(claveId, {
        ...mapaBase.get(claveId),
        ...norm,
        imagen: norm.imagen || mapaBase.get(claveId).imagen,
      });
      return;
    }

    if (idsAgregados.has(claveId)) return;
    const indiceExistente = extras.findIndex(
      (ex) => String(ex.id) === claveId || ex.titulo.toLowerCase() === claveTitulo
    );
    if (indiceExistente >= 0) {
      extras[indiceExistente] = {
        ...extras[indiceExistente],
        ...norm,
        imagen: norm.imagen || extras[indiceExistente].imagen,
      };
      return;
    }

    idsAgregados.add(claveId);
    extras.push(norm);
  };

  if (Array.isArray(itemsBackend)) {
    itemsBackend.forEach((item) => agregarExtra(item, 'api'));
  }

  if (Array.isArray(publicados)) {
    publicados.forEach((pub) => agregarExtra(pub, 'storage'));
  }

  return [...extras, ...Array.from(mapaBase.values())];
};

const resolverPrecioUnitario = (linea, juegoMatch) => {
  const candidatos = [
    linea?.precioUnitario,
    linea?.precio_unitario,
    linea?.precio,
    linea?.precio_cop,
    linea?.valor,
    linea?.price,
    juegoMatch?.precio,
    juegoMatch?.precio_cop,
    juegoMatch?.precioUnitario,
    juegoMatch?.valor,
    juegoMatch?.price,
  ];
  for (const c of candidatos) {
    const p = parsearPrecioSeguro(c);
    if (p > 0) return p;
  }
  const clave = String(linea?.nombre ?? linea?.titulo ?? juegoMatch?.titulo ?? '')
    .trim()
    .toLowerCase();
  if (clave && PRECIOS_REFERENCIA_JUEGOS[clave]) {
    return PRECIOS_REFERENCIA_JUEGOS[clave];
  }
  for (const [k, pRef] of Object.entries(PRECIOS_REFERENCIA_JUEGOS)) {
    if (clave.includes(k)) return pRef;
  }
  return 0;
};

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

const obtenerClaveUsuario = (identificador) => {
  const limpio = String(identificador || '').trim().toLowerCase();
  return limpio || 'default';
};

const leerPreferenciasPersistentes = (identificador) => {
  try {
    const mapa = JSON.parse(localStorage.getItem(STORAGE_PREFS_USUARIO_KEY) || '{}');
    const clave = obtenerClaveUsuario(identificador);
    return mapa[clave] || null;
  } catch {
    return null;
  }
};

const guardarPreferenciasPersistentes = (identificador, prefs) => {
  try {
    const mapa = JSON.parse(localStorage.getItem(STORAGE_PREFS_USUARIO_KEY) || '{}');
    const clave = obtenerClaveUsuario(identificador);
    mapa[clave] = {
      ...(mapa[clave] || {}),
      ...prefs,
    };
    localStorage.setItem(STORAGE_PREFS_USUARIO_KEY, JSON.stringify(mapa));
  } catch {
    // Ignora errores de almacenamiento
  }
};

const leerListaPorUsuario = (storageKey, identificador) => {
  try {
    const mapa = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const clave = obtenerClaveUsuario(identificador);
    const lista = mapa?.[clave];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
};

const guardarListaPorUsuario = (storageKey, identificador, lista) => {
  try {
    const mapa = JSON.parse(localStorage.getItem(storageKey) || '{}');
    const clave = obtenerClaveUsuario(identificador);
    mapa[clave] = Array.isArray(lista) ? lista : [];
    localStorage.setItem(storageKey, JSON.stringify(mapa));
  } catch {
    // Ignora errores de almacenamiento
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

  const id = guardada?.id ?? jwt?.id ?? jwt?.user_id ?? null;
  const email = guardada?.email || jwt?.email || jwt?.sub || 'Sin correo';
  const prefs = leerPreferenciasPersistentes(id ?? email);

  const nombreBackend = [guardada?.first_name, guardada?.last_name]
    .filter(Boolean)
    .join(' ')
    .trim();

  const nombre =
    prefs?.nombre ||
    guardada?.avatarNombre ||
    guardada?.nombre ||
    guardada?.usuario ||
    nombreBackend ||
    guardada?.first_name ||
    jwt?.nombre ||
    jwt?.usuario ||
    'Usuario';

  return {
    id,
    usuario: nombre,
    nombre,
    avatarNombre: nombre,
    avatarUrl: prefs?.avatarUrl || guardada?.avatarUrl || AVATAR_INICIAL,
    email,
    rol: guardada?.rol || guardada?.role || jwt?.rol || jwt?.role || 'CLIENTE',
  };
};

const ajustarAlturaTextarea = (el) => {
  if (!el) return;
  el.style.height = 'auto';
  el.style.height = `${el.scrollHeight}px`;
};

function BotonAlternarNavegacion({ menuArriba, onClick }) {
  const titulo = menuArriba ? 'Mover menú al lateral' : 'Subir menú arriba';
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

const construirCatalogoInicialSinParpadeo = () => {
  try {
    const rawCache = localStorage.getItem(STORAGE_CATALOGO_CACHE_KEY);
    if (rawCache) {
      const parsed = JSON.parse(rawCache);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return construirCatalogoDesdeFuentes(parsed);
      }
    }
  } catch {
    // Ignorar errores de caché
  }
  return construirCatalogoDesdeFuentes([]);
};

export default function M_index() {
  const navigate = useNavigate();
  const notificationsCtx = useNotifications() || {};
  const {
    pqrsList = [],
    crearPqrs,
    sincronizarTodo,
    agregarNotificacionCatalogo,
  } = notificationsCtx;
  const sesionInicial = obtenerSesionUsuario();
  const estaLogueado = Boolean(sesionInicial);

  const [juegosCatalogo, setJuegosCatalogo] = useState(() =>
    construirCatalogoInicialSinParpadeo()
  );
  const [modoVistaCatalogo, setModoVistaCatalogo] = useState('grid'); // 'grid' | 'vertical' | 'compact'
  const [ordenCatalogo, setOrdenCatalogo] = useState('relevancia'); // 'relevancia' | 'precio-asc' | 'precio-desc' | 'titulo-asc'
  const [soloFavoritos, setSoloFavoritos] = useState(false);
  const [refrescandoCatalogo, setRefrescandoCatalogo] = useState(false);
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
  const claveSesionInicial = sesionInicial ? (sesionInicial.id ?? sesionInicial.email ?? 'default') : null;
  const [pedidos, setPedidos] = useState(() =>
    claveSesionInicial ? leerListaPorUsuario(STORAGE_PEDIDOS_USUARIO_KEY, claveSesionInicial) : []
  );
  const [favoritos, setFavoritos] = useState(() =>
    claveSesionInicial ? leerListaPorUsuario(STORAGE_FAVORITOS_USUARIO_KEY, claveSesionInicial) : []
  );
  const [busqueda, setBusqueda] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('Todas');
  const [tipoPqrs, setTipoPqrs] = useState('Petición');
  const [asuntoPqrs, setAsuntoPqrs] = useState('');
  const [mensajePqrs, setMensajePqrs] = useState('');
  const [enviandoPqrs, setEnviandoPqrs] = useState(false);
  const mensajePqrsRef = useRef(null);
  const [menuArriba, setMenuArriba] = useState(false);

  const [alertaTop, setAlertaTop] = useState(null);
  const ultimoAgregarRef = useRef(0);
  const timerAlertaRef = useRef(null);
  const idsJuegosConocidosRef = useRef(null);
  const COOLDOWN_MS = 1500;

  const emitirNotificacionCarrito = useCallback(
    (juego, mensajeTexto) => {
      const tituloNotif = 'Juego añadido al carrito';
      const cuerpoNotif =
        mensajeTexto ||
        `Se añadió "${juego.titulo}" correctamente a tu carrito.`;
      const nuevaNotif = {
        id: `notif-cart-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        tipo: 'carrito',
        titulo: tituloNotif,
        mensaje: cuerpoNotif,
        juegoId: juego.id,
        juegoTitulo: juego.titulo,
        precio: juego.precio,
        imagen: obtenerPortadaJuego(juego),
        leida: false,
        visto: false,
        fecha: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: Date.now(),
      };

      try {
        if (typeof notificationsCtx.agregarNotificacion === 'function') {
          notificationsCtx.agregarNotificacion(nuevaNotif);
        } else if (typeof notificationsCtx.crearNotificacion === 'function') {
          notificationsCtx.crearNotificacion(nuevaNotif);
        } else if (typeof notificationsCtx.pushNotificacion === 'function') {
          notificationsCtx.pushNotificacion(nuevaNotif);
        }
      } catch {
        // Ignorar si el contexto no expone un método directo
      }

      try {
        const sesionActual = obtenerSesionUsuario();
        const idUser = sesionActual?.email
          ? String(sesionActual.email).trim().toLowerCase()
          : sesionActual?.id != null
          ? `id_${String(sesionActual.id).trim()}`
          : 'anonimo';
        const safeId = idUser.replace(/[^a-z0-9._@-]+/g, '_');
        const storageNotifKey = `elitegames_notifications_v1__${safeId}`;

        const raw = localStorage.getItem(storageNotifKey);
        const listaActual = raw ? JSON.parse(raw) : [];
        const listaSegura = Array.isArray(listaActual) ? listaActual : [];
        const actualizada = [nuevaNotif, ...listaSegura].slice(0, 50);
        localStorage.setItem(storageNotifKey, JSON.stringify(actualizada));
        window.dispatchEvent(
          new CustomEvent('elitegames:nueva-notificacion', { detail: nuevaNotif })
        );
      } catch {
        // Ignorar errores de almacenamiento
      }
    },
    [notificationsCtx]
  );

  const mostrarAlertaTop = useCallback((tipo, titulo, mensaje, duracion = 2400) => {
    setAlertaTop({ tipo, titulo, mensaje });
    if (timerAlertaRef.current) {
      clearTimeout(timerAlertaRef.current);
    }
    timerAlertaRef.current = setTimeout(() => {
      setAlertaTop(null);
    }, duracion);
  }, []);

  const notificarJuegosNuevos = useCallback(
    (listaJuegos) => {
      const listaSegura = Array.isArray(listaJuegos) ? listaJuegos : [];
      const idsActuales = new Set(listaSegura.map((j) => String(j.id)));

      if (idsJuegosConocidosRef.current === null) {
        let vistosPrevios = [];
        try {
          const rawVistos = localStorage.getItem(STORAGE_IDS_JUEGOS_VISTOS_KEY);
          vistosPrevios = rawVistos ? JSON.parse(rawVistos) : [];
        } catch {
          vistosPrevios = [];
        }

        if (Array.isArray(vistosPrevios) && vistosPrevios.length > 0) {
          const setPrevio = new Set(vistosPrevios.map(String));
          const nuevosTrasRecarga = listaSegura.filter(
            (j) => !setPrevio.has(String(j.id))
          );
          if (
            nuevosTrasRecarga.length > 0 &&
            typeof agregarNotificacionCatalogo === 'function'
          ) {
            nuevosTrasRecarga.forEach((juego) => {
              agregarNotificacionCatalogo(juego);
            });
          }
        }

        idsJuegosConocidosRef.current = idsActuales;
        try {
          localStorage.setItem(
            STORAGE_IDS_JUEGOS_VISTOS_KEY,
            JSON.stringify(Array.from(idsActuales))
          );
        } catch {
          // Ignorar errores de cuota
        }
        return;
      }

      const nuevos = listaSegura.filter(
        (j) => !idsJuegosConocidosRef.current.has(String(j.id))
      );

      if (nuevos.length > 0 && typeof agregarNotificacionCatalogo === 'function') {
        nuevos.forEach((juego) => {
          agregarNotificacionCatalogo(juego);
        });
      }

      idsJuegosConocidosRef.current = idsActuales;
      try {
        localStorage.setItem(
          STORAGE_IDS_JUEGOS_VISTOS_KEY,
          JSON.stringify(Array.from(idsActuales))
        );
      } catch {
        // Ignorar errores de cuota
      }
    },
    [agregarNotificacionCatalogo]
  );

  const refrescarCatalogo = useCallback(async () => {
    setRefrescandoCatalogo(true);
    let catalogoArmado = construirCatalogoInicialSinParpadeo();
    setJuegosCatalogo(catalogoArmado);

    try {
      const baseUrl = String(API_BASE).replace(/\/+$/, '');
      const urlJuegos = baseUrl.endsWith('/api/v1')
        ? `${baseUrl}/juegos`
        : `${baseUrl}/api/v1/juegos`;
      const res = await fetch(urlJuegos, {
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        const itemsApi = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : [];
        catalogoArmado = construirCatalogoDesdeFuentes(itemsApi);
        setJuegosCatalogo(catalogoArmado);
        try {
          localStorage.setItem(
            STORAGE_CATALOGO_CACHE_KEY,
            JSON.stringify(catalogoArmado)
          );
        } catch {
          // Ignorar errores de cuota
        }
      }
    } catch {
      // Mantiene catálogo base + publicados locales si el backend no responde
    }

    notificarJuegosNuevos(catalogoArmado);
    setRefrescandoCatalogo(false);
  }, [notificarJuegosNuevos]);

  useEffect(() => {
    refrescarCatalogo();

    const onStorage = (e) => {
      if (
        !e?.key ||
        e.key === STORAGE_JUEGOS_PUBLICADOS_KEY ||
        e.key === STORAGE_CATALOGO_KEY
      ) {
        refrescarCatalogo();
      }
    };

    const onFocus = () => {
      refrescarCatalogo();
    };

    const intervalo = setInterval(() => {
      refrescarCatalogo();
    }, 30000);

    window.addEventListener('elitegames:nuevo-juego', refrescarCatalogo);
    window.addEventListener('storage', onStorage);
    window.addEventListener('focus', onFocus);

    return () => {
      clearInterval(intervalo);
      window.removeEventListener('elitegames:nuevo-juego', refrescarCatalogo);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('focus', onFocus);
    };
  }, [refrescarCatalogo]);

  useEffect(() => {
    if (vistaActual === 'pqrs') {
      ajustarAlturaTextarea(mensajePqrsRef.current);
    }
  }, [vistaActual, mensajePqrs]);

  useEffect(() => {
    return () => {
      if (timerAlertaRef.current) {
        clearTimeout(timerAlertaRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!juegoSeleccionado) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        setJuegoSeleccionado(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [juegoSeleccionado]);

  const [perfil, setPerfil] = useState({
    id: sesionInicial?.id ?? null,
    nombre: sesionInicial?.usuario || 'Invitado',
    avatarUrl: sesionInicial?.avatarUrl || AVATAR_INICIAL,
    email: sesionInicial?.email || 'Sin sesión iniciada',
    rol: sesionInicial?.rol ? String(sesionInicial.rol).toUpperCase() : 'INVITADO',
    miembroDesde: 'Noviembre 2026',
  });

  const identificadorUsuario = estaLogueado
    ? perfil.id ?? perfil.email ?? 'default'
    : null;

  useEffect(() => {
    if (!identificadorUsuario) {
      setFavoritos([]);
      setPedidos([]);
      return;
    }
    setFavoritos(leerListaPorUsuario(STORAGE_FAVORITOS_USUARIO_KEY, identificadorUsuario));
    setPedidos(leerListaPorUsuario(STORAGE_PEDIDOS_USUARIO_KEY, identificadorUsuario));
  }, [identificadorUsuario]);

  const rolNormalizado = String(perfil.rol || '').toUpperCase();
  const puedeUsarCarritoBackend =
    estaLogueado && (rolNormalizado === 'GAMER' || rolNormalizado === 'CLIENTE');

  const [editando, setEditando] = useState(false);
  const [mostrarSelectorEnPerfil, setMostrarSelectorEnPerfil] = useState(false);
  const [nombreTemp, setNombreTemp] = useState(perfil.nombre);
  const [avatarUrlTemp, setAvatarUrlTemp] = useState(perfil.avatarUrl);
  const [avatarApartadoTemp, setAvatarApartadoTemp] = useState(perfil.avatarUrl);

  const normalizarRespuestaCarrito = (data) => {
    const fuente =
      data && typeof data === 'object' && !Array.isArray(data)
        ? data.carrito && typeof data.carrito === 'object'
          ? data.carrito
          : data.data && typeof data.data === 'object'
          ? data.data
          : data
        : {};
    const rawLineas = Array.isArray(fuente?.lineas)
      ? fuente.lineas
      : Array.isArray(fuente?.items)
      ? fuente.items
      : [];
    const lineasBackend = rawLineas.map((l) => ({
      juegoId: l?.juegoId ?? l?.juego_id ?? l?.id,
      nombre: l?.nombre ?? l?.titulo ?? l?.juego_nombre,
      cantidad: l?.cantidad ?? 1,
      precioUnitario: l?.precioUnitario ?? l?.precio_unitario ?? l?.precio,
      subtotalLinea: l?.subtotalLinea ?? l?.subtotal_linea ?? l?.subtotal,
    }));
    const itemsMapeados = lineasBackend.map((linea) => {
      const tituloCandidato = String(linea.nombre || '').trim().toLowerCase();
      const juegoMatch = juegosCatalogo.find(
        (j) =>
          String(j.id) === String(linea.juegoId) ||
          (tituloCandidato && String(j.titulo || '').trim().toLowerCase() === tituloCandidato)
      );
      const cantidad = Math.max(1, Number(linea.cantidad || 1) || 1);
      const precioUnitario = resolverPrecioUnitario(linea, juegoMatch);
      const subtotalBackend = parsearPrecioSeguro(linea.subtotalLinea);
      const subtotalLinea = subtotalBackend > 0 ? subtotalBackend : precioUnitario * cantidad;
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

    const sumaItems = itemsMapeados.reduce((acc, it) => acc + Number(it.subtotalLinea || 0), 0);
    const subtotalBackendTotal = parsearPrecioSeguro(fuente?.subtotal);
    const subtotalCalculado = subtotalBackendTotal > 0 ? subtotalBackendTotal : sumaItems;
    const descuentosCalculados = parsearPrecioSeguro(fuente?.descuentos);
    const ivaCalculado = parsearPrecioSeguro(fuente?.iva);
    const totalBackend = parsearPrecioSeguro(fuente?.total);
    const totalCalculado =
      totalBackend > 0
        ? totalBackend
        : Math.max(0, subtotalCalculado - descuentosCalculados + ivaCalculado);

    setCarrito(itemsMapeados);
    setResumenCarrito({
      pedidoId: fuente?.pedidoId ?? fuente?.pedido_id ?? null,
      subtotal: subtotalCalculado,
      descuentos: descuentosCalculados,
      iva: ivaCalculado,
      total: totalCalculado,
      avisos: Array.isArray(fuente?.avisos) ? fuente.avisos : [],
      mensaje: fuente?.mensaje || data?.mensaje || null,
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
        const idBackend = data.id ?? perfil.id;
        const emailBackend = data.email || perfil.email;
        const prefsGuardadas = leerPreferenciasPersistentes(idBackend ?? emailBackend);

        const nombreBackend = [data.first_name, data.last_name]
          .filter(Boolean)
          .join(' ')
          .trim();

        const nombreAvatar =
          prefsGuardadas?.nombre ||
          sesionGuardada?.avatarNombre ||
          nombreBackend ||
          data.first_name ||
          data.nombre ||
          data.usuario ||
          perfil.nombre;

        const avatarImg =
          prefsGuardadas?.avatarUrl ||
          sesionGuardada?.avatarUrl ||
          perfil.avatarUrl ||
          AVATAR_INICIAL;

        const rolBackend = String(data.role || data.rol || perfil.rol).toUpperCase();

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

        guardarPreferenciasPersistentes(idBackend ?? emailBackend, {
          nombre: nombreAvatar,
          avatarUrl: avatarImg,
        });

        localStorage.setItem(
          'usuario_elite',
          JSON.stringify({
            ...(sesionGuardada || {}),
            id: idBackend,
            first_name: data.first_name ?? sesionGuardada?.first_name,
            last_name: data.last_name ?? sesionGuardada?.last_name,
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
    const identificador = perfil.id ?? sesionPrevia.id ?? perfil.email ?? sesionPrevia.email;

    guardarPreferenciasPersistentes(identificador, {
      nombre: nuevoNombre,
      avatarUrl: nuevaUrl,
    });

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
        title: 'Nombre vacío',
        text: 'Escribe un nombre de avatar válido antes de guardar.',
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

  const enviarPqrs = async (e) => {
    e.preventDefault();
    if (!estaLogueado) {
      solicitarSesionConOpciones('enviar una solicitud PQRS');
      return;
    }
    const asuntoLimpio = asuntoPqrs.trim().slice(0, LIMITE_PQRS_ASUNTO);
    const mensajeLimpio = mensajePqrs.trim().slice(0, LIMITE_PQRS_MENSAJE);
    if (!asuntoLimpio || !mensajeLimpio) {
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
    if (enviandoPqrs) return;
    setEnviandoPqrs(true);
    try {
      await crearPqrs({
        tipo: tipoPqrs,
        asunto: asuntoLimpio,
        mensaje: mensajeLimpio,
        usuario_nombre: perfil.nombre,
      });
      setAsuntoPqrs('');
      setMensajePqrs('');
      if (mensajePqrsRef.current) {
        mensajePqrsRef.current.style.height = 'auto';
      }
      Swal.fire({
        icon: 'success',
        title: 'Solicitud enviada',
        text: 'Tu solicitud PQRS ha sido enviada y notificada al administrador.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#00ff66',
      });
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error al enviar PQRS',
        text: err?.message || 'No se pudo enviar tu solicitud PQRS.',
        background: '#131826',
        color: '#ffffff',
        confirmButtonColor: '#7c3aed',
      });
    } finally {
      setEnviandoPqrs(false);
    }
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

    const ahora = Date.now();
    if (ahora - ultimoAgregarRef.current < COOLDOWN_MS) {
      mostrarAlertaTop(
        'espera',
        'Espera unos segundos',
        'Espera unos segundos antes de volver a agregar juegos.',
        1800
      );
      return;
    }

    if (actualizandoCarrito) {
      mostrarAlertaTop(
        'espera',
        'Espera unos segundos',
        'Espera unos segundos mientras se completa la acción anterior.',
        1800
      );
      return;
    }

    ultimoAgregarRef.current = ahora;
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
          juegoId: Number.isNaN(Number(juego.id)) ? juego.id : Number(juego.id),
          cantidad: 1,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || data?.message || 'No se pudo agregar al carrito.');
      }
      const tieneEstructuraCarrito =
        Array.isArray(data?.lineas) ||
        Array.isArray(data?.items) ||
        Array.isArray(data?.carrito?.lineas) ||
        Array.isArray(data?.carrito?.items) ||
        Array.isArray(data?.data?.lineas) ||
        Array.isArray(data?.data?.items);

      if (tieneEstructuraCarrito) {
        normalizarRespuestaCarrito(data);
      }
      await new Promise((r) => setTimeout(r, 120));
      await consultarCarritoBackend();
      const mensajeFinal =
        data?.mensaje || `${juego.titulo} se añadió correctamente al carrito.`;
      emitirNotificacionCarrito(juego, mensajeFinal);
      mostrarAlertaTop(
        'ok',
        'Agregado al carrito',
        mensajeFinal,
        2200
      );
    } catch (err) {
      mostrarAlertaTop(
        'error',
        'Error al agregar',
        err.message || 'No se pudo agregar el juego al carrito.',
        2500
      );
    } finally {
      setActualizandoCarrito(false);
    }
  };

  const cambiarCantidadItem = async (item, nuevaCantidad) => {
    if (nuevaCantidad < 1 || nuevaCantidad > 10 || actualizandoCarrito) return;
    const juegoId = item.juegoId ?? item.id;
    const token = obtenerToken();
    const baseUrl = String(API_BASE).replace(/\/+$/, '');
    if (!puedeUsarCarritoBackend || !token || Number.isNaN(Number(juegoId))) {
      setCarrito((prev) =>
        prev.map((it) =>
          String(it.juegoId ?? it.id) === String(juegoId)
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
      } else {
        await consultarCarritoBackend();
      }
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
    const juegoId = item.juegoId ?? item.id;
    const token = obtenerToken();
    const baseUrl = String(API_BASE).replace(/\/+$/, '');
    if (!puedeUsarCarritoBackend || !token || Number.isNaN(Number(juegoId))) {
      setCarrito((prev) => prev.filter((it) => String(it.juegoId ?? it.id) !== String(juegoId)));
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
      } else {
        await consultarCarritoBackend();
      }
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
    const existe = favoritos.some((f) => String(f.id) === String(juego.id));
    const siguienteFavoritos = existe
      ? favoritos.filter((f) => String(f.id) !== String(juego.id))
      : [...favoritos, juego];
    setFavoritos(siguienteFavoritos);
    if (identificadorUsuario) {
      guardarListaPorUsuario(STORAGE_FAVORITOS_USUARIO_KEY, identificadorUsuario, siguienteFavoritos);
    }
  };

  const sumaCarritoLocal = carrito.reduce((acc, item) => {
    const cant = Math.max(1, Number(item.cantidad || 1) || 1);
    const unit = resolverPrecioUnitario(item, null);
    const sub = parsearPrecioSeguro(item.subtotalLinea);
    return acc + (sub > 0 ? sub : unit * cant);
  }, 0);

  const totalCarrito =
    carrito.length === 0
      ? 0
      : sumaCarritoLocal > 0
      ? sumaCarritoLocal
      : parsearPrecioSeguro(resumenCarrito.total);

  const subtotalVisible =
    sumaCarritoLocal > 0 ? sumaCarritoLocal : parsearPrecioSeguro(resumenCarrito.subtotal);

  const procesarPago = () => {
    if (!estaLogueado) {
      solicitarSesionConOpciones('realizar esta compra');
      return;
    }
    if (carrito.length === 0) return;
    const itemsCongelados = carrito.map((item) => {
      const cant = Math.max(1, Number(item.cantidad || 1) || 1);
      const unit = resolverPrecioUnitario(item, null);
      const subBackend = parsearPrecioSeguro(item.subtotalLinea);
      const subFinal = subBackend > 0 ? subBackend : unit * cant;
      return {
        ...item,
        cantidad: cant,
        precioUnitario: unit,
        precio: unit,
        subtotalLinea: subFinal,
        imagen: obtenerPortadaJuego(item),
      };
    });
    const totalCongelado =
      itemsCongelados.reduce((acc, it) => acc + Number(it.subtotalLinea || 0), 0) || totalCarrito;

    const nuevoPedido = {
      id: 'PED-' + Math.floor(100000 + Math.random() * 900000),
      fecha: new Date().toLocaleDateString(),
      items: itemsCongelados,
      total: totalCongelado,
      estado: 'Completado (Clave Digital Generada)',
    };
    const nuevosPedidos = [nuevoPedido, ...pedidos];
    setPedidos(nuevosPedidos);
    if (identificadorUsuario) {
      guardarListaPorUsuario(STORAGE_PEDIDOS_USUARIO_KEY, identificadorUsuario, nuevosPedidos);
    }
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
      text: `Compra realizada con éxito. Has subido a ${nuevoLv}.`,
      background: '#131826',
      color: '#ffffff',
      confirmButtonColor: '#00ff66',
    });
    setVistaActual('pedidos');
  };

  const cerrarSesionYSale = () => {
    const claveActual = perfil.id ?? perfil.email;
    const prefsActuales = leerPreferenciasPersistentes(claveActual);
    if (perfil.nombre || perfil.avatarUrl) {
      guardarPreferenciasPersistentes(claveActual, {
        nombre: prefsActuales?.nombre || perfil.nombre,
        avatarUrl: prefsActuales?.avatarUrl || perfil.avatarUrl,
      });
    }
    if (claveActual) {
      guardarListaPorUsuario(STORAGE_FAVORITOS_USUARIO_KEY, claveActual, favoritos);
      guardarListaPorUsuario(STORAGE_PEDIDOS_USUARIO_KEY, claveActual, pedidos);
    }

    localStorage.removeItem('usuario_elite');
    localStorage.removeItem('access_token');
    localStorage.removeItem('token');
    localStorage.removeItem('auth_token');
    window.dispatchEvent(new Event('elitegames:cuenta-cambiada'));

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
    setFavoritos([]);
    setPedidos([]);

    navigate('/login');
  };

  const juegosFiltrados = juegosCatalogo
    .filter((j) => {
      const q = busqueda.trim().toLowerCase();
      const coincideTexto =
        !q ||
        j.titulo.toLowerCase().includes(q) ||
        j.categoria.toLowerCase().includes(q) ||
        j.estudio.toLowerCase().includes(q);
      const coincideCategoria =
        categoriaSeleccionada === 'Todas' ||
        j.categoria.toUpperCase() === categoriaSeleccionada.toUpperCase();
      const coincideFavorito =
        !soloFavoritos || favoritos.some((f) => String(f.id) === String(j.id));
      return coincideTexto && coincideCategoria && coincideFavorito;
    })
    .sort((a, b) => {
      if (ordenCatalogo === 'precio-asc') {
        return Number(a.precio || 0) - Number(b.precio || 0);
      }
      if (ordenCatalogo === 'precio-desc') {
        return Number(b.precio || 0) - Number(a.precio || 0);
      }
      if (ordenCatalogo === 'titulo-asc') {
        return String(a.titulo || '').localeCompare(String(b.titulo || ''), 'es');
      }
      return 0;
    });

  const opcionesNav = [
    { id: 'catalogo', label: 'Catalogo', badge: 0 },
    { id: 'carrito', label: 'Carrito', badge: carrito.length },
    { id: 'pedidos', label: 'Mis pedidos', badge: pedidos.length },
    { id: 'favoritos', label: 'Favoritos', badge: favoritos.length },
    { id: 'avatares', label: 'Avatares', badge: 0 },
    { id: 'pqrs', label: 'PQRS', badge: pqrsList.length },
  ];

  const manejarClickNav = (id) => {
    if (id === 'avatares') {
      setAvatarApartadoTemp(perfil.avatarUrl || AVATAR_INICIAL);
    }
    if (id === 'catalogo') {
      refrescarCatalogo();
    }
    if (id === 'pqrs' && typeof sincronizarTodo === 'function') {
      sincronizarTodo({ mostrarCargando: false, forzar: true });
    }
    setVistaActual(id);
  };

  const estilosAlertaTop =
    alertaTop?.tipo === 'espera'
      ? {
          backgroundColor: 'rgba(69, 26, 3, 0.96)',
          border: '1px solid rgba(251, 191, 36, 0.65)',
          color: '#fde68a',
          badgeColor: '#fbbf24',
        }
      : alertaTop?.tipo === 'error'
      ? {
          backgroundColor: 'rgba(69, 10, 10, 0.96)',
          border: '1px solid rgba(248, 113, 113, 0.65)',
          color: '#fecaca',
          badgeColor: '#f87171',
        }
      : {
          backgroundColor: 'rgba(6, 46, 26, 0.96)',
          border: '1px solid rgba(0, 255, 102, 0.55)',
          color: '#dcfce7',
          badgeColor: '#00ff66',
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
      {alertaTop && (
        <div
          role="status"
          aria-live="polite"
          style={{
            position: 'fixed',
            top: '16px',
            left: '50%',
            transform: 'translateX(-50%)',
            width: 'min(92vw, 960px)',
            zIndex: 10000,
            pointerEvents: 'none',
            padding: '13px 22px',
            borderRadius: '12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '16px',
            boxShadow: '0 12px 30px rgba(0, 0, 0, 0.55)',
            backdropFilter: 'blur(8px)',
            ...estilosAlertaTop,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <span
              style={{
                fontWeight: '900',
                fontSize: '0.92rem',
                color: estilosAlertaTop.badgeColor,
                textTransform: 'uppercase',
                letterSpacing: '0.4px',
              }}
            >
              {alertaTop.titulo}
            </span>
            <span style={{ fontSize: '0.9rem', fontWeight: '600' }}>
              {alertaTop.mensaje}
            </span>
          </div>
          <span
            style={{
              fontSize: '0.76rem',
              fontWeight: '800',
              opacity: 0.85,
              whiteSpace: 'nowrap',
            }}
          >
            {alertaTop.tipo === 'espera' ? 'Espera unos segundos' : 'Catálogo'}
          </span>
        </div>
      )}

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

      {/* MENÚ DE NAVEGACIÓN (LATERAL O SUPERIOR) */}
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
              <LogoEliteGames size={36} />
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
                {estaLogueado ? 'Cerrar sesión' : 'Iniciar sesión'}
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
                <LogoEliteGames size={38} />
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
                {estaLogueado ? 'Cerrar sesión' : 'Iniciar sesión'}
              </button>
            </div>
          </>
        )}
      </div>

      {/* CONTENIDO PRINCIPAL CON SCROLL INDEPENDIENTE */}
      <div
        className="elite-modal-scroll"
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
              {vistaActual === 'favoritos' && 'Tus títulos guardados con acceso rápido.'}
              {vistaActual === 'avatares' && 'Elige el avatar circular que representará tu cuenta en Elite Games.'}
              {vistaActual === 'pqrs' && 'Envíanos tus peticiones, quejas, reclamos o sugerencias.'}
              {vistaActual === 'perfil' && 'Gestiona tu avatar de tienda y nivel de cuenta.'}
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                position: 'relative',
                zIndex: 2,
                opacity: juegoSeleccionado ? 0 : 1,
                pointerEvents: juegoSeleccionado ? 'none' : 'auto',
              }}
            >
              <NotificationBell />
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
              title={estaLogueado ? 'Ver perfil de usuario' : 'Iniciar sesión'}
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
                  • {estaLogueado ? nivelActual : 'Invitado'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* VISTA 1: CATÁLOGO CON TAMAÑOS MÚLTIPLES Y VISTA VERTICAL */}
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
                  placeholder="Buscar juegos por título o categoría..."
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
                    title="Limpiar búsqueda"
                  >
                    ✕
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

                <button
                  type="button"
                  onClick={() => {
                    if (!estaLogueado) {
                      solicitarSesionConOpciones('filtrar por tus juegos favoritos');
                      return;
                    }
                    setSoloFavoritos((prev) => !prev);
                  }}
                  className="btn-hover"
                  style={{
                    padding: '9px 15px',
                    backgroundColor: soloFavoritos
                      ? 'rgba(0, 255, 102, 0.16)'
                      : 'rgba(19, 24, 38, 0.78)',
                    color: soloFavoritos ? '#00ff66' : '#cbd5e1',
                    border: soloFavoritos
                      ? '1px solid #00ff66'
                      : '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '999px',
                    fontWeight: '700',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    letterSpacing: '0.3px',
                  }}
                >
                  {soloFavoritos ? '♥ Favoritos activos' : '♥ Solo favoritos'}
                </button>

                <select
                  aria-label="Ordenar catálogo"
                  value={ordenCatalogo}
                  onChange={(e) => setOrdenCatalogo(e.target.value)}
                  style={{
                    padding: '9px 14px',
                    backgroundColor: 'rgba(19, 24, 38, 0.88)',
                    color: '#e2e8f0',
                    border: '1px solid rgba(255,255,255,0.14)',
                    borderRadius: '999px',
                    fontWeight: '700',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="relevancia">Orden: Destacados</option>
                  <option value="precio-asc">Precio: Menor a mayor</option>
                  <option value="precio-desc">Precio: Mayor a menor</option>
                  <option value="titulo-asc">Nombre: A - Z</option>
                </select>

                <button
                  type="button"
                  onClick={() =>
                    setModoVistaCatalogo((prev) =>
                      prev === 'grid'
                        ? 'vertical'
                        : prev === 'vertical'
                        ? 'compact'
                        : 'grid'
                    )
                  }
                  className="btn-hover"
                  style={{
                    padding: '9px 15px',
                    backgroundColor:
                      modoVistaCatalogo !== 'grid'
                        ? 'rgba(56, 189, 248, 0.16)'
                        : 'rgba(19, 24, 38, 0.78)',
                    color: modoVistaCatalogo !== 'grid' ? '#38bdf8' : '#cbd5e1',
                    border:
                      modoVistaCatalogo !== 'grid'
                        ? '1px solid #38bdf8'
                        : '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '999px',
                    fontWeight: '700',
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                    letterSpacing: '0.3px',
                  }}
                >
                  {modoVistaCatalogo === 'grid'
                    ? 'Vista: Cuadrícula'
                    : modoVistaCatalogo === 'vertical'
                    ? 'Vista: Vertical'
                    : 'Vista: Compacta'}
                </button>

                <button
                  type="button"
                  disabled={refrescandoCatalogo}
                  onClick={() => refrescarCatalogo()}
                  className="btn-hover"
                  title="Actualizar catálogo"
                  style={{
                    padding: '9px 14px',
                    backgroundColor: 'rgba(19, 24, 38, 0.78)',
                    color: '#cbd5e1',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '999px',
                    fontWeight: '700',
                    fontSize: '0.82rem',
                    cursor: refrescandoCatalogo ? 'not-allowed' : 'pointer',
                  }}
                >
                  {refrescandoCatalogo ? 'Actualizando...' : '↻ Refrescar'}
                </button>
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
                <p style={{ color: '#94a3b8', fontSize: '1.1rem', marginBottom: '18px' }}>
                  No se encontraron juegos que coincidan con tu búsqueda o filtros.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBusqueda('');
                    setCategoriaSeleccionada('Todas');
                    setSoloFavoritos(false);
                    setOrdenCatalogo('relevancia');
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
                  Limpiar filtros
                </button>
              </div>
            ) : (
              <div
                className={modoVistaCatalogo === 'grid' ? 'steam-grid' : ''}
                style={
                  modoVistaCatalogo === 'vertical'
                    ? {
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                        gap: '22px',
                        alignItems: 'stretch',
                      }
                    : modoVistaCatalogo === 'compact'
                    ? {
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
                        gap: '14px',
                        alignItems: 'stretch',
                      }
                    : undefined
                }
              >
                {juegosFiltrados.map((juego) => {
                  const esFavorito = favoritos.some(
                    (f) => String(f.id) === String(juego.id)
                  );
                  const tamanoJuego = normalizarTamano(juego);
                  const tamanoEfectivo =
                    modoVistaCatalogo === 'vertical' ? 'vertical' : tamanoJuego;

                  const esCompacto = modoVistaCatalogo === 'compact';
                  const esVertical = tamanoEfectivo === 'vertical';
                  const esCuadrado = tamanoEfectivo === 'cuadrado';
                  const esDestacado = !esCompacto && tamanoEfectivo === 'destacado';

                  const alturaImagen = esCompacto
                    ? '120px'
                    : esVertical
                    ? '430px'
                    : esCuadrado
                    ? '280px'
                    : esDestacado
                    ? '330px'
                    : '265px';

                  const ajusteImagen = esVertical ? 'contain' : 'cover';
                  const portadaSrc = obtenerPortadaJuego(juego);
                  const esRespaldoInicial = portadaSrc === PORTADA_RESPALDO;

                  const bordeTarjeta = esDestacado
                    ? '1px solid rgba(0,255,102,0.3)'
                    : esVertical
                    ? '1px solid rgba(56, 189, 248, 0.28)'
                    : esCuadrado
                    ? '1px solid rgba(168, 85, 247, 0.28)'
                    : '1px solid rgba(255,255,255,0.08)';

                  const insigniaTamano = esDestacado
                    ? {
                        texto: 'Destacado',
                        bg: 'rgba(0,255,102,0.16)',
                        color: '#00ff66',
                      }
                    : esVertical
                    ? {
                        texto: 'Vertical',
                        bg: 'rgba(56, 189, 248, 0.16)',
                        color: '#38bdf8',
                      }
                    : esCuadrado
                    ? {
                        texto: 'Cuadrado',
                        bg: 'rgba(168, 85, 247, 0.18)',
                        color: '#d8b4fe',
                      }
                    : null;

                  return (
                    <div
                      key={juego.id}
                      onClick={() => setJuegoSeleccionado(juego)}
                      className={`hover-scale ${esDestacado ? 'steam-card-featured' : ''}`}
                      style={{
                        backgroundColor: 'rgba(13, 18, 30, 0.54)',
                        borderRadius: '16px',
                        border: bordeTarjeta,
                        overflow: 'hidden',
                        padding: esDestacado ? '6px' : '5px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative',
                        cursor: 'pointer',
                        boxShadow: '0 10px 28px rgba(0,0,0,0.42)',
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
                            height: alturaImagen,
                            overflow: 'hidden',
                            borderRadius: '12px',
                            backgroundColor: '#0b0f19',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <img
                            src={portadaSrc}
                            alt={juego.titulo}
                            onError={(e) => {
                              if (e.currentTarget.src !== PORTADA_RESPALDO) {
                                e.currentTarget.src = PORTADA_RESPALDO;
                                e.currentTarget.style.objectFit = 'contain';
                                e.currentTarget.style.padding = '24px';
                              }
                            }}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: esRespaldoInicial ? 'contain' : ajusteImagen,
                              objectPosition: 'center 20%',
                              padding: esRespaldoInicial ? '24px' : '0px',
                              boxSizing: 'border-box',
                              display: 'block',
                            }}
                          />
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
                            {insigniaTamano && (
                              <span
                                style={{
                                  fontSize: '0.68rem',
                                  fontWeight: '800',
                                  backgroundColor: insigniaTamano.bg,
                                  color: insigniaTamano.color,
                                  padding: '2px 8px',
                                  borderRadius: '6px',
                                  textTransform: 'uppercase',
                                }}
                              >
                                {insigniaTamano.texto}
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
                              {juego.categoria} • {juego.estudio}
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
                          gap: '12px',
                          margin: esDestacado ? '6px 26px 26px' : '4px 22px 22px',
                          paddingTop: '10px',
                          borderTop: '1px solid rgba(255,255,255,0.08)',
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
              backgroundColor: 'rgba(5, 8, 15, 0.9)',
              backdropFilter: 'blur(4px)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '20px',
              zIndex: 2000,
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="elite-modal-scroll"
              style={{
                width: '100%',
                maxWidth: '1040px',
                maxHeight: '90vh',
                overflowY: 'auto',
                background: 'linear-gradient(160deg, rgba(19, 25, 42, 0.98) 0%, rgba(11, 15, 25, 0.99) 100%)',
                borderRadius: '20px',
                border: '1px solid rgba(0, 255, 102, 0.34)',
                boxShadow: '0 28px 70px rgba(0, 0, 0, 0.72), 0 0 28px rgba(0, 255, 102, 0.08)',
                padding: '28px 28px 34px',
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
                    {juegoSeleccionado.categoria} • {juegoSeleccionado.estudio}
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
                  ✕
                </button>
              </div>

              <div className="steam-modal-layout">
                <div>
                  <div
                    style={{
                      width: '100%',
                      marginBottom: '18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        maxWidth: '100%',
                        maxHeight: '380px',
                        borderRadius: '16px',
                        overflow: 'hidden',
                        border: '1px solid rgba(0, 255, 102, 0.24)',
                        backgroundColor: '#070b14',
                        padding: '8px',
                        boxSizing: 'border-box',
                        boxShadow: '0 10px 26px rgba(0, 0, 0, 0.5)',
                      }}
                    >
                      <img
                        src={obtenerPortadaJuego(juegoSeleccionado)}
                        alt={juegoSeleccionado.titulo}
                        onError={(e) => {
                          if (e.currentTarget.src !== PORTADA_RESPALDO) {
                            e.currentTarget.src = PORTADA_RESPALDO;
                            e.currentTarget.style.padding = '20px';
                          }
                        }}
                        style={{
                          maxWidth: '100%',
                          maxHeight: '362px',
                          width: 'auto',
                          height: 'auto',
                          borderRadius: '11px',
                          objectFit: 'contain',
                          objectPosition: 'center',
                          padding:
                            obtenerPortadaJuego(juegoSeleccionado) === PORTADA_RESPALDO
                              ? '20px'
                              : '0px',
                          boxSizing: 'border-box',
                          display: 'block',
                        }}
                      />
                    </div>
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
                      background: 'rgba(9, 13, 23, 0.92)',
                      padding: '18px 20px',
                      borderRadius: '14px',
                      border: '1px solid rgba(0, 255, 102, 0.26)',
                      boxShadow: '0 8px 22px rgba(0, 0, 0, 0.35)',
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
                        {favoritos.some((f) => String(f.id) === String(juegoSeleccionado.id))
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
                    background: 'rgba(9, 13, 23, 0.9)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    borderRadius: '16px',
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '18px',
                    boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.05)',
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
                        {juegoSeleccionado.modosJuego?.local ? 'Local / Offline' : 'En línea'}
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
                        <span style={{ color: '#94a3b8' }}>Categoría: </span>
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
                          {juegoSeleccionado.especificaciones?.idioma || 'Español / Inglés'}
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
                Tu sesión actual tiene rol <strong>{rolNormalizado}</strong>. En Elite Games el carrito de compras está habilitado para cuentas <strong>GAMER</strong> o <strong>CLIENTE</strong>.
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
                {carrito.map((item) => {
                  const cant = Math.max(1, Number(item.cantidad || 1) || 1);
                  const precioUnitItem = resolverPrecioUnitario(item, null);
                  const subBackendItem = parsearPrecioSeguro(item.subtotalLinea);
                  const subtotalItem = subBackendItem > 0 ? subBackendItem : precioUnitItem * cant;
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
                          {item.categoria} • Unitario: {cop(precioUnitItem)}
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
                      Subtotal: {cop(subtotalVisible)}
                      {resumenCarrito.descuentos > 0
                        ? ` • Descuentos: -${cop(resumenCarrito.descuentos)}`
                        : ''}
                      {resumenCarrito.iva > 0 ? ` • IVA: ${cop(resumenCarrito.iva)}` : ''}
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
          <MisPedidos
            pedidos={pedidos}
            juegosCatalogo={juegosCatalogo}
            onIrCatalogo={() => setVistaActual('catalogo')}
            onActualizarPedidos={(actualizados) => {
              setPedidos(actualizados);
              if (identificadorUsuario) {
                guardarListaPorUsuario(STORAGE_PEDIDOS_USUARIO_KEY, identificadorUsuario, actualizados);
              }
            }}
            onNotificar={mostrarAlertaTop}
          />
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
                  No tienes juegos en favoritos todavía.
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
          <div
            style={{
              maxWidth: '760px',
              margin: '0 auto',
              paddingBottom: '40px',
              minWidth: 0,
              overflowX: 'hidden',
            }}
          >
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
                minWidth: 0,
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
                    boxSizing: 'border-box',
                  }}
                >
                  <option value="Petición">Petición</option>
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
                  maxLength={LIMITE_PQRS_ASUNTO}
                  placeholder="Ej. Consulta sobre clave digital"
                  value={asuntoPqrs}
                  onChange={(e) =>
                    setAsuntoPqrs(e.target.value.slice(0, LIMITE_PQRS_ASUNTO))
                  }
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
                <div
                  style={{
                    fontSize: '0.74rem',
                    color: asuntoPqrs.length >= LIMITE_PQRS_ASUNTO ? '#fbbf24' : '#94a3b8',
                    textAlign: 'right',
                    marginTop: '4px',
                  }}
                >
                  {asuntoPqrs.length} / {LIMITE_PQRS_ASUNTO}
                </div>
              </div>

              <div style={{ minWidth: 0 }}>
                <label style={{ display: 'block', marginBottom: '8px', fontSize: '0.85rem', color: '#cbd5e1' }}>
                  Mensaje (máx. {LIMITE_PQRS_MENSAJE} caracteres)
                </label>
                <textarea
                  ref={mensajePqrsRef}
                  rows={2}
                  maxLength={LIMITE_PQRS_MENSAJE}
                  placeholder="Describe tu solicitud..."
                  value={mensajePqrs}
                  onChange={(e) => {
                    const limpio = e.target.value.slice(0, LIMITE_PQRS_MENSAJE);
                    setMensajePqrs(limpio);
                    ajustarAlturaTextarea(e.target);
                  }}
                  style={{
                    width: '100%',
                    minHeight: '56px',
                    padding: '12px 14px',
                    backgroundColor: '#0b0f19',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '8px',
                    color: '#fff',
                    boxSizing: 'border-box',
                    resize: 'none',
                    overflow: 'hidden',
                    overflowWrap: 'anywhere',
                    wordBreak: 'break-word',
                    lineHeight: 1.5,
                  }}
                />
                <div
                  style={{
                    fontSize: '0.75rem',
                    color: mensajePqrs.length >= LIMITE_PQRS_MENSAJE ? '#fbbf24' : '#94a3b8',
                    textAlign: 'right',
                    marginTop: '4px',
                    fontWeight: '700',
                  }}
                >
                  {mensajePqrs.length} / {LIMITE_PQRS_MENSAJE}
                </div>
              </div>

              <button
                type="submit"
                disabled={enviandoPqrs}
                className="btn-hover"
                style={{
                  padding: '12px 24px',
                  backgroundColor: '#00ff66',
                  color: '#0b0f19',
                  border: 'none',
                  borderRadius: '8px',
                  fontWeight: '800',
                  cursor: enviandoPqrs ? 'not-allowed' : 'pointer',
                  alignSelf: 'flex-start',
                }}
              >
                {enviandoPqrs ? 'Enviando...' : 'Enviar PQRS'}
              </button>
            </form>

            {pqrsList.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', minWidth: 0 }}>
                {pqrsList.map((p) => {
                  const respondido = Boolean(p.respuesta_admin);
                  return (
                    <div
                      key={p.id}
                      style={{
                        backgroundColor: 'rgba(13, 18, 30, 0.54)',
                        padding: '18px 22px',
                        borderRadius: '12px',
                        border: '1px solid rgba(255,255,255,0.08)',
                        minWidth: 0,
                        overflowWrap: 'anywhere',
                        wordBreak: 'break-word',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginBottom: '6px' }}>
                        <strong style={{ color: '#00ff66' }}>{p.id} • {p.tipo}</strong>
                        <span style={{ fontSize: '0.8rem', color: respondido ? '#00ff66' : '#94a3b8' }}>
                          {respondido ? 'Respondido' : p.fecha || 'Pendiente'}
                        </span>
                      </div>
                      <div style={{ fontWeight: '700', marginBottom: '4px', overflowWrap: 'anywhere', wordBreak: 'break-word' }}>
                        {p.asunto}
                      </div>
                      <div style={{ color: '#cbd5e1', fontSize: '0.9rem', overflowWrap: 'anywhere', wordBreak: 'break-word', whiteSpace: 'pre-wrap' }}>
                        {p.mensaje}
                      </div>
                      {respondido && (
                        <div
                          style={{
                            marginTop: '10px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            backgroundColor: 'rgba(0, 255, 102, 0.08)',
                            border: '1px solid rgba(0, 255, 102, 0.25)',
                            fontSize: '0.85rem',
                            color: '#e2e8f0',
                            overflowWrap: 'anywhere',
                            wordBreak: 'break-word',
                            whiteSpace: 'pre-wrap',
                          }}
                        >
                          <strong style={{ color: '#00ff66' }}>
                            Respuesta ({p.respondido_por || 'Administrador'}):{' '}
                          </strong>
                          {p.respuesta_admin}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* VISTA 7: PERFIL DE USUARIO CON LÁPIZ Y AVATARES CIRCULARES */}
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
                    {perfil.email} • Rol: {perfil.rol} • {nivelActual}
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
