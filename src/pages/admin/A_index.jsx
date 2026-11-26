import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import A_Dashboard from "./A_Dashboard";
import A_Pedidos from "./A_Pedidos";
import A_Videojuegos from "./A_Videojuegos";
import A_Usuarios from "./A_Usuarios";
import A_Reportes from "./A_Reportes";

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
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100vh",
        display: "flex",
        backgroundColor: "#0b0c16",
        color: "#ffffff",
        fontFamily: "Inter, sans-serif",
        overflow: "hidden",
      }}
    >
      <style>{`
        @keyframes adminGlow {
          0% { filter: hue-rotate(0deg); }
          50% { filter: hue-rotate(65deg); }
          100% { filter: hue-rotate(0deg); }
        }
        .admin-glow-title {
          background: linear-gradient(135deg, #c084fc, #22d3ee, #f472b6, #c084fc);
          background-size: 200% 200%;
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          animation: adminGlow 6s linear infinite;
        }
        .admin-nav-btn {
          transition: transform 0.22s ease, background 0.25s ease, color 0.22s ease, border-color 0.22s ease, box-shadow 0.25s ease;
        }
        .admin-nav-btn:hover {
          transform: translateX(5px) scale(1.01);
          background: linear-gradient(90deg, rgba(168, 85, 247, 0.22), rgba(6, 182, 212, 0.14)) !important;
          color: #67e8f9 !important;
          border-left-color: #22d3ee !important;
          box-shadow: 0 6px 18px rgba(6, 182, 212, 0.16);
        }
        .admin-logo-hover {
          transition: transform 0.22s ease, filter 0.25s ease;
        }
        .admin-logo-hover:hover {
          transform: scale(1.04);
          filter: drop-shadow(0 0 12px rgba(34, 211, 238, 0.45));
        }
        .admin-logout-hover {
          transition: transform 0.22s ease, background-color 0.22s ease, color 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
        }
        .admin-logout-hover:hover {
          transform: translateY(-2px) scale(1.02);
          background-color: rgba(239, 68, 68, 0.22) !important;
          color: #fecaca !important;
          border-color: rgba(248, 113, 113, 0.65) !important;
          box-shadow: 0 8px 22px rgba(239, 68, 68, 0.28);
        }
        .admin-chip-hover {
          transition: transform 0.22s ease, background 0.25s ease, border-color 0.22s ease, box-shadow 0.25s ease;
        }
        .admin-chip-hover:hover {
          transform: translateY(-2px) scale(1.02);
          background: linear-gradient(135deg, rgba(147, 51, 234, 0.22), rgba(6, 182, 212, 0.16)) !important;
          border-color: rgba(34, 211, 238, 0.55) !important;
          box-shadow: 0 8px 24px rgba(147, 51, 234, 0.28);
        }
      `}</style>

      {/* Menú Lateral Fijo */}
      <aside
        style={{
          width: "260px",
          backgroundColor: "#121422",
          borderRight: "1px solid rgba(255, 255, 255, 0.05)",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "28px 24px",
          boxSizing: "border-box",
        }}
      >
        <div>
          <div
            onClick={() => setVista("dashboard")}
            title="Ir al inicio del panel"
            className="admin-logo-hover"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              marginBottom: "40px",
              cursor: "pointer",
            }}
          >
            <img
              src="/elite-games-32.svg"
              alt="Elite Games"
              width="38"
              height="38"
              style={{
                borderRadius: "50%",
                objectFit: "cover",
                flexShrink: 0,
                boxShadow: "0 0 14px rgba(168, 85, 247, 0.55)",
              }}
            />
            <span
              className="admin-glow-title"
              style={{
                letterSpacing: "1.5px",
                fontSize: "17px",
                fontWeight: "900",
              }}
            >
              ELITEGAMES
            </span>
          </div>

          <div
            style={{
              fontSize: "10px",
              textTransform: "uppercase",
              color: "#6b7280",
              marginBottom: "16px",
              letterSpacing: "1.5px",
              fontWeight: "600",
            }}
          >
            Panel de Control
          </div>

          <nav style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <button
              onClick={() => setVista("dashboard")}
              className="admin-nav-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                width: "100%",
                padding: "12px 16px",
                backgroundColor:
                  vista === "dashboard"
                    ? "rgba(168, 85, 247, 0.14)"
                    : "transparent",
                color: vista === "dashboard" ? "#c084fc" : "#9ca3af",
                borderRadius: "10px",
                fontWeight: "600",
                border: "none",
                borderLeft:
                  vista === "dashboard"
                    ? "3px solid #a855f7"
                    : "3px solid transparent",
                textAlign: "left",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Dashboard
            </button>

            <button
              onClick={() => setVista("videojuegos")}
              className="admin-nav-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                width: "100%",
                padding: "12px 16px",
                backgroundColor:
                  vista === "videojuegos"
                    ? "rgba(168, 85, 247, 0.14)"
                    : "transparent",
                color: vista === "videojuegos" ? "#c084fc" : "#9ca3af",
                borderRadius: "10px",
                fontWeight: "600",
                border: "none",
                borderLeft:
                  vista === "videojuegos"
                    ? "3px solid #a855f7"
                    : "3px solid transparent",
                textAlign: "left",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Videojuegos
            </button>

            <button
              onClick={() => setVista("usuarios")}
              className="admin-nav-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                width: "100%",
                padding: "12px 16px",
                backgroundColor:
                  vista === "usuarios"
                    ? "rgba(168, 85, 247, 0.14)"
                    : "transparent",
                color: vista === "usuarios" ? "#c084fc" : "#9ca3af",
                borderRadius: "10px",
                fontWeight: "600",
                border: "none",
                borderLeft:
                  vista === "usuarios"
                    ? "3px solid #a855f7"
                    : "3px solid transparent",
                textAlign: "left",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Usuarios
            </button>

            <button
              onClick={() => setVista("pedidos")}
              className="admin-nav-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                width: "100%",
                padding: "12px 16px",
                backgroundColor:
                  vista === "pedidos"
                    ? "rgba(168, 85, 247, 0.14)"
                    : "transparent",
                color: vista === "pedidos" ? "#c084fc" : "#9ca3af",
                borderRadius: "10px",
                fontWeight: "600",
                border: "none",
                borderLeft:
                  vista === "pedidos"
                    ? "3px solid #a855f7"
                    : "3px solid transparent",
                textAlign: "left",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Pedidos
            </button>

            <button
              onClick={() => setVista("reportes")}
              className="admin-nav-btn"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                width: "100%",
                padding: "12px 16px",
                backgroundColor:
                  vista === "reportes"
                    ? "rgba(168, 85, 247, 0.14)"
                    : "transparent",
                color: vista === "reportes" ? "#c084fc" : "#9ca3af",
                borderRadius: "10px",
                fontWeight: "600",
                border: "none",
                borderLeft:
                  vista === "reportes"
                    ? "3px solid #a855f7"
                    : "3px solid transparent",
                textAlign: "left",
                cursor: "pointer",
                fontSize: "14px",
              }}
            >
              Reportes
            </button>
          </nav>
        </div>

        <div>
          <button
            type="button"
            disabled={cerrandoSesion}
            onClick={manejarCerrarSesion}
            className="admin-logout-hover"
            style={{
              display: "block",
              textAlign: "center",
              width: "100%",
              padding: "12px",
              backgroundColor: "rgba(239, 68, 68, 0.1)",
              color: "#f87171",
              border: "1px solid rgba(239, 68, 68, 0.2)",
              borderRadius: "10px",
              fontWeight: "600",
              fontSize: "14px",
              cursor: cerrandoSesion ? "not-allowed" : "pointer",
              boxSizing: "border-box",
            }}
          >
            {cerrandoSesion ? "Cerrando sesión..." : "Cerrar sesión"}
          </button>
        </div>
      </aside>

      {/* Contenido Principal Dinámico */}
      <main
        style={{
          flex: 1,
          padding: "40px",
          overflowY: "auto",
          boxSizing: "border-box",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "15px",
          }}
        >
          <div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                marginBottom: "6px",
              }}
            >
              <span
                style={{
                  width: "6px",
                  height: "6px",
                  backgroundColor: "#4ade80",
                  borderRadius: "50%",
                  boxShadow: "0 0 8px #4ade80",
                }}
              ></span>
              <span
                style={{
                  color: "#4ade80",
                  fontSize: "11px",
                  textTransform: "uppercase",
                  letterSpacing: "1.2px",
                  fontWeight: "600",
                }}
              >
                Sistema en línea
              </span>
            </div>
            <h1
              className="admin-glow-title"
              style={{ fontSize: "28px", margin: 0, fontWeight: "800" }}
            >
              Hola, {datosAdmin.primerNombre}
            </h1>
            <p
              style={{
                color: "#9ca3af",
                fontSize: "13px",
                margin: "4px 0 0 0",
              }}
            >
              Panel de administración centralizado de Elite Games.
            </p>
          </div>

          <div
            className="admin-chip-hover"
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
              backgroundColor: "#121422",
              padding: "8px 18px",
              borderRadius: "30px",
              border: "1px solid rgba(255, 255, 255, 0.05)",
              cursor: "pointer",
            }}
          >
            <div
              style={{
                background: "linear-gradient(135deg, #9333ea, #06b6d4)",
                width: "34px",
                height: "34px",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: "bold",
                color: "#fff",
                fontSize: "14px",
                boxShadow: "0 0 12px rgba(6, 182, 212, 0.45)",
              }}
            >
              {datosAdmin.inicial}
            </div>
            <div>
              <div style={{ fontSize: "13px", fontWeight: "600" }}>
                {datosAdmin.nombreCompleto}
              </div>
              <div
                style={{
                  fontSize: "10px",
                  color: "#67e8f9",
                  letterSpacing: "0.5px",
                  fontWeight: "600",
                }}
              >
                {datosAdmin.rolEtiqueta} · LV.99
              </div>
            </div>
          </div>
        </header>

        <div
          style={{
            height: "2px",
            background: "linear-gradient(to right, #9333ea, #06b6d4)",
            borderRadius: "2px",
            marginBottom: "32px",
          }}
        ></div>

        {vista === "dashboard" && <A_Dashboard />}
        {vista === "videojuegos" && <A_Videojuegos />}
        {vista === "usuarios" && <A_Usuarios />}
        {vista === "pedidos" && <A_Pedidos />}
        {vista === "reportes" && <A_Reportes />}
      </main>
    </div>
  );
}