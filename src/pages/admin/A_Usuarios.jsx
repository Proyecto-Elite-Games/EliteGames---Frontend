import React, { useState } from "react";

export default function A_Usuarios() {
  // Lista inicial de usuarios (simulando tu base de datos o Supabase)
  const [usuarios, setUsuarios] = useState([
    { id: 1, nombre: "Ana Administradora", email: "admin@elitegames.com", rol: "Administrador" },
    { id: 2, nombre: "Santiago Palacio", email: "santiago@elitegames.com", rol: "Cliente" },
    { id: 3, nombre: "Invitado Demo", email: "invitado1@elitegames.com", rol: "Invitado" },
  ]);

  const [form, setForm] = useState({ nombre: "", email: "", rol: "Cliente" });

  // Función para agregar un usuario
  const agregarUsuario = (e) => {
    e.preventDefault();
    if (!form.nombre || !form.email) {
      alert("Por favor completa el nombre y el correo.");
      return;
    }

    const nuevo = {
      id: Date.now(),
      nombre: form.nombre,
      email: form.email,
      rol: form.rol,
    };

    setUsuarios([...usuarios, nuevo]);
    setForm({ nombre: "", email: "", rol: "Cliente" });
  };

  // Cambiar rol de usuario
  const cambiarRol = (id, nuevoRol) => {
    setUsuarios(
      usuarios.map((u) => (u.id === id ? { ...u, rol: nuevoRol } : u))
    );
  };

  // Eliminar usuario
  const eliminarUsuario = (id) => {
    if (window.confirm("¿Estás seguro de eliminar esta cuenta de usuario?")) {
      setUsuarios(usuarios.filter((u) => u.id !== id));
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      
      {/* Formulario para registrar usuario */}
      <div style={{ backgroundColor: "#121422", padding: "24px", borderRadius: "14px", border: "1px solid rgba(255, 255, 255, 0.05)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "8px", marginTop: 0, color: "#e2e8f0" }}>Registrar Nueva Cuenta</h3>
        <p style={{ color: "#9ca3af", fontSize: "13px", marginBottom: "20px" }}>Crea un usuario manualmente y asígnale un rol dentro del sistema.</p>

        <form onSubmit={agregarUsuario} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "14px" }}>
          <input 
            type="text" 
            placeholder="Nombre completo" 
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            style={{ padding: "10px 14px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "8px", color: "#fff", fontSize: "13px", outline: "none" }}
          />
          <input 
            type="email" 
            placeholder="Correo electrónico" 
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            style={{ padding: "10px 14px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "8px", color: "#fff", fontSize: "13px", outline: "none" }}
          />
          <select 
            value={form.rol}
            onChange={(e) => setForm({ ...form, rol: e.target.value })}
            style={{ padding: "10px 14px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "8px", color: "#fff", fontSize: "13px", outline: "none" }}>
            <option value="Cliente">Cliente</option>
            <option value="Administrador">Administrador</option>
            <option value="Invitado">Invitado</option>
          </select>
          <button type="submit" style={{ padding: "10px 20px", backgroundColor: "#7c3aed", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "600", cursor: "pointer", fontSize: "13px" }}>
            Registrar Cuenta
          </button>
        </form>
      </div>

      {/* Tabla de Usuarios */}
      <div style={{ backgroundColor: "#121422", padding: "24px", borderRadius: "14px", border: "1px solid rgba(255, 255, 255, 0.05)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "20px", marginTop: 0, color: "#e2e8f0" }}>Cuentas Registradas en el Sistema</h3>
        
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.08)", color: "#9ca3af" }}>
              <th style={{ padding: "12px" }}>Nombre</th>
              <th style={{ padding: "12px" }}>Correo</th>
              <th style={{ padding: "12px" }}>Rol Actual</th>
              <th style={{ padding: "12px", textAlign: "center" }}>Acciones de Admin</th>
            </tr>
          </thead>
          <tbody>
            {usuarios.map((u) => (
              <tr key={u.id} style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.04)" }}>
                <td style={{ padding: "14px", fontWeight: "600", color: "#fff" }}>{u.nombre}</td>
                <td style={{ padding: "14px", color: "#9ca3af" }}>{u.email}</td>
                <td style={{ padding: "14px" }}>
                  <span style={{ 
                    padding: "4px 10px", 
                    borderRadius: "6px", 
                    fontSize: "11px", 
                    fontWeight: "600",
                    backgroundColor: u.rol === "Administrador" ? "rgba(168, 85, 247, 0.1)" : "rgba(56, 189, 248, 0.1)",
                    color: u.rol === "Administrador" ? "#a855f7" : "#38bdf8"
                  }}>
                    {u.rol.toUpperCase()}
                  </span>
                </td>
                <td style={{ padding: "14px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                    <button 
                      onClick={() => cambiarRol(u.id, u.rol === "Administrador" ? "Cliente" : "Administrador")}
                      style={{ background: "#1e293b", color: "#facc15", border: "1px solid #334155", padding: "6px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>
                      Cambiar Rol
                    </button>
                    <button 
                      onClick={() => eliminarUsuario(u.id)}
                      style={{ background: "#1e293b", color: "#f87171", border: "1px solid #334155", padding: "6px 10px", borderRadius: "6px", cursor: "pointer", fontSize: "11px", fontWeight: "600" }}>
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}