import { supabase } from "./supabase";

/**
 * Capa de datos · Elite Games (Supabase)
 * Consultas y escrituras directas sobre las tablas del proyecto EliteGames.
 */

export const TABLAS = {
  usuarios: "usuarios",
  administradores: "administradores",
  proveedores: "proveedores",
  plataformas: "plataformas",
  categorias: "categorias",
  juegos: "juegos",
  adminJuego: "admin_juego",
  juegoPlataforma: "juego_plataforma",
  inventario: "inventario",
  pedidos: "pedidos",
  detallePedido: "detalle_pedido",
  pagos: "pagos",
  resenas: "resenas",
  pqrs: "pqrs",
  pqrsReferencia: "pqrs_referencia",
  pqrsRespuestas: "pqrs_respuestas",
};

export const SIN_CATEGORIA = "Sin categoría";

const PAGINA = 1000;

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

async function leerTodo(tabla) {
  let todas = [];
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await supabase
      .from(tabla)
      .select("*")
      .range(desde, desde + PAGINA - 1);
    if (error) throw error;
    todas = todas.concat(data || []);
    if (!data || data.length < PAGINA) break;
  }
  return todas;
}

const mapaPor = (filas, clave) => new Map(filas.map((f) => [f[clave], f]));

const nombreCompleto = (persona) =>
  persona ? `${persona.nombre || ""} ${persona.apellido || ""}`.trim() : "";

const aNumero = (valor) =>
  valor === null || valor === undefined || valor === "" ? null : Number(valor);

const limpiar = (valor) => (typeof valor === "string" ? valor.trim() : valor);

const vacioANull = (valor) => {
  const texto = limpiar(valor);
  return texto === "" || texto === undefined ? null : texto;
};

export function soloDigitos(valor) {
  return String(valor ?? "").replace(/\D/g, "");
}

function lanzar(error) {
  if (error) throw error;
}

/* ------------------------------------------------------------------ */
/* Perfil y sesión                                                     */
/* ------------------------------------------------------------------ */

export async function cargarPerfil(authUser = null) {
  let user = authUser;
  if (!user) {
    const { data, error } = await supabase.auth.getUser();
    if (!error) user = data?.user || null;
  }

  const email = user?.email || null;

  if (email) {
    const { data: admin } = await supabase
      .from(TABLAS.administradores)
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (admin) {
      const idAdmin = admin.idadmin ?? admin.idAdmin ?? admin.id ?? null;
      return {
        id: idAdmin,
        idAdmin,
        idUsuario: null,
        nombre: admin.nombre || "",
        apellido: admin.apellido || "",
        nombreCompleto: nombreCompleto(admin),
        email: admin.email || email,
        rol: (admin.rol || "administrador").toLowerCase(),
      };
    }

    const { data: usuario } = await supabase
      .from(TABLAS.usuarios)
      .select("*")
      .eq("email", email)
      .maybeSingle();

    if (usuario) {
      const idUsuario = usuario.idusuario ?? usuario.idUsuario ?? usuario.id ?? null;
      return {
        id: idUsuario,
        idUsuario,
        idAdmin: null,
        nombre: usuario.nombre || "",
        apellido: usuario.apellido || "",
        nombreCompleto: nombreCompleto(usuario),
        email: usuario.email || email,
        rol: "usuario",
      };
    }
  }

  if (!user) return null;

  return {
    id: user.id,
    idUsuario: null,
    idAdmin: null,
    nombre: user.user_metadata?.nombre || "",
    apellido: user.user_metadata?.apellido || "",
    nombreCompleto:
      `${user.user_metadata?.nombre || ""} ${user.user_metadata?.apellido || ""}`.trim() ||
      email ||
      "",
    email: email || "",
    rol: (user.user_metadata?.rol || "usuario").toLowerCase(),
  };
}

export async function cargarRol(authUser = null) {
  const perfil = await cargarPerfil(authUser);
  return perfil?.rol || null;
}

/* ------------------------------------------------------------------ */
/* Catálogo: juegos, categorías, plataformas, proveedores e inventario */
/* ------------------------------------------------------------------ */

export async function cargarCategorias() {
  const cats = await leerTodo(TABLAS.categorias);
  return cats.map((c) => {
    const id = c.idcategoria ?? c.idCategoria ?? c.id;
    return {
      id,
      idCategoria: id,
      nombre: c.nombre || "",
      descripcion: c.descripcion || "",
    };
  });
}

export async function crearCategoria({ nombre, descripcion = null }) {
  const { data, error } = await supabase
    .from(TABLAS.categorias)
    .insert({
      nombre: limpiar(nombre),
      descripcion: vacioANull(descripcion),
    })
    .select()
    .single();
  lanzar(error);
  const id = data.idcategoria ?? data.idCategoria ?? data.id;
  return { id, idCategoria: id, nombre: data.nombre, descripcion: data.descripcion || "" };
}

export async function cargarPlataformas() {
  const plats = await leerTodo(TABLAS.plataformas);
  return plats.map((p) => {
    const id = p.idplataforma ?? p.idPlataforma ?? p.id;
    return {
      id,
      idPlataforma: id,
      nombre: p.nombre || "",
    };
  });
}

export async function cargarProveedores() {
  const provs = await leerTodo(TABLAS.proveedores);
  return provs.map((p) => {
    const id = p.idproveedor ?? p.idProveedor ?? p.id;
    return {
      id,
      idProveedor: id,
      razon_social: p.razon_social || "",
      telefono: p.telefono || "",
      pais: p.pais || "",
      activo: Boolean(p.activo ?? 1),
    };
  });
}

export async function cargarJuegos() {
  const [juegos, cats, inv, preciosPlat] = await Promise.all([
    leerTodo(TABLAS.juegos),
    leerTodo(TABLAS.categorias),
    leerTodo(TABLAS.inventario),
    leerTodo(TABLAS.juegoPlataforma),
  ]);

  const catMap = mapaPor(cats, "idcategoria");
  const invMap = new Map();
  inv.forEach((fila) => {
    const idJ = fila.idjuego ?? fila.idJuego;
    const stock = Number(fila.stock_disponible ?? 0);
    invMap.set(idJ, (invMap.get(idJ) || 0) + stock);
  });

  const precioMap = new Map();
  preciosPlat.forEach((fila) => {
    const idJ = fila.idjuego ?? fila.idJuego;
    const precio = aNumero(fila.precio);
    if (precio !== null && !precioMap.has(idJ)) {
      precioMap.set(idJ, precio);
    }
  });

  return juegos.map((j) => {
    const id = j.idjuego ?? j.idJuego ?? j.id;
    const idCategoria = j.idcategoria ?? j.idCategoria ?? null;
    const idProveedor = j.idproveedor ?? j.idProveedor ?? null;
    const cat = catMap.get(idCategoria) || cats.find((c) => (c.idCategoria ?? c.id) === idCategoria);

    return {
      id,
      idJuego: id,
      nombre: j.nombre || "",
      descripcion: j.descripcion || "",
      desarrollador: j.desarrollador || "",
      fecha_lanzamiento: j.fecha_lanzamiento || null,
      imagen: j.imagen_url || null,
      imagen_url: j.imagen_url || null,
      idProveedor,
      idCategoria,
      categoria: cat?.nombre || SIN_CATEGORIA,
      precio: precioMap.get(id) ?? 0,
      stock_disponible: invMap.get(id) ?? 0,
    };
  });
}

export async function crearJuego({
  nombre,
  descripcion = null,
  desarrollador = null,
  fecha_lanzamiento = null,
  imagen_url = null,
  idProveedor,
  idCategoria,
  precio = 0,
  stock_disponible = 0,
  idPlataforma = null,
}) {
  const { data, error } = await supabase
    .from(TABLAS.juegos)
    .insert({
      nombre: limpiar(nombre),
      descripcion: vacioANull(descripcion),
      desarrollador: vacioANull(desarrollador),
      fecha_lanzamiento: fecha_lanzamiento || null,
      imagen_url: vacioANull(imagen_url),
      idproveedor: Number(idProveedor),
      idcategoria: Number(idCategoria),
    })
    .select()
    .single();
  lanzar(error);

  const idJuego = data.idjuego ?? data.idJuego ?? data.id;

  if (Number(stock_disponible) > 0) {
    const { error: invErr } = await supabase.from(TABLAS.inventario).insert({
      idjuego: idJuego,
      stock_disponible: Number(stock_disponible),
    });
    lanzar(invErr);
  }

  if (idPlataforma && precio !== null && precio !== undefined) {
    const { error: platErr } = await supabase.from(TABLAS.juegoPlataforma).insert({
      idjuego: idJuego,
      idplataforma: Number(idPlataforma),
      precio: Number(precio),
    });
    lanzar(platErr);
  }

  return idJuego;
}

export async function eliminarJuego(idJuego) {
  const { error } = await supabase
    .from(TABLAS.juegos)
    .delete()
    .eq("idjuego", Number(idJuego));
  lanzar(error);
}

/* ------------------------------------------------------------------ */
/* Pedidos y pagos                                                     */
/* ------------------------------------------------------------------ */

export async function cargarPedidos() {
  const [pedidos, detalles, usuarios] = await Promise.all([
    leerTodo(TABLAS.pedidos),
    leerTodo(TABLAS.detallePedido),
    leerTodo(TABLAS.usuarios),
  ]);

  const usuMap = mapaPor(usuarios, "idusuario");

  return pedidos.map((p) => {
    const id = p.idpedido ?? p.idPedido ?? p.id;
    const idUsuario = p.idusuario ?? p.idUsuario ?? null;
    const usu = usuMap.get(idUsuario);
    const items = detalles.filter((d) => (d.idpedido ?? d.idPedido) === id);

    return {
      id,
      idPedido: id,
      idUsuario,
      usuario_nombre: nombreCompleto(usu) || "",
      usuario_email: usu?.email || "",
      fecha_pedido: p.fecha_pedido || null,
      total: aNumero(p.total ?? 0) ?? 0,
      estado: p.estado || "pendiente",
      detalles: items,
    };
  });
}

export async function crearPedido({
  idUsuario,
  items = [],
  metodoPago = "Contra entrega",
  referencia = null,
}) {
  const filas = items.map((item) => ({
    idjuego: Number(item.idJuego ?? item.id),
    cantidad: Number(item.cantidad),
    precio_unitario: Number(item.precio_unitario ?? item.precio ?? 0),
  }));

  const total = filas.reduce((acc, f) => acc + f.cantidad * f.precio_unitario, 0);

  const { data: pedido, error } = await supabase
    .from(TABLAS.pedidos)
    .insert({
      idusuario: Number(idUsuario),
      total,
      estado: "pendiente",
    })
    .select()
    .single();
  lanzar(error);

  const idPedido = pedido.idpedido ?? pedido.idPedido ?? pedido.id;

  if (filas.length > 0) {
    const { error: detErr } = await supabase.from(TABLAS.detallePedido).insert(
      filas.map((f) => ({
        idpedido: idPedido,
        idjuego: f.idjuego,
        cantidad: f.cantidad,
        precio_unitario: f.precio_unitario,
      }))
    );
    lanzar(detErr);
  }

  const { error: pagoErr } = await supabase.from(TABLAS.pagos).insert({
    idpedido: idPedido,
    metodo_pago: metodoPago,
    monto: total,
    estado_pago: "pendiente",
    referencia: vacioANull(referencia),
  });
  lanzar(pagoErr);

  return idPedido;
}

export async function actualizarEstadoPedido(idPedido, estado) {
  const { error } = await supabase
    .from(TABLAS.pedidos)
    .update({ estado })
    .eq("idpedido", Number(idPedido));
  lanzar(error);
}

/* ------------------------------------------------------------------ */
/* Reseñas                                                             */
/* ------------------------------------------------------------------ */

export async function cargarResenas(idJuego = null) {
  let query = supabase.from(TABLAS.resenas).select("*");
  if (idJuego) {
    query = query.eq("idjuego", Number(idJuego));
  }
  const { data, error } = await query;
  lanzar(error);

  return (data || []).map((r) => {
    const id = r.idresena ?? r.idResena ?? r.id;
    return {
      id,
      idResena: id,
      idUsuario: r.idusuario ?? r.idUsuario ?? null,
      idJuego: r.idjuego ?? r.idJuego ?? null,
      calificacion: Number(r.calificacion ?? 0),
      comentario: r.comentario || "",
      fecha_resena: r.fecha_resena || null,
    };
  });
}

export async function crearResena({ idUsuario, idJuego, calificacion, comentario = "" }) {
  const { data, error } = await supabase
    .from(TABLAS.resenas)
    .insert({
      idusuario: Number(idUsuario),
      idjuego: Number(idJuego),
      calificacion: Number(calificacion),
      comentario: vacioANull(comentario),
    })
    .select()
    .single();
  lanzar(error);
  return data.idresena ?? data.idResena ?? data.id;
}

/* ------------------------------------------------------------------ */
/* PQRS (pqrs, pqrs_referencia, pqrs_respuestas)                        */
/* ------------------------------------------------------------------ */

export async function cargarPqrs() {
  const [lista, refs, respuestas] = await Promise.all([
    leerTodo(TABLAS.pqrs),
    leerTodo(TABLAS.pqrsReferencia),
    leerTodo(TABLAS.pqrsRespuestas),
  ]);

  return lista.map((item) => {
    const id = item.idpqrs ?? item.idPQRS ?? item.id;
    const ref = refs.find((r) => (r.idpqrs ?? r.idPQRS) === id);
    const resps = respuestas.filter((r) => (r.idpqrs ?? r.idPQRS) === id);

    return {
      id,
      idPQRS: id,
      nroRadicado: item.nroradicado || item.nroRadicado || "",
      idUsuario: item.idusuario ?? item.idUsuario ?? null,
      tipo: item.tipo || "peticion",
      asunto: item.asunto || "",
      estado: item.estado || "abierto",
      prioridad: item.prioridad || "media",
      fecha_creacion: item.fecha_creacion || null,
      idPedido: ref ? (ref.idpedido ?? ref.idPedido ?? null) : null,
      idJuego: ref ? (ref.idjuego ?? ref.idJuego ?? null) : null,
      respuestas: resps,
    };
  });
}

export async function crearPqrs({
  idUsuario,
  tipo,
  asunto,
  prioridad = "media",
  mensaje = "",
  idPedido = null,
  idJuego = null,
}) {
  const nroRadicado = `PQRS-${Date.now()}`;

  const { data, error } = await supabase
    .from(TABLAS.pqrs)
    .insert({
      nroradicado: nroRadicado,
      idusuario: Number(idUsuario),
      tipo,
      asunto: limpiar(asunto),
      estado: "abierto",
      prioridad,
    })
    .select()
    .single();
  lanzar(error);

  const idPQRS = data.idpqrs ?? data.idPQRS ?? data.id;

  if (idPedido || idJuego) {
    const { error: refErr } = await supabase.from(TABLAS.pqrsReferencia).insert({
      idpqrs: idPQRS,
      idpedido: idPedido ? Number(idPedido) : null,
      idjuego: idJuego ? Number(idJuego) : null,
    });
    lanzar(refErr);
  }

  if (vacioANull(mensaje)) {
    const { error: respErr } = await supabase.from(TABLAS.pqrsRespuestas).insert({
      idpqrs: idPQRS,
      idusuario: Number(idUsuario),
      mensaje: limpiar(mensaje),
    });
    lanzar(respErr);
  }

  return idPQRS;
}

export async function responderPqrs(idPQRS, { idAdmin = null, idUsuario = null, mensaje }) {
  const { error } = await supabase.from(TABLAS.pqrsRespuestas).insert({
    idpqrs: Number(idPQRS),
    idadmin: idAdmin ? Number(idAdmin) : null,
    idusuario: idUsuario ? Number(idUsuario) : null,
    mensaje: limpiar(mensaje),
  });
  lanzar(error);
}