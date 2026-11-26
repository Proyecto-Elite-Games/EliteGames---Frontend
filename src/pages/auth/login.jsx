import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";
import "../../assets/css/elite-dark.css";
import "../../assets/css/pages/auth.css";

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
            <div className="login-brand-heading">
              <span className="auth-brand-white">ELITE</span>
              <span className="auth-brand-accent">GAMES</span>
            </div>
            <p className="login-brand-copy">
              Tu tienda de videojuegos. Explora el catálogo libremente e inicia sesión cuando quieras comprar o gestionar tu cuenta.
            </p>
          </div>

          <div className="elite-circle-logo">
            {imagenLogoUrl ? (
              <img src={imagenLogoUrl} alt="Logo circular Elite Games" />
            ) : (
              <>
                <div className="elite-circle-logo-title">
                  <span className="auth-brand-white">ELITE</span>
                  <br />
                  <span className="auth-brand-accent">GAMES</span>
                </div>
                <span className="elite-circle-logo-caption">
                  Logo circular (listo para imagen)
                </span>
              </>
            )}
          </div>

          <div className="login-roles-list">
            <div className="login-role-item">
              <span className="login-role-dot login-role-dot--admin" />
              Administrador — control total
            </div>
            <div className="login-role-item">
              <span className="login-role-dot login-role-dot--user" />
              Usuario — compra y pedidos
            </div>
          </div>
        </div>

        <div className="login-right-xl">
          <h2 className="login-form-title">Bienvenido de nuevo</h2>
          <p className="login-form-subtitle">
            Ingresa tus credenciales para continuar
          </p>

          <form onSubmit={manejarSubmit} autoComplete="off" className="login-form">
            <div>
              <label className="auth-field-label">Correo electrónico</label>
              <input
                type="email"
                name="eg_login_user"
                autoComplete="off"
                required
                placeholder="Ej. palaciopertuz41@gmail.com"
                value={form.usuario}
                onChange={(e) => setForm({ ...form, usuario: e.target.value })}
                className="auth-input login-email-input"
              />
            </div>

            <div>
              <label className="auth-field-label">Contraseña</label>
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
              className={`login-submit-btn${cargando ? " is-loading" : ""}`}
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

          <div className="login-autofill-box">
            <span className="login-autofill-label">
              Autocompletar correo registrado:
            </span>
            <div className="login-autofill-actions">
              <button
                type="button"
                onClick={() => autoCompletar("admin")}
                className="login-autofill-btn"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => autoCompletar("usuario")}
                className="login-autofill-btn"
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
