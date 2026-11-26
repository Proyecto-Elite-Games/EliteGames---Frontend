import React, { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import Swal from "sweetalert2";
import "../../assets/css/elite-dark.css";

const API_BASE =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const API_REGISTRO_URL = `${API_BASE}/api/v1/auth/registro`;
const API_VERIFICAR_URL = `${API_BASE}/api/v1/auth/verificar`;

const DOMINIOS_PERMITIDOS = ["@gmail.com", "@outlook.com", "@hotmail.com"];

export default function Registrarse() {
  const navigate = useNavigate();

  // Paso 1: formulario de registro | Paso 2: verificación con código de 6 dígitos
  const [paso, setPaso] = useState(1);
  const [cargando, setCargando] = useState(false);

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    password: "",
  });

  const [codigo, setCodigo] = useState("");

  useEffect(() => {
    setPaso(1);
    setForm({
      first_name: "",
      last_name: "",
      email: "",
      phone: "",
      password: "",
    });
    setCodigo("");
    setCargando(false);
  }, []);

  const manejarRegistro = async (e) => {
    e.preventDefault();

    const nombreLimpio = form.first_name.trim();
    const apellidoLimpio = form.last_name.trim();
    const emailLimpio = form.email.trim().toLowerCase();
    const telefonoLimpio = form.phone.trim();
    const passwordLimpia = form.password;

    if (
      !nombreLimpio ||
      !apellidoLimpio ||
      !emailLimpio ||
      !telefonoLimpio ||
      !passwordLimpia.trim()
    ) {
      Swal.fire({
        icon: "warning",
        title: "Campos incompletos",
        text: "Por favor completa nombre, apellido, correo, teléfono y contraseña.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    const partesCorreo = emailLimpio.split("@");
    const tieneDominioValido =
      partesCorreo.length === 2 &&
      partesCorreo[0].length > 0 &&
      DOMINIOS_PERMITIDOS.some((dominio) => emailLimpio.endsWith(dominio));

    if (!tieneDominioValido) {
      Swal.fire({
        icon: "error",
        title: "Correo no permitido",
        text: "Solo se permiten correos válidos de @gmail.com, @outlook.com o @hotmail.com.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
        confirmButtonText: "Corregir correo",
      });
      return;
    }

    setCargando(true);

    try {
      const response = await fetch(API_REGISTRO_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          first_name: nombreLimpio,
          last_name: apellidoLimpio,
          email: emailLimpio,
          phone: telefonoLimpio,
          password: passwordLimpia,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        Swal.fire({
          icon: "error",
          title: "No se pudo iniciar el registro",
          text:
            typeof data?.detail === "string"
              ? data.detail
              : "Verifica tus datos o intenta con otro correo.",
          background: "#131826",
          color: "#ffffff",
          confirmButtonColor: "#7c3aed",
        });
        return;
      }

      await Swal.fire({
        icon: "info",
        title: "Código enviado",
        text: `Enviamos un código de verificación de 6 dígitos a ${emailLimpio}. Ingrésalo para activar tu cuenta.`,
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#00ff66",
        confirmButtonText:
          '<span style="color:#070a12;font-weight:800;">Ingresar código</span>',
      });

      setPaso(2);
    } catch {
      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text: `No se pudo conectar con ${API_BASE}. Verifica que el servidor FastAPI esté encendido.`,
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
    } finally {
      setCargando(false);
    }
  };

  const manejarVerificacion = async (e) => {
    e.preventDefault();

    const emailLimpio = form.email.trim().toLowerCase();
    const codigoLimpio = codigo.trim();

    if (codigoLimpio.length !== 6) {
      Swal.fire({
        icon: "warning",
        title: "Código incompleto",
        text: "Ingresa el código de 6 dígitos que recibiste en tu correo.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    setCargando(true);

    try {
      const response = await fetch(API_VERIFICAR_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: emailLimpio,
          code: codigoLimpio,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        Swal.fire({
          icon: "error",
          title: "Código inválido o vencido",
          text:
            typeof data?.detail === "string"
              ? data.detail
              : "El código no coincide o ya expiró. Intenta nuevamente.",
          background: "#131826",
          color: "#ffffff",
          confirmButtonColor: "#7c3aed",
        });
        return;
      }

      setForm({
        first_name: "",
        last_name: "",
        email: "",
        phone: "",
        password: "",
      });
      setCodigo("");

      await Swal.fire({
        icon: "success",
        title: "¡Cuenta verificada!",
        text: "Tu cuenta fue creada en Elite Games. Ya puedes iniciar sesión.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#00ff66",
        confirmButtonText:
          '<span style="color:#070a12;font-weight:800;">Ir a iniciar sesión</span>',
        timer: 1800,
        showConfirmButton: false,
      });

      navigate("/login");
    } catch {
      Swal.fire({
        icon: "error",
        title: "Error de conexión",
        text: `No se pudo conectar con ${API_BASE}.`,
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
    } finally {
      setCargando(false);
    }
  };

  const inputStyle = {
    width: "100%",
    padding: "10px 14px",
    backgroundColor: "#1a2236",
    border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px",
    color: "#fff",
    outline: "none",
    fontSize: "0.9rem",
    boxSizing: "border-box",
  };

  return (
    <div
      style={{
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        minHeight: "100vh",
        backgroundColor: "#0b0f19",
        fontFamily: "Inter, sans-serif",
        width: "100%",
        padding: "20px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          backgroundColor: "#131826",
          padding: "40px",
          borderRadius: "16px",
          border: "1px solid rgba(255,255,255,0.08)",
          boxShadow: "0 20px 40px rgba(0,0,0,0.6)",
        }}
      >
        <div
          style={{
            fontSize: "1.4rem",
            fontWeight: "900",
            letterSpacing: "1px",
            marginBottom: "8px",
            textAlign: "center",
          }}
        >
          <span style={{ color: "#fff" }}>ELITE</span>
          <span style={{ color: "#00ff66" }}>GAMES</span>
        </div>

        {paso === 1 ? (
          <>
            <h2
              style={{
                color: "#fff",
                fontSize: "1.2rem",
                fontWeight: "700",
                textAlign: "center",
                marginBottom: "4px",
              }}
            >
              Crea tu cuenta
            </h2>
            <p
              style={{
                color: "#94a3b8",
                fontSize: "0.82rem",
                textAlign: "center",
                marginBottom: "24px",
              }}
            >
              Usa un correo @gmail.com, @outlook.com o @hotmail.com
            </p>

            <form
              onSubmit={manejarRegistro}
              autoComplete="off"
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "10px",
                }}
              >
                <div>
                  <label
                    style={{
                      display: "block",
                      color: "#cbd5e1",
                      fontSize: "0.78rem",
                      marginBottom: "6px",
                    }}
                  >
                    Nombre
                  </label>
                  <input
                    type="text"
                    name="eg_reg_first_name"
                    autoComplete="off"
                    required
                    placeholder="Ej. Santiago"
                    value={form.first_name}
                    onChange={(e) =>
                      setForm({ ...form, first_name: e.target.value })
                    }
                    style={inputStyle}
                  />
                </div>
                <div>
                  <label
                    style={{
                      display: "block",
                      color: "#cbd5e1",
                      fontSize: "0.78rem",
                      marginBottom: "6px",
                    }}
                  >
                    Apellido
                  </label>
                  <input
                    type="text"
                    name="eg_reg_last_name"
                    autoComplete="off"
                    required
                    placeholder="Ej. Palacio"
                    value={form.last_name}
                    onChange={(e) =>
                      setForm({ ...form, last_name: e.target.value })
                    }
                    style={inputStyle}
                  />
                </div>
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    color: "#cbd5e1",
                    fontSize: "0.78rem",
                    marginBottom: "6px",
                  }}
                >
                  Correo electrónico
                </label>
                <input
                  type="email"
                  name="eg_reg_email"
                  autoComplete="off"
                  required
                  placeholder="nombre@gmail.com o @outlook.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    color: "#cbd5e1",
                    fontSize: "0.78rem",
                    marginBottom: "6px",
                  }}
                >
                  Teléfono
                </label>
                <input
                  type="tel"
                  name="eg_reg_phone"
                  autoComplete="off"
                  required
                  placeholder="Ej. 3001234567"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  style={inputStyle}
                />
              </div>

              <div>
                <label
                  style={{
                    display: "block",
                    color: "#cbd5e1",
                    fontSize: "0.78rem",
                    marginBottom: "6px",
                  }}
                >
                  Contraseña
                </label>
                <input
                  type="password"
                  name="eg_reg_pass"
                  autoComplete="new-password"
                  required
                  placeholder="••••••••"
                  value={form.password}
                  onChange={(e) =>
                    setForm({ ...form, password: e.target.value })
                  }
                  style={inputStyle}
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                style={{
                  width: "100%",
                  padding: "12px",
                  background:
                    "linear-gradient(135deg, #00ff66 0%, #00cc52 100%)",
                  color: "#0b0f19",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "700",
                  cursor: cargando ? "not-allowed" : "pointer",
                  opacity: cargando ? 0.75 : 1,
                  marginTop: "6px",
                  fontSize: "0.9rem",
                }}
              >
                {cargando ? "Enviando código..." : "Continuar"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2
              style={{
                color: "#fff",
                fontSize: "1.2rem",
                fontWeight: "700",
                textAlign: "center",
                marginBottom: "6px",
              }}
            >
              Verifica tu correo
            </h2>
            <p
              style={{
                color: "#94a3b8",
                fontSize: "0.82rem",
                textAlign: "center",
                marginBottom: "22px",
              }}
            >
              Ingresa el código de 6 dígitos enviado a{" "}
              <strong style={{ color: "#00ff66" }}>{form.email}</strong>
            </p>

            <form
              onSubmit={manejarVerificacion}
              autoComplete="off"
              style={{ display: "flex", flexDirection: "column", gap: "14px" }}
            >
              <div>
                <label
                  style={{
                    display: "block",
                    color: "#cbd5e1",
                    fontSize: "0.78rem",
                    marginBottom: "6px",
                  }}
                >
                  Código de verificación (6 dígitos)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  placeholder="123456"
                  value={codigo}
                  onChange={(e) =>
                    setCodigo(e.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  style={{
                    ...inputStyle,
                    textAlign: "center",
                    letterSpacing: "6px",
                    fontSize: "1.2rem",
                    fontWeight: "700",
                  }}
                />
              </div>

              <button
                type="submit"
                disabled={cargando}
                style={{
                  width: "100%",
                  padding: "12px",
                  background:
                    "linear-gradient(135deg, #00ff66 0%, #00cc52 100%)",
                  color: "#0b0f19",
                  border: "none",
                  borderRadius: "8px",
                  fontWeight: "700",
                  cursor: cargando ? "not-allowed" : "pointer",
                  opacity: cargando ? 0.75 : 1,
                  marginTop: "6px",
                  fontSize: "0.9rem",
                }}
              >
                {cargando ? "Verificando..." : "Verificar y crear cuenta"}
              </button>

              <button
                type="button"
                disabled={cargando}
                onClick={() => {
                  setPaso(1);
                  setCodigo("");
                }}
                style={{
                  width: "100%",
                  padding: "10px",
                  backgroundColor: "transparent",
                  color: "#94a3b8",
                  border: "1px solid rgba(255,255,255,0.12)",
                  borderRadius: "8px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "0.82rem",
                }}
              >
                Volver y corregir datos
              </button>
            </form>
          </>
        )}

        <div
          style={{
            marginTop: "20px",
            textAlign: "center",
            fontSize: "0.82rem",
            color: "#94a3b8",
          }}
        >
          ¿Ya tienes una cuenta?{" "}
          <Link
            to="/login"
            style={{
              color: "#00ff66",
              textDecoration: "none",
              fontWeight: "600",
            }}
          >
            Inicia sesión
          </Link>
        </div>
      </div>
    </div>
  );
}