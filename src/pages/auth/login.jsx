import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";
import "../../assets/css/elite-dark.css";

const API_BASE =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const API_LOGIN_URL = `${API_BASE}/api/v1/auth/login`;
const API_ME_URL = `${API_BASE}/api/v1/auth/me`;

const ALLOWED_EMAIL_DOMAINS = ["@gmail.com", "@outlook.com", "@hotmail.com"];

function esCorreoPermitido(email) {
  const lower = String(email || "").trim().toLowerCase();
  return ALLOWED_EMAIL_DOMAINS.some((domain) => lower.endsWith(domain));
}

function extraerNombreDeObjeto(obj) {
  if (!obj || typeof obj !== "object") return "";
  const combinado = [obj.first_name, obj.last_name]
    .filter((parte) => typeof parte === "string" && parte.trim().length > 0)
    .join(" ")
    .trim();

  return (
    combinado ||
    obj.full_name ||
    obj.nombre_completo ||
    obj.nombre ||
    obj.name ||
    obj.username ||
    ""
  ).trim();
}

function esRolAdministrador(rolRaw) {
  const rol = String(rolRaw || "").trim().toUpperCase();
  return (
    rol === "SUPER_ADMIN" ||
    rol === "ADMIN" ||
    rol === "ADMINISTRADOR" ||
    rol.includes("ADMIN") ||
    rol.includes("SUPER")
  );
}

export default function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ usuario: "", password: "" });
  const [verPassword, setVerPassword] = useState(false);
  const [bannerExito, setBannerExito] = useState("");
  const [cargando, setCargando] = useState(false);

  const imagenLogoUrl = "";

  useEffect(() => {
    setForm({ usuario: "", password: "" });
    setVerPassword(false);
    setBannerExito("");
    setCargando(false);
  }, []);

  const manejarSubmit = async (e) => {
    e.preventDefault();

    const entradaEmail = form.usuario.trim();
    const entradaPassword = form.password;

    if (!entradaEmail || !entradaPassword.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Campos incompletos",
        text: "Por favor ingresa tu correo y tu contraseña.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    if (!esCorreoPermitido(entradaEmail)) {
      Swal.fire({
        icon: "warning",
        title: "Dominio no permitido",
        text: "Usa un correo válido (@gmail.com, @outlook.com o @hotmail.com).",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    setCargando(true);

    try {
      const response = await fetch(API_LOGIN_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: entradaEmail,
          password: entradaPassword,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        Swal.fire({
          icon: "error",
          title: "Credenciales incorrectas",
          text:
            data.detail ||
            "El correo o la contraseña no son correctos. Verifica tus datos e inténtalo de nuevo.",
          background: "#131826",
          color: "#ffffff",
          confirmButtonColor: "#7c3aed",
          confirmButtonText: "Intentar de nuevo",
        });
        setCargando(false);
        return;
      }

      const accessToken = data.access_token || "";
      if (!accessToken) {
        Swal.fire({
          icon: "error",
          title: "Respuesta inválida",
          text: "El servidor no devolvió un access_token válido.",
          background: "#131826",
          color: "#ffffff",
          confirmButtonColor: "#7c3aed",
        });
        setCargando(false);
        return;
      }

      localStorage.setItem("access_token", accessToken);
      if (data.token_type) {
        localStorage.setItem("token_type", data.token_type);
      }

      let payload = {};
      try {
        const partes = accessToken.split(".");
        if (partes.length >= 2) {
          const base64 = partes[1].replace(/-/g, "+").replace(/_/g, "/");
          payload = JSON.parse(atob(base64));
        }
      } catch {
        payload = {};
      }

      let perfilMe = {};
      try {
        const meResponse = await fetch(API_ME_URL, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
        });
        if (meResponse.ok) {
          perfilMe = await meResponse.json().catch(() => ({}));
        }
      } catch {
        perfilMe = {};
      }

      const userObj = {
        ...payload,
        ...(data.user && typeof data.user === "object" ? data.user : {}),
        ...(data.usuario && typeof data.usuario === "object" ? data.usuario : {}),
        ...(perfilMe && typeof perfilMe === "object" ? perfilMe : {}),
      };

      const rolDetectado =
        userObj.role ||
        userObj.rol ||
        data.role ||
        data.rol ||
        payload.role ||
        payload.rol ||
        "CLIENTE";

      const esAdmin = esRolAdministrador(rolDetectado);
      const rolNormalizado = String(rolDetectado).toUpperCase();

      const nombreVisible =
        extraerNombreDeObjeto(userObj) ||
        extraerNombreDeObjeto(data) ||
        entradaEmail.split("@")[0] ||
        "Usuario";

      const correoUsuario = userObj.email || entradaEmail;

      localStorage.setItem(
        "usuario_elite",
        JSON.stringify({
          id: userObj.id || payload.sub || null,
          usuario: correoUsuario,
          email: correoUsuario,
          nombre: nombreVisible,
          first_name: userObj.first_name || "",
          last_name: userObj.last_name || "",
          rol: esAdmin ? "admin" : "usuario",
          role: rolNormalizado,
        })
      );

      setForm({ usuario: "", password: "" });
      setBannerExito(`Bienvenido, ${nombreVisible}. Entrando a tu panel...`);

      setTimeout(() => {
        const juegoPendiente = sessionStorage.getItem("juego_pendiente_compra");
        if (juegoPendiente && !esAdmin) {
          sessionStorage.removeItem("juego_pendiente_compra");
          navigate(`/tienda?comprar=${encodeURIComponent(juegoPendiente)}`);
          return;
        }

        if (esAdmin) {
          navigate("/admin");
        } else {
          navigate("/tienda");
        }
      }, 1000);
    } catch {
      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text: `No se pudo conectar con ${API_BASE}. Verifica que el backend esté encendido y que CORS permita http://localhost:5173.`,
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
    } finally {
      setCargando(false);
    }
  };

  const autoCompletar = (tipo) => {
    if (tipo === "admin") {
      setForm({ usuario: "palaciopertuz41@gmail.com", password: "" });
    }
    if (tipo === "usuario") {
      setForm({ usuario: "elitegamessena@gmail.com", password: "" });
    }
  };

  const irACatalogoDirecto = () => {
    localStorage.removeItem("usuario_elite");
    localStorage.removeItem("access_token");
    localStorage.removeItem("token_type");
    localStorage.removeItem("token");
    setForm({ usuario: "", password: "" });
    navigate("/tienda");
  };

  return (
    <div className="login-page-root">
      <style>{`
        .login-page-root {
          position: relative;
          min-height: 100vh;
          width: 100%;
          display: flex;
          justify-content: center;
          align-items: center;
          padding: 32px 20px;
          background-color: #070a12;
          font-family: Inter, sans-serif;
          overflow: hidden;
          box-sizing: border-box;
        }

        .eg-top-banner {
          position: fixed;
          top: 14px;
          left: 50%;
          transform: translateX(-50%);
          width: min(94vw, 920px);
          padding: 11px 20px;
          background: rgba(19, 24, 38, 0.96);
          border: 1px solid rgba(0, 255, 102, 0.55);
          border-radius: 10px;
          box-shadow: 0 12px 30px rgba(0, 0, 0, 0.65);
          display: flex;
          align-items: center;
          gap: 10px;
          color: #ffffff;
          font-size: 0.88rem;
          font-weight: 600;
          z-index: 99999;
          box-sizing: border-box;
        }

        .eg-top-dot {
          width: 9px;
          height: 9px;
          border-radius: 50%;
          background: #00ff66;
          box-shadow: 0 0 10px #00ff66;
          flex-shrink: 0;
        }

        input[type="password"]::-ms-reveal,
        input[type="password"]::-ms-clear {
          display: none !important;
        }

        .glow-backdrop {
          position: fixed;
          inset: 0;
          width: 100vw;
          height: 100vh;
          overflow: hidden;
          pointer-events: none;
          z-index: 0;
        }

        .glow-light {
          position: absolute;
          border-radius: 9999px;
          filter: blur(95px);
          mix-blend-mode: screen;
          will-change: transform;
        }

        .glow-light-a {
          width: 520px;
          height: 520px;
          top: -140px;
          left: -120px;
          background: radial-gradient(circle, rgba(139, 92, 246, 0.85) 0%, rgba(109, 40, 217, 0.1) 70%);
          animation: glowRecorridoA 12s ease-in-out infinite alternate;
        }

        .glow-light-b {
          width: 480px;
          height: 480px;
          bottom: -140px;
          right: -120px;
          background: radial-gradient(circle, rgba(0, 255, 102, 0.65) 0%, rgba(16, 185, 129, 0.08) 70%);
          animation: glowRecorridoB 14s ease-in-out infinite alternate;
        }

        .glow-light-c {
          width: 400px;
          height: 400px;
          top: 35%;
          left: 42%;
          background: radial-gradient(circle, rgba(34, 211, 238, 0.55) 0%, rgba(6, 182, 212, 0.05) 70%);
          animation: glowRecorridoC 10s ease-in-out infinite alternate;
        }

        @keyframes glowRecorridoA {
          0% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(45vw, 22vh) scale(1.2); }
          100% { transform: translate(20vw, 55vh) scale(0.95); }
        }

        @keyframes glowRecorridoB {
          0% { transform: translate(0px, 0px) scale(1); }
          50% { transform: translate(-45vw, -25vh) scale(1.22); }
          100% { transform: translate(-25vw, -55vh) scale(0.92); }
        }

        @keyframes glowRecorridoC {
          0% { transform: translate(-20%, -15%) scale(0.95); }
          50% { transform: translate(35vw, -25vh) scale(1.25); }
          100% { transform: translate(-35vw, 30vh) scale(1); }
        }

        .login-card-xl {
          position: relative;
          z-index: 1;
          width: 100%;
          max-width: 1120px;
          min-height: 640px;
          background-color: rgba(19, 24, 38, 0.88);
          backdrop-filter: blur(16px);
          border-radius: 22px;
          border: 1px solid rgba(255, 255, 255, 0.1);
          display: grid;
          grid-template-columns: 1.08fr 1fr;
          overflow: hidden;
          box-shadow: 0 25px 70px rgba(0, 0, 0, 0.75);
        }

        .login-left-xl {
          padding: 44px 38px;
          background: linear-gradient(150deg, rgba(19, 24, 38, 0.96) 0%, rgba(26, 34, 54, 0.9) 100%);
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          gap: 24px;
          border-right: 1px solid rgba(255, 255, 255, 0.06);
        }

        .elite-circle-logo {
          position: relative;
          width: 190px;
          height: 190px;
          margin: 8px auto;
          border-radius: 50%;
          background: radial-gradient(circle at 30% 30%, rgba(124, 58, 237, 0.35), rgba(11, 15, 25, 0.96));
          border: 3px solid #00ff66;
          box-shadow: 0 0 32px rgba(0, 255, 102, 0.25), inset 0 0 24px rgba(124, 58, 237, 0.35);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          text-align: center;
          overflow: hidden;
        }

        .elite-circle-logo img {
          width: 100%;
          height: 100%;
          object-fit: cover;
        }

        .login-right-xl {
          padding: 44px 38px;
          display: flex;
          flex-direction: column;
          justify-content: center;
        }

        .pass-wrapper {
          position: relative;
          display: flex;
          align-items: center;
        }

        .pass-wrapper input {
          width: 100%;
          padding: 11px 58px 11px 14px;
          background-color: #1a2236;
          border: 1px solid rgba(255, 255, 255, 0.1);
          border-radius: 8px;
          color: #fff;
          outline: none;
          box-sizing: border-box;
        }

        .pass-toggle-btn {
          position: absolute;
          right: 10px;
          background: transparent;
          border: none;
          color: #cbd5e1;
          cursor: pointer;
          padding: 4px 6px;
          font-size: 0.78rem;
          font-weight: 600;
        }

        .action-pill-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 16px;
        }

        .btn-registro-box {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 10px 12px;
          border-radius: 8px;
          background-color: rgba(0, 255, 102, 0.12);
          border: 1px solid rgba(0, 255, 102, 0.45);
          color: #00ff66;
          font-size: 0.82rem;
          font-weight: 700;
          text-decoration: none;
          transition: all 0.2s ease;
        }

        .btn-registro-box:hover {
          background-color: rgba(0, 255, 102, 0.22);
        }

        .btn-recuperar-box {
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 10px 12px;
          border-radius: 8px;
          background-color: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.16);
          color: #e2e8f0;
          font-size: 0.82rem;
          font-weight: 600;
          text-decoration: none;
          transition: all 0.2s ease;
        }

        .btn-recuperar-box:hover {
          background-color: rgba(255, 255, 255, 0.12);
        }

        .btn-catalogo-directo {
          width: 100%;
          margin-top: 10px;
          padding: 11px 14px;
          border-radius: 8px;
          background: rgba(124, 58, 237, 0.16);
          border: 1px solid rgba(139, 92, 246, 0.5);
          color: #e9d5ff;
          font-size: 0.85rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .btn-catalogo-directo:hover {
          background: rgba(124, 58, 237, 0.28);
        }

        @media (max-width: 900px) {
          .login-card-xl {
            grid-template-columns: 1fr;
            min-height: auto;
          }
          .login-left-xl {
            border-right: none;
            border-bottom: 1px solid rgba(255, 255, 255, 0.06);
          }
          .action-pill-row {
            grid-template-columns: 1fr;
          }
        }
      `}</style>

      {bannerExito && (
        <div className="eg-top-banner" role="status" aria-live="polite">
          <span className="eg-top-dot" />
          <span>{bannerExito}</span>
        </div>
      )}

      <div className="glow-backdrop" aria-hidden="true">
        <div className="glow-light glow-light-a" />
        <div className="glow-light glow-light-b" />
        <div className="glow-light glow-light-c" />
      </div>

      <div className="login-card-xl">
        <div className="login-left-xl">
          <div>
            <div style={{ fontSize: "1.9rem", fontWeight: "900", letterSpacing: "1.5px", marginBottom: "10px" }}>
              <span style={{ color: "#fff" }}>ELITE</span>
              <span style={{ color: "#00ff66" }}>GAMES</span>
            </div>
            <p style={{ color: "#94a3b8", fontSize: "0.94rem", lineHeight: "1.6", margin: 0 }}>
              Tu tienda de videojuegos. Explora el catálogo libremente e inicia sesión cuando quieras comprar o gestionar tu cuenta.
            </p>
          </div>

          <div className="elite-circle-logo">
            {imagenLogoUrl ? (
              <img src={imagenLogoUrl} alt="Logo circular Elite Games" />
            ) : (
              <>
                <div style={{ fontSize: "1.35rem", fontWeight: "900", letterSpacing: "1px", lineHeight: 1.1 }}>
                  <span style={{ color: "#fff" }}>ELITE</span>
                  <br />
                  <span style={{ color: "#00ff66" }}>GAMES</span>
                </div>
                <span style={{ fontSize: "0.7rem", color: "#cbd5e1", marginTop: "6px", padding: "0 12px" }}>
                  Logo circular (listo para imagen)
                </span>
              </>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div style={{ fontSize: "0.86rem", color: "#94a3b8", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#a855f7" }} />
              Administrador — control total
            </div>
            <div style={{ fontSize: "0.86rem", color: "#94a3b8", display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ width: "8px", height: "8px", borderRadius: "50%", backgroundColor: "#00ff66" }} />
              Usuario — compra y pedidos
            </div>
          </div>
        </div>

        <div className="login-right-xl">
          <h2 style={{ color: "#fff", fontSize: "1.5rem", fontWeight: "700", marginBottom: "6px" }}>
            Bienvenido de nuevo
          </h2>
          <p style={{ color: "#94a3b8", fontSize: "0.86rem", marginBottom: "22px" }}>
            Ingresa tus credenciales para continuar
          </p>

          <form onSubmit={manejarSubmit} autoComplete="off" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div>
              <label style={{ display: "block", color: "#cbd5e1", fontSize: "0.82rem", marginBottom: "6px" }}>
                Correo electrónico
              </label>
              <input
                type="email"
                name="eg_login_user"
                autoComplete="off"
                required
                placeholder="Ej. palaciopertuz41@gmail.com"
                value={form.usuario}
                onChange={(e) => setForm({ ...form, usuario: e.target.value })}
                style={{
                  width: "100%",
                  padding: "11px 14px",
                  backgroundColor: "#1a2236",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "8px",
                  color: "#fff",
                  outline: "none",
                  boxSizing: "border-box",
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", color: "#cbd5e1", fontSize: "0.82rem", marginBottom: "6px" }}>
                Contraseña
              </label>
              <div className="pass-wrapper">
                <input
                  type={verPassword ? "text" : "password"}
                  name="eg_login_pass"
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  className="pass-toggle-btn"
                  onClick={() => setVerPassword((prev) => !prev)}
                  aria-label="Mostrar u ocultar contraseña"
                >
                  {verPassword ? "Ocultar" : "Ver"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              style={{
                width: "100%",
                padding: "12px",
                background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontWeight: "600",
                cursor: cargando ? "not-allowed" : "pointer",
                opacity: cargando ? 0.75 : 1,
                marginTop: "4px",
              }}
            >
              {cargando ? "Iniciando sesión..." : "Iniciar sesión"}
            </button>
          </form>

          <div className="action-pill-row">
            <Link to="/registro" className="btn-registro-box">
              Registrarse
            </Link>
            <Link to="/recuperar" className="btn-recuperar-box">
              Olvidaste tu contraseña
            </Link>
          </div>

          <button
            type="button"
            className="btn-catalogo-directo"
            onClick={irACatalogoDirecto}
          >
            Ver catálogo de juegos
          </button>

          <div style={{ marginTop: "20px", borderTop: "1px dashed rgba(255,255,255,0.1)", paddingTop: "16px" }}>
            <span style={{ fontSize: "0.78rem", color: "#94a3b8", display: "block", marginBottom: "8px" }}>
              Autocompletar correo registrado:
            </span>
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                onClick={() => autoCompletar("admin")}
                style={{
                  padding: "6px 12px",
                  backgroundColor: "#1a2236",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "6px",
                  color: "#fff",
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => autoCompletar("usuario")}
                style={{
                  padding: "6px 12px",
                  backgroundColor: "#1a2236",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: "6px",
                  color: "#fff",
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                Usuario
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}