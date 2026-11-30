import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const NotificationsContext = createContext(null);

const API_BASE =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const BASE_PQRS_KEY = "elitegames_pqrs_list_v1";
const SHARED_PQRS_KEY = "elitegames_pqrs_shared_v1";
const BASE_NOTIF_KEY = "elitegames_notifications_v1";
const BASE_DELETED_NOTIF_KEY = "elitegames_deleted_notifs_v1";

function leerPqrsCompartidas() {
  const arr = leerJson(SHARED_PQRS_KEY, []);
  return Array.isArray(arr) ? arr : [];
}

function guardarPqrsCompartida(item) {
  if (!item || item.id == null) return;
  const actuales = leerPqrsCompartidas();
  const idx = actuales.findIndex((p) => String(p.id) === String(item.id));
  const previo = idx >= 0 ? actuales[idx] : {};
  const combinado = {
    ...previo,
    ...item,
    mensaje:
      (item.mensaje && item.mensaje !== item.asunto ? item.mensaje : "") ||
      previo.mensaje ||
      item.mensaje ||
      "",
    respuesta_admin: item.respuesta_admin || previo.respuesta_admin || "",
    fecha_respuesta: item.fecha_respuesta || previo.fecha_respuesta || "",
    respondido_por: item.respondido_por || previo.respondido_por || "Administrador",
  };
  if (idx >= 0) {
    actuales[idx] = combinado;
  } else {
    actuales.unshift(combinado);
  }
  guardarJsonSeguro(SHARED_PQRS_KEY, actuales.slice(0, 100));
}
const POLL_INTERVAL_MS = 30000;

function leerJson(clave, fallback) {
  try {
    const raw = localStorage.getItem(clave);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function guardarJsonSeguro(clave, valor) {
  try {
    localStorage.setItem(clave, JSON.stringify(valor));
  } catch {
    // Ignorar errores de cuota
  }
}

function obtenerToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("auth_token") ||
    ""
  );
}

function decodificarJwt(token) {
  try {
    const partes = String(token || "").split(".");
    if (partes.length < 2) return {};
    const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
  } catch {
    return {};
  }
}

function obtenerUsuarioActual() {
  let u = {};
  try {
    const raw = localStorage.getItem("usuario_elite");
    if (raw) {
      u = JSON.parse(raw) || {};
    }
  } catch {
    u = {};
  }

  const jwt = decodificarJwt(obtenerToken());
  const rolRaw =
    u.rol ??
    u.role ??
    u.tipo_usuario ??
    u.user_role ??
    u.perfil ??
    u.usuario?.rol ??
    u.usuario?.role ??
    jwt.rol ??
    jwt.role ??
    jwt.tipo_usuario ??
    jwt.user_role ??
    (Array.isArray(jwt.roles) ? jwt.roles[0] : "") ??
    "";

  const nombre =
    u.nombre ||
    u.usuario ||
    [u.first_name, u.last_name].filter(Boolean).join(" ").trim() ||
    jwt.nombre ||
    jwt.usuario ||
    u.email ||
    jwt.email ||
    "Usuario";

  const id = u.id ?? u.idUsuario ?? u.usuario_id ?? jwt.id ?? jwt.user_id ?? jwt.sub ?? null;
  const email = String(u.email || u.correo || jwt.email || "").trim().toLowerCase();

  const identificador =
    email || (id != null && String(id).trim() !== "" ? `id_${String(id).trim()}` : "anonimo");

  return {
    id,
    email,
    nombre,
    rol: String(rolRaw || "").trim().toUpperCase(),
    identificador,
  };
}

function clavePorUsuario(baseKey, identificador) {
  const safeId = String(identificador || "anonimo")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._@-]+/g, "_");
  return `${baseKey}__${safeId}`;
}

function esRolAdmin(rol) {
  if (!rol) return false;
  if (Array.isArray(rol)) {
    return rol.some((item) => esRolAdmin(item));
  }
  const r = String(rol || "").trim().toUpperCase();
  return (
    r === "ADMIN" ||
    r === "SUPER_ADMIN" ||
    r === "SUPERADMIN" ||
    r === "ADMINISTRADOR" ||
    r === "SOPORTE" ||
    r === "MODERADOR" ||
    r.includes("ADMIN") ||
    r.includes("SOPORTE")
  );
}

function resolverCategoriaNotif(raw) {
  if (!raw || typeof raw !== "object") return "MENSAJES";
  const catUpper = String(raw.categoria || "").trim().toUpperCase();
  if (catUpper === "PQRS") return "PQRS";
  if (catUpper === "MENSAJES" || catUpper === "MENSAJE" || catUpper === "CARRITO") {
    return "MENSAJES";
  }
  if (raw.juego_id != null && String(raw.juego_id).trim() !== "") return "MENSAJES";
  const tipo = String(raw.tipo || raw.tipoEvento || "").trim().toUpperCase();
  if (
    tipo === "CATALOGO" ||
    tipo === "PEDIDO" ||
    tipo === "DESCUENTO" ||
    tipo === "MENSAJE" ||
    tipo === "MENSAJES" ||
    tipo === "CARRITO"
  ) {
    return "MENSAJES";
  }
  const idStr = String(raw.id || "").toLowerCase();
  if (
    idStr.includes("pqrs") ||
    (raw.pqrs_id != null &&
      String(raw.pqrs_id).trim() !== "" &&
      !String(raw.pqrs_id).toUpperCase().startsWith("JUEGO-"))
  ) {
    return "PQRS";
  }
  return "MENSAJES";
}

function normalizarNotificacionObjeto(raw) {
  if (!raw || typeof raw !== "object") return null;
  const categoria = resolverCategoriaNotif(raw);
  const cuerpoTexto = String(
    raw.mensaje_respuesta ?? raw.mensaje ?? raw.descripcion ?? ""
  ).trim();
  const asuntoTexto = String(
    raw.asunto_pqrs ?? raw.asunto ?? raw.subtitulo ?? ""
  ).trim();
  const destinatarioRaw = String(raw.destinatario || "").trim().toUpperCase();
  const destinatario =
    destinatarioRaw === "ADMIN" || destinatarioRaw === "CLIENTE"
      ? destinatarioRaw
      : categoria === "PQRS" && !raw.respuesta_admin && String(raw.id || "").includes("admin")
      ? "ADMIN"
      : "CLIENTE";

  return {
    ...raw,
    id:
      raw.id ||
      `notif-${categoria.toLowerCase()}-${Date.now()}-${Math.floor(
        Math.random() * 10000
      )}`,
    destinatario,
    categoria,
    asunto_pqrs: asuntoTexto,
    mensaje_respuesta: cuerpoTexto,
    mensaje: cuerpoTexto,
    fecha: raw.fecha || new Date().toISOString(),
    leida: Boolean(raw.leida),
  };
}

function extraerRespuestaAdmin(raw) {
  if (!raw || typeof raw !== "object") return "";
  const candidatos = [
    raw.respuesta_admin,
    raw.respuesta,
    raw.admin_respuesta,
    raw.respuestaAdmin,
    raw.mensaje_respuesta,
    raw.comentario_admin,
    raw.resolucion,
    raw.pqrs?.respuesta_admin,
    raw.pqrs?.respuesta,
    raw.data?.respuesta_admin,
    raw.data?.respuesta,
  ];
  for (const val of candidatos) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim().slice(0, 500);
    }
  }
  return "";
}

function extraerFechaRespuesta(raw) {
  if (!raw || typeof raw !== "object") return "";
  const candidatos = [
    raw.fecha_respuesta,
    raw.fechaRespuesta,
    raw.respondido_en,
    raw.fecha_actualizacion,
    raw.updated_at,
    raw.pqrs?.fecha_respuesta,
    raw.data?.fecha_respuesta,
  ];
  for (const val of candidatos) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return "";
}

function extraerMensajePqrs(raw) {
  if (!raw || typeof raw !== "object") return "";
  const candidatos = [
    raw.mensaje,
    raw.descripcion,
    raw.detalle,
    raw.contenido,
    raw.cuerpo,
    raw.texto,
    raw.observacion,
    raw.comentario,
    raw.pqrs?.mensaje,
    raw.pqrs?.descripcion,
    raw.data?.mensaje,
    raw.data?.descripcion,
  ];
  for (const val of candidatos) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim().slice(0, 500);
    }
  }
  return "";
}

function normalizarPqrsItem(raw, nombreFallback = "Usuario") {
  const id = raw?.id ?? raw?.idPQRS ?? raw?.pqrs_id ?? `PQRS-${Date.now()}`;
  const respuestaAdmin = extraerRespuestaAdmin(raw);
  const fechaLlegada =
    raw?.fecha ||
    raw?.fecha_creacion ||
    raw?.created_at ||
    new Date().toISOString();
  const fechaRespuesta =
    extraerFechaRespuesta(raw) || (respuestaAdmin ? fechaLlegada : "");

  const usuarioNombre =
    raw?.usuario_nombre ||
    raw?.usuario ||
    raw?.cliente_nombre ||
    raw?.nombre_usuario ||
    raw?.user_name ||
    [raw?.first_name, raw?.last_name].filter(Boolean).join(" ").trim() ||
    nombreFallback;

  const asuntoLimpio = String(
    raw?.asunto || raw?.titulo || "Solicitud PQRS"
  ).trim().slice(0, 150);

  return {
    id,
    nroRadicado: raw?.nroRadicado || raw?.nro_radicado || null,
    usuario_id: raw?.usuario_id ?? raw?.idUsuario ?? null,
    tipo: raw?.tipo || raw?.categoria || "Petición",
    asunto: asuntoLimpio,
    mensaje: extraerMensajePqrs(raw),
    estado: raw?.estado || "abierto",
    prioridad: raw?.prioridad || "media",
    usuario_nombre: usuarioNombre,
    fecha: fechaLlegada,
    fecha_respuesta: fechaRespuesta,
    respuesta_admin: respuestaAdmin,
    respondido_por: raw?.respondido_por || raw?.admin_nombre || "Administrador",
  };
}

function emitirActualizacionNotificaciones() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("elitegames:notificaciones-actualizadas"));
  }
}

export function NotificationsProvider({ children }) {
  const [usuarioActual, setUsuarioActual] = useState(() => obtenerUsuarioActual());
  const idUsuarioRef = useRef(usuarioActual.identificador);
  idUsuarioRef.current = usuarioActual.identificador;

  const [pqrsList, setPqrsList] = useState(() =>
    leerJson(clavePorUsuario(BASE_PQRS_KEY, obtenerUsuarioActual().identificador), [])
  );
  const [allNotifications, setAllNotifications] = useState(() => {
    const rawList = leerJson(
      clavePorUsuario(BASE_NOTIF_KEY, obtenerUsuarioActual().identificador),
      []
    );
    if (!Array.isArray(rawList)) return [];
    return rawList.map(normalizarNotificacionObjeto).filter(Boolean);
  });
  const [eliminadasIds, setEliminadasIds] = useState(() =>
    leerJson(
      clavePorUsuario(BASE_DELETED_NOTIF_KEY, obtenerUsuarioActual().identificador),
      []
    )
  );
  const [syncing, setSyncing] = useState(false);
  const syncEnCursoRef = useRef(false);
  const ultimaSyncRef = useRef(0);

  const eliminadasRef = useRef(eliminadasIds);
  eliminadasRef.current = eliminadasIds;

  const notificationsRef = useRef(allNotifications);
  notificationsRef.current = allNotifications;

  const pqrsRef = useRef(pqrsList);
  pqrsRef.current = pqrsList;

  const pqrsEndpointDisponibleRef = useRef(true);

  const [rutaActual, setRutaActual] = useState(() =>
    typeof window !== "undefined" && window.location
      ? window.location.pathname.toLowerCase()
      : ""
  );

  const vistaEsAdmin = useMemo(() => {
    const enTiendaOUsuarioOPqrs =
      rutaActual.startsWith("/tienda") ||
      rutaActual.startsWith("/usuario") ||
      rutaActual.startsWith("/pqrs");
    if (enTiendaOUsuarioOPqrs) return false;
    return rutaActual.startsWith("/admin") || rutaActual.includes("/admin");
  }, [rutaActual]);

  const cargarEstadoDeUsuario = useCallback((nuevoUsuario) => {
    const kPqrs = clavePorUsuario(BASE_PQRS_KEY, nuevoUsuario.identificador);
    const kNotif = clavePorUsuario(BASE_NOTIF_KEY, nuevoUsuario.identificador);
    const kDel = clavePorUsuario(BASE_DELETED_NOTIF_KEY, nuevoUsuario.identificador);

    const listaPqrs = leerJson(kPqrs, []);
    const rawNotifs = leerJson(kNotif, []);
    const listaDel = leerJson(kDel, []);

    setPqrsList(Array.isArray(listaPqrs) ? listaPqrs : []);
    setAllNotifications(
      Array.isArray(rawNotifs)
        ? rawNotifs.map(normalizarNotificacionObjeto).filter(Boolean)
        : []
    );
    setEliminadasIds(Array.isArray(listaDel) ? listaDel : []);
    pqrsEndpointDisponibleRef.current = true;
  }, []);



  useEffect(() => {
    if (typeof window === "undefined" || !window.history) return undefined;

    const actualizarRuta = () =>
      setRutaActual(window.location.pathname.toLowerCase());

    const pushOriginal = window.history.pushState;
    const replaceOriginal = window.history.replaceState;

    window.history.pushState = function (...args) {
      const resultado = pushOriginal.apply(this, args);
      window.dispatchEvent(new Event("elitegames:ruta-cambio"));
      return resultado;
    };
    window.history.replaceState = function (...args) {
      const resultado = replaceOriginal.apply(this, args);
      window.dispatchEvent(new Event("elitegames:ruta-cambio"));
      return resultado;
    };

    window.addEventListener("elitegames:ruta-cambio", actualizarRuta);
    window.addEventListener("popstate", actualizarRuta);
    actualizarRuta();

    return () => {
      window.history.pushState = pushOriginal;
      window.history.replaceState = replaceOriginal;
      window.removeEventListener("elitegames:ruta-cambio", actualizarRuta);
      window.removeEventListener("popstate", actualizarRuta);
    };
  }, []);

  useEffect(() => {
    guardarJsonSeguro(
      clavePorUsuario(BASE_PQRS_KEY, idUsuarioRef.current),
      pqrsList
    );
  }, [pqrsList]);

  useEffect(() => {
    guardarJsonSeguro(
      clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
      allNotifications
    );
  }, [allNotifications]);

  useEffect(() => {
    guardarJsonSeguro(
      clavePorUsuario(BASE_DELETED_NOTIF_KEY, idUsuarioRef.current),
      eliminadasIds
    );
  }, [eliminadasIds]);

  const agregarNotificacionUsuario = useCallback(
    ({
      id,
      titulo,
      asunto = "",
      mensaje = "",
      tipo = "MENSAJE",
      juegoId = null,
      pedidoId = null,
      respondidoPor = "Elite Games",
      fecha = null,
      forzar = false,
    }) => {
      const tituloLimpio = String(titulo || "Novedad en la tienda").trim();
      if (!tituloLimpio) return;

      const notifId =
        id ||
        `notif-cliente-msg-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

      if (!forzar && eliminadasRef.current.includes(String(notifId))) {
        return;
      }

      setAllNotifications((prev) => {
        if (!forzar && prev.some((n) => String(n.id) === String(notifId))) {
          return prev;
        }

        const sinDuplicada = prev.filter(
          (n) => String(n.id) !== String(notifId)
        );

        const nueva = {
          id: notifId,
          destinatario: "CLIENTE",
          categoria: "MENSAJES",
          tipo: String(tipo || "MENSAJE").toUpperCase(),
          juego_id: juegoId ?? null,
          pedido_id: pedidoId ?? null,
          titulo: tituloLimpio,
          asunto_pqrs: String(asunto || "").trim(),
          mensaje_respuesta: String(mensaje || "").trim(),
          respondido_por: respondidoPor || "Elite Games",
          fecha: fecha || new Date().toISOString(),
          leida: false,
        };

        const siguiente = [nueva, ...sinDuplicada];
        guardarJsonSeguro(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          siguiente
        );
        emitirActualizacionNotificaciones();
        return siguiente;
      });
    },
    []
  );

  const agregarNotificacionAdmin = useCallback(
    (pqrsItem, forzarNueva = false) => {
      if (!pqrsItem) return;
      if (Boolean(pqrsItem.respuesta_admin)) return;

      const nombreUsuario = pqrsItem.usuario_nombre || "Usuario";
      const notifId = `notif-admin-pqrs-${pqrsItem.id}`;

      setAllNotifications((prev) => {
        if (!forzarNueva && eliminadasRef.current.includes(String(notifId))) {
          return prev;
        }

        const existente = prev.find((n) => String(n.id) === String(notifId));
        if (existente && !forzarNueva) {
          return prev;
        }

        const sinDuplicada = prev.filter(
          (n) => String(n.id) !== String(notifId)
        );

        const siguiente = [
          {
            id: notifId,
            pqrs_id: pqrsItem.id,
            destinatario: "ADMIN",
            categoria: "PQRS",
            tipo: "PQRS",
            titulo: `El usuario ${nombreUsuario} envió una PQRS`,
            asunto_pqrs: pqrsItem.asunto,
            mensaje_respuesta: pqrsItem.mensaje,
            respondido_por: nombreUsuario,
            fecha: pqrsItem.fecha || new Date().toISOString(),
            leida: false,
          },
          ...sinDuplicada,
        ];
        guardarJsonSeguro(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          siguiente
        );
        emitirActualizacionNotificaciones();
        return siguiente;
      });
    },
    []
  );

  const agregarNotificacionCliente = useCallback(
    (pqrsItem, respuestaTexto, respondidoPor, esActualizacion = false) => {
      const limpio = String(respuestaTexto || "").trim().slice(0, 500);
      if (!limpio || !pqrsItem) return;

      const notifId = `notif-cliente-pqrs-${pqrsItem.id}`;

      setEliminadasIds((prevElim) => {
        const filtradas = prevElim.filter(
          (idElim) => String(idElim) !== String(notifId)
        );
        guardarJsonSeguro(
          clavePorUsuario(BASE_DELETED_NOTIF_KEY, idUsuarioRef.current),
          filtradas
        );
        return filtradas;
      });

      setAllNotifications((prev) => {
        const sinVersionAnterior = prev.filter(
          (n) =>
            !(
              n.destinatario === "CLIENTE" &&
              String(n.pqrs_id) === String(pqrsItem.id)
            )
        );

        const siguiente = [
          {
            id: notifId,
            pqrs_id: pqrsItem.id,
            destinatario: "CLIENTE",
            categoria: "PQRS",
            tipo: "PQRS",
            titulo: esActualizacion
              ? "El administrador actualizó la respuesta de tu PQRS"
              : "El administrador respondió tu PQRS",
            asunto_pqrs: pqrsItem.asunto,
            mensaje_respuesta: limpio,
            respondido_por: respondidoPor || "Administrador",
            fecha:
              pqrsItem.fecha_respuesta ||
              pqrsItem.fecha ||
              new Date().toISOString(),
            leida: false,
          },
          ...sinVersionAnterior,
        ];
        guardarJsonSeguro(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          siguiente
        );
        emitirActualizacionNotificaciones();
        return siguiente;
      });
    },
    []
  );

  const agregarNotificacionCatalogo = useCallback(
    (juegoItem) => {
      if (!juegoItem) return;
      const juegoId = juegoItem.id ?? juegoItem.idJuego ?? juegoItem.id_juego;
      const tituloJuego = String(
        juegoItem.titulo || juegoItem.nombre || ""
      ).trim();
      if (!juegoId || !tituloJuego) return;

      const notifId = `notif-cliente-juego-${juegoId}`;
      const categoriaTexto = juegoItem.categoria
        ? ` (${juegoItem.categoria})`
        : "";

      agregarNotificacionUsuario({
        id: notifId,
        titulo: "Nuevo juego añadido al catálogo",
        asunto: tituloJuego,
        mensaje: `Ya está disponible "${tituloJuego}"${categoriaTexto} en la tienda oficial.`,
        tipo: "CATALOGO",
        juegoId,
        respondidoPor: "Administrador",
        fecha: new Date().toISOString(),
        forzar: false,
      });
    },
    [agregarNotificacionUsuario]
  );

  const agregarNotificacionPedido = useCallback(
    (pedido, estadoOverride = null) => {
      if (!pedido) return;
      const pedidoId = pedido.id || `PED-${Date.now()}`;
      const estadoTexto = String(
        estadoOverride || pedido.estado || "Realizado"
      ).trim();
      const esEnviado =
        estadoTexto.toLowerCase().includes("enviado") ||
        estadoTexto.toLowerCase().includes("despachado") ||
        estadoTexto.toLowerCase().includes("camino");

      const notifId = esEnviado
        ? `notif-cliente-pedido-enviado-${pedidoId}`
        : `notif-cliente-pedido-creado-${pedidoId}`;

      const totalFormateado =
        typeof pedido.total === "number"
          ? `$${Number(pedido.total).toLocaleString("es-CO")}`
          : "";

      const titulosJuegos = Array.isArray(pedido.items)
        ? pedido.items.map((it) => it.titulo || it.nombre).filter(Boolean)
        : [];

      const detalleJuegos =
        titulosJuegos.length > 0 ? ` · ${titulosJuegos.join(", ")}` : "";

      agregarNotificacionUsuario({
        id: notifId,
        titulo: esEnviado ? "Pedido enviado" : "Pedido realizado",
        asunto: `Pedido ${pedidoId}`,
        mensaje: esEnviado
          ? `Tu pedido ${pedidoId}${detalleJuegos} ha sido enviado (${estadoTexto}).`
          : `Tu pedido ${pedidoId}${detalleJuegos} fue registrado${
              totalFormateado ? ` por ${totalFormateado}` : ""
            }. Estado: ${estadoTexto}.`,
        tipo: "PEDIDO",
        pedidoId,
        respondidoPor: "Elite Games",
        fecha: new Date().toISOString(),
        forzar: true,
      });
    },
    [agregarNotificacionUsuario]
  );

  const agregarNotificacionDescuento = useCallback(
    ({ titulo, codigo, porcentaje, descripcion, id = null }) => {
      const textoTitulo = String(titulo || "Descuento disponible").trim();
      const descLimpia =
        String(descripcion || "").trim() ||
        `${porcentaje ? `${porcentaje}% de descuento ` : ""}${
          codigo ? `con el código ${codigo}` : "activo en la tienda"
        }.`;

      agregarNotificacionUsuario({
        id:
          id ||
          `notif-cliente-descuento-${String(codigo || textoTitulo)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")}`,
        titulo: textoTitulo,
        asunto: codigo ? `Código: ${codigo}` : "Promoción especial",
        mensaje: descLimpia,
        tipo: "DESCUENTO",
        respondidoPor: "Elite Games",
        fecha: new Date().toISOString(),
        forzar: false,
      });
    },
    [agregarNotificacionUsuario]
  );

  const rutaActualRef = useRef(rutaActual);
  rutaActualRef.current = rutaActual;

  const sincronizarTodo = useCallback(
    async ({ mostrarCargando = false, forzar = false } = {}) => {
      if (syncEnCursoRef.current) return;

      const ruta = rutaActualRef.current || "";
      const esVistaPqrsOAdmin =
        ruta.startsWith("/pqrs") ||
        ruta.startsWith("/admin") ||
        ruta.includes("/admin");
      const tienePqrsPendientes = Array.isArray(pqrsRef.current)
        ? pqrsRef.current.some((p) => !String(p?.respuesta_admin || "").trim())
        : false;

      if (!forzar && !esVistaPqrsOAdmin && !tienePqrsPendientes) return;

      const usuarioFresca = obtenerUsuarioActual();
      if (usuarioFresca.identificador !== idUsuarioRef.current) {
        idUsuarioRef.current = usuarioFresca.identificador;
        setUsuarioActual(usuarioFresca);
        cargarEstadoDeUsuario(usuarioFresca);
      }

      const token = obtenerToken();
      const baseUrl = String(API_BASE).replace(/\/+$/, "");

      if (!token || !pqrsEndpointDisponibleRef.current) return;

      const ahora = Date.now();
      if (!forzar && ahora - ultimaSyncRef.current < 2500) return;
      ultimaSyncRef.current = ahora;

      syncEnCursoRef.current = true;
      if (mostrarCargando) {
        setSyncing(true);
      }

      try {
        const controller =
          typeof AbortController !== "undefined" ? new AbortController() : null;
        const timeoutId = controller
          ? setTimeout(() => controller.abort(), 4000)
          : null;

        const res = await fetch(`${baseUrl}/api/v1/pqrs`, {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
          signal: controller?.signal,
        });

        if (timeoutId) clearTimeout(timeoutId);

        if (res.status === 404) {
          pqrsEndpointDisponibleRef.current = false;
          return;
        }

        if (!res.ok) return;

        const data = await res.json();
        const listaApi = Array.isArray(data)
          ? data
          : Array.isArray(data?.items)
          ? data.items
          : Array.isArray(data?.data)
          ? data.data
          : [];

        const normalizadas = listaApi.map((item) =>
          normalizarPqrsItem(item, usuarioFresca.nombre)
        );

        const compartidas = leerPqrsCompartidas();
        const mapaCompartido = new Map(compartidas.map((p) => [String(p.id), p]));

        setPqrsList((prev) => {
          const mapaPrevio = new Map(prev.map((p) => [String(p.id), p]));
          const combinada = normalizadas.map((apiItem) => {
            const localItem = mapaPrevio.get(String(apiItem.id));
            const sharedItem = mapaCompartido.get(String(apiItem.id));
            const respuestaApi = String(apiItem.respuesta_admin || "").trim();
            const respuestaShared = String(sharedItem?.respuesta_admin || "").trim();
            const respuestaLocal = String(
              localItem?.respuesta_admin || ""
            ).trim();

            const respuestaFinal = respuestaApi || respuestaShared || respuestaLocal;
            const respondidoPorFinal =
              apiItem.respondido_por ||
              sharedItem?.respondido_por ||
              localItem?.respondido_por ||
              "Administrador";
            const fechaRespuestaFinal =
              apiItem.fecha_respuesta ||
              sharedItem?.fecha_respuesta ||
              localItem?.fecha_respuesta ||
              (respuestaFinal ? new Date().toISOString() : "");

            const mensajeLocal = String(localItem?.mensaje || "").trim();
            const mensajeShared = String(sharedItem?.mensaje || "").trim();
            const mensajeApi = String(apiItem.mensaje || "").trim();
            const mensajeFinal =
              (mensajeApi && mensajeApi !== apiItem.asunto ? mensajeApi : "") ||
              (mensajeShared && mensajeShared !== apiItem.asunto ? mensajeShared : "") ||
              (mensajeLocal && mensajeLocal !== apiItem.asunto ? mensajeLocal : "") ||
              mensajeShared ||
              mensajeLocal ||
              mensajeApi ||
              "";

            const itemCombinado = {
              ...apiItem,
              mensaje: mensajeFinal,
              fecha:
                apiItem.fecha || localItem?.fecha || new Date().toISOString(),
              respuesta_admin: respuestaFinal,
              fecha_respuesta: fechaRespuestaFinal,
              respondido_por: respondidoPorFinal,
            };

            if (!respuestaFinal) {
              agregarNotificacionAdmin(itemCombinado, false);
            } else {
              setAllNotifications((prevNotifs) =>
                prevNotifs.map((n) =>
                  n.destinatario === "ADMIN" &&
                  String(n.pqrs_id) === String(itemCombinado.id)
                    ? { ...n, leida: true }
                    : n
                )
              );

              const respuestaRemota = respuestaApi || respuestaShared;
              const cambioRespuesta =
                Boolean(respuestaRemota) && respuestaRemota !== respuestaLocal;
              const sinNotifCliente = !notificationsRef.current.some(
                (n) =>
                  n.destinatario === "CLIENTE" &&
                  String(n.pqrs_id) === String(itemCombinado.id) &&
                  String(n.id) === `notif-cliente-pqrs-${itemCombinado.id}`
              );

              if (cambioRespuesta || sinNotifCliente) {
                agregarNotificacionCliente(
                  itemCombinado,
                  respuestaFinal,
                  respondidoPorFinal,
                  Boolean(respuestaLocal) && cambioRespuesta
                );
              }
            }

            return itemCombinado;
          });

          guardarJsonSeguro(
            clavePorUsuario(BASE_PQRS_KEY, idUsuarioRef.current),
            combinada
          );
          return combinada;
        });
      } catch {
        // Mantiene datos locales del usuario actual si falla la red
      } finally {
        syncEnCursoRef.current = false;
        if (mostrarCargando) {
          setSyncing(false);
        }
      }
    },
    [agregarNotificacionAdmin, agregarNotificacionCliente, cargarEstadoDeUsuario]
  );

  useEffect(() => {
    sincronizarTodo({ mostrarCargando: false });

    const manejarCambioCuenta = () => {
      const usuarioFresca = obtenerUsuarioActual();
      idUsuarioRef.current = usuarioFresca.identificador;
      setUsuarioActual(usuarioFresca);
      cargarEstadoDeUsuario(usuarioFresca);
      sincronizarTodo({ mostrarCargando: false });
    };

    const manejarCambioStorage = (e) => {
      const usuarioFresca = obtenerUsuarioActual();
      if (usuarioFresca.identificador !== idUsuarioRef.current) {
        manejarCambioCuenta();
        return;
      }
      if (!e?.key || e.key.startsWith(BASE_PQRS_KEY)) {
        setPqrsList(
          leerJson(clavePorUsuario(BASE_PQRS_KEY, idUsuarioRef.current), [])
        );
      }
      if (!e?.key || e.key.startsWith(BASE_NOTIF_KEY)) {
        const rawNotifs = leerJson(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          []
        );
        setAllNotifications(
          Array.isArray(rawNotifs)
            ? rawNotifs.map(normalizarNotificacionObjeto).filter(Boolean)
            : []
        );
      }
      if (!e?.key || e.key.startsWith(BASE_DELETED_NOTIF_KEY)) {
        setEliminadasIds(
          leerJson(
            clavePorUsuario(BASE_DELETED_NOTIF_KEY, idUsuarioRef.current),
            []
          )
        );
      }
    };

    const manejarFocoOVisibilidad = () => {
      const usuarioFresca = obtenerUsuarioActual();
      if (usuarioFresca.identificador !== idUsuarioRef.current) {
        manejarCambioCuenta();
        return;
      }
      if (typeof window !== "undefined" && window.location) {
        setRutaActual(window.location.pathname.toLowerCase());
      }
      if (
        typeof document === "undefined" ||
        document.visibilityState === "visible"
      ) {
        sincronizarTodo({ mostrarCargando: false });
      }
    };

    const manejarPopState = () => {
      if (typeof window !== "undefined" && window.location) {
        setRutaActual(window.location.pathname.toLowerCase());
      }
    };

    const manejarNotifEvento = () => {
      const rawNotifs = leerJson(
        clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
        []
      );
      setAllNotifications(
        Array.isArray(rawNotifs)
          ? rawNotifs.map(normalizarNotificacionObjeto).filter(Boolean)
          : []
      );
    };

    const manejarNuevoJuegoEvento = (e) => {
      const juego = e?.detail;
      if (juego) {
        agregarNotificacionCatalogo(juego);
      } else {
        manejarNotifEvento();
      }
    };

    const manejarPedidoEvento = (e) => {
      const detalle = e?.detail || {};
      if (detalle.pedido) {
        agregarNotificacionPedido(detalle.pedido, detalle.estado || null);
      }
    };

    const manejarDescuentoEvento = (e) => {
      const detalle = e?.detail || {};
      if (
        detalle.titulo ||
        detalle.codigo ||
        detalle.porcentaje ||
        detalle.descripcion
      ) {
        agregarNotificacionDescuento(detalle);
      }
    };

    window.addEventListener("storage", manejarCambioStorage);
    window.addEventListener("elitegames:cuenta-cambiada", manejarCambioCuenta);
    window.addEventListener("focus", manejarFocoOVisibilidad);
    window.addEventListener("popstate", manejarPopState);
    window.addEventListener(
      "elitegames:notificaciones-actualizadas",
      manejarNotifEvento
    );
    window.addEventListener(
      "elitegames:nueva-notificacion",
      manejarNotifEvento
    );
    window.addEventListener("elitegames:nuevo-juego", manejarNuevoJuegoEvento);
    window.addEventListener("elitegames:pedido-actualizado", manejarPedidoEvento);
    window.addEventListener(
      "elitegames:descuento-disponible",
      manejarDescuentoEvento
    );

    if (typeof document !== "undefined") {
      document.addEventListener("visibilitychange", manejarFocoOVisibilidad);
    }

    const intervalo = setInterval(() => {
      if (
        pqrsEndpointDisponibleRef.current &&
        obtenerToken() &&
        (typeof document === "undefined" ||
          document.visibilityState === "visible")
      ) {
        sincronizarTodo({ mostrarCargando: false });
      }
    }, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalo);
      window.removeEventListener("storage", manejarCambioStorage);
      window.removeEventListener(
        "elitegames:cuenta-cambiada",
        manejarCambioCuenta
      );
      window.removeEventListener("focus", manejarFocoOVisibilidad);
      window.removeEventListener("popstate", manejarPopState);
      window.removeEventListener(
        "elitegames:notificaciones-actualizadas",
        manejarNotifEvento
      );
      window.removeEventListener(
        "elitegames:nueva-notificacion",
        manejarNotifEvento
      );
      window.removeEventListener("elitegames:nuevo-juego", manejarNuevoJuegoEvento);
      window.removeEventListener("elitegames:pedido-actualizado", manejarPedidoEvento);
      window.removeEventListener(
        "elitegames:descuento-disponible",
        manejarDescuentoEvento
      );
      if (typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", manejarFocoOVisibilidad);
      }
    };
  }, [
    sincronizarTodo,
    cargarEstadoDeUsuario,
    agregarNotificacionCatalogo,
    agregarNotificacionPedido,
    agregarNotificacionDescuento,
  ]);

  const crearPqrs = useCallback(
    async ({ tipo, asunto, mensaje, usuario_nombre }) => {
      const actual = obtenerUsuarioActual();
      const nombreEmisor = usuario_nombre || actual.nombre || "Usuario";
      const token = obtenerToken();
      const baseUrl = String(API_BASE).replace(/\/+$/, "");

      const asuntoLimpio = String(asunto || "").trim().slice(0, 150);
      const mensajeLimpio = String(mensaje || "").trim().slice(0, 500);

      let itemCreado = normalizarPqrsItem(
        {
          id: `PQRS-${Math.floor(100000 + Math.random() * 900000)}`,
          tipo,
          asunto: asuntoLimpio,
          mensaje: mensajeLimpio,
          usuario_nombre: nombreEmisor,
          fecha: new Date().toISOString(),
        },
        nombreEmisor
      );

      guardarPqrsCompartida(itemCreado);
      setPqrsList((prev) => {
        const siguiente = [itemCreado, ...prev];
        guardarJsonSeguro(
          clavePorUsuario(BASE_PQRS_KEY, idUsuarioRef.current),
          siguiente
        );
        return siguiente;
      });
      agregarNotificacionAdmin(itemCreado, true);

      const notifClienteSeguimientoId = `notif-cliente-pqrs-enviada-${itemCreado.id}`;
      setAllNotifications((prev) => {
        const sinDup = prev.filter(
          (n) => String(n.id) !== String(notifClienteSeguimientoId)
        );
        const nuevaCliente = {
          id: notifClienteSeguimientoId,
          pqrs_id: itemCreado.id,
          destinatario: "CLIENTE",
          categoria: "PQRS",
          tipo: "PQRS",
          titulo: `Enviaste una PQRS · ${itemCreado.tipo || "Petición"}`,
          asunto_pqrs: itemCreado.asunto,
          mensaje_respuesta: itemCreado.mensaje,
          mensaje: itemCreado.mensaje,
          respondido_por: nombreEmisor,
          fecha: itemCreado.fecha || new Date().toISOString(),
          leida: false,
        };
        const actualizada = [nuevaCliente, ...sinDup];
        guardarJsonSeguro(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          actualizada
        );
        emitirActualizacionNotificaciones();
        return actualizada;
      });

      if (token && pqrsEndpointDisponibleRef.current) {
        try {
          const controller =
            typeof AbortController !== "undefined" ? new AbortController() : null;
          const timeoutId = controller
            ? setTimeout(() => controller.abort(), 4000)
            : null;

          const res = await fetch(`${baseUrl}/api/v1/pqrs`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              tipo,
              asunto: asuntoLimpio,
              mensaje: mensajeLimpio,
              descripcion: mensajeLimpio,
            }),
            signal: controller?.signal,
          });

          if (timeoutId) clearTimeout(timeoutId);

          if (res.status === 404) {
            pqrsEndpointDisponibleRef.current = false;
          } else if (res.ok) {
            const data = await res.json().catch(() => null);
            const rawItem = data?.data || data?.pqrs || data;
            if (rawItem && typeof rawItem === "object") {
              const idTemporal = itemCreado.id;
              const msgBackend = String(
                rawItem.mensaje || rawItem.descripcion || ""
              ).trim();
              const mensajeResuelto =
                (msgBackend && msgBackend !== (rawItem.asunto || asuntoLimpio)
                  ? msgBackend
                  : "") ||
                mensajeLimpio ||
                msgBackend;

              itemCreado = normalizarPqrsItem(
                {
                  ...rawItem,
                  tipo: rawItem.tipo || tipo,
                  asunto: rawItem.asunto || asuntoLimpio,
                  mensaje: mensajeResuelto,
                  usuario_nombre:
                    rawItem.usuario_nombre || rawItem.usuario || nombreEmisor,
                },
                nombreEmisor
              );

              guardarPqrsCompartida(itemCreado);
              setPqrsList((prev) => {
                const siguiente = prev.map((p) =>
                  String(p.id) === String(idTemporal) ? itemCreado : p
                );
                guardarJsonSeguro(
                  clavePorUsuario(BASE_PQRS_KEY, idUsuarioRef.current),
                  siguiente
                );
                return siguiente;
              });
              setAllNotifications((prev) => {
                const idViejoNotif = `notif-admin-pqrs-${idTemporal}`;
                const idNuevoNotif = `notif-admin-pqrs-${itemCreado.id}`;
                const siguiente = prev.map((n) =>
                  String(n.id) === String(idViejoNotif)
                    ? { ...n, id: idNuevoNotif, pqrs_id: itemCreado.id }
                    : n
                );
                guardarJsonSeguro(
                  clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
                  siguiente
                );
                return siguiente;
              });
            }
          }
        } catch {
          // Si falla o tarda el backend, conserva el registro local ya mostrado
        }
      }

      return itemCreado;
    },
    [agregarNotificacionAdmin]
  );

  const responderPqrs = useCallback(
    async (id, respuestaTexto) => {
      const actual = obtenerUsuarioActual();
      const respondidoPor = esRolAdmin(actual.rol)
        ? actual.nombre
        : "Administrador";
      const token = obtenerToken();
      const baseUrl = String(API_BASE).replace(/\/+$/, "");
      const ahoraIso = new Date().toISOString();
      const respuestaLimpia = String(respuestaTexto || "").trim().slice(0, 500);
      if (!respuestaLimpia) return;

      const itemExistente = pqrsRef.current.find(
        (p) => String(p.id) === String(id)
      );
      const eraActualizacion = Boolean(itemExistente?.respuesta_admin);

      setAllNotifications((prev) => {
        const siguiente = prev.map((n) =>
          n.destinatario === "ADMIN" && String(n.pqrs_id) === String(id)
            ? { ...n, leida: true }
            : n
        );
        guardarJsonSeguro(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          siguiente
        );
        return siguiente;
      });

      guardarPqrsCompartida({
        ...(itemExistente || { id, asunto: "Solicitud PQRS" }),
        respuesta_admin: respuestaLimpia,
        respondido_por: respondidoPor,
        fecha_respuesta: ahoraIso,
      });

      setPqrsList((prev) => {
        const siguiente = prev.map((item) => {
          if (String(item.id) !== String(id)) return item;
          const actualizado = {
            ...item,
            respuesta_admin: respuestaLimpia,
            respondido_por: respondidoPor,
            fecha_respuesta: ahoraIso,
          };
          agregarNotificacionCliente(
            actualizado,
            respuestaLimpia,
            respondidoPor,
            eraActualizacion
          );
          return actualizado;
        });
        guardarJsonSeguro(
          clavePorUsuario(BASE_PQRS_KEY, idUsuarioRef.current),
          siguiente
        );
        return siguiente;
      });

      if (!itemExistente) {
        agregarNotificacionCliente(
          { id, asunto: "Solicitud PQRS", fecha_respuesta: ahoraIso },
          respuestaLimpia,
          respondidoPor,
          false
        );
      }

      if (token && pqrsEndpointDisponibleRef.current) {
        try {
          const controller =
            typeof AbortController !== "undefined" ? new AbortController() : null;
          const timeoutId = controller
            ? setTimeout(() => controller.abort(), 4000)
            : null;

          const res = await fetch(`${baseUrl}/api/v1/pqrs/${id}/responder`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              respuesta: respuestaLimpia,
              respuesta_admin: respuestaLimpia,
            }),
            signal: controller?.signal,
          });

          if (timeoutId) clearTimeout(timeoutId);

          if (res.status === 404) {
            pqrsEndpointDisponibleRef.current = false;
          }
        } catch {
          // Continúa con el estado local ya actualizado
        }
      }
    },
    [agregarNotificacionCliente]
  );

  const notifications = useMemo(() => {
    return allNotifications
      .filter((n) => {
        const dest = String(n.destinatario || "").trim().toUpperCase();
        const tit = String(n.titulo || "").trim();
        const esPqrsEnvioUsuario =
          tit.startsWith("El usuario ") && tit.includes("envió una PQRS");

        if (vistaEsAdmin) {
          return dest === "ADMIN" || esPqrsEnvioUsuario;
        }

        if (esPqrsEnvioUsuario || dest === "ADMIN") {
          return false;
        }
        return true;
      })
      .map((n) => ({
        ...n,
        destinatario: vistaEsAdmin ? "ADMIN" : "CLIENTE",
        categoria: resolverCategoriaNotif(n),
      }));
  }, [allNotifications, vistaEsAdmin]);

  const marcarNotificacionLeida = useCallback((id) => {
    setAllNotifications((prev) => {
      const siguiente = prev.map((n) =>
        String(n.id) === String(id) ? { ...n, leida: true } : n
      );
      guardarJsonSeguro(
        clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
        siguiente
      );
      emitirActualizacionNotificaciones();
      return siguiente;
    });
  }, []);

  const marcarTodasLeidas = useCallback(
    (categoriaFiltro = null) => {
      const destinatarioEsperado = vistaEsAdmin ? "ADMIN" : "CLIENTE";
      setAllNotifications((prev) => {
        const siguiente = prev.map((n) => {
          const mismoDest = (n.destinatario || "CLIENTE") === destinatarioEsperado;
          if (!mismoDest) return n;
          if (categoriaFiltro && resolverCategoriaNotif(n) !== categoriaFiltro) {
            return n;
          }
          return { ...n, leida: true };
        });
        guardarJsonSeguro(
          clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
          siguiente
        );
        emitirActualizacionNotificaciones();
        return siguiente;
      });
    },
    [vistaEsAdmin]
  );

  const eliminarNotificacionLeida = useCallback((id) => {
    setAllNotifications((prev) => {
      const objetivo = prev.find((n) => String(n.id) === String(id));
      if (!objetivo || !objetivo.leida) return prev;

      setEliminadasIds((prevElim) => {
        const siguienteElim = prevElim.includes(String(objetivo.id))
          ? prevElim
          : [...prevElim, String(objetivo.id)];
        guardarJsonSeguro(
          clavePorUsuario(BASE_DELETED_NOTIF_KEY, idUsuarioRef.current),
          siguienteElim
        );
        return siguienteElim;
      });

      const siguiente = prev.filter((n) => String(n.id) !== String(id));
      guardarJsonSeguro(
        clavePorUsuario(BASE_NOTIF_KEY, idUsuarioRef.current),
        siguiente
      );
      emitirActualizacionNotificaciones();
      return siguiente;
    });
  }, []);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.leida).length,
    [notifications]
  );

  const pqrsCount = useMemo(
    () => (Array.isArray(pqrsList) ? pqrsList.length : 0),
    [pqrsList]
  );

  const value = useMemo(
    () => ({
      pqrsList,
      pqrsCount,
      usuarioActual,
      notifications,
      unreadCount,
      vistaEsAdmin,
      syncing,
      sincronizarTodo,
      crearPqrs,
      responderPqrs,
      agregarNotificacionUsuario,
      agregarNotificacionCatalogo,
      agregarNotificacionPedido,
      agregarNotificacionDescuento,
      marcarNotificacionLeida,
      marcarTodasLeidas,
      eliminarNotificacionLeida,
    }),
    [
      pqrsList,
      pqrsCount,
      usuarioActual,
      notifications,
      unreadCount,
      vistaEsAdmin,
      syncing,
      sincronizarTodo,
      crearPqrs,
      responderPqrs,
      agregarNotificacionUsuario,
      agregarNotificacionCatalogo,
      agregarNotificacionPedido,
      agregarNotificacionDescuento,
      marcarNotificacionLeida,
      marcarTodasLeidas,
      eliminarNotificacionLeida,
    ]
  );

  return (
    <NotificationsContext.Provider value={value}>
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      "useNotifications debe usarse dentro de un NotificationsProvider"
    );
  }
  return ctx;
}
