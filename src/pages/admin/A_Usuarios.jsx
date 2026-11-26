import React, { useEffect, useState, useMemo } from "react";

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

export default function A_Usuarios() {
  const [usuarios, setUsuarios] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");
  const [filtroRol, setFiltroRol] = useState("TODOS");

  const sesionActual = useMemo(() => leerSesionActual(), []);

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
    role: "CLIENTE",
  });

  // Selector de rol abierto en una fila: { id, rolSeleccionado } o null
  const [rolEditando, setRolEditando] = useState(null);

  // Panel de edición completa de usuario
  const [editando, setEditando] = useState(null);
  const [editForm, setEditForm] = useState({
    first_name: "",
    last_name: "",
    phone: "",
    role: "CLIENTE",
    is_active: true,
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

      setUsuarios(lista);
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
      email: form.email.trim(),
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
      setStatusMsg("Usuario creado correctamente en la base de datos.");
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

      setUsuarios((prev) =>
        prev.map((item) =>
          item.id === u.id
            ? {
                ...item,
                ...(data && typeof data === "object" ? data : {}),
                role: rolConfirmado,
              }
            : item
        )
      );

      setRolEditando(null);
      setStatusMsg(`Rol actualizado a ${rolConfirmado} para ${u.email}.`);
    } catch (err) {
      setErrorMsg(err.message || "Error al cambiar rol.");
    } finally {
      setBusyId(null);
    }
  };

  const abrirEdicion = (u) => {
    setErrorMsg("");
    setStatusMsg("");
    setRolEditando(null);
    setEditando(u.id);
    setEditForm({
      first_name: u.first_name || "",
      last_name: u.last_name || "",
      phone: u.phone || "",
      role: String(u.role || "CLIENTE").toUpperCase(),
      is_active: u.is_active !== undefined ? Boolean(u.is_active) : true,
    });
  };

  const guardarEdicion = async (e) => {
    e.preventDefault();
    if (!editando) return;

    setErrorMsg("");
    setStatusMsg("");
    setSubmitting(true);

    try {
      const res = await fetch(`${USERS_ENDPOINT}/${editando}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          first_name: editForm.first_name.trim(),
          last_name: editForm.last_name.trim(),
          phone: editForm.phone.trim(),
          role: editForm.role,
          is_active: editForm.is_active,
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          typeof data?.detail === "string"
            ? data.detail
            : `No se pudo actualizar el usuario (HTTP ${res.status}).`
        );
      }

      setUsuarios((prev) =>
        prev.map((item) =>
          item.id === editando
            ? {
                ...item,
                ...(data && typeof data === "object" ? data : {}),
                first_name: editForm.first_name.trim(),
                last_name: editForm.last_name.trim(),
                phone: editForm.phone.trim(),
                role: editForm.role,
                is_active: editForm.is_active,
              }
            : item
        )
      );

      setEditando(null);
      setStatusMsg("Usuario actualizado correctamente.");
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
      setStatusMsg(`Usuario ${u.email} eliminado / dado de baja.`);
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
    if (filtroRol === "TODOS") return true;
    if (filtroRol === "CLIENTE") return rol === "CLIENTE";
    if (filtroRol === "ADMIN") return rol === "ADMIN" || rol === "SUPER_ADMIN";
    return true;
  });

  const inputStyle = {
    padding: "10px 14px",
    backgroundColor: "#0b0c16",
    border: "1px solid rgba(255, 255, 255, 0.1)",
    borderRadius: "8px",
    color: "#fff",
    fontSize: "13px",
    outline: "none",
  };

  const nombreSuperAdmin = cuentaSuperAdmin
    ? `${cuentaSuperAdmin.first_name || ""} ${
        cuentaSuperAdmin.last_name || ""
      }`.trim() ||
      cuentaSuperAdmin.nombre ||
      "Super Admin"
    : "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      {errorMsg && (
        <div
          style={{
            backgroundColor: "rgba(248, 113, 113, 0.12)",
            border: "1px solid rgba(248, 113, 113, 0.4)",
            color: "#fca5a5",
            padding: "12px 16px",
            borderRadius: "10px",
            fontSize: "13px",
          }}
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          style={{
            backgroundColor: "rgba(52, 211, 153, 0.12)",
            border: "1px solid rgba(52, 211, 153, 0.4)",
            color: "#6ee7b7",
            padding: "12px 16px",
            borderRadius: "10px",
            fontSize: "13px",
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Bloque superior: SUPER_ADMIN en uso */}
      {cuentaSuperAdmin && (
        <div
          style={{
            background:
              "linear-gradient(135deg, rgba(124, 58, 237, 0.16), rgba(6, 182, 212, 0.1))",
            padding: "18px 24px",
            borderRadius: "14px",
            border: "1px solid rgba(168, 85, 247, 0.35)",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontSize: "11px",
                  fontWeight: "700",
                  letterSpacing: "1px",
                  textTransform: "uppercase",
                  color: "#c084fc",
                }}
              >
                SUPER_ADMIN
              </span>
              <span
                style={{
                  padding: "3px 10px",
                  borderRadius: "999px",
                  fontSize: "11px",
                  fontWeight: "700",
                  backgroundColor: "rgba(34, 197, 94, 0.16)",
                  border: "1px solid rgba(74, 222, 128, 0.45)",
                  color: "#4ade80",
                }}
              >
                EN USO
              </span>
            </div>
            <div style={{ fontSize: "16px", fontWeight: "700", color: "#fff" }}>
              {nombreSuperAdmin}{" "}
              <span
                style={{
                  fontSize: "13px",
                  fontWeight: "400",
                  color: "#cbd5e1",
                }}
              >
                · {cuentaSuperAdmin.email}
              </span>
            </div>
          </div>

          <span
            style={{
              padding: "5px 12px",
              borderRadius: "8px",
              fontSize: "11px",
              fontWeight: "700",
              backgroundColor: "rgba(168, 85, 247, 0.2)",
              border: "1px solid rgba(192, 132, 252, 0.4)",
              color: "#e9d5ff",
            }}
          >
            SUPER_ADMIN
          </span>
        </div>
      )}

      {/* Formulario para registrar usuario */}
      <div
        style={{
          backgroundColor: "#121422",
          padding: "24px",
          borderRadius: "14px",
          border: "1px solid rgba(255, 255, 255, 0.05)",
        }}
      >
        <h3
          style={{
            fontSize: "16px",
            marginBottom: "8px",
            marginTop: 0,
            color: "#e2e8f0",
          }}
        >
          Registrar Nueva Cuenta
        </h3>
        <p style={{ color: "#9ca3af", fontSize: "13px", marginBottom: "20px" }}>
          Crea un usuario directamente en la base de datos y asígnale un rol.
        </p>

        <form
          onSubmit={agregarUsuario}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
            gap: "12px",
          }}
        >
          <input
            type="text"
            placeholder="Nombre"
            value={form.first_name}
            onChange={(e) => setForm({ ...form, first_name: e.target.value })}
            style={inputStyle}
          />
          <input
            type="text"
            placeholder="Apellido"
            value={form.last_name}
            onChange={(e) => setForm({ ...form, last_name: e.target.value })}
            style={inputStyle}
          />
          <input
            type="email"
            placeholder="Correo electrónico"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            style={inputStyle}
          />
          <input
            type="text"
            placeholder="Teléfono (ej. 3001234567)"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="Contraseña"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            style={inputStyle}
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            style={inputStyle}
          >
            <option value="CLIENTE">Cliente (CLIENTE)</option>
            <option value="ADMIN">Administrador (ADMIN)</option>
          </select>
          <button
            type="submit"
            disabled={submitting}
            style={{
              padding: "10px 20px",
              backgroundColor: "#7c3aed",
              color: "#fff",
              border: "none",
              borderRadius: "8px",
              fontWeight: "600",
              cursor: submitting ? "not-allowed" : "pointer",
              fontSize: "13px",
              opacity: submitting ? 0.7 : 1,
            }}
          >
            {submitting ? "Guardando..." : "Registrar Cuenta"}
          </button>
        </form>
      </div>

      {/* Panel de edición si se selecciona un usuario */}
      {editando && (
        <div
          style={{
            backgroundColor: "#16192b",
            padding: "20px",
            borderRadius: "14px",
            border: "1px solid rgba(124, 58, 237, 0.45)",
          }}
        >
          <h4
            style={{
              marginTop: 0,
              marginBottom: "14px",
              color: "#e2e8f0",
              fontSize: "15px",
            }}
          >
            Editando Usuario #{editando}
          </h4>
          <form
            onSubmit={guardarEdicion}
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: "12px",
            }}
          >
            <input
              type="text"
              placeholder="Nombre"
              value={editForm.first_name}
              onChange={(e) =>
                setEditForm({ ...editForm, first_name: e.target.value })
              }
              style={inputStyle}
            />
            <input
              type="text"
              placeholder="Apellido"
              value={editForm.last_name}
              onChange={(e) =>
                setEditForm({ ...editForm, last_name: e.target.value })
              }
              style={inputStyle}
            />
            <input
              type="text"
              placeholder="Teléfono"
              value={editForm.phone}
              onChange={(e) =>
                setEditForm({ ...editForm, phone: e.target.value })
              }
              style={inputStyle}
            />
            <select
              value={editForm.role}
              disabled={editForm.role === "SUPER_ADMIN"}
              onChange={(e) =>
                setEditForm({ ...editForm, role: e.target.value })
              }
              style={inputStyle}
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
            <select
              value={editForm.is_active ? "true" : "false"}
              onChange={(e) =>
                setEditForm({
                  ...editForm,
                  is_active: e.target.value === "true",
                })
              }
              style={inputStyle}
            >
              <option value="true">Activo</option>
              <option value="false">Inactivo</option>
            </select>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="submit"
                disabled={submitting}
                style={{
                  flex: 1,
                  padding: "10px 14px",
                  backgroundColor: "#16a34a",
                  color: "#fff",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setEditando(null)}
                style={{
                  padding: "10px 14px",
                  backgroundColor: "#1e293b",
                  color: "#e2e8f0",
                  border: "1px solid #334155",
                  borderRadius: "8px",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Tabla de Usuarios */}
      <div
        style={{
          backgroundColor: "#121422",
          padding: "24px",
          borderRadius: "14px",
          border: "1px solid rgba(255, 255, 255, 0.05)",
        }}
      >
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "12px",
            marginBottom: "20px",
          }}
        >
          <h3 style={{ fontSize: "16px", margin: 0, color: "#e2e8f0" }}>
            Cuentas Registradas en el Sistema ({usuariosFiltrados.length})
          </h3>

          <div style={{ display: "flex", gap: "8px" }}>
            {[
              { key: "TODOS", label: "Todos" },
              { key: "CLIENTE", label: "Clientes" },
              { key: "ADMIN", label: "Admins" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setFiltroRol(tab.key)}
                style={{
                  padding: "6px 12px",
                  borderRadius: "8px",
                  border: "1px solid rgba(255,255,255,0.1)",
                  cursor: "pointer",
                  fontSize: "12px",
                  fontWeight: "600",
                  backgroundColor:
                    filtroRol === tab.key ? "#7c3aed" : "#0b0c16",
                  color: filtroRol === tab.key ? "#fff" : "#cbd5e1",
                }}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => cargarUsuarios()}
              style={{
                padding: "6px 12px",
                borderRadius: "8px",
                border: "1px solid #334155",
                cursor: "pointer",
                fontSize: "12px",
                backgroundColor: "#1e293b",
                color: "#e2e8f0",
              }}
            >
              Actualizar
            </button>
          </div>
        </div>

        {loading ? (
          <p style={{ color: "#9ca3af", fontSize: "13px" }}>
            Cargando usuarios desde la base de datos...
          </p>
        ) : usuariosFiltrados.length === 0 ? (
          <p style={{ color: "#9ca3af", fontSize: "13px" }}>
            No hay usuarios para mostrar con este filtro.
          </p>
        ) : (
          <div style={{ overflowX: "auto" }}>
            <table
              style={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "left",
                fontSize: "13px",
              }}
            >
              <thead>
                <tr
                  style={{
                    borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                    color: "#9ca3af",
                  }}
                >
                  <th style={{ padding: "12px" }}>Nombre</th>
                  <th style={{ padding: "12px" }}>Correo</th>
                  <th style={{ padding: "12px" }}>Rol Actual</th>
                  <th style={{ padding: "12px" }}>Estado</th>
                  <th style={{ padding: "12px", textAlign: "center" }}>
                    Acciones de Admin
                  </th>
                </tr>
              </thead>
              <tbody>
                {usuariosFiltrados.map((u) => {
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
                    <tr
                      key={u.id}
                      style={{
                        borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                      }}
                    >
                      <td
                        style={{
                          padding: "14px",
                          fontWeight: "600",
                          color: "#fff",
                        }}
                      >
                        {nombreCompleto}
                      </td>
                      <td style={{ padding: "14px", color: "#9ca3af" }}>
                        {u.email}
                      </td>
                      <td style={{ padding: "14px" }}>
                        {editandoEsteRol ? (
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: "6px",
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
                              style={{
                                padding: "5px 8px",
                                backgroundColor: "#0b0c16",
                                border: "1px solid #a855f7",
                                borderRadius: "6px",
                                color: "#fff",
                                fontSize: "11px",
                                fontWeight: "600",
                                outline: "none",
                              }}
                            >
                              <option value="CLIENTE">CLIENTE</option>
                              <option value="ADMIN">ADMIN</option>
                            </select>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => confirmarCambioRol(u)}
                              style={{
                                padding: "5px 9px",
                                backgroundColor: "#16a34a",
                                color: "#fff",
                                border: "none",
                                borderRadius: "6px",
                                cursor: ocupado ? "not-allowed" : "pointer",
                                fontSize: "11px",
                                fontWeight: "700",
                              }}
                            >
                              {ocupado ? "..." : "Guardar"}
                            </button>
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => setRolEditando(null)}
                              style={{
                                padding: "5px 8px",
                                backgroundColor: "#1e293b",
                                color: "#cbd5e1",
                                border: "1px solid #334155",
                                borderRadius: "6px",
                                cursor: ocupado ? "not-allowed" : "pointer",
                                fontSize: "11px",
                              }}
                            >
                              ✕
                            </button>
                          </div>
                        ) : (
                          <span
                            style={{
                              padding: "4px 10px",
                              borderRadius: "6px",
                              fontSize: "11px",
                              fontWeight: "600",
                              backgroundColor: esAdmin
                                ? "rgba(168, 85, 247, 0.14)"
                                : "rgba(56, 189, 248, 0.14)",
                              color: esAdmin ? "#c084fc" : "#38bdf8",
                            }}
                          >
                            {rolUpper}
                          </span>
                        )}
                      </td>
                      <td style={{ padding: "14px" }}>
                        <span
                          style={{
                            padding: "3px 8px",
                            borderRadius: "6px",
                            fontSize: "11px",
                            fontWeight: "600",
                            backgroundColor: activo
                              ? "rgba(34, 197, 94, 0.14)"
                              : "rgba(248, 113, 113, 0.14)",
                            color: activo ? "#4ade80" : "#f87171",
                          }}
                        >
                          {activo ? "ACTIVO" : "INACTIVO"}
                        </span>
                      </td>
                      <td style={{ padding: "14px", textAlign: "center" }}>
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            justifyContent: "center",
                            flexWrap: "wrap",
                          }}
                        >
                          <button
                            type="button"
                            disabled={ocupado}
                            onClick={() => abrirEdicion(u)}
                            style={{
                              background: "#1e293b",
                              color: "#93c5fd",
                              border: "1px solid #334155",
                              padding: "6px 10px",
                              borderRadius: "6px",
                              cursor: ocupado ? "not-allowed" : "pointer",
                              fontSize: "11px",
                              fontWeight: "600",
                            }}
                          >
                            Editar
                          </button>

                          {!esSuperAdmin && (
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => abrirSelectorRol(u)}
                              style={{
                                background: "#1e293b",
                                color: "#facc15",
                                border: "1px solid #334155",
                                padding: "6px 10px",
                                borderRadius: "6px",
                                cursor: ocupado ? "not-allowed" : "pointer",
                                fontSize: "11px",
                                fontWeight: "600",
                              }}
                            >
                              Cambiar Rol
                            </button>
                          )}

                          {!esSuperAdmin && (
                            <button
                              type="button"
                              disabled={ocupado}
                              onClick={() => eliminarUsuario(u)}
                              style={{
                                background: "#1e293b",
                                color: "#f87171",
                                border: "1px solid #334155",
                                padding: "6px 10px",
                                borderRadius: "6px",
                                cursor: ocupado ? "not-allowed" : "pointer",
                                fontSize: "11px",
                                fontWeight: "600",
                              }}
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