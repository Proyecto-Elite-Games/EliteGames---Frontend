import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import logoEliteGames from "../../assets/img/elite_games_isotipo.svg";

const PORTADA_RESPALDO_ADMIN = logoEliteGames;

const PORTADAS_REFERENCIA_ADMIN = {
  cuphead:
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651073/6e24b0ab10971eb2affa91484af59161.jpg',
  'gta vi':
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651059/1fbbde827fd01ad7c65495dd61895644.jpg',
  'grand theft auto':
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651059/1fbbde827fd01ad7c65495dd61895644.jpg',
  minecraft:
    'https://res.cloudinary.com/ghoav03o/image/upload/v1795651072/01d746eef97532f8db1141ce769fc99a.jpg',
};

function resolverPortadaJuegoAdmin(item, matchJuego) {
  const directa = String(
    item?.imagen ?? item?.imagen_url ?? item?.portada ?? item?.cover ?? ''
  ).trim();
  if (directa) return directa;

  const delCatalogo = String(
    matchJuego?.imagen ?? matchJuego?.imagen_url ?? matchJuego?.portada ?? matchJuego?.cover ?? ''
  ).trim();
  if (delCatalogo) return delCatalogo;

  const titulo = String(
    item?.titulo ?? item?.nombre ?? item?.juego_nombre ?? matchJuego?.titulo ?? matchJuego?.nombre ?? ''
  )
    .trim()
    .toLowerCase();

  for (const [clave, url] of Object.entries(PORTADAS_REFERENCIA_ADMIN)) {
    if (titulo.includes(clave)) return url;
  }

  return PORTADA_RESPALDO_ADMIN;
}

const API_BASE =
  (typeof import.meta !== 'undefined' &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  'http://127.0.0.1:8000';

export const STORAGE_KEY_PEDIDOS_GLOBAL = 'elitegames_pedidos_admin_v1';
export const STORAGE_KEY_PEDIDOS_USUARIO = 'elitegames_pedidos_usuario_v1';
export const STORAGE_KEY_PEDIDOS_ELIMINADOS = 'elitegames_pedidos_eliminados_v1';
export const EVENTO_PEDIDOS_ACTUALIZADOS = 'elitegames:pedidos-actualizados';

const PEDIDOS_INICIALES_REFERENCIA = [
  {
    id: 1001,
    codigo: '#1001',
    cliente: 'usuario',
    total: 120000,
    fecha: '2026-06-20',
    estado: 'ENVIADO',
    items: [],
  },
  {
    id: 1002,
    codigo: '#1002',
    cliente: 'usuario',
    total: 249800,
    fecha: '2026-06-24',
    estado: 'PREPARANDO',
    items: [],
  },
  {
    id: 1003,
    codigo: '#1003',
    cliente: 'invitado1',
    total: 309800,
    fecha: '2026-06-10',
    estado: 'ENTREGADO',
    items: [],
  },
];

const ESTADOS_VALIDOS = ['PENDIENTE', 'PREPARANDO', 'ENVIADO', 'ENTREGADO', 'CANCELADO'];

const formatCOP = (valor = 0) =>
  '$' + Number(valor || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 });

const obtenerToken = () => {
  try {
    return (
      localStorage.getItem('access_token') ||
      localStorage.getItem('token') ||
      localStorage.getItem('auth_token') ||
      ''
    );
  } catch {
    return '';
  }
};

const STORAGE_KEY_ESTADOS_OVERRIDE = 'elitegames_estados_pedidos_v1';

function normalizarClaveId(valor) {
  return String(valor ?? '').replace(/^#/, '').trim().toLowerCase();
}

function leerMapaEstadosOverride() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY_ESTADOS_OVERRIDE) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function guardarEstadoOverride(pedidoObj, nuevoEstado) {
  try {
    const mapa = leerMapaEstadosOverride();
    const estadoNorm = normalizarEstado(nuevoEstado);
    const claves = [
      normalizarClaveId(pedidoObj?.id),
      normalizarClaveId(pedidoObj?.codigo),
      normalizarClaveId(pedidoObj?.pedido_id),
    ].filter(Boolean);
    claves.forEach((k) => {
      mapa[k] = estadoNorm;
    });
    localStorage.setItem(STORAGE_KEY_ESTADOS_OVERRIDE, JSON.stringify(mapa));
  } catch {
    // Ignorar error de localStorage
  }
}

function aplicarEstadoOverrideSiExiste(pedido) {
  const mapa = leerMapaEstadosOverride();
  const candidates = [
    normalizarClaveId(pedido?.id),
    normalizarClaveId(pedido?.codigo),
    normalizarClaveId(pedido?.pedido_id),
  ].filter(Boolean);

  for (const c of candidates) {
    if (mapa[c]) {
      return { ...pedido, estado: normalizarEstado(mapa[c]) };
    }
  }
  return pedido;
}

const normalizarEstado = (estadoRaw) => {
  const limpio = String(estadoRaw || 'PENDIENTE').trim().toUpperCase();
  if (ESTADOS_VALIDOS.includes(limpio)) return limpio;
  if (limpio.includes('PREP')) return 'PREPARANDO';
  if (limpio.includes('ENV')) return 'ENVIADO';
  if (limpio.includes('ENTR')) return 'ENTREGADO';
  if (limpio.includes('CANC')) return 'CANCELADO';
  return 'PENDIENTE';
};

function decodificarJwtPayload(token) {
  try {
    if (!token || typeof token !== 'string') return null;
    const partes = token.split('.');
    if (partes.length < 2) return null;
    const base64 = partes[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonStr = decodeURIComponent(
      atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

function obtenerUsuarioActivoDesdeStorage() {
  const clavesCandidatas = [
    'usuario',
    'user',
    'currentUser',
    'usuarioActual',
    'elitegames_user',
    'elitegames_usuario',
    'sesion_usuario',
    'auth_user',
  ];

  for (const clave of clavesCandidatas) {
    try {
      const rawVal = localStorage.getItem(clave) || sessionStorage.getItem(clave);
      if (!rawVal) continue;
      if (rawVal.trim().startsWith('{')) {
        const parsed = JSON.parse(rawVal);
        const nombre =
          parsed?.nombre ||
          parsed?.nombre_completo ||
          parsed?.fullName ||
          parsed?.username ||
          parsed?.usuario ||
          parsed?.correo ||
          parsed?.email;
        if (nombre && String(nombre).trim().toLowerCase() !== 'usuario') {
          return {
            nombre: String(nombre).trim(),
            id: parsed?.id ?? parsed?.usuario_id ?? null,
            correo: parsed?.correo ?? parsed?.email ?? null,
          };
        }
      } else if (rawVal.trim() && rawVal.trim().toLowerCase() !== 'usuario') {
        return { nombre: rawVal.trim(), id: null, correo: null };
      }
    } catch {
      // Ignorar errores de parseo
    }
  }

  const token = obtenerToken();
  const payload = decodificarJwtPayload(token);
  if (payload && typeof payload === 'object') {
    const nombreJwt =
      payload?.nombre ||
      payload?.name ||
      payload?.username ||
      payload?.usuario ||
      payload?.correo ||
      payload?.email ||
      payload?.sub;
    if (nombreJwt && String(nombreJwt).trim().toLowerCase() !== 'usuario') {
      return {
        nombre: String(nombreJwt).trim(),
        id: payload?.id ?? payload?.usuario_id ?? null,
        correo: payload?.correo ?? payload?.email ?? null,
      };
    }
  }

  return null;
}

function construirMapaUsuariosDesdeStorage() {
  const mapa = new Map();
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const clave = localStorage.key(i);
      if (!clave) continue;
      const rawStr = localStorage.getItem(clave);
      if (!rawStr || (!rawStr.trim().startsWith('[') && !rawStr.trim().startsWith('{'))) {
        continue;
      }
      const parsed = JSON.parse(rawStr);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.items)
        ? parsed.items
        : Array.isArray(parsed?.usuarios)
        ? parsed.usuarios
        : Array.isArray(parsed?.users)
        ? parsed.users
        : parsed && typeof parsed === 'object'
        ? [parsed]
        : [];
      arr.forEach((u) => {
        if (!u || typeof u !== 'object') return;
        const uid = u.id ?? u.usuario_id ?? u.user_id;
        const nombre =
          u.nombre ||
          u.nombre_completo ||
          u.nombreUsuario ||
          u.nombre_usuario ||
          u.fullName ||
          u.username ||
          u.correo ||
          u.email;
        if (uid !== undefined && uid !== null && nombre && String(nombre).trim().toLowerCase() !== 'usuario') {
          mapa.set(String(uid).trim(), String(nombre).trim());
        }
      });
    }
  } catch {
    // Ignorar errores de parseo
  }

  const activo = obtenerUsuarioActivoDesdeStorage();
  if (activo?.id !== undefined && activo?.id !== null && activo?.nombre) {
    mapa.set(String(activo.id).trim(), String(activo.nombre).trim());
  }

  return mapa;
}

function esSoloIdNumerico(valor) {
  if (typeof valor === 'number') return Number.isFinite(valor);
  if (typeof valor === 'string') return /^#?\d+$/.test(valor.trim());
  return false;
}

function extraerNombreExactoCliente(raw, mapaExterno = null) {
  const mapaStorage = construirMapaUsuariosDesdeStorage();
  const resolverSiEsId = (val) => {
    if (val === undefined || val === null) return null;
    const str = String(val).replace(/^#/, '').trim();
    if (!str) return null;
    if (mapaExterno && mapaExterno.has(str)) return mapaExterno.get(str);
    if (mapaStorage.has(str)) return mapaStorage.get(str);
    return null;
  };

  const candidatosDirectos = [
    raw?.nombreCliente,
    raw?.nombre_cliente,
    raw?.usuarioNombre,
    raw?.usuario_nombre,
    raw?.nombreUsuario,
    raw?.nombre_usuario,
    raw?.usuario?.nombre,
    raw?.usuario?.nombre_completo,
    raw?.usuario?.username,
    raw?.usuario?.correo,
    raw?.usuario?.email,
    raw?.user?.nombre,
    raw?.user?.name,
    raw?.user?.username,
    raw?.user?.email,
    raw?.nombre,
  ];

  for (const cand of candidatosDirectos) {
    if (typeof cand === 'string' && cand.trim() && cand.trim().toLowerCase() !== 'usuario') {
      const resuelto = resolverSiEsId(cand);
      return resuelto || cand.trim();
    }
  }

  const posibleIdCliente =
    raw?.cliente ?? raw?.usuarioId ?? raw?.usuario_id ?? raw?.clienteId ?? raw?.cliente_id;
  const nombrePorId = resolverSiEsId(posibleIdCliente);
  if (nombrePorId) {
    return nombrePorId;
  }

  if (typeof raw?.cliente === 'string' && raw.cliente.trim() && !esSoloIdNumerico(raw.cliente)) {
    return raw.cliente.trim();
  }

  const usuarioActivo = obtenerUsuarioActivoDesdeStorage();
  if (usuarioActivo?.nombre && !esSoloIdNumerico(usuarioActivo.nombre)) {
    return usuarioActivo.nombre;
  }

  return posibleIdCliente !== undefined && posibleIdCliente !== null
    ? String(posibleIdCliente).trim()
    : 'usuario';
}

function extraerPrecioNumerico(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  const campos = [
    obj.precio,
    obj.precio_cop,
    obj.precioCOP,
    obj.precioUnitario,
    obj.precio_unitario,
    obj.valor,
    obj.valor_cop,
    obj.monto,
    obj.price,
  ];
  for (const c of campos) {
    if (c === undefined || c === null || c === '') continue;
    const limpio =
      typeof c === 'string'
        ? Number(c.replace(/[^0-9.-]+/g, ''))
        : Number(c);
    if (Number.isFinite(limpio) && limpio > 0) return limpio;
  }
  return 0;
}

function leerJuegosDesdeStorage() {
  const acum = [];
  try {
    for (let i = 0; i < localStorage.length; i += 1) {
      const clave = localStorage.key(i);
      if (!clave) continue;
      if (
        clave.includes('pedido') ||
        clave.includes('eliminad') ||
        clave.includes('token')
      ) {
        continue;
      }
      const rawStr = localStorage.getItem(clave);
      if (!rawStr || (!rawStr.trim().startsWith('[') && !rawStr.trim().startsWith('{'))) {
        continue;
      }
      const parsed = JSON.parse(rawStr);
      const candidatos = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.items)
        ? parsed.items
        : Array.isArray(parsed?.juegos)
        ? parsed.juegos
        : Array.isArray(parsed?.videojuegos)
        ? parsed.videojuegos
        : Array.isArray(parsed?.data)
        ? parsed.data
        : [];
      candidatos.forEach((item) => {
        if (item && typeof item === 'object') {
          const nombre = item.titulo || item.nombre || item.juego_nombre || item.name;
          const precio = extraerPrecioNumerico(item);
          if (nombre || precio > 0) {
            acum.push(item);
          }
        }
      });
    }
  } catch {
    // Ignorar errores de lectura de storage
  }
  return acum;
}

function enriquecerPedidoConCatalogo(pedido, catalogoJuegos = [], mapaUsuarios = null) {
  const mapaJuegos = new Map();
  catalogoJuegos.forEach((j) => {
    const idKey = String(j?.id ?? j?.juego_id ?? '').trim().toLowerCase();
    const tituloKey = String(j?.titulo ?? j?.nombre ?? '').trim().toLowerCase();
    if (idKey) mapaJuegos.set(idKey, j);
    if (tituloKey) mapaJuegos.set(tituloKey, j);
  });

  const lineasOriginales = Array.isArray(pedido?.items) ? pedido.items : [];
  let sumaEnriquecida = 0;

  const lineasEnriquecidas = lineasOriginales.map((item) => {
    const titulo = String(item?.titulo ?? item?.nombre ?? item?.juego_nombre ?? '').trim();
    const idItem = String(item?.juegoId ?? item?.juego_id ?? item?.id ?? '').trim().toLowerCase();
    const matchJuego =
      mapaJuegos.get(idItem) || mapaJuegos.get(titulo.toLowerCase()) || null;

    const cantidad = Number(item?.cantidad ?? 1) || 1;
    const precioCatalogo = extraerPrecioNumerico(matchJuego);
    const precioItemRaw = extraerPrecioNumerico(item);
    const precioFinal = precioItemRaw > 0 ? precioItemRaw : precioCatalogo;

    const subtotalRaw =
      Number(item?.subtotal ?? item?.subtotalLinea ?? item?.subtotal_linea ?? 0) || 0;
    const subtotalFinal = subtotalRaw > 0 ? subtotalRaw : precioFinal * cantidad;

    sumaEnriquecida += subtotalFinal;

    const imagenFinal = resolverPortadaJuegoAdmin(item, matchJuego);

    return {
      ...item,
      titulo: titulo || matchJuego?.titulo || matchJuego?.nombre || 'Videojuego',
      imagen: imagenFinal,
      cantidad,
      precio: precioFinal,
      subtotal: subtotalFinal,
    };
  });

  const totalActual = Number(pedido?.total || 0) || 0;
  const totalFinal = totalActual > 0 ? totalActual : sumaEnriquecida;

  const clienteResuelto = extraerNombreExactoCliente(
    {
      ...pedido,
      cliente: pedido?.cliente,
    },
    mapaUsuarios
  );

  return {
    ...pedido,
    cliente: clienteResuelto,
    items: lineasEnriquecidas,
    total: totalFinal,
  };
}

const normalizarPedido = (raw, index = 0) => {
  const idRaw = raw?.id ?? raw?.pedido_id ?? raw?.numero ?? 2000 + index;
  const idNum = Number(idRaw);
  const idFinal = Number.isFinite(idNum) && idNum > 0 ? idNum : String(idRaw);
  const codigo =
    raw?.codigo ||
    (String(idFinal).startsWith('#') ? String(idFinal) : `#${idFinal}`);

  const cliente = extraerNombreExactoCliente(raw);

  const lineas = Array.isArray(raw?.items)
    ? raw.items
    : Array.isArray(raw?.lineas)
    ? raw.lineas
    : Array.isArray(raw?.detalles)
    ? raw.detalles
    : Array.isArray(raw?.detalle_pedido)
    ? raw.detalle_pedido
    : [];

  const totalCalculadoDesdeLineas = lineas.reduce((acc, item) => {
    const cant = Number(item?.cantidad ?? 1) || 1;
    const precio =
      Number(
        item?.subtotalLinea ??
          item?.subtotal_linea ??
          item?.subtotal ??
          (Number(item?.precioUnitario ?? item?.precio_unitario ?? item?.precio ?? 0) * cant)
      ) || 0;
    return acc + precio;
  }, 0);

  const totalRaw = Number(raw?.total ?? raw?.monto ?? raw?.total_cop ?? 0) || 0;
  const total = totalRaw > 0 ? totalRaw : totalCalculadoDesdeLineas;

  const fechaRaw = raw?.fecha || raw?.fecha_creacion || raw?.created_at || new Date().toISOString();
  const fecha = String(fechaRaw).slice(0, 10);

  return {
    id: idFinal,
    codigo,
    cliente: String(cliente),
    total,
    fecha,
    estado: normalizarEstado(raw?.estado),
    items: lineas,
    usuarioId: raw?.usuarioId ?? raw?.usuario_id ?? raw?.usuario?.id ?? null,
    origen: raw?.origen || 'sistema',
  };
};

function leerIdsEliminados() {
  try {
    const arr = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_ELIMINADOS) || '[]');
    return new Set(Array.isArray(arr) ? arr.map((x) => String(x)) : []);
  } catch {
    return new Set();
  }
}

function guardarIdEliminado(pedidoId) {
  try {
    const actuales = leerIdsEliminados();
    actuales.add(String(pedidoId));
    localStorage.setItem(STORAGE_KEY_PEDIDOS_ELIMINADOS, JSON.stringify(Array.from(actuales)));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function limpiarIdEliminado(pedidoId) {
  try {
    const actuales = leerIdsEliminados();
    actuales.delete(String(pedidoId));
    localStorage.setItem(STORAGE_KEY_PEDIDOS_ELIMINADOS, JSON.stringify(Array.from(actuales)));
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function leerPedidosLocales() {
  let acumulados = [];

  try {
    const globales = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_GLOBAL) || '[]');
    if (Array.isArray(globales)) {
      acumulados = acumulados.concat(globales);
    }
  } catch {
    // Ignorar errores de parseo local
  }

  try {
    const porUsuario = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_USUARIO) || '{}');
    if (porUsuario && typeof porUsuario === 'object') {
      const listaUsuario = Object.values(porUsuario).flat().filter(Boolean);
      acumulados = acumulados.concat(listaUsuario);
    }
  } catch {
    // Ignorar errores de parseo local
  }

  const mapaUnicos = new Map();
  acumulados.forEach((p, idx) => {
    const norm = normalizarPedido(p, idx);
    mapaUnicos.set(String(norm.id), norm);
  });

  const eliminados = leerIdsEliminados();
  return Array.from(mapaUnicos.values()).filter((p) => !eliminados.has(String(p.id)));
}

function guardarPedidosLocales(lista) {
  try {
    localStorage.setItem(STORAGE_KEY_PEDIDOS_GLOBAL, JSON.stringify(lista));
  } catch {
    // Ignorar errores de cuota/almacenamiento
  }
}


const CLAVE_NOTIFICACIONES_PEDIDOS = 'elitegames_notificaciones_pedidos_v1';
export const EVENTO_NOTIFICACION_USUARIO = 'elitegames:notificacion-pedido-usuario';

export function registrarNotificacionPedidoUsuario(
  pedidoObj = {},
  mensaje = 'Tu pedido fue enviado correctamente'
) {
  const notifObj = {
    id: `${pedidoObj?.id ?? 'pedido'}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    pedidoId: pedidoObj?.id ?? null,
    codigo: pedidoObj?.codigo || (pedidoObj?.id ? `#${pedidoObj.id}` : '#PEDIDO'),
    cliente: pedidoObj?.cliente || pedidoObj?.usuarioCorreo || 'usuario',
    estado: pedidoObj?.estado || 'PENDIENTE',
    mensaje,
    leida: false,
    fecha: new Date().toLocaleString('es-CO'),
  };

  try {
    const actuales = JSON.parse(localStorage.getItem(CLAVE_NOTIFICACIONES_PEDIDOS) || '[]');
    const lista = Array.isArray(actuales) ? actuales : [];
    localStorage.setItem(CLAVE_NOTIFICACIONES_PEDIDOS, JSON.stringify([notifObj, ...lista]));
  } catch {
    // Ignorar error de localStorage
  }

  try {
    window.dispatchEvent(
      new CustomEvent(EVENTO_NOTIFICACION_USUARIO, { detail: notifObj })
    );
  } catch {
    // Ignorar en entornos sin window
  }

  return notifObj;
}

export function obtenerNotificacionesPedidosUsuario() {
  try {
    const raw = JSON.parse(localStorage.getItem(CLAVE_NOTIFICACIONES_PEDIDOS) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}


export function notificarCambioPedidos() {
  try {
    window.dispatchEvent(new CustomEvent(EVENTO_PEDIDOS_ACTUALIZADOS));
  } catch {
    // Sin ventana disponible en entorno no browser
  }
}

/**
 * Helper reutilizable para el flujo de compra/checkout del usuario:
 * Registra el pedido en backend (si está disponible) y lo guarda en localStorage
 * disparando el evento para que /admin -> Pedidos lo muestre de inmediato.
 */
export async function registrarPedidoDesdeUsuario(pedidoData = {}) {
  const token = obtenerToken();
  const baseUrl = String(API_BASE).replace(/\/+$/, '');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let respuestaServidor = null;
  try {
    const res = await fetch(`${baseUrl}/api/v1/pedidos`, {
      method: 'POST',
      headers,
      body: JSON.stringify(pedidoData),
    });
    if (res.ok) {
      respuestaServidor = await res.json().catch(() => null);
    }
  } catch {
    // Si el backend no está activo o la ruta aún no existe, se persiste localmente
  }

  const actual = leerPedidosLocales();
  const baseLista = actual.length > 0 ? actual : PEDIDOS_INICIALES_REFERENCIA;
  const maxId = baseLista.reduce((max, item) => {
    const n = Number(item.id);
    return Number.isFinite(n) && n > max ? n : max;
  }, 1003);

  limpiarIdEliminado(pedidoData?.id ?? pedidoData?.pedido_id);
  const pedidoNuevo = normalizarPedido(
    {
      ...(respuestaServidor && typeof respuestaServidor === 'object' ? respuestaServidor : {}),
      ...pedidoData,
      id: respuestaServidor?.id ?? respuestaServidor?.pedido_id ?? pedidoData?.id ?? maxId + 1,
      estado: pedidoData?.estado || respuestaServidor?.estado || 'PENDIENTE',
      fecha: pedidoData?.fecha || new Date().toISOString().slice(0, 10),
    },
    baseLista.length
  );

  const mensajeConfirmacionPedido = 'Tu pedido fue enviado correctamente';
  const pedidoConAviso = {
    ...pedidoNuevo,
    notificacion: mensajeConfirmacionPedido,
    mensajeNotificacion: mensajeConfirmacionPedido,
  };

  const sinDuplicado = baseLista.filter((p) => String(p.id) !== String(pedidoConAviso.id));
  const siguienteLista = [pedidoConAviso, ...sinDuplicado];

  guardarPedidosLocales(siguienteLista);

  try {
    const mapaUsuario = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_USUARIO) || '{}');
    const claveUsuario = String(pedidoData?.usuarioCorreo || pedidoData?.cliente || 'usuario');
    const previosUsuario = Array.isArray(mapaUsuario[claveUsuario]) ? mapaUsuario[claveUsuario] : [];
    mapaUsuario[claveUsuario] = [pedidoConAviso, ...previosUsuario];
    localStorage.setItem(STORAGE_KEY_PEDIDOS_USUARIO, JSON.stringify(mapaUsuario));
  } catch {
    // Ignorar error de localStorage
  }

  registrarNotificacionPedidoUsuario(pedidoConAviso, mensajeConfirmacionPedido);
  notificarCambioPedidos();
  return pedidoConAviso;
}

const BADGE_STYLES = {
  PENDIENTE: {
    bg: 'rgba(251, 191, 36, 0.14)',
    color: '#fbbf24',
    border: 'rgba(251, 191, 36, 0.35)',
  },
  PREPARANDO: {
    bg: 'rgba(234, 179, 8, 0.16)',
    color: '#facc15',
    border: 'rgba(234, 179, 8, 0.38)',
  },
  ENVIADO: {
    bg: 'rgba(56, 189, 248, 0.15)',
    color: '#38bdf8',
    border: 'rgba(56, 189, 248, 0.38)',
  },
  ENTREGADO: {
    bg: 'rgba(0, 255, 102, 0.14)',
    color: '#00ff66',
    border: 'rgba(0, 255, 102, 0.35)',
  },
  CANCELADO: {
    bg: 'rgba(248, 113, 113, 0.15)',
    color: '#f87171',
    border: 'rgba(248, 113, 113, 0.35)',
  },
};

export default function PedidosAdmin({ pedidos: pedidosProp }) {
  const [pedidos, setPedidos] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [estadoSync, setEstadoSync] = useState('Sincronizando pedidos...');
  const [busqueda, setBusqueda] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('TODOS');
  const [pedidoDetalle, setPedidoDetalle] = useState(null);
  const [modalJuegos, setModalJuegos] = useState(null);
  const [confirmacionEntrega, setConfirmacionEntrega] = useState(null);
  const [revisionEstado, setRevisionEstado] = useState(0);
  const [avisoAccion, setAvisoAccion] = useState('');
  const confirmBoxRef = useRef(null);

  useEffect(() => {
    if (!modalJuegos) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setModalJuegos(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalJuegos]);

    useEffect(() => {
    if (confirmacionEntrega && confirmBoxRef.current) {
      confirmBoxRef.current.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [confirmacionEntrega]);

  const cargarPedidos = useCallback(async (forzarSync = false) => {
    if (!forzarSync && pedidos.length > 0 && Array.isArray(pedidosProp) && pedidosProp.length > 0) {
      return;
    }
    if (Array.isArray(pedidosProp) && pedidosProp.length > 0 && pedidos.length === 0) {
      const normProp = pedidosProp.map((p, i) =>
        aplicarEstadoOverrideSiExiste(normalizarPedido(p, i))
      );
      setPedidos(normProp);
      setEstadoSync(`Pedidos recibidos desde panel (${normProp.length})`);
      return;
    }

    setCargando(true);
    const token = obtenerToken();
    const baseUrl = String(API_BASE).replace(/\/+$/, '');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    let pedidosApi = [];
    let apiDisponible = false;

    try {
      const res = await fetch(`${baseUrl}/api/v1/pedidos`, { headers });
      if (res.ok) {
        apiDisponible = true;
        const raw = await res.json().catch(() => null);
        const arr = Array.isArray(raw)
          ? raw
          : Array.isArray(raw?.items)
          ? raw.items
          : Array.isArray(raw?.pedidos)
          ? raw.pedidos
          : [];
        pedidosApi = arr.map((p, idx) => normalizarPedido(p, idx));
      }
    } catch {
      apiDisponible = false;
    }

    let mapaUsuariosPorId = construirMapaUsuariosDesdeStorage();
    let catalogoJuegos = leerJuegosDesdeStorage();

    try {
      const [resU, resJ, resVJ] = await Promise.allSettled([
        fetch(`${baseUrl}/api/v1/usuarios`, { headers }),
        fetch(`${baseUrl}/api/v1/juegos`, { headers }),
        fetch(`${baseUrl}/api/v1/videojuegos`, { headers }),
      ]);

      if (resU.status === 'fulfilled' && resU.value.ok) {
        const rawU = await resU.value.json().catch(() => null);
        const listaU = Array.isArray(rawU)
          ? rawU
          : Array.isArray(rawU?.items)
          ? rawU.items
          : Array.isArray(rawU?.usuarios)
          ? rawU.usuarios
          : [];
        listaU.forEach((u) => {
          const uid = u?.id ?? u?.usuario_id;
          const unombre = u?.nombre || u?.nombre_completo || u?.username || u?.correo || u?.email;
          if (uid !== undefined && uid !== null && unombre) {
            mapaUsuariosPorId.set(String(uid).trim(), String(unombre).trim());
          }
        });
      }

      if (resJ.status === 'fulfilled' && resJ.value.ok) {
        const rawJ = await resJ.value.json().catch(() => null);
        const listaJ = Array.isArray(rawJ)
          ? rawJ
          : Array.isArray(rawJ?.items)
          ? rawJ.items
          : Array.isArray(rawJ?.juegos)
          ? rawJ.juegos
          : [];
        if (listaJ.length > 0) {
          catalogoJuegos = [...listaJ, ...catalogoJuegos];
        }
      }

      if (resVJ.status === 'fulfilled' && resVJ.value.ok) {
        const rawVJ = await resVJ.value.json().catch(() => null);
        const listaVJ = Array.isArray(rawVJ)
          ? rawVJ
          : Array.isArray(rawVJ?.items)
          ? rawVJ.items
          : Array.isArray(rawVJ?.videojuegos)
          ? rawVJ.videojuegos
          : [];
        if (listaVJ.length > 0) {
          catalogoJuegos = [...listaVJ, ...catalogoJuegos];
        }
      }
    } catch {
      // Continuar con datos locales
    }

    const usuarioActivo = obtenerUsuarioActivoDesdeStorage();
    if (usuarioActivo?.id !== null && usuarioActivo?.id !== undefined && usuarioActivo?.nombre) {
      mapaUsuariosPorId.set(String(usuarioActivo.id), usuarioActivo.nombre);
    }

    pedidosApi = pedidosApi.map((p) => {
      if (p.cliente && p.cliente.toLowerCase() !== 'usuario') return p;
      const uid = p?.usuarioId ?? p?.usuario_id ?? p?.clienteId ?? p?.cliente_id;
      if (uid !== undefined && uid !== null && mapaUsuariosPorId.has(String(uid))) {
        return { ...p, cliente: mapaUsuariosPorId.get(String(uid)) };
      }
      if (usuarioActivo?.nombre) {
        return { ...p, cliente: usuarioActivo.nombre };
      }
      return p;
    });

    const pedidosLocales = leerPedidosLocales().map((p) => {
      if (p.cliente && p.cliente.toLowerCase() !== 'usuario') return p;
      const uid = p?.usuarioId ?? p?.usuario_id ?? p?.clienteId ?? p?.cliente_id;
      if (uid !== undefined && uid !== null && mapaUsuariosPorId.has(String(uid))) {
        return { ...p, cliente: mapaUsuariosPorId.get(String(uid)) };
      }
      if (usuarioActivo?.nombre) {
        return { ...p, cliente: usuarioActivo.nombre };
      }
      return p;
    });

    const combinadosMap = new Map();
    if (pedidosLocales.length === 0 && pedidosApi.length === 0) {
      PEDIDOS_INICIALES_REFERENCIA.forEach((p) => combinadosMap.set(String(p.id), p));
    } else {
      pedidosApi.forEach((p) => combinadosMap.set(String(p.id), p));
      pedidosLocales.forEach((p) => {
        const prev = combinadosMap.get(String(p.id));
        combinadosMap.set(String(p.id), {
          ...(prev || {}),
          ...p,
          estado: p.estado || prev?.estado || 'PENDIENTE',
        });
      });
    }

    const eliminadosSet = leerIdsEliminados();
    const listaSinEliminados = Array.from(combinadosMap.values()).filter(
      (p) => !eliminadosSet.has(String(p.id))
    );

    const listaFinal = listaSinEliminados.sort((a, b) => {
      const numA = Number(a.id);
      const numB = Number(b.id);
      if (Number.isFinite(numA) && Number.isFinite(numB)) return numB - numA;
      return String(b.id).localeCompare(String(a.id));
    });

    const listaEnriquecida = listaFinal.map((p) =>
      aplicarEstadoOverrideSiExiste(
        enriquecerPedidoConCatalogo(p, catalogoJuegos, mapaUsuariosPorId)
      )
    );

    setPedidos(listaEnriquecida);
    guardarPedidosLocales(listaEnriquecida);

    if (apiDisponible) {
      setEstadoSync(`Conectado con API (/api/v1/pedidos) • ${listaFinal.length} orden(es)`);
    } else {
      setEstadoSync(`Sincronizado en tiempo real (almacenamiento local) • ${listaFinal.length} orden(es)`);
    }

    setCargando(false);
  }, [pedidosProp]);

  useEffect(() => {
    cargarPedidos();
  }, [cargarPedidos]);

  useEffect(() => {
    const manejarActualizacion = () => {
      cargarPedidos();
    };

    const manejarStorage = (e) => {
      if (
        e.key === STORAGE_KEY_PEDIDOS_GLOBAL ||
        e.key === STORAGE_KEY_PEDIDOS_USUARIO ||
        e.key === null
      ) {
        cargarPedidos();
      }
    };

    const manejarCompraCancelada = (ev) => {
      const pedidoId = ev?.detail?.pedidoId;
      if (pedidoId) {
        guardarEstadoOverride({ id: pedidoId, codigo: pedidoId }, 'CANCELADO');
      }
      cargarPedidos(true);
    };

    window.addEventListener(EVENTO_PEDIDOS_ACTUALIZADOS, manejarActualizacion);
    window.addEventListener('elitegames:compra-cancelada', manejarCompraCancelada);
    window.addEventListener('storage', manejarStorage);
    window.addEventListener('focus', manejarActualizacion);

    return () => {
      window.removeEventListener(EVENTO_PEDIDOS_ACTUALIZADOS, manejarActualizacion);
      window.removeEventListener('elitegames:compra-cancelada', manejarCompraCancelada);
      window.removeEventListener('storage', manejarStorage);
      window.removeEventListener('focus', manejarActualizacion);
    };
  }, [cargarPedidos]);

  const registrarAvisoBandejaUsuario = (pedidoObj, mensajeTexto) => {
    try {
      const claveNotif = 'elitegames_notificaciones_pedidos_v1';
      const actuales = JSON.parse(localStorage.getItem(claveNotif) || '[]');
      const lista = Array.isArray(actuales) ? actuales : [];
      const nuevaNotif = {
        id: `${pedidoObj.id}-${Date.now()}`,
        pedidoId: pedidoObj.id,
        codigo: pedidoObj.codigo,
        cliente: pedidoObj.cliente,
        estado: 'ENTREGADO',
        mensaje: mensajeTexto,
        fecha: new Date().toLocaleString('es-CO'),
      };
      const sinRepetida = lista.filter((n) => String(n?.pedidoId) !== String(pedidoObj.id));
      localStorage.setItem(claveNotif, JSON.stringify([nuevaNotif, ...sinRepetida]));
    } catch {
      // Ignorar error de localStorage
    }

    try {
      const mapaUsuario = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_USUARIO) || '{}');
      if (mapaUsuario && typeof mapaUsuario === 'object') {
        Object.keys(mapaUsuario).forEach((k) => {
          if (Array.isArray(mapaUsuario[k])) {
            mapaUsuario[k] = mapaUsuario[k].map((p) => {
              const pid = String(p?.id ?? p?.pedido_id ?? '');
              const pcod = String(p?.codigo ?? '');
              if (pid === String(pedidoObj.id) || pcod === String(pedidoObj.codigo)) {
                return {
                  ...p,
                  estado: 'ENTREGADO',
                  mensajeEnvio: mensajeTexto,
                  avisoBandeja: mensajeTexto,
                };
              }
              return p;
            });
          }
        });
        localStorage.setItem(STORAGE_KEY_PEDIDOS_USUARIO, JSON.stringify(mapaUsuario));
      }
    } catch {
      // Ignorar error de localStorage
    }
  };

  const obtenerItemsConPortada = useCallback((orden) => {
    if (!orden) return [];
    const juegosStorage = leerJuegosDesdeStorage();
    const enriquecido = enriquecerPedidoConCatalogo(orden, juegosStorage);
    const baseItems =
      Array.isArray(enriquecido?.items) && enriquecido.items.length > 0
        ? enriquecido.items
        : typeof orden?.juegos === 'string'
        ? orden.juegos
            .split(',')
            .map((t, i) => ({ id: i, titulo: t.trim(), cantidad: 1, precio: 0, subtotal: 0 }))
            .filter((x) => x.titulo)
        : [];

    return baseItems.map((it, idx) => ({
      ...it,
      titulo: it?.titulo || it?.nombre || `Videojuego #${idx + 1}`,
      imagen: resolverPortadaJuegoAdmin(it, null),
      cantidad: Number(it?.cantidad ?? 1) || 1,
      subtotal:
        Number(it?.subtotal ?? it?.subtotalLinea ?? it?.subtotal_linea ?? 0) ||
        (Number(it?.precio ?? 0) * (Number(it?.cantidad ?? 1) || 1)),
    }));
  }, []);

  const abrirVerJuegos = useCallback(
    (orden) => {
      if (!orden) return;
      const itemsListos = obtenerItemsConPortada(orden);
      setModalJuegos({ ...orden, items: itemsListos });
      setPedidoDetalle({ ...orden, items: itemsListos });
    },
    [obtenerItemsConPortada]
  );

    const cambiarEstadoPedido = async (pedidoId, nuevoEstado, esConfirmacionEntrega = false) => {
    const estadoNorm = normalizarEstado(nuevoEstado);
    const objetivoPrev = pedidos.find(
      (p) =>
        normalizarClaveId(p.id) === normalizarClaveId(pedidoId) ||
        normalizarClaveId(p.codigo) === normalizarClaveId(pedidoId)
    );
    if (
      estadoNorm === 'ENTREGADO' &&
      objetivoPrev &&
      (objetivoPrev.estado === 'ENTREGADO' || objetivoPrev.estado === 'CANCELADO')
    ) {
      setAvisoAccion(
        `La orden ${objetivoPrev.codigo} ya está en estado ${objetivoPrev.estado} y no puede marcarse como ENTREGADO.`
      );
      return;
    }
    const objetivo = pedidos.find(
      (p) =>
        normalizarClaveId(p.id) === normalizarClaveId(pedidoId) ||
        normalizarClaveId(p.codigo) === normalizarClaveId(pedidoId)
    );
    const mensajeEnvio =
      esConfirmacionEntrega || estadoNorm === 'ENTREGADO'
        ? 'El envío fue enviado correctamente'
        : estadoNorm === 'ENVIADO'
        ? 'El pedido está en camino y fue enviado correctamente'
        : '';

    const coincideId = (p) =>
      normalizarClaveId(p?.id) === normalizarClaveId(pedidoId) ||
      normalizarClaveId(p?.codigo) === normalizarClaveId(pedidoId) ||
      (objetivo &&
        (normalizarClaveId(p?.id) === normalizarClaveId(objetivo.id) ||
          normalizarClaveId(p?.codigo) === normalizarClaveId(objetivo.codigo)));

    if (objetivo) {
      guardarEstadoOverride(objetivo, estadoNorm);
    } else {
      guardarEstadoOverride({ id: pedidoId, codigo: pedidoId }, estadoNorm);
    }

    const actualizada = pedidos.map((p) =>
      coincideId(p)
        ? {
            ...p,
            estado: estadoNorm,
            ...(mensajeEnvio ? { mensajeEnvio, avisoBandeja: mensajeEnvio } : {}),
          }
        : p
    );

    setPedidos([...actualizada]);
    setRevisionEstado((r) => r + 1);
    guardarPedidosLocales(actualizada);

    if (pedidoDetalle && String(pedidoDetalle.id) === String(pedidoId)) {
      setPedidoDetalle((prev) =>
        prev
          ? {
              ...prev,
              estado: estadoNorm,
              ...(mensajeEnvio ? { mensajeEnvio, avisoBandeja: mensajeEnvio } : {}),
            }
          : null
      );
    }

    if (mensajeEnvio && objetivo) {
      registrarAvisoBandejaUsuario(
        { ...objetivo, estado: estadoNorm },
        mensajeEnvio
      );
      setAvisoAccion(
        `Orden ${objetivo.codigo} marcada como ${estadoNorm}. En la bandeja del usuario ahora aparece: "${mensajeEnvio}".`
      );
    } else if (objetivo) {
      setAvisoAccion(`Orden ${objetivo.codigo} actualizada a estado ${estadoNorm}.`);
    }

    notificarCambioPedidos();

    const token = obtenerToken();
    const baseUrl = String(API_BASE).replace(/\/+$/, '');
    const headers = {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    try {
      await fetch(`${baseUrl}/api/v1/pedidos/${pedidoId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({
          estado: estadoNorm,
          ...(mensajeEnvio ? { mensaje_envio: mensajeEnvio, mensajeEnvio } : {}),
        }),
      });
    } catch {
      // Mantiene actualización local si el endpoint no está disponible
    }
  };

  const eliminarPedido = async (pedidoId) => {
    const targetId = String(pedidoId);
    const targetPedido = pedidos.find(
      (p) => String(p.id) === targetId || String(p.codigo) === targetId
    );
    const idsABorrar = new Set([
      targetId,
      targetPedido ? String(targetPedido.id) : '',
      targetPedido ? String(targetPedido.codigo) : '',
      targetPedido ? String(targetPedido.codigo || '').replace(/^#/, '') : '',
    ].filter(Boolean));

    idsABorrar.forEach((idVal) => guardarIdEliminado(idVal));

    try {
      const mapaUsuario = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS_USUARIO) || '{}');
      if (mapaUsuario && typeof mapaUsuario === 'object') {
        Object.keys(mapaUsuario).forEach((k) => {
          if (Array.isArray(mapaUsuario[k])) {
            mapaUsuario[k] = mapaUsuario[k].filter((p) => {
              const candId = String(p?.id ?? p?.pedido_id ?? '');
              const candCod = String(p?.codigo ?? '').replace(/^#/, '');
              return !idsABorrar.has(candId) && !idsABorrar.has(candCod);
            });
          }
        });
        localStorage.setItem(STORAGE_KEY_PEDIDOS_USUARIO, JSON.stringify(mapaUsuario));
      }
    } catch {
      // Ignorar error de localStorage
    }

    const filtrada = pedidos.filter((p) => {
      const pId = String(p.id);
      const pCod = String(p.codigo || '').replace(/^#/, '');
      return !idsABorrar.has(pId) && !idsABorrar.has(pCod);
    });
    setPedidos(filtrada);
    guardarPedidosLocales(filtrada);
    if (pedidoDetalle && idsABorrar.has(String(pedidoDetalle.id))) {
      setPedidoDetalle(null);
    }
    notificarCambioPedidos();

    const token = obtenerToken();
    const baseUrl = String(API_BASE).replace(/\/+$/, '');
    const headers = token ? { Authorization: `Bearer ${token}` } : {};

    try {
      await fetch(`${baseUrl}/api/v1/pedidos/${pedidoId}`, {
        method: 'DELETE',
        headers,
      });
    } catch {
      // Mantiene eliminación local si el endpoint no responde
    }
  };

  const pedidosFiltrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pedidos.filter((p) => {
      const cumpleEstado =
        filtroEstado === 'TODOS' ||
        (filtroEstado === 'POR_ENTREGAR' && p.estado !== 'ENTREGADO' && p.estado !== 'CANCELADO') ||
        p.estado === filtroEstado;
      if (!cumpleEstado) return false;
      if (!q) return true;
      return (
        String(p.codigo).toLowerCase().includes(q) ||
        String(p.id).toLowerCase().includes(q) ||
        String(p.cliente).toLowerCase().includes(q) ||
        String(p.fecha).toLowerCase().includes(q)
      );
    });
  }, [pedidos, busqueda, filtroEstado, revisionEstado]);

  const ordenesFinalizadas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (p.estado !== 'ENTREGADO') return false;
      if (!q) return true;
      return (
        String(p.codigo).toLowerCase().includes(q) ||
        String(p.id).toLowerCase().includes(q) ||
        String(p.cliente).toLowerCase().includes(q) ||
        String(p.fecha).toLowerCase().includes(q)
      );
    });
  }, [pedidos, busqueda, revisionEstado]);

  const pedidosCancelados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return pedidos.filter((p) => {
      if (p.estado !== 'CANCELADO') return false;
      if (!q) return true;
      return (
        String(p.codigo).toLowerCase().includes(q) ||
        String(p.id).toLowerCase().includes(q) ||
        String(p.cliente).toLowerCase().includes(q) ||
        String(p.fecha).toLowerCase().includes(q)
      );
    });
  }, [pedidos, busqueda, revisionEstado]);

  const ordenesPorEntregar = useMemo(() => {
    return pedidosFiltrados.filter(
      (p) => p.estado !== 'ENTREGADO' && p.estado !== 'CANCELADO'
    );
  }, [pedidosFiltrados]);

  const resumen = useMemo(() => {
    const totalIngresos = pedidos.reduce((acc, p) => acc + Number(p.total || 0), 0);
    const enProceso = pedidos.filter(
      (p) => p.estado === 'PREPARANDO' || p.estado === 'ENVIADO' || p.estado === 'PENDIENTE'
    ).length;
    const entregados = pedidos.filter((p) => p.estado === 'ENTREGADO').length;
    const cancelados = pedidos.filter((p) => p.estado === 'CANCELADO').length;
    return {
      totalOrdenes: pedidos.length,
      totalIngresos,
      enProceso,
      entregados,
      cancelados,
    };
  }, [pedidos, revisionEstado]);

  return (
    <section
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '20px',
        color: '#f8fafc',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* CABECERA MÓDULO LOGÍSTICA */}
      <div
        style={{
          background: 'linear-gradient(145deg, rgba(18, 24, 40, 0.94), rgba(11, 15, 26, 0.98))',
          border: '1px solid rgba(56, 189, 248, 0.22)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              fontSize: '0.72rem',
              fontWeight: '800',
              color: '#38bdf8',
              textTransform: 'uppercase',
              letterSpacing: '0.7px',
              marginBottom: '6px',
            }}
          >
            Módulo de logística central
          </div>
          <h2 style={{ margin: 0, fontSize: '1.35rem', fontWeight: '900', color: '#ffffff' }}>
            Control de Órdenes y Envíos
          </h2>
          <p style={{ margin: '6px 0 0', fontSize: '0.88rem', color: '#94a3b8' }}>
            Gestiona en tiempo real los pedidos creados por los usuarios en Elite Games.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <span
            style={{
              fontSize: '0.78rem',
              color: '#00ff66',
              backgroundColor: 'rgba(0, 255, 102, 0.09)',
              border: '1px solid rgba(0, 255, 102, 0.28)',
              padding: '6px 12px',
              borderRadius: '999px',
              fontWeight: '700',
            }}
          >
            {estadoSync}
          </span>
          <button
            type="button"
            onClick={cargarPedidos}
            disabled={cargando}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              backgroundColor: 'rgba(56, 189, 248, 0.12)',
              color: '#38bdf8',
              fontWeight: '700',
              fontSize: '0.82rem',
              cursor: cargando ? 'not-allowed' : 'pointer',
            }}
          >
            {cargando ? 'Sincronizando...' : 'Sincronizar ahora'}
          </button>
        </div>
      </div>

      {/* TARJETAS DE RESUMEN */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '12px',
        }}
      >
        <div
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '14px',
            padding: '16px 18px',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
            Total Órdenes
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#ffffff', marginTop: '4px' }}>
            {resumen.totalOrdenes}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(0, 255, 102, 0.22)',
            borderRadius: '14px',
            padding: '16px 18px',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
            Monto Acumulado
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#00ff66', marginTop: '4px' }}>
            {formatCOP(resumen.totalIngresos)}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(250, 204, 21, 0.24)',
            borderRadius: '14px',
            padding: '16px 18px',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
            En Proceso
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#facc15', marginTop: '4px' }}>
            {resumen.enProceso}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(56, 189, 248, 0.24)',
            borderRadius: '14px',
            padding: '16px 18px',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
            Entregados
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#38bdf8', marginTop: '4px' }}>
            {resumen.entregados}
          </div>
        </div>

        <div
          style={{
            background: 'rgba(15, 21, 36, 0.88)',
            border: '1px solid rgba(248, 113, 113, 0.28)',
            borderRadius: '14px',
            padding: '16px 18px',
          }}
        >
          <div style={{ fontSize: '0.72rem', color: '#94a3b8', fontWeight: '700', textTransform: 'uppercase' }}>
            Cancelados
          </div>
          <div style={{ fontSize: '1.4rem', fontWeight: '900', color: '#f87171', marginTop: '4px' }}>
            {resumen.cancelados}
          </div>
        </div>
      </div>

      {/* FILTROS Y LISTADO DE ÓRDENES ACTIVAS */}
      <div
        style={{
          background: 'linear-gradient(145deg, rgba(18, 24, 40, 0.94), rgba(11, 15, 26, 0.98))',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '18px',
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#ffffff' }}>
            Listado de Órdenes Activas
          </h3>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <input
              type="text"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Buscar #ID, cliente o fecha..."
              style={{
                padding: '8px 12px',
                borderRadius: '9px',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                backgroundColor: 'rgba(9, 13, 23, 0.9)',
                color: '#f8fafc',
                fontSize: '0.84rem',
                minWidth: '210px',
              }}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'TODOS', label: 'Todos' },
                { id: 'POR_ENTREGAR', label: 'Por entregar' },
                { id: 'ENTREGADO', label: 'Entregados' },
              ].map((tab) => {
                const activo = filtroEstado === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFiltroEstado(tab.id)}
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      border: activo
                        ? '1px solid rgba(56, 189, 248, 0.55)'
                        : '1px solid rgba(148, 163, 184, 0.22)',
                      backgroundColor: activo
                        ? 'rgba(56, 189, 248, 0.18)'
                        : 'rgba(9, 13, 23, 0.85)',
                      color: activo ? '#38bdf8' : '#cbd5e1',
                      fontSize: '0.78rem',
                      fontWeight: '700',
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '9px',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                backgroundColor: 'rgba(9, 13, 23, 0.9)',
                color: '#f8fafc',
                fontSize: '0.84rem',
                fontWeight: '600',
              }}
            >
              <option value="TODOS">Todos los estados</option>
              <option value="POR_ENTREGAR">Por entregar (Pendiente / Preparando / Enviado)</option>
              {ESTADOS_VALIDOS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.88rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#94a3b8',
                  fontSize: '0.73rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                <th style={{ padding: '12px 10px' }}>ID Pedido</th>
                <th style={{ padding: '12px 10px' }}>Cliente</th>
                <th style={{ padding: '12px 10px' }}>Total</th>
                <th style={{ padding: '12px 10px' }}>Fecha</th>
                <th style={{ padding: '12px 10px' }}>Estado Actual</th>
                <th style={{ padding: '12px 10px' }}>Acciones de Logística</th>
              </tr>
            </thead>
            <tbody>
              {ordenesPorEntregar.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '24px 12px', textAlign: 'center', color: '#94a3b8' }}>
                    No hay órdenes pendientes o por entregar en este momento. Las órdenes entregadas aparecen en Órdenes Finalizadas.
                  </td>
                </tr>
              ) : (
                ordenesPorEntregar.map((pedido) => {
                  const badge = BADGE_STYLES[pedido.estado] || BADGE_STYLES.PENDIENTE;
                  return (
                    <tr
                      key={pedido.id}
                      style={{
                        borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                        backgroundColor: 'rgba(9, 13, 23, 0.45)',
                      }}
                    >
                      <td style={{ padding: '14px 10px', fontWeight: '800', color: '#38bdf8' }}>
                        <button
                          type="button"
                          onClick={() => abrirVerJuegos(pedido)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#38bdf8',
                            fontWeight: '800',
                            cursor: 'pointer',
                            padding: 0,
                          }}
                          title="Ver detalle del pedido"
                        >
                          {pedido.codigo}
                        </button>
                      </td>
                      <td style={{ padding: '14px 10px', color: '#e2e8f0', fontWeight: '600' }}>
                        {pedido.cliente}
                      </td>
                      <td style={{ padding: '14px 10px', fontWeight: '800', color: '#ffffff' }}>
                        {formatCOP(pedido.total)}
                      </td>
                      <td style={{ padding: '14px 10px', color: '#94a3b8' }}>{pedido.fecha}</td>
                      <td style={{ padding: '14px 10px' }}>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '5px 11px',
                            borderRadius: '8px',
                            fontSize: '0.73rem',
                            fontWeight: '800',
                            backgroundColor: badge.bg,
                            color: badge.color,
                            border: `1px solid ${badge.border}`,
                          }}
                        >
                          {pedido.estado}
                        </span>
                      </td>
                      <td style={{ padding: '14px 10px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            onClick={() => abrirVerJuegos(pedido)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '7px',
                              border: '1px solid rgba(168, 85, 247, 0.35)',
                              backgroundColor: 'rgba(168, 85, 247, 0.14)',
                              color: '#e9d5ff',
                              fontSize: '0.76rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            Ver juegos
                          </button>
                          {(() => {
                            const bloqueadoEntrega =
                              pedido.estado === 'ENTREGADO' || pedido.estado === 'CANCELADO';
                            return (
                              <>
                                <button
                                  type="button"
                                  disabled={bloqueadoEntrega}
                                  onClick={() => cambiarEstadoPedido(pedido.id, 'PREPARANDO')}
                                  style={{
                                    padding: '6px 10px',
                                    borderRadius: '7px',
                                    border: '1px solid rgba(148, 163, 184, 0.22)',
                                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                    color: bloqueadoEntrega ? '#64748b' : '#e2e8f0',
                                    fontSize: '0.76rem',
                                    fontWeight: '700',
                                    cursor: bloqueadoEntrega ? 'not-allowed' : 'pointer',
                                    opacity: bloqueadoEntrega ? 0.5 : 1,
                                  }}
                                >
                                  Preparar
                                </button>
                                <button
                                  type="button"
                                  disabled={bloqueadoEntrega}
                                  title={
                                    bloqueadoEntrega
                                      ? `No disponible: el pedido está ${pedido.estado}`
                                      : 'Marcar como entregado'
                                  }
                                  onClick={() => {
                                    if (!bloqueadoEntrega) {
                                      setConfirmacionEntrega(pedido);
                                    }
                                  }}
                                  style={{
                                    padding: '6px 10px',
                                    borderRadius: '7px',
                                    border: bloqueadoEntrega
                                      ? '1px solid rgba(148, 163, 184, 0.2)'
                                      : '1px solid rgba(0, 255, 102, 0.28)',
                                    backgroundColor: 'rgba(15, 23, 42, 0.9)',
                                    color: bloqueadoEntrega ? '#64748b' : '#00ff66',
                                    fontSize: '0.76rem',
                                    fontWeight: '700',
                                    cursor: bloqueadoEntrega ? 'not-allowed' : 'pointer',
                                    opacity: bloqueadoEntrega ? 0.5 : 1,
                                  }}
                                >
                                  Entregar
                                </button>
                              </>
                            );
                          })()}
                          <button
                            type="button"
                            onClick={() => eliminarPedido(pedido.id)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '7px',
                              border: '1px solid rgba(248, 113, 113, 0.3)',
                              backgroundColor: 'rgba(15, 23, 42, 0.9)',
                              color: '#f87171',
                              fontSize: '0.76rem',
                              fontWeight: '700',
                              cursor: 'pointer',
                            }}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* APARTADO DE ÓRDENES FINALIZADAS */}
      <div
        style={{
          background: 'linear-gradient(145deg, rgba(16, 26, 38, 0.96), rgba(10, 16, 26, 0.99))',
          border: '1px solid rgba(0, 255, 102, 0.25)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '16px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: '800',
                color: '#00ff66',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
                marginBottom: '4px',
              }}
            >
              Historial de entregas completadas
            </div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#ffffff' }}>
              Órdenes Finalizadas ({ordenesFinalizadas.length})
            </h3>
          </div>
          <span
            style={{
              fontSize: '0.76rem',
              color: '#cbd5e1',
              backgroundColor: 'rgba(15, 23, 42, 0.85)',
              border: '1px solid rgba(148, 163, 184, 0.2)',
              padding: '5px 11px',
              borderRadius: '999px',
              fontWeight: '600',
            }}
          >
            Se trasladan aquí automáticamente al confirmar Entregar
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.88rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#94a3b8',
                  fontSize: '0.73rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                <th style={{ padding: '10px' }}>ID Pedido</th>
                <th style={{ padding: '10px' }}>Cliente</th>
                <th style={{ padding: '10px' }}>Total</th>
                <th style={{ padding: '10px' }}>Fecha</th>
                <th style={{ padding: '10px' }}>Estado Final</th>
                <th style={{ padding: '10px' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {ordenesFinalizadas.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '20px 10px', textAlign: 'center', color: '#94a3b8' }}>
                    Aún no hay órdenes finalizadas.
                  </td>
                </tr>
              ) : (
                ordenesFinalizadas.map((orden) => (
                  <tr
                    key={`fin-${orden.id}`}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      backgroundColor: 'rgba(9, 13, 23, 0.55)',
                    }}
                  >
                    <td style={{ padding: '12px 10px', fontWeight: '800', color: '#00ff66' }}>
                      <button
                        type="button"
                        onClick={() => abrirVerJuegos(orden)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#00ff66',
                          fontWeight: '800',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        {orden.codigo}
                      </button>
                    </td>
                    <td style={{ padding: '12px 10px', color: '#e2e8f0', fontWeight: '600' }}>
                      {orden.cliente}
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: '800', color: '#ffffff' }}>
                      {formatCOP(orden.total)}
                    </td>
                    <td style={{ padding: '12px 10px', color: '#94a3b8' }}>{orden.fecha}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.73rem',
                          fontWeight: '800',
                          backgroundColor: 'rgba(0, 255, 102, 0.14)',
                          color: '#00ff66',
                          border: '1px solid rgba(0, 255, 102, 0.35)',
                        }}
                      >
                        ENTREGADO
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => abrirVerJuegos(orden)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '7px',
                            border: '1px solid rgba(168, 85, 247, 0.35)',
                            backgroundColor: 'rgba(168, 85, 247, 0.14)',
                            color: '#e9d5ff',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                          }}
                        >
                          Ver juegos
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarPedido(orden.id)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '7px',
                            border: '1px solid rgba(248, 113, 113, 0.3)',
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            color: '#f87171',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                          }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* APARTADO DE PEDIDOS CANCELADOS */}
      <div
        style={{
          background: 'linear-gradient(145deg, rgba(34, 16, 22, 0.95), rgba(14, 10, 16, 0.99))',
          border: '1px solid rgba(248, 113, 113, 0.28)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '16px',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: '800',
                color: '#f87171',
                textTransform: 'uppercase',
                letterSpacing: '0.6px',
                marginBottom: '4px',
              }}
            >
              Registro de órdenes canceladas
            </div>
            <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: '800', color: '#ffffff' }}>
              Pedidos Cancelados ({pedidosCancelados.length})
            </h3>
          </div>
          <span
            style={{
              fontSize: '0.76rem',
              color: '#fca5a5',
              backgroundColor: 'rgba(127, 29, 29, 0.35)',
              border: '1px solid rgba(248, 113, 113, 0.3)',
              padding: '5px 11px',
              borderRadius: '999px',
              fontWeight: '600',
            }}
          >
            Los pedidos cancelados no permiten marcar Entrega
          </span>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '0.88rem',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
                  color: '#94a3b8',
                  fontSize: '0.73rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                }}
              >
                <th style={{ padding: '10px' }}>ID Pedido</th>
                <th style={{ padding: '10px' }}>Cliente</th>
                <th style={{ padding: '10px' }}>Total</th>
                <th style={{ padding: '10px' }}>Fecha</th>
                <th style={{ padding: '10px' }}>Estado</th>
                <th style={{ padding: '10px' }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {pedidosCancelados.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: '20px 10px', textAlign: 'center', color: '#94a3b8' }}>
                    No hay pedidos cancelados registrados.
                  </td>
                </tr>
              ) : (
                pedidosCancelados.map((orden) => (
                  <tr
                    key={`canc-${orden.id}`}
                    style={{
                      borderBottom: '1px solid rgba(255, 255, 255, 0.05)',
                      backgroundColor: 'rgba(9, 13, 23, 0.55)',
                    }}
                  >
                    <td style={{ padding: '12px 10px', fontWeight: '800', color: '#f87171' }}>
                      <button
                        type="button"
                        onClick={() => abrirVerJuegos(orden)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#f87171',
                          fontWeight: '800',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        {orden.codigo}
                      </button>
                    </td>
                    <td style={{ padding: '12px 10px', color: '#e2e8f0', fontWeight: '600' }}>
                      {orden.cliente}
                    </td>
                    <td style={{ padding: '12px 10px', fontWeight: '800', color: '#ffffff' }}>
                      {formatCOP(orden.total)}
                    </td>
                    <td style={{ padding: '12px 10px', color: '#94a3b8' }}>{orden.fecha}</td>
                    <td style={{ padding: '12px 10px' }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '4px 10px',
                          borderRadius: '8px',
                          fontSize: '0.73rem',
                          fontWeight: '800',
                          backgroundColor: 'rgba(248, 113, 113, 0.15)',
                          color: '#f87171',
                          border: '1px solid rgba(248, 113, 113, 0.35)',
                        }}
                      >
                        CANCELADO
                      </span>
                    </td>
                    <td style={{ padding: '12px 10px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '7px', flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          onClick={() => abrirVerJuegos(orden)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '7px',
                            border: '1px solid rgba(168, 85, 247, 0.35)',
                            backgroundColor: 'rgba(168, 85, 247, 0.14)',
                            color: '#e9d5ff',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                          }}
                        >
                          Ver juegos
                        </button>
                        <button
                          type="button"
                          onClick={() => eliminarPedido(orden.id)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '7px',
                            border: '1px solid rgba(248, 113, 113, 0.3)',
                            backgroundColor: 'rgba(15, 23, 42, 0.9)',
                            color: '#f87171',
                            fontSize: '0.76rem',
                            fontWeight: '700',
                            cursor: 'pointer',
                          }}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODAL FLOTANTE DE JUEGOS DEL PEDIDO (CON PORTADAS Y NOMBRES) */}
      {modalJuegos && (
        <div
          onClick={() => setModalJuegos(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(3, 7, 18, 0.82)',
            backdropFilter: 'blur(6px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '18px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '680px',
              maxHeight: '86vh',
              overflowY: 'auto',
              background: 'linear-gradient(155deg, rgba(19, 27, 46, 0.99), rgba(9, 13, 24, 0.99))',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              borderRadius: '18px',
              padding: '22px 24px',
              boxShadow: '0 24px 60px rgba(0, 0, 0, 0.75)',
              color: '#f8fafc',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: '12px',
                paddingBottom: '14px',
                borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div>
                <div
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: '800',
                    color: '#38bdf8',
                    textTransform: 'uppercase',
                    letterSpacing: '0.7px',
                    marginBottom: '4px',
                  }}
                >
                  Juegos del pedido
                </div>
                <h3 style={{ margin: 0, fontSize: '1.22rem', fontWeight: '900', color: '#ffffff' }}>
                  Orden {modalJuegos.codigo} • {modalJuegos.cliente}
                </h3>
                <p style={{ margin: '6px 0 0', fontSize: '0.83rem', color: '#94a3b8' }}>
                  Fecha: <strong style={{ color: '#e2e8f0' }}>{modalJuegos.fecha}</strong> • Estado:{' '}
                  <strong
                    style={{
                      color:
                        modalJuegos.estado === 'ENTREGADO'
                          ? '#00ff66'
                          : modalJuegos.estado === 'CANCELADO'
                          ? '#f87171'
                          : '#38bdf8',
                    }}
                  >
                    {modalJuegos.estado}
                  </strong>{' '}
                  • Total: <strong style={{ color: '#00ff66' }}>{formatCOP(modalJuegos.total)}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalJuegos(null)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '9px',
                  border: '1px solid rgba(148, 163, 184, 0.3)',
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  color: '#f8fafc',
                  fontWeight: '800',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                }}
              >
                Cerrar ✕
              </button>
            </div>

            <div
              style={{
                marginTop: '16px',
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                gap: '12px',
              }}
            >
              {Array.isArray(modalJuegos.items) && modalJuegos.items.length > 0 ? (
                modalJuegos.items.map((item, idx) => {
                  const portadaSrc = item?.imagen || PORTADA_RESPALDO_ADMIN;
                  const nombreJuego = item?.titulo || item?.nombre || `Videojuego #${idx + 1}`;
                  const cantJuego = item?.cantidad ?? 1;
                  const subtotalJuego =
                    Number(item?.subtotal ?? item?.subtotalLinea ?? item?.subtotal_linea ?? 0) ||
                    (Number(item?.precio ?? 0) * cantJuego);

                  return (
                    <div
                      key={`${modalJuegos.id}-juego-${idx}`}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        padding: '11px 12px',
                        borderRadius: '13px',
                        backgroundColor: 'rgba(8, 12, 22, 0.9)',
                        border: '1px solid rgba(56, 189, 248, 0.18)',
                      }}
                    >
                      <img
                        src={portadaSrc}
                        alt={nombreJuego}
                        onError={(e) => {
                          if (e.currentTarget.src !== PORTADA_RESPALDO_ADMIN) {
                            e.currentTarget.src = PORTADA_RESPALDO_ADMIN;
                          }
                        }}
                        style={{
                          width: '58px',
                          height: '78px',
                          borderRadius: '9px',
                          objectFit: 'cover',
                          flexShrink: 0,
                          border: '1px solid rgba(255, 255, 255, 0.14)',
                          backgroundColor: '#0b0f19',
                        }}
                      />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div
                          style={{
                            fontSize: '0.96rem',
                            fontWeight: '800',
                            color: '#ffffff',
                            lineHeight: 1.25,
                            marginBottom: '4px',
                            wordBreak: 'break-word',
                          }}
                        >
                          {nombreJuego}
                        </div>
                        <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>
                          Cantidad: <strong style={{ color: '#e2e8f0' }}>{cantJuego}</strong>
                        </div>
                        {subtotalJuego > 0 && (
                          <div
                            style={{
                              fontSize: '0.84rem',
                              fontWeight: '800',
                              color: '#00ff66',
                              marginTop: '4px',
                            }}
                          >
                            {formatCOP(subtotalJuego)}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    gridColumn: '1 / -1',
                    padding: '20px',
                    borderRadius: '12px',
                    backgroundColor: 'rgba(8, 12, 22, 0.7)',
                    textAlign: 'center',
                    color: '#94a3b8',
                    fontSize: '0.88rem',
                  }}
                >
                  Este pedido no tiene desglose de juegos guardado (Total: {formatCOP(modalJuegos.total)}).
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* PANEL DE DETALLE SI SE HACE CLIC EN UN ID PEDIDO */}
      {pedidoDetalle && (
        <div
          style={{
            background: 'rgba(15, 21, 36, 0.95)',
            border: '1px solid rgba(56, 189, 248, 0.35)',
            borderRadius: '14px',
            padding: '18px 20px',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: '800', color: '#38bdf8' }}>
              Detalle de Orden {pedidoDetalle.codigo}
            </h4>
            <button
              type="button"
              onClick={() => setPedidoDetalle(null)}
              style={{
                padding: '4px 10px',
                borderRadius: '7px',
                border: '1px solid rgba(148, 163, 184, 0.25)',
                background: 'transparent',
                color: '#cbd5e1',
                cursor: 'pointer',
                fontSize: '0.78rem',
              }}
            >
              Cerrar
            </button>
          </div>
          <p style={{ margin: '8px 0 0', fontSize: '0.85rem', color: '#cbd5e1' }}>
            Cliente: <strong>{pedidoDetalle.cliente}</strong> • Fecha: <strong>{pedidoDetalle.fecha}</strong> • Total:{' '}
            <strong style={{ color: '#00ff66' }}>{formatCOP(pedidoDetalle.total)}</strong> • Estado:{' '}
            <strong>{pedidoDetalle.estado}</strong>
          </p>
          {Array.isArray(pedidoDetalle.items) && pedidoDetalle.items.length > 0 && (
            <ul style={{ margin: '10px 0 0', paddingLeft: '18px', fontSize: '0.84rem', color: '#94a3b8' }}>
              {pedidoDetalle.items.map((item, idx) => (
                <li key={idx}>
                  {item?.titulo || item?.nombre || 'Videojuego'} — Cant: {item?.cantidad ?? 1} —{' '}
                  {formatCOP(item?.subtotal ?? item?.subtotalLinea ?? item?.precio ?? 0)}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
          {avisoAccion && (
        <div
          style={{
            backgroundColor: 'rgba(0, 255, 102, 0.1)',
            border: '1px solid rgba(0, 255, 102, 0.35)',
            color: '#00ff66',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '0.86rem',
            fontWeight: '700',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}
        >
          <span>{avisoAccion}</span>
          <button
            type="button"
            onClick={() => setAvisoAccion('')}
            style={{
              background: 'none',
              border: 'none',
              color: '#00ff66',
              fontWeight: '800',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* APARTADO DE CONFIRMACIÓN AL PULSAR ENTREGAR */}
      {confirmacionEntrega && (
        <div
          ref={confirmBoxRef}
          style={{
            background: 'linear-gradient(145deg, rgba(20, 29, 48, 0.98), rgba(10, 15, 27, 0.99))',
            border: '1px solid rgba(0, 255, 102, 0.45)',
            borderRadius: '16px',
            padding: '22px 24px',
            boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55)',
          }}
        >
          <div
            style={{
              fontSize: '0.74rem',
              fontWeight: '800',
              color: '#00ff66',
              textTransform: 'uppercase',
              letterSpacing: '0.6px',
              marginBottom: '6px',
            }}
          >
            Confirmación de envío y entrega
          </div>

          <h4 style={{ margin: 0, fontSize: '1.12rem', fontWeight: '900', color: '#ffffff' }}>
            ¿Estás seguro de enviar el pedido {confirmacionEntrega.codigo}?
          </h4>

          <p style={{ margin: '8px 0 14px', fontSize: '0.86rem', color: '#cbd5e1' }}>
            Al confirmar, el pedido pasará a <strong>ENTREGADO</strong> y en la bandeja de entrada del usuario se mostrará que <strong>el envío fue enviado correctamente</strong>.
          </p>

          <div
            style={{
              backgroundColor: 'rgba(9, 13, 23, 0.78)',
              border: '1px solid rgba(148, 163, 184, 0.18)',
              borderRadius: '12px',
              padding: '14px 16px',
              marginBottom: '16px',
              fontSize: '0.85rem',
              color: '#e2e8f0',
              display: 'grid',
              gap: '6px',
            }}
          >
            <div>
              <strong>ID / Código de Pedido:</strong> {confirmacionEntrega.codigo}
            </div>
            <div>
              <strong>Cliente:</strong> {confirmacionEntrega.cliente}
            </div>
            <div>
              <strong>Fecha:</strong> {confirmacionEntrega.fecha}
            </div>
            <div>
              <strong>Estado actual:</strong> {confirmacionEntrega.estado} →{' '}
              <strong style={{ color: '#00ff66' }}>ENTREGADO</strong>
            </div>
            <div>
              <strong>Total de la orden:</strong>{' '}
              <strong style={{ color: '#00ff66' }}>{formatCOP(confirmacionEntrega.total)}</strong>
            </div>

            <div style={{ marginTop: '6px' }}>
              <strong>Juegos incluidos en el pedido:</strong>
              {Array.isArray(confirmacionEntrega.items) && confirmacionEntrega.items.length > 0 ? (
                <ul style={{ margin: '6px 0 0', paddingLeft: '18px', color: '#cbd5e1' }}>
                  {confirmacionEntrega.items.map((item, idx) => (
                    <li key={idx}>
                      {item?.titulo || item?.nombre || 'Videojuego'} — Cant: {item?.cantidad ?? 1} —{' '}
                      {formatCOP(item?.subtotal ?? item?.subtotalLinea ?? item?.precio ?? 0)}
                    </li>
                  ))}
                </ul>
              ) : (
                <div style={{ color: '#94a3b8', marginTop: '4px' }}>
                  Sin desglose de ítems registrado ({formatCOP(confirmacionEntrega.total)}).
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={async () => {
                const ordenActual = confirmacionEntrega;
                setConfirmacionEntrega(null);
                await cambiarEstadoPedido(ordenActual.id, 'ENTREGADO', true);
              }}
              style={{
                padding: '9px 16px',
                borderRadius: '9px',
                border: '1px solid rgba(0, 255, 102, 0.5)',
                backgroundColor: 'rgba(0, 255, 102, 0.18)',
                color: '#00ff66',
                fontWeight: '800',
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              Sí, estoy seguro de enviar el pedido
            </button>

            <button
              type="button"
              onClick={() => setConfirmacionEntrega(null)}
              style={{
                padding: '9px 16px',
                borderRadius: '9px',
                border: '1px solid rgba(148, 163, 184, 0.3)',
                backgroundColor: 'rgba(15, 23, 42, 0.9)',
                color: '#cbd5e1',
                fontWeight: '700',
                fontSize: '0.84rem',
                cursor: 'pointer',
              }}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

    </section>
  );
}