import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "../../assets/css/elite-dark.css";

const RAW_API_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, "");
const API_V1_URL = CLEAN_BASE.endsWith("/api/v1")
  ? CLEAN_BASE
  : `${CLEAN_BASE}/api/v1`;

const DOMINIOS_PERMITIDOS = ["@gmail.com", "@outlook.com", "@hotmail.com"];

function esCorreoPermitido(email) {
  const lower = String(email || "").trim().toLowerCase();
  return DOMINIOS_PERMITIDOS.some((dominio) => lower.endsWith(dominio));
}

export default function OlvidoContra() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verPasswords, setVerPasswords] = useState(false);

  const [enviandoCodigo, setEnviandoCodigo] = useState(false);
  const [actualizando, setActualizando] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [actualizadoOk, setActualizadoOk] = useState(false);

  const handleEnviarCodigo = async () => {
    setErrorMsg("");
    setInfoMsg("");
    setActualizadoOk(false);

    const correoLimpio = email.trim().toLowerCase();
    if (!correoLimpio) {
      setErrorMsg(
        "Primero escribe el correo electrónico al que quieres que llegue el código."
      );
      return;
    }

    if (!esCorreoPermitido(correoLimpio)) {
      setErrorMsg(
        "Usa un correo válido (@gmail.com, @outlook.com o @hotmail.com)."
      );
      return;
    }

    setEnviandoCodigo(true);
    try {
      const resp = await fetch(`${API_V1_URL}/auth/recuperar`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: correoLimpio }),
      });
      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        setErrorMsg(
          data.detail ||
            data.message ||
            "No se pudo enviar el código de 6 dígitos."
        );
        return;
      }

      setEmail(correoLimpio);
      setInfoMsg(
        data.message ||
          `Se envió el código de 6 dígitos a ${correoLimpio}. Revisa tu correo, spam o la consola del backend.`
      );
    } catch {
      setErrorMsg(
        `No se pudo conectar con ${API_V1_URL}. Verifica que el backend esté encendido.`
      );
    } finally {
      setEnviandoCodigo(false);
    }
  };

  const handleActualizarContrasena = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setActualizadoOk(false);

    const correoLimpio = email.trim().toLowerCase();
    const codigoLimpio = code.trim();

    if (!correoLimpio || !esCorreoPermitido(correoLimpio)) {
      setErrorMsg("Ingresa un correo electrónico válido registrado.");
      return;
    }

    if (!/^\d{6}$/.test(codigoLimpio)) {
      setErrorMsg("Ingresa el código de 6 dígitos que llegó a tu correo.");
      return;
    }

    if (password.length < 8) {
      setErrorMsg("La nueva contraseña debe tener al menos 8 caracteres.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMsg(
        "Las contraseñas no coinciden. Escribe la nueva contraseña igual las dos veces."
      );
      return;
    }

    setActualizando(true);
    try {
      const resp = await fetch(`${API_V1_URL}/auth/restablecer`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: correoLimpio,
          code: codigoLimpio,
          new_password: password,
        }),
      });
      const data = await resp.json().catch(() => ({}));

      if (!resp.ok) {
        setErrorMsg(
          data.detail ||
            data.message ||
            "No se pudo actualizar la contraseña. Verifica el código de 6 dígitos."
        );
        return;
      }

      setActualizadoOk(true);
      setInfoMsg(
        data.message ||
          `Contraseña actualizada correctamente para ${correoLimpio}. Ya puedes iniciar sesión.`
      );
      setCode("");
      setPassword("");
      setConfirmPassword("");

      setTimeout(() => {
        navigate("/login");
      }, 1600);
    } catch {
      setErrorMsg(`No se pudo conectar con ${API_V1_URL}.`);
    } finally {
      setActualizando(false);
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

  const labelStyle = {
    display: "block",
    color: "#cbd5e1",
    fontSize: "0.78rem",
    marginBottom: "6px",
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
        padding: "16px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: "480px",
          backgroundColor: "#131826",
          padding: "32px 36px",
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
            marginBottom: "6px",
            textAlign: "center",
          }}
        >
          <span style={{ color: "#fff" }}>ELITE</span>
          <span style={{ color: "#00ff66" }}>GAMES</span>
        </div>

        <h2
          style={{
            color: "#fff",
            fontSize: "1.2rem",
            fontWeight: "700",
            textAlign: "center",
            marginBottom: "4px",
          }}
        >
          Recuperar contraseña
        </h2>

        <p
          style={{
            color: "#94a3b8",
            fontSize: "0.82rem",
            textAlign: "center",
            marginBottom: "20px",
          }}
        >
          Solicita el código a tu correo y luego escribe el código y tu nueva
          contraseña dos veces
        </p>

        {errorMsg && (
          <div
            style={{
              color: "#fca5a5",
              backgroundColor: "rgba(239, 68, 68, 0.14)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              borderRadius: "8px",
              padding: "10px 12px",
              fontSize: "0.82rem",
              marginBottom: "14px",
              textAlign: "center",
            }}
          >
            {errorMsg}
          </div>
        )}

        {infoMsg && (
          <div
            style={{
              color: "#00ff66",
              backgroundColor: "rgba(0, 255, 102, 0.08)",
              border: "1px solid rgba(0, 255, 102, 0.25)",
              borderRadius: "8px",
              padding: "10px 12px",
              fontSize: "0.82rem",
              marginBottom: "14px",
              textAlign: "center",
            }}
          >
            {infoMsg}
          </div>
        )}

        <form
          onSubmit={handleActualizarContrasena}
          style={{ display: "flex", flexDirection: "column", gap: "14px" }}
        >
          <div>
            <label style={labelStyle}>Correo electrónico registrado</label>
            <input
              type="email"
              required
              placeholder="correo@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
            <button
              type="button"
              onClick={handleEnviarCodigo}
              disabled={enviandoCodigo || actualizando}
              style={{
                width: "100%",
                padding: "10px",
                background: "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
                color: "#fff",
                border: "none",
                borderRadius: "8px",
                fontWeight: "600",
                cursor:
                  enviandoCodigo || actualizando ? "not-allowed" : "pointer",
                opacity: enviandoCodigo || actualizando ? 0.75 : 1,
                marginTop: "8px",
                fontSize: "0.85rem",
              }}
            >
              {enviandoCodigo
                ? "Enviando código..."
                : "Enviar código de 6 dígitos"}
            </button>
          </div>

          <div>
            <label style={labelStyle}>Código de 6 dígitos</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              style={{
                ...inputStyle,
                letterSpacing: "4px",
                fontWeight: "700",
              }}
            />
          </div>

          <div>
            <label style={labelStyle}>Nueva contraseña</label>
            <input
              type={verPasswords ? "text" : "password"}
              required
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Confirmar nueva contraseña</label>
            <input
              type={verPasswords ? "text" : "password"}
              required
              placeholder="Escribe de nuevo la contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button
              type="button"
              onClick={() => setVerPasswords((prev) => !prev)}
              style={{
                background: "none",
                border: "none",
                color: "#94a3b8",
                fontSize: "0.76rem",
                cursor: "pointer",
                padding: 0,
              }}
            >
              {verPasswords ? "Ocultar contraseñas" : "Mostrar contraseñas"}
            </button>
          </div>

          <button
            type="submit"
            disabled={actualizando || enviandoCodigo}
            style={{
              width: "100%",
              padding: "12px",
              background: actualizadoOk
                ? "rgba(0, 255, 102, 0.2)"
                : "linear-gradient(135deg, #7c3aed 0%, #6d28d9 100%)",
              color: actualizadoOk ? "#00ff66" : "#fff",
              border: actualizadoOk ? "1px solid #00ff66" : "none",
              borderRadius: "8px",
              fontWeight: "700",
              cursor: actualizando || enviandoCodigo ? "not-allowed" : "pointer",
              opacity: actualizando || enviandoCodigo ? 0.75 : 1,
              marginTop: "4px",
              fontSize: "0.9rem",
            }}
          >
            {actualizando
              ? "Actualizando contraseña..."
              : "Actualizar contraseña"}
          </button>
        </form>

        <div
          style={{
            marginTop: "18px",
            textAlign: "center",
            fontSize: "0.82rem",
            color: "#94a3b8",
          }}
        >
          <Link
            to="/login"
            style={{
              color: "#00ff66",
              textDecoration: "none",
              fontWeight: "600",
            }}
          >
            Volver al inicio de sesión
          </Link>
        </div>
      </div>
    </div>
  );
}