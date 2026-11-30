import React, { useEffect, useState, useMemo } from "react";
import "../../assets/css/pages/admin.css";

const API_BASE =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const USERS_ENDPOINT = `${String(API_BASE).replace(/\/+$/, "")}/api/v1/users`;

function getToken() {
  return (
    localStorage.getItem("access_token") ||
    localStorage.getItem("token") ||
    localStorage.getItem("auth_token") ||
    ""
  );
}

function getAuthHeaders(extra = {}) {
  const token = getToken();
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

function leerSesionActual() {
  try {
    const raw = localStorage.getItem("usuario_elite");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    }
  } catch {
    // Ignorar errores de parseo
  }

  try {
    const token = getToken();
    if (token) {
      const partes = token.split(".");
      if (partes.length >= 2) {
        const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
        return JSON.parse(atob(base64));
      }
    }
  } catch {
    // Ignorar errores de decodificación
  }

  return {};
}

function sincronizarSesionLocalSiAplica(usuarioActualizado, sesionActual) {
  if (!usuarioActualizado || typeof usuarioActualizado !== "object") return;

  const idActualizado = usuarioActualizado.id;
  const emailActualizado = String(usuarioActualizado.email || "")
    .trim()
    .toLowerCase();

  const idSesion = sesionActual?.id;
  const emailSesion = String(
    sesionActual?.email || sesionActual?.usuario || sesionActual?.sub || ""
  )
    .trim()
    .toLowerCase();

  const coincideId =
    idActualizado !== undefined &&
    idSesion !== undefined &&
    String(idActualizado) === String(idSesion);

  const coincideEmail =
    Boolean(emailActualizado) &&
    Boolean(emailSesion) &&
    emailActualizado === emailSesion;

  if (!coincideId && !coincideEmail) return;

  try {
    const raw = localStorage.getItem("usuario_elite");
    const prev = raw ? JSON.parse(raw) : {};
    const rolNuevo = String(
      usuarioActualizado.role || prev.role || "CLIENTE"
    ).toUpperCase();
    const nombreCompleto =
      `${usuarioActualizado.first_name || ""} ${
        usuarioActualizado.last_name || ""
      }`.trim() ||
      prev.nombre ||
      "Usuario";

    localStorage.setItem(
      "usuario_elite",
      JSON.stringify({
        ...prev,
        id: usuarioActualizado.id ?? prev.id,
        email: usuarioActualizado.email || prev.email,
        usuario: usuarioActualizado.email || prev.usuario,
        first_name: usuarioActualizado.first_name ?? prev.first_name,
        last_name: usuarioActualizado.last_name ?? prev.last_name,
        phone: usuarioActualizado.phone ?? prev.phone,
        nombre: nombreCompleto,
        role: rolNuevo,
        rol:
          rolNuevo === "ADMIN" || rolNuevo === "SUPER_ADMIN"
            ? "admin"
            : "usuario",
      })
    );
  } catch {
    // Ignorar errores de almacenamiento
  }
}

function obtenerNombreParaOrden(u) {
  return (
    `${u?.first_name || ""} ${u?.last_name || ""}`.trim() ||
    u?.nombre ||
    u?.email ||
    ""
  ).toLowerCase();
}

export default function A_Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [filtroRol, setFiltroRol] = useState("TODOS");
  const [filtroEstado, setFiltroEstado] = useState("TODOS"); // "TODOS" | "ACTIVOS" | "INACTIVOS"

  const sesionActual = useMemo(() => leerSesionActual(), []);

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    role: "CLIENTE",
  });

  const [rolEditando, setRolEditando] = useState(null);

  const [editando, setEditando] = useState(null);
  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    role: "CLIENTE",
    is_active: true,
    birth_date: "",
    address: "",
    job_title: "",
    hire_date: "",
    is_available: true,
    notes: "",
  });

  const cargarUsuarios = async ({ silencioso = false } = {}) => {
    if (!silencioso) {
      setLoading(true);
    }
    setErrorMsg("");
    try {
      const res = await fetch(USERS_ENDPOINT, {
        method: "GET",
        headers: getAuthHeaders(),
      });

      const data = await res.json().catch(() => null);

      if (!res.ok) {
        throw new Error(
          data?.detail ||
            `No se pudieron cargar los usuarios (HTTP ${res.status}). Verifica tu sesión de administrador.`
        );
      }

      const lista = Array.isArray(data)
        ? data
        : Array.isArray(data?.items)
        ? data.items
        : Array.isArray(data?.users)
        ? data.users
        : [];

      const ordenada = [...lista].sort((a, b) =>
        obtenerNombreParaOrden(a).localeCompare(obtenerNombreParaOrden(b), "es", {
          sensitivity: "base",
        })
      );

      setUsuarios(ordenada);
    } catch (err) {
      setErrorMsg(err.message || "Error al consultar usuarios.");
    } finally {
      if (!silencioso) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    cargarUsuarios();
  }, []);

  const esCuentaEnUso = (u) => {
    const emailUsuario = String(u?.email || "").trim().toLowerCase();
    const emailSesion = String(
      sesionActual?.email || sesionActual?.usuario || sesionActual?.sub || ""
    )
      .trim()
      .toLowerCase();

    if (
      u?.id !== undefined &&
      sesionActual?.id !== undefined &&
      String(u.id) === String(sesionActual.id)
    ) {
      return true;
    }

    if (emailUsuario && emailSesion && emailUsuario === emailSesion) {
      return true;
    }

    return false;
  };

  const cuentaSuperAdmin = useMemo(() => {
    const porRol = usuarios.find(
      (u) => String(u?.role || u?.rol || "").trim().toUpperCase() === "SUPER_ADMIN"
    );
    if (porRol) return porRol;
    return usuarios.find((u) => esCuentaEnUso(u)) || null;
  }, [usuarios, sesionActual]);

  const agregarUsuario = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!form.first_name.trim() || !form.email.trim() || !form.password.trim()) {
      setErrorMsg("Completa al menos nombre, correo y contraseña.");
      return;
    }

    const payload = {
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim() || "Usuario",
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim() || "3000000000",
      password: form.password,
      role: form.role,
      ...(form.role === "CLIENTE"
        ? { client_profile: {} }
        : { employee_profile: {} }),
    };

    setSubmitting(true);
    try {
      const res = await fetch(USERS_ENDPOINT, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : `No se pudo crear el usuario (HTTP ${res.status}).`
        );
      }

      setForm({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        password: "",
        role: "CLIENTE",
      });
      setStatusMsg("Usuario creado y guardado correctamente en la base de datos.");
      await cargarUsuarios({ silencioso: true });
    } catch (err) {
      setErrorMsg(err.message || "Error al crear usuario.");
    } finally {
      setSubmitting(false);
    }
  };

  const abrirSelectorRol = (u) => {
    const rolActual = String(u.role || u.rol || "CLIENTE").toUpperCase();
    if (rolActual === "SUPER_ADMIN") return;
    setErrorMsg("");
    setStatusMsg("");
    setRolEditando({
      id: u.id,
      rolSeleccionado: rolActual === "ADMIN" ? "CLIENTE" : "ADMIN",
    });
  };

  const confirmarCambioRol = async (u) => {
    if (!rolEditando || rolEditando.id !== u.id || busyId === u.id) return;

    const nuevoRol = String(rolEditando.rolSeleccionado).toUpperCase();
    setErrorMsg("");
    setStatusMsg("");
    setBusyId(u.id);

    try {
      const res = await fetch(`${USERS_ENDPOINT}/${u.id}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({ role: nuevoRol }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : `No se pudo cambiar el rol (HTTP ${res.status}).`
        );
      }

      const rolConfirmado = String(
        data?.role || data?.rol || nuevoRol
      ).toUpperCase();

      const actualizado = {
        ...u,
        ...(data && typeof data === "object" ? data : {}),
        role: rolConfirmado,
      };

      sincronizarSesionLocalSiAplica(actualizado, sesionActual);
      setRolEditando(null);
      setStatusMsg(`Rol actualizado a ${rolConfirmado} para ${u.email}.`);
      await cargarUsuarios({ silencioso: true });
    } catch (err) {
      setErrorMsg(err.message || "Error al cambiar rol.");
    } finally {
      setBusyId(null);
    }
  };

  const abrirEdicion = async (u) => {
    setErrorMsg("");
    setStatusMsg("");
    setRolEditando(null);
    setEditando(u.id);

    let detalle = u;
    try {
      const res = await fetch(`${USERS_ENDPOINT}/${u.id}`, {
        method: "GET",
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && typeof data === "object") {
          detalle = { ...u, ...data };
        }
      }
    } catch {
      // Si falla la consulta individual, usamos los datos de la fila
    }

    const cp = detalle.client_profile || {};
    const ep = detalle.employee_profile || {};

    setEditForm({
      first_name: detalle.first_name || "",
      last_name: detalle.last_name || "",
      email: detalle.email || "",
      phone: detalle.phone || "",
      password: "",
      role: String(detalle.role || detalle.rol || "CLIENTE").toUpperCase(),
      is_active:
        detalle.is_active !== undefined ? Boolean(detalle.is_active) : true,
      birth_date: cp.birth_date ? String(cp.birth_date).slice(0, 10) : "",
      address: cp.address || "",
      job_title: ep.job_title || "",
      hire_date: ep.hire_date ? String(ep.hire_date).slice(0, 10) : "",
      is_available:
        ep.is_available !== undefined ? Boolean(ep.is_available) : true,
      notes: ep.notes || "",
    });
  };

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (!editando) return;

    const firstNameLimpio = editForm.first_name.trim();
    const lastNameLimpio = editForm.last_name.trim();
    const emailLimpio = editForm.email.trim().toLowerCase();
    const phoneLimpio = editForm.phone.trim();

    if (!firstNameLimpio || !emailLimpio) {
      setErrorMsg("El nombre y el correo electrónico son obligatorios.");
      return;
    }

    setErrorMsg("");
    setStatusMsg("");
    setSubmitting(true);

    const payload = {
      first_name: firstNameLimpio,
      last_name: lastNameLimpio,
      email: emailLimpio,
      phone: phoneLimpio,
      role: editForm.role,
      is_active: editForm.is_active,
    };

    if (editForm.password.trim()) {
      payload.password = editForm.password.trim();
    }

    if (editForm.role === "CLIENTE") {
      payload.client_profile = {
        ...(editForm.birth_date ? { birth_date: editForm.birth_date } : {}),
        ...(editForm.address.trim()
          ? { address: editForm.address.trim() }
          : { address: "" }),
      };
    } else {
      payload.employee_profile = {
        ...(editForm.job_title.trim()
          ? { job_title: editForm.job_title.trim() }
          : { job_title: "" }),
        ...(editForm.hire_date ? { hire_date: editForm.hire_date } : {}),
        is_available: Boolean(editForm.is_available),
        ...(editForm.notes.trim()
          ? { notes: editForm.notes.trim() }
          : { notes: "" }),
      };
    }

    try {
      const res = await fetch(`${USERS_ENDPOINT}/${editando}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : `No se pudo actualizar el usuario (HTTP ${res.status}).`
        );
      }

      const usuarioGuardado = {
        id: editando,
        ...(data && typeof data === "object" ? data : {}),
        first_name: firstNameLimpio,
        last_name: lastNameLimpio,
        email: emailLimpio,
        phone: phoneLimpio,
        role: editForm.role,
        is_active: editForm.is_active,
      };

      sincronizarSesionLocalSiAplica(usuarioGuardado, sesionActual);

      setEditando(null);
      setEditForm((prev) => ({ ...prev, password: "" }));
      setStatusMsg(
        "Todos los cambios fueron guardados en la base de datos y persistirán al iniciar sesión."
      );
      await cargarUsuarios({ silencioso: true });
    } catch (err) {
      setErrorMsg(err.message || "Error al actualizar usuario.");
    } finally {
      setSubmitting(false);
    }
  };

  const eliminarUsuario = async (u) => {
    if (busyId === u.id) return;
    if (
      !window.confirm(
        `¿Seguro que deseas dar de baja / eliminar a ${u.email}?`
      )
    ) {
      return;
    }

    setErrorMsg("");
    setStatusMsg("");
    setBusyId(u.id);

    try {
      const res = await fetch(`${USERS_ENDPOINT}/${u.id}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : `No se pudo eliminar el usuario (HTTP ${res.status}).`
        );
      }

      if (rolEditando?.id === u.id) setRolEditando(null);
      if (editando === u.id) setEditando(null);
      setStatusMsg(
        `Usuario ${u.email} eliminado / dado de baja permanentemente.`
      );
      await cargarUsuarios({ silencioso: true });
    } catch (err) {
      setErrorMsg(err.message || "Error al eliminar usuario.");
    } finally {
      setBusyId(null);
    }
  };

  const usuariosRestantes = usuarios.filter((u) =>
    cuentaSuperAdmin ? u.id !== cuentaSuperAdmin.id : true
  );

  const usuariosFiltrados = usuariosRestantes.filter((u) => {
    const rol = String(u.role || u.rol || "CLIENTE").toUpperCase();
    const activo = u.is_active !== undefined ? Boolean(u.is_active) : true;

    const pasaRol =
      filtroRol === "TODOS" ||
      (filtroRol === "CLIENTE" && rol === "CLIENTE") ||
      (filtroRol === "ADMIN" && (rol === "ADMIN" || rol === "SUPER_ADMIN"));

    const pasaEstado =
      filtroEstado === "TODOS" ||
      (filtroEstado === "ACTIVOS" && activo) ||
      (filtroEstado === "INACTIVOS" && !activo);

    return pasaRol && pasaEstado;
  });

  const nombreSuperAdmin = cuentaSuperAdmin
    ? `${cuentaSuperAdmin.first_name || ""} ${
        cuentaSuperAdmin.last_name || ""
      }`.trim() ||
      cuentaSuperAdmin.nombre ||
      "Super Admin"
    : "";

  return (
    <div className="admin-users-root">
      {errorMsg && (
        <div className="admin-alert admin-alert--error">{errorMsg}</div>
      )}

      {statusMsg && (
        <div className="admin-alert admin-alert--success">{statusMsg}</div>
      )}

      {cuentaSuperAdmin && (
        <div className="admin-superadmin-banner">
          <div className="admin-superadmin-info">
            <div className="admin-superadmin-badges">
              <span className="admin-superadmin-label">SUPER_ADMIN</span>
              <span className="admin-badge-inuse">EN USO</span>
            </div>
            <div className="admin-superadmin-name">
              {nombreSuperAdmin}{" "}
              <span className="admin-superadmin-email">
                · {cuentaSuperAdmin.email}
              </span>
            </div>
          </div>

          <div className="admin-superadmin-actions">
            <button
              type="button"
              onClick={() => abrirEdicion(cuentaSuperAdmin)}
              className="admin-action-btn admin-action-btn--edit"
              style={{ whiteSpace: "nowrap" }}
            >
              Editar mi perfil
            </button>
            <span className="admin-superadmin-pill">SUPER_ADMIN</span>
          </div>
        </div>
      )}

      {/* Tarjeta mejorada de Registrar Nueva Cuenta */}
      <div
        className="admin-card"
        style={{
          background:
            "linear-gradient(145deg, rgba(22, 25, 44, 0.96), rgba(14, 16, 30, 0.96))",
          border: "1px solid rgba(168, 85, 247, 0.22)",
          boxShadow: "0 10px 28px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
            marginBottom: "18px",
          }}
        >
          <div>
            <h3 className="admin-card-title" style={{ marginBottom: "4px" }}>
              Registrar Nueva Cuenta
            </h3>
            <p className="admin-card-subtitle" style={{ margin: 0 }}>
              Crea un usuario directamente en la base de datos y asígnale su rol.
            </p>
          </div>
          <span
            style={{
              fontSize: "11px",
              fontWeight: 700,
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "#c084fc",
              backgroundColor: "rgba(168, 85, 247, 0.14)",
              border: "1px solid rgba(168, 85, 247, 0.35)",
              padding: "5px 10px",
              borderRadius: "999px",
            }}
          >
            Alta directa en BD
          </span>
        </div>

        <form onSubmit={agregarUsuario}>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "14px",
            }}
          >
            <div className="admin-field-group">
              <label className="admin-field-label">Nombre *</label>
              <input
                type="text"
                placeholder="Ej. Santiago"
                value={form.first_name}
                onChange={(e) =>
                  setForm({ ...form, first_name: e.target.value })
                }
                className="admin-input"
              />
            </div>

            <div className="admin-field-group">
              <label className="admin-field-label">Apellido</label>
              <input
                type="text"
                placeholder="Ej. Palacio"
                value={form.last_name}
                onChange={(e) =>
                  setForm({ ...form, last_name: e.target.value })
                }
                className="admin-input"
              />
            </div>

            <div className="admin-field-group">
              <label className="admin-field-label">Correo electrónico *</label>
              <input
                type="email"
                placeholder="usuario@correo.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="admin-input"
              />
            </div>

            <div className="admin-field-group">
              <label className="admin-field-label">Teléfono</label>
              <input
                type="text"
                placeholder="3001234567"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="admin-input"
              />
            </div>

            <div className="admin-field-group">
              <label className="admin-field-label">Contraseña *</label>
              <input
                type="password"
                name="nuevo_usuario_password"
                autoComplete="new-password"
                placeholder="Mínimo 6 caracteres"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="admin-input"
              />
            </div>

            <div className="admin-field-group">
              <label className="admin-field-label">Rol asignado</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="admin-input"
              >
                <option value="CLIENTE">Cliente (CLIENTE)</option>
                <option value="ADMIN">Administrador (ADMIN)</option>
              </select>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              marginTop: "18px",
            }}
          >
            <button
              type="submit"
              disabled={submitting}
              className="admin-btn-primary"
              style={{
                padding: "10px 22px",
                fontWeight: 700,
                whiteSpace: "nowrap",
              }}
            >
              {submitting ? "Guardando..." : "+ Registrar Cuenta"}
            </button>
          </div>
        </form>
      </div>

      {editando && (
        <div className="admin-edit-panel">
          <div className="admin-edit-header">
            <h4 className="admin-edit-title">
              Editando Cuenta Completa #{editando}
            </h4>
            <span className="admin-edit-hint">
              Los cambios se guardan en MySQL / FastAPI y aplican al iniciar sesión
            </span>
          </div>

          <form onSubmit={guardarEdicion} className="admin-edit-form">
            <div className="admin-edit-grid">
              <div className="admin-field-group">
                <label className="admin-field-label">Nombre</label>
                <input
                  type="text"
                  placeholder="Nombre"
                  value={editForm.first_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, first_name: e.target.value })
                  }
                  className="admin-input"
                />
              </div>

              <div className="admin-field-group">
                <label className="admin-field-label">Apellido</label>
                <input
                  type="text"
                  placeholder="Apellido"
                  value={editForm.last_name}
                  onChange={(e) =>
                    setEditForm({ ...editForm, last_name: e.target.value })
                  }
                  className="admin-input"
                />
              </div>

              <div className="admin-field-group">
                <label className="admin-field-label">Correo electrónico</label>
                <input
                  type="email"
                  placeholder="correo@ejemplo.com"
                  value={editForm.email}
                  onChange={(e) =>
                    setEditForm({ ...editForm, email: e.target.value })
                  }
                  className="admin-input"
                />
              </div>

              <div className="admin-field-group">
                <label className="admin-field-label">Teléfono</label>
                <input
                  type="text"
                  placeholder="Teléfono"
                  value={editForm.phone}
                  onChange={(e) =>
                    setEditForm({ ...editForm, phone: e.target.value })
                  }
                  className="admin-input"
                />
              </div>

              <div className="admin-field-group">
                <label className="admin-field-label">
                  Nueva contraseña (opcional)
                </label>
                <input
                  type="password"
                  placeholder="Dejar vacío para no cambiar"
                  value={editForm.password}
                  onChange={(e) =>
                    setEditForm({ ...editForm, password: e.target.value })
                  }
                  className="admin-input"
                />
              </div>

              <div className="admin-field-group">
                <label className="admin-field-label">Rol</label>
                <select
                  value={editForm.role}
                  disabled={editForm.role === "SUPER_ADMIN"}
                  onChange={(e) =>
                    setEditForm({ ...editForm, role: e.target.value })
                  }
                  className="admin-input"
                >
                  {editForm.role === "SUPER_ADMIN" ? (
                    <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                  ) : (
                    <>
                      <option value="CLIENTE">CLIENTE</option>
                      <option value="ADMIN">ADMIN</option>
                    </>
                  )}
                </select>
              </div>

              <div className="admin-field-group">
                <label className="admin-field-label">Estado de cuenta</label>
                <select
                  value={editForm.is_active ? "true" : "false"}
                  onChange={(e) =>
                    setEditForm({
                      ...editForm,
                      is_active: e.target.value === "true",
                    })
                  }
                  className="admin-input"
                >
                  <option value="true">ACTIVO</option>
                  <option value="false">INACTIVO</option>
                </select>
              </div>

              {editForm.role === "CLIENTE" ? (
                <>
                  <div className="admin-field-group">
                    <label className="admin-field-label">
                      Fecha de nacimiento
                    </label>
                    <input
                      type="date"
                      value={editForm.birth_date}
                      onChange={(e) =>
                        setEditForm({ ...editForm, birth_date: e.target.value })
                      }
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-field-group admin-field-group--wide">
                    <label className="admin-field-label">Dirección</label>
                    <input
                      type="text"
                      placeholder="Dirección de entrega o residencia"
                      value={editForm.address}
                      onChange={(e) =>
                        setEditForm({ ...editForm, address: e.target.value })
                      }
                      className="admin-input"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="admin-field-group">
                    <label className="admin-field-label">Cargo / Puesto</label>
                    <input
                      type="text"
                      placeholder="Ej. Administrador General"
                      value={editForm.job_title}
                      onChange={(e) =>
                        setEditForm({ ...editForm, job_title: e.target.value })
                      }
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-field-group">
                    <label className="admin-field-label">
                      Fecha de contratación
                    </label>
                    <input
                      type="date"
                      value={editForm.hire_date}
                      onChange={(e) =>
                        setEditForm({ ...editForm, hire_date: e.target.value })
                      }
                      className="admin-input"
                    />
                  </div>

                  <div className="admin-field-group">
                    <label className="admin-field-label">Disponibilidad</label>
                    <select
                      value={editForm.is_available ? "true" : "false"}
                      onChange={(e) =>
                        setEditForm({
                          ...editForm,
                          is_available: e.target.value === "true",
                        })
                      }
                      className="admin-input"
                    >
                      <option value="true">Disponible</option>
                      <option value="false">No disponible</option>
                    </select>
                  </div>

                  <div className="admin-field-group admin-field-group--wide">
                    <label className="admin-field-label">Notas internas</label>
                    <input
                      type="text"
                      placeholder="Observaciones del empleado o administrador"
                      value={editForm.notes}
                      onChange={(e) =>
                        setEditForm({ ...editForm, notes: e.target.value })
                      }
                      className="admin-input"
                    />
                  </div>
                </>
              )}
            </div>

            <div className="admin-edit-actions">
              <button
                type="submit"
                disabled={submitting}
                className="admin-btn-save"
                style={{ whiteSpace: "nowrap" }}
              >
                {submitting ? "Guardando cambios..." : "Guardar Cambios"}
              </button>
              <button
                type="button"
                onClick={() => setEditando(null)}
                className="admin-btn-cancel"
                style={{ whiteSpace: "nowrap" }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-card">
        <div
          className="admin-table-toolbar"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "12px",
          }}
        >
          <h3 className="admin-table-heading" style={{ margin: 0 }}>
            Cuentas Registradas en el Sistema ({usuariosFiltrados.length})
          </h3>

          <div
            className="admin-filter-group"
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            {[
              { key: "TODOS", label: "Todos" },
              { key: "CLIENTE", label: "Clientes" },
              { key: "ADMIN", label: "Admins" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFiltroRol(tab.key)}
                className={`admin-filter-btn${
                  filtroRol === tab.key ? " is-active" : ""
                }`}
                style={{ whiteSpace: "nowrap" }}
              >
                {tab.label}
              </button>
            ))}

            <span
              style={{
                width: "1px",
                height: "20px",
                backgroundColor: "rgba(255,255,255,0.12)",
                margin: "0 2px",
              }}
            />

            {[
              { key: "TODOS", label: "Todos estados" },
              { key: "ACTIVOS", label: "Activos" },
              { key: "INACTIVOS", label: "Inactivos" },
            ].map((est) => (
              <button
                key={est.key}
                type="button"
                onClick={() => setFiltroEstado(est.key)}
                className={`admin-filter-btn${
                  filtroEstado === est.key ? " is-active" : ""
                }`}
                style={{ whiteSpace: "nowrap" }}
              >
                {est.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => cargarUsuarios()}
              className="admin-refresh-btn"
              style={{ whiteSpace: "nowrap" }}
            >
              Actualizar
            </button>
          </div>
        </div>

        {loading ? (
          <p className="admin-empty-msg">
            Cargando usuarios desde la base de datos...
          </p>
        ) : usuariosFiltrados.length === 0 ? (
          <p className="admin-empty-msg">
            No hay usuarios para mostrar con este filtro.
          </p>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-table">
              <thead>
                <tr className="admin-table-head-row">
                  <th className="admin-th">#</th>
                  <th className="admin-th">Nombre</th>
                  <th className="admin-th">Correo</th>
                  <th className="admin-th">Teléfono</th>
                  <th className="admin-th">Rol Actual</th>
                  <th className="admin-th">Estado</th>
                  <th className="admin-th admin-th--center">
                    Acciones de Admin
                  </th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((u, index) => {
                  const nombreCompleto =
                    `${u.first_name || ""} ${u.last_name || ""}`.trim() ||
                    u.nombre ||
                    "Sin nombre";
                  const rolUpper = String(
                    u.role || u.rol || "CLIENTE"
                  ).toUpperCase();
                  const esSuperAdmin = rolUpper === "SUPER_ADMIN";
                  const esAdmin = rolUpper === "ADMIN" || esSuperAdmin;
                  const activo =
                    u.is_active !== undefined ? Boolean(u.is_active) : true;
                  const ocupado = busyId === u.id;
                  const editandoEsteRol = rolEditando?.id === u.id;

                  return (
                    <tr key={u.id} className="admin-table-row">
                      <td className="admin-td admin-td--muted">{index + 1}</td>
                      <td className="admin-td admin-td--name">
                        {nombreCompleto}
                      </td>
                      <td className="admin-td admin-td--muted">{u.email}</td>
                      <td className="admin-td admin-td--muted">
                        {u.phone || "—"}
                      </td>
                      <td className="admin-td">
                        {editandoEsteRol ? (
                          <div
                            className="admin-inline-role-box"
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: "6px",
                              flexWrap: "nowrap",
                            }}
                          >
                            <select
                              value={rolEditando.rolSeleccionado}
                              onChange={(e) =>
                                setRolEditando({
                                  ...rolEditando,
                                  rolSeleccionado: e.target.value,
                                })
                              }
                              className="admin-inline-role-select"
                            >
                              <option value="CLIENTE">CLIENTE</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => confirmarCambioRol(u)}
                              className="admin-inline-role-save"
                              style={{ whiteSpace: "nowrap" }}
                            >
                              {ocupado ? "..." : "Guardar"}
                            </button>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => setRolEditando(null)}
                              className="admin-inline-role-cancel"
                              style={{ whiteSpace: "nowrap" }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            className={`admin-role-badge ${
                              esAdmin
                                ? "admin-role-badge--admin"
                                : "admin-role-badge--client"
                            }`}
                            style={{ whiteSpace: "nowrap" }}
                          >
                            {rolUpper}
                          </span>
                        )}
                      </td>
                      <td className="admin-td">
                        <span
                          className={`admin-status-badge ${
                            activo
                              ? "admin-status-badge--active"
                              : "admin-status-badge--inactive"
                          }`}
                          style={{ whiteSpace: "nowrap" }}
                        >
                          {activo ? "ACTIVO" : "INACTIVO"}
                        </span>
                      </td>
                      <td className="admin-td admin-td--center">
                        <div
                          className="admin-row-actions"
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: "8px",
                            flexWrap: "nowrap",
                          }}
                        >
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => abrirEdicion(u)}
                            className="admin-action-btn admin-action-btn--edit"
                            style={{ whiteSpace: "nowrap" }}
                          >
                            Editar
                          </button>

                          {!esSuperAdmin && (
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => abrirSelectorRol(u)}
                              className="admin-action-btn admin-action-btn--role"
                              style={{ whiteSpace: "nowrap" }}
                            >
                              Cambiar Rol
                            </button>
                          )}

                          {!esSuperAdmin && (
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => eliminarUsuario(u)}
                              className="admin-action-btn admin-action-btn--delete"
                              style={{ whiteSpace: "nowrap" }}
                            >
                              Eliminar
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}