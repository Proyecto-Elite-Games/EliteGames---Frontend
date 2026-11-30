import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import A_Dashboard from "./A_Dashboard";
import A_Pedidos from "./A_Pedidos";
import A_Videojuegos from "./A_Videojuegos";
import A_Usuarios from "./A_Usuarios";
import A_Reportes from "./A_Reportes";
import A_PQRS from "./A_PQRS";
import NotificationBell from "../../components/NotificationBell";
import "../../assets/css/pages/admin.css";

const RAW_API_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, "");
const API_LOGOUT_URL = CLEAN_BASE.endsWith("/api/v1")
  ? `${CLEAN_BASE}/auth/logout`
  : `${CLEAN_BASE}/api/v1/auth/logout`;

function leerUsuarioSesion() {
  try {
    const raw = localStorage.getItem("usuario_elite");
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        return parsed;
      }
    }
  } catch {
    // Si falla el parseo de usuario_elite, intentamos leer el JWT
  }

  try {
    const token = localStorage.getItem("access_token");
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

function obtenerNombreAdmin(user) {
  if (!user || typeof user !== "object") return "Administrador";

  const combinado = [user.first_name, user.last_name]
    .filter((parte) => typeof parte === "string" && parte.trim().length > 0)
    .join(" ")
    .trim();

  const candidato =
    user.nombre ||
    combinado ||
    user.full_name ||
    user.name ||
    user.usuario ||
    (typeof user.email === "string" && user.email.includes("@")
      ? user.email.split("@")[0]
      : "") ||
    "Administrador";

  return String(candidato).trim();
}

export default function A_index() {
  const navigate = useNavigate();
  const [vista, setVista] = useState("dashboard");
  const [cerrandoSesion, setCerrandoSesion] = useState(false);
  const [pqrsSeleccionadaId, setPqrsSeleccionadaId] = useState(null);

  const datosAdmin = useMemo(() => {
    const user = leerUsuarioSesion();
    const nombreCompleto = obtenerNombreAdmin(user);
    const primerNombre = nombreCompleto.split(/\s+/)[0] || "Administrador";
    const inicial = primerNombre.charAt(0).toUpperCase() || "A";
    const rolEtiqueta = String(user.role || user.rol || "SUPER_ADMIN")
      .trim()
      .toUpperCase();

    return {
      nombreCompleto,
      primerNombre,
      inicial,
      rolEtiqueta,
    };
  }, []);

  const manejarCerrarSesion = async (e) => {
    e.preventDefault();
    if (cerrandoSesion) return;
    setCerrandoSesion(true);

    const token =
      localStorage.getItem("access_token") || localStorage.getItem("token");

    try {
      if (token) {
        await fetch(API_LOGOUT_URL, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
      }
    } catch {
      // Aunque falle la red, limpiamos la sesión local para salir con seguridad
    } finally {
      localStorage.removeItem("usuario_elite");
      localStorage.removeItem("access_token");
      localStorage.removeItem("token_type");
      localStorage.removeItem("token");
      setCerrandoSesion(false);
      navigate("/login");
    }
  };

  return (
    <div className="admin-layout-root">
      <aside className="admin-sidebar">
        <div>
          <div
            onClick={() => setVista("dashboard")}
            title="Ir al inicio del panel"
            className="admin-brand admin-logo-hover"
          >
            <img
              src="/elite-games-32.svg"
              alt="Elite Games"
              width="38"
              height="38"
              className="admin-brand-logo"
            />
            <span className="admin-glow-title admin-brand-text">
              ELITEGAMES
            </span>
          </div>

          <div className="admin-nav-section-label">Panel de Control</div>

          <nav className="admin-nav">
            <button
              onClick={() => setVista("dashboard")}
              className={`admin-nav-btn${vista === "dashboard" ? " is-active" : ""}`}
            >
              Dashboard
            </button>

            <button
              onClick={() => setVista("videojuegos")}
              className={`admin-nav-btn${vista === "videojuegos" ? " is-active" : ""}`}
            >
              Videojuegos
            </button>

            <button
              onClick={() => setVista("usuarios")}
              className={`admin-nav-btn${vista === "usuarios" ? " is-active" : ""}`}
            >
              Usuarios
            </button>

            <button
              onClick={() => setVista("pedidos")}
              className={`admin-nav-btn${vista === "pedidos" ? " is-active" : ""}`}
            >
              Pedidos
            </button>

            <button
              onClick={() => setVista("reportes")}
              className={`admin-nav-btn${vista === "reportes" ? " is-active" : ""}`}
            >
              Reportes
            </button>

            <button
              onClick={() => setVista("pqrs")}
              className={`admin-nav-btn${vista === "pqrs" ? " is-active" : ""}`}
            >
              PQRS
            </button>
          </nav>
        </div>

        <div>
          <button
            type="button"
            disabled={cerrandoSesion}
            onClick={manejarCerrarSesion}
            className="admin-logout-btn admin-logout-hover"
          >
            {cerrandoSesion ? "Cerrando sesión..." : "Cerrar sesión"}
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div>
            <div className="admin-status-row">
              <span className="admin-status-dot" />
              <span className="admin-status-text">Sistema en línea</span>
            </div>
            <h1 className="admin-glow-title admin-page-title">
              Hola, {datosAdmin.primerNombre}
            </h1>
            <p className="admin-page-subtitle">
              Panel de administración centralizado de Elite Games.
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <NotificationBell />

            <div className="admin-user-chip admin-chip-hover">
              <div className="admin-user-avatar">{datosAdmin.inicial}</div>
              <div>
                <div className="admin-user-name">{datosAdmin.nombreCompleto}</div>
                <div className="admin-user-role">
                  {datosAdmin.rolEtiqueta} · LV.99
                </div>
              </div>
            </div>
          </div>
        </header>

        <div className="admin-header-divider" />

        {vista === "dashboard" && <A_Dashboard />}
        {vista === "videojuegos" && <A_Videojuegos />}
        {vista === "usuarios" && <A_Usuarios />}
        {vista === "pedidos" && <A_Pedidos />}
        {vista === "reportes" && <A_Reportes />}
        {vista === "pqrs" && (
          <A_PQRS
            pqrsSeleccionadaId={pqrsSeleccionadaId}
            onClearPqrsSeleccionada={() => setPqrsSeleccionadaId(null)}
          />
        )}
      </main>
    </div>
  );
}