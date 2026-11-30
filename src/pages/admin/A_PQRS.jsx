import React, { useEffect, useMemo, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useNotifications } from "../../context/NotificationsContext";
import {
  EVENTO_SELECCIONAR_PQRS_ADMIN,
  STORAGE_PQRS_PENDIENTE_ADMIN,
} from "../../components/NotificationBell";

const LIMITE_RESPUESTA = 500;

function formatearFechaLlegada(valor) {
  if (!valor) return "Sin fecha";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return String(valor);
  return d.toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function ajustarAltura(el) {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

function leerPqrsPendienteInicial(propId) {
  if (propId != null) return propId;
  if (typeof window === "undefined") return null;
  try {
    const guardado = sessionStorage.getItem(STORAGE_PQRS_PENDIENTE_ADMIN);
    return guardado || null;
  } catch {
    return null;
  }
}

export default function A_PQRS({
  pqrsSeleccionadaId = null,
  onClearPqrsSeleccionada = null,
}) {
  const { pqrsList, responderPqrs, sincronizarTodo } = useNotifications();
  const [filtro, setFiltro] = useState("pendientes");
  const [respuestasPorId, setRespuestasPorId] = useState({});
  const [editandoId, setEditandoId] = useState(null);
  const [enviandoId, setEnviandoId] = useState(null);
  const [pqrsActivaId, setPqrsActivaId] = useState(() =>
    leerPqrsPendienteInicial(pqrsSeleccionadaId)
  );
  const [flashKey, setFlashKey] = useState(0);

  const refsTextarea = useRef({});
  const refsTarjeta = useRef({});

  useEffect(() => {
    if (typeof sincronizarTodo === "function") {
      sincronizarTodo({ mostrarCargando: false });
    }
  }, [sincronizarTodo]);

  useEffect(() => {
    if (pqrsSeleccionadaId != null) {
      setPqrsActivaId(pqrsSeleccionadaId);
      setFlashKey((k) => k + 1);
    }
  }, [pqrsSeleccionadaId]);

  useEffect(() => {
    const manejarSeleccionDesdeCampanita = (event) => {
      const idObjetivo =
        event?.detail?.pqrsId ?? event?.detail?.item?.pqrsId ?? null;
      if (idObjetivo == null) return;

      setPqrsActivaId(idObjetivo);
      setFlashKey((k) => k + 1);

      const encontrada = pqrsList.find((p) => String(p.id) === String(idObjetivo));
      if (encontrada) {
        setFiltro(encontrada.respuesta_admin ? "respondidos" : "pendientes");
      } else {
        setFiltro("pendientes");
      }
    };

    window.addEventListener(
      EVENTO_SELECCIONAR_PQRS_ADMIN,
      manejarSeleccionDesdeCampanita
    );
    return () => {
      window.removeEventListener(
        EVENTO_SELECCIONAR_PQRS_ADMIN,
        manejarSeleccionDesdeCampanita
      );
    };
  }, [pqrsList]);

  const pendientes = useMemo(
    () => pqrsList.filter((item) => !item.respuesta_admin),
    [pqrsList]
  );

  const respondidos = useMemo(
    () => pqrsList.filter((item) => Boolean(item.respuesta_admin)),
    [pqrsList]
  );

  const listaVisible = filtro === "pendientes" ? pendientes : respondidos;

  useEffect(() => {
    if (pqrsActivaId == null) return;

    const match = listaVisible.find(
      (p) => String(p.id) === String(pqrsActivaId)
    );
    if (!match) {
      const enOtraLista = pqrsList.find(
        (p) => String(p.id) === String(pqrsActivaId)
      );
      if (enOtraLista) {
        const filtroDestino = enOtraLista.respuesta_admin ? "respondidos" : "pendientes";
        if (filtro !== filtroDestino) {
          setFiltro(filtroDestino);
        }
      }
      return;
    }

    try {
      sessionStorage.removeItem(STORAGE_PQRS_PENDIENTE_ADMIN);
    } catch {
      // Ignorar errores de almacenamiento
    }

    const tarjetaEl = refsTarjeta.current[match.id];
    if (tarjetaEl) {
      tarjetaEl.scrollIntoView({ behavior: "smooth", block: "center" });
    }

    const timer = setTimeout(() => {
      const textareaEl = refsTextarea.current[match.id];
      if (textareaEl) {
        ajustarAltura(textareaEl);
        textareaEl.focus();
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [pqrsActivaId, listaVisible, pqrsList]);

  useEffect(() => {
    Object.values(refsTextarea.current).forEach((el) => {
      if (el) ajustarAltura(el);
    });
  }, [listaVisible, respuestasPorId, editandoId]);

  const manejarCambioTexto = (id, valor) => {
    const limitado = String(valor || "").slice(0, LIMITE_RESPUESTA);
    setRespuestasPorId((prev) => ({
      ...prev,
      [id]: limitado,
    }));
  };

  const manejarResponder = async (item, esEdicion = false) => {
    const texto = String(respuestasPorId[item.id] ?? "")
      .trim()
      .slice(0, LIMITE_RESPUESTA);
    if (!texto) {
      Swal.fire({
        icon: "warning",
        title: "Respuesta vacía",
        text: "Escribe una respuesta antes de enviar.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#7c3aed",
      });
      return;
    }

    if (enviandoId) return;
    setEnviandoId(item.id);
    try {
      await responderPqrs(item.id, texto);
      setRespuestasPorId((prev) => {
        const copia = { ...prev };
        delete copia[item.id];
        return copia;
      });
      setEditandoId(null);
      if (String(pqrsActivaId) === String(item.id)) {
        setPqrsActivaId(null);
        if (typeof onClearPqrsSeleccionada === "function") {
          onClearPqrsSeleccionada();
        }
      }
      Swal.fire({
        icon: "success",
        title: esEdicion ? "Respuesta actualizada" : "Respuesta enviada",
        text: esEdicion
          ? "La respuesta se actualizó y se notificó al usuario."
          : "La respuesta se envió al usuario y la PQRS pasó a Respondidos.",
        background: "#131826",
        color: "#ffffff",
        confirmButtonColor: "#00ff66",
      });
    } finally {
      setEnviandoId(null);
    }
  };

  return (
    <div className="pqrs-admin-container" style={{ minWidth: 0, overflowX: "hidden" }}>
      <div
        className="pqrs-admin-toolbar"
        style={{
          display: "flex",
          gap: "12px",
          marginBottom: "22px",
          flexWrap: "wrap",
        }}
      >
        <button
          type="button"
          onClick={() => setFiltro("pendientes")}
          className="btn-hover"
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            border:
              filtro === "pendientes"
                ? "1px solid #a855f7"
                : "1px solid rgba(255,255,255,0.12)",
            backgroundColor:
              filtro === "pendientes"
                ? "rgba(168, 85, 247, 0.22)"
                : "rgba(15, 23, 42, 0.75)",
            color: "#ffffff",
            fontWeight: "800",
            fontSize: "0.88rem",
            cursor: "pointer",
          }}
        >
          Por responder ({pendientes.length})
        </button>

        <button
          type="button"
          onClick={() => setFiltro("respondidos")}
          className="btn-hover"
          style={{
            padding: "10px 18px",
            borderRadius: "10px",
            border:
              filtro === "respondidos"
                ? "1px solid #00ff66"
                : "1px solid rgba(255,255,255,0.12)",
            backgroundColor:
              filtro === "respondidos"
                ? "rgba(0, 255, 102, 0.14)"
                : "rgba(15, 23, 42, 0.75)",
            color: filtro === "respondidos" ? "#00ff66" : "#cbd5e1",
            fontWeight: "800",
            fontSize: "0.88rem",
            cursor: "pointer",
          }}
        >
          Respondidos ({respondidos.length})
        </button>
      </div>

      {listaVisible.length === 0 ? (
        <div
          style={{
            backgroundColor: "rgba(15, 23, 42, 0.72)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "14px",
            padding: "36px",
            textAlign: "center",
            color: "#94a3b8",
          }}
        >
          {filtro === "pendientes"
            ? "No hay PQRS pendientes por responder."
            : "Aún no hay PQRS respondidas."}
        </div>
      ) : (
        <div
          className="pqrs-list-stack"
          style={{ display: "flex", flexDirection: "column", gap: "18px", minWidth: 0 }}
        >
          {listaVisible.map((item) => {
            const yaRespondida = Boolean(item.respuesta_admin);
            const estaEditando = editandoId === item.id;
            const estaSeleccionada =
              pqrsActivaId != null && String(pqrsActivaId) === String(item.id);
            const valorActual =
              respuestasPorId[item.id] !== undefined
                ? respuestasPorId[item.id]
                : estaEditando
                ? item.respuesta_admin || ""
                : "";

            return (
              <div
                key={estaSeleccionada ? `${item.id}-${flashKey}` : item.id}
                ref={(el) => {
                  if (el) refsTarjeta.current[item.id] = el;
                }}
                className={`pqrs-item-card ${estaSeleccionada ? "is-highlighted" : ""}`}
                onClick={() => {
                  if (estaSeleccionada) {
                    setPqrsActivaId(null);
                    if (typeof onClearPqrsSeleccionada === "function") {
                      onClearPqrsSeleccionada();
                    }
                  }
                }}
                style={{
                  backgroundColor: estaSeleccionada
                    ? "rgba(30, 27, 75, 0.92)"
                    : "rgba(15, 23, 42, 0.76)",
                  border: estaSeleccionada
                    ? "2px solid #22d3ee"
                    : yaRespondida
                    ? "1px solid rgba(0, 255, 102, 0.24)"
                    : "1px solid rgba(255, 255, 255, 0.09)",
                  borderRadius: "16px",
                  padding: "22px 24px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "12px",
                  minWidth: 0,
                  overflowWrap: "anywhere",
                  wordBreak: "break-word",
                }}
              >
                <div
                  className="pqrs-item-header"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: "12px",
                    flexWrap: "wrap",
                    minWidth: 0,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      flexWrap: "wrap",
                      minWidth: 0,
                    }}
                  >
                    <span
                      className="pqrs-item-type"
                      style={{
                        backgroundColor: "rgba(124, 58, 237, 0.28)",
                        color: "#e9d5ff",
                        border: "1px solid rgba(168, 85, 247, 0.45)",
                        padding: "4px 10px",
                        borderRadius: "7px",
                        fontSize: "0.78rem",
                        fontWeight: "800",
                      }}
                    >
                      {item.tipo || "Petición"}
                    </span>
                    <strong
                      className="pqrs-item-subject"
                      style={{
                        fontSize: "1.02rem",
                        color: "#fff",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {item.asunto}
                    </strong>
                    <span
                      className="pqrs-item-user"
                      style={{ fontSize: "0.86rem", color: "#94a3b8" }}
                    >
                      · Usuario: {item.usuario_nombre || "Usuario"}
                    </span>
                  </div>

                  <span
                    className={`pqrs-status-pill ${
                      yaRespondida ? "is-answered" : "is-pending"
                    }`}
                    style={{
                      backgroundColor: yaRespondida
                        ? "rgba(0, 255, 102, 0.14)"
                        : "rgba(234, 179, 8, 0.16)",
                      color: yaRespondida ? "#00ff66" : "#facc15",
                      border: yaRespondida
                        ? "1px solid rgba(0, 255, 102, 0.35)"
                        : "1px solid rgba(234, 179, 8, 0.35)",
                      padding: "4px 12px",
                      borderRadius: "999px",
                      fontSize: "0.78rem",
                      fontWeight: "800",
                      flexShrink: 0,
                    }}
                  >
                    {yaRespondida ? "Respondido" : "Por responder"}
                  </span>
                </div>

                <div style={{ fontSize: "0.84rem", color: "#cbd5e1" }}>
                  <strong style={{ color: "#fff" }}>Llegada:</strong>{" "}
                  {formatearFechaLlegada(item.fecha)}
                </div>

                <div
                  className={`pqrs-item-message ${
                    estaSeleccionada ? "pqrs-message-highlight" : ""
                  }`}
                  style={{
                    color: estaSeleccionada
                      ? "#ffffff"
                      : item.mensaje
                      ? "#e2e8f0"
                      : "#94a3b8",
                    fontStyle: item.mensaje ? "normal" : "italic",
                    fontSize: "0.94rem",
                    lineHeight: 1.55,
                    whiteSpace: "pre-wrap",
                    overflowWrap: "anywhere",
                    wordBreak: "break-word",
                  }}
                >
                  {item.mensaje || "(Sin detalle de mensaje en el registro)"}
                </div>

                {yaRespondida && !estaEditando && (
                  <div
                    className="pqrs-admin-reply-box"
                    style={{
                      backgroundColor: "rgba(2, 6, 23, 0.65)",
                      border: "1px solid rgba(0, 255, 102, 0.22)",
                      borderRadius: "10px",
                      padding: "12px 14px",
                      minWidth: 0,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "10px",
                        flexWrap: "wrap",
                        marginBottom: "6px",
                      }}
                    >
                      <span
                        className="pqrs-admin-reply-label"
                        style={{
                          fontSize: "0.78rem",
                          fontWeight: "800",
                          color: "#00ff66",
                        }}
                      >
                        Respuesta enviada ({item.respondido_por || "Administrador"})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditandoId(item.id);
                          setRespuestasPorId((prev) => ({
                            ...prev,
                            [item.id]: String(item.respuesta_admin || "").slice(
                              0,
                              LIMITE_RESPUESTA
                            ),
                          }));
                        }}
                        style={{
                          padding: "5px 12px",
                          borderRadius: "7px",
                          border: "1px solid rgba(168, 85, 247, 0.45)",
                          backgroundColor: "rgba(124, 58, 237, 0.22)",
                          color: "#e9d5ff",
                          fontSize: "0.76rem",
                          fontWeight: "700",
                          cursor: "pointer",
                        }}
                      >
                        Editar respuesta
                      </button>
                    </div>
                    <div
                      className="pqrs-admin-reply-text"
                      style={{
                        fontSize: "0.9rem",
                        color: "#f8fafc",
                        whiteSpace: "pre-wrap",
                        overflowWrap: "anywhere",
                        wordBreak: "break-word",
                      }}
                    >
                      {item.respuesta_admin}
                    </div>
                  </div>
                )}

                {(!yaRespondida || estaEditando) && (
                  <div
                    className="pqrs-reply-form"
                    style={{
                      display: "flex",
                      gap: "12px",
                      alignItems: "flex-start",
                      marginTop: "4px",
                      flexWrap: "wrap",
                      minWidth: 0,
                    }}
                  >
                    <div style={{ flex: "1 1 280px", minWidth: 0 }}>
                      <textarea
                        ref={(el) => {
                          if (el) {
                            refsTextarea.current[item.id] = el;
                            ajustarAltura(el);
                          }
                        }}
                        rows={1}
                        maxLength={LIMITE_RESPUESTA}
                        placeholder="Escribe tu respuesta para el usuario..."
                        value={valorActual}
                        onChange={(e) => {
                          manejarCambioTexto(item.id, e.target.value);
                          ajustarAltura(e.target);
                        }}
                        style={{
                          width: "100%",
                          minHeight: "44px",
                          padding: "11px 14px",
                          backgroundColor: "#090d16",
                          border: "1px solid rgba(255,255,255,0.14)",
                          borderRadius: "10px",
                          color: "#fff",
                          fontSize: "0.9rem",
                          lineHeight: 1.45,
                          resize: "none",
                          overflow: "hidden",
                          overflowWrap: "anywhere",
                          wordBreak: "break-word",
                          boxSizing: "border-box",
                        }}
                      />
                      <div
                        style={{
                          fontSize: "0.75rem",
                          color:
                            valorActual.length >= LIMITE_RESPUESTA
                              ? "#fbbf24"
                              : "#94a3b8",
                          textAlign: "right",
                          marginTop: "4px",
                          fontWeight: "700",
                        }}
                      >
                        {valorActual.length} / {LIMITE_RESPUESTA}
                      </div>
                    </div>

                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        flexShrink: 0,
                        paddingTop: "2px",
                      }}
                    >
                      <button
                        type="button"
                        disabled={enviandoId === item.id}
                        onClick={() => manejarResponder(item, estaEditando)}
                        className="btn-hover pqrs-reply-btn"
                        style={{
                          padding: "11px 22px",
                          backgroundColor: "#7c3aed",
                          color: "#fff",
                          border: "none",
                          borderRadius: "10px",
                          fontWeight: "800",
                          fontSize: "0.88rem",
                          cursor: enviandoId === item.id ? "not-allowed" : "pointer",
                        }}
                      >
                        {enviandoId === item.id
                          ? "Enviando..."
                          : estaEditando
                          ? "Guardar cambios"
                          : "Responder"}
                      </button>

                      {estaEditando && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditandoId(null);
                            setRespuestasPorId((prev) => {
                              const copia = { ...prev };
                              delete copia[item.id];
                              return copia;
                            });
                          }}
                          style={{
                            padding: "11px 16px",
                            backgroundColor: "#1e293b",
                            color: "#cbd5e1",
                            border: "1px solid rgba(255,255,255,0.14)",
                            borderRadius: "10px",
                            fontWeight: "700",
                            fontSize: "0.86rem",
                            cursor: "pointer",
                          }}
                        >
                          Cancelar
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}