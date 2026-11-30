import React, { useState } from "react";
import { useNotifications } from "../../context/NotificationsContext";

export default function UsuarioPQRS() {
  const { pqrsList, crearPqrs } = useNotifications();

  const [tipo, setTipo] = useState("Petición");
  const [asunto, setAsunto] = useState("");
  const [mensaje, setMensaje] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });

    if (!asunto.trim() || !mensaje.trim()) {
      setFeedback({
        type: "error",
        text: "Completa el asunto y el mensaje de tu PQRS antes de enviar.",
      });
      return;
    }

    setEnviando(true);
    try {
      await crearPqrs({ tipo, asunto, mensaje });
      setAsunto("");
      setMensaje("");
      setFeedback({
        type: "success",
        text: "Tu PQRS fue enviada al administrador. Cuando responda, recibirás un aviso en el ícono de notificaciones.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err?.message || "No se pudo enviar tu PQRS.",
      });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="pqrs-user-container">
      <div className="pqrs-user-card">
        <h2 className="pqrs-card-title">Enviar solicitud PQRS</h2>
        <p className="pqrs-card-subtitle">
          Envía tu petición, queja, reclamo o sugerencia al equipo administrativo.
        </p>

        {feedback.text && (
          <div
            className={`admin-alert ${
              feedback.type === "error"
                ? "admin-alert--error"
                : "admin-alert--success"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={manejarEnvio} className="pqrs-form">
          <div className="admin-field-group">
            <label className="admin-field-label">Tipo de solicitud</label>
            <select
              value={tipo}
              onChange={(e) => setTipo(e.target.value)}
              className="admin-input"
            >
              <option value="Petición">Petición</option>
              <option value="Queja">Queja</option>
              <option value="Reclamo">Reclamo</option>
              <option value="Sugerencia">Sugerencia</option>
            </select>
          </div>

          <div className="admin-field-group">
            <label className="admin-field-label">Asunto</label>
            <input
              type="text"
              placeholder="Ej. Consulta sobre clave digital"
              value={asunto}
              onChange={(e) => setAsunto(e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="admin-field-group">
            <label className="admin-field-label">Mensaje</label>
            <textarea
              rows={4}
              placeholder="Describe tu solicitud..."
              value={mensaje}
              onChange={(e) => setMensaje(e.target.value)}
              className="admin-input pqrs-textarea"
            />
          </div>

          <button
            type="submit"
            disabled={enviando}
            className="admin-btn-primary pqrs-submit-btn"
          >
            {enviando ? "Enviando..." : "Enviar PQRS"}
          </button>
        </form>
      </div>

      {pqrsList.length > 0 && (
        <div className="pqrs-user-history">
          <h3 className="pqrs-section-heading">Estado de tus solicitudes PQRS</h3>
          <div className="pqrs-list-stack">
            {pqrsList.map((item) => {
              const respondido = Boolean(item.respuesta_admin);
              return (
                <div key={item.id} className="pqrs-item-card">
                  <div className="pqrs-item-header">
                    <div>
                      <span className="pqrs-item-type">{item.tipo}</span>
                      <strong className="pqrs-item-subject">
                        {item.asunto}
                      </strong>
                    </div>
                    <span
                      className={`pqrs-status-pill ${
                        respondido ? "is-answered" : "is-pending"
                      }`}
                    >
                      {respondido ? "Respondido" : "Pendiente"}
                    </span>
                  </div>

                  <p className="pqrs-item-message">{item.mensaje}</p>

                  {respondido && (
                    <div className="pqrs-admin-reply-box">
                      <div className="pqrs-admin-reply-label">
                        Respuesta del administrador ({item.respondido_por || "Administrador"}):
                      </div>
                      <p className="pqrs-admin-reply-text">
                        {item.respuesta_admin}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}