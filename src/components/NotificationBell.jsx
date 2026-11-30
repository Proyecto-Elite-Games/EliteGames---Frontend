import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Bell,
  X,
  CheckCheck,
  Sparkles,
  Trash2,
  MessageSquare,
  FileText,
} from "lucide-react";
import { useNotifications } from "../context/NotificationsContext";

export const EVENTO_SELECCIONAR_PQRS_ADMIN = "elitegames:seleccionar-pqrs-admin";
export const EVENTO_SELECCIONAR_PQRS_USUARIO = "elitegames:seleccionar-pqrs-usuario";
export const STORAGE_PQRS_PENDIENTE_ADMIN = "elitegames_pqrs_pendiente_admin_v1";

function esNotificacionDeJuego(item) {
  if (!item || typeof item !== "object") return false;
  if (item.juego_id != null && String(item.juego_id).trim() !== "") return true;
  if (String(item.tipo || "").toUpperCase() === "CATALOGO") return true;
  const idStr = String(item.id || "").toLowerCase();
  if (
    idStr.startsWith("notif-cliente-juego-") ||
    idStr.startsWith("notif-cliente-nuevo-juego-")
  ) {
    return true;
  }
  const pqrsIdStr = String(item.pqrs_id || "").toUpperCase();
  if (pqrsIdStr.startsWith("JUEGO-")) return true;
  return false;
}

function esNotificacionDePqrs(item) {
  if (!item || typeof item !== "object") return false;
  if (esNotificacionDeJuego(item)) return false;
  if (String(item.categoria || "").toUpperCase() === "PQRS") return true;
  if (item.pqrs_id != null && String(item.pqrs_id).trim() !== "") return true;
  const idStr = String(item.id || "").toLowerCase();
  return idStr.includes("pqrs");
}

function resolverApartadoUsuario(item) {
  return esNotificacionDePqrs(item) ? "PQRS" : "MENSAJES";
}

function formatearFechaNotif(valor) {
  if (!valor) return "";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return String(valor);
  return d.toLocaleString("es-CO", {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function activarSeccionPqrsEnDom() {
  if (typeof document === "undefined") return;
  const candidatos = Array.from(
    document.querySelectorAll("button, a, [role='tab'], [role='menuitem']")
  );
  const objetivo = candidatos.find((el) => {
    if (
      !el ||
      el.closest(".notif-bell-wrapper") ||
      el.closest("[data-notif-portal='true']")
    ) {
      return false;
    }
    const texto = (el.textContent || "").trim().toLowerCase();
    return texto === "pqrs" || texto.startsWith("pqrs ");
  });

  if (objetivo && typeof objetivo.click === "function") {
    objetivo.click();
  }
}

export default function NotificationBell({
  onSelectPqrs = null,
  onNavigate = null,
  rutaPqrsAdmin = "pqrs",
  rutaPqrsUsuario = "/pqrs",
}) {
  const {
    notifications,
    unreadCount,
    vistaEsAdmin,
    marcarNotificacionLeida,
    marcarTodasLeidas,
    eliminarNotificacionLeida,
  } = useNotifications();

  const [abierto, setAbierto] = useState(false);
  const [apartadoActivo, setApartadoActivo] = useState("MENSAJES");
  const [coords, setCoords] = useState({ top: 130, right: 24 });

  const botonRef = useRef(null);
  const panelRef = useRef(null);

  const notificacionesMensajes = notifications.filter(
    (n) => resolverApartadoUsuario(n) === "MENSAJES"
  );
  const notificacionesPqrs = notifications.filter(
    (n) => resolverApartadoUsuario(n) === "PQRS"
  );

  const noLeidasMensajes = notificacionesMensajes.filter((n) => !n.leida).length;
  const noLeidasPqrs = notificacionesPqrs.filter((n) => !n.leida).length;

  const listaVisible = vistaEsAdmin
    ? notifications
    : apartadoActivo === "PQRS"
    ? notificacionesPqrs
    : notificacionesMensajes;

  const actualizarPosicion = () => {
    if (!botonRef.current) return;
    const rect = botonRef.current.getBoundingClientRect();
    setCoords({
      top: Math.round(rect.bottom + 10),
      right: Math.max(12, Math.round(window.innerWidth - rect.right)),
    });
  };

  useEffect(() => {
    if (!abierto) return;
    actualizarPosicion();

    const handleClickFuera = (e) => {
      if (
        botonRef.current?.contains(e.target) ||
        panelRef.current?.contains(e.target)
      ) {
        return;
      }
      setAbierto(false);
    };

    const handleEscape = (e) => {
      if (e.key === "Escape") setAbierto(false);
    };

    window.addEventListener("resize", actualizarPosicion);
    window.addEventListener("scroll", actualizarPosicion, true);
    document.addEventListener("mousedown", handleClickFuera);
    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("resize", actualizarPosicion);
      window.removeEventListener("scroll", actualizarPosicion, true);
      document.removeEventListener("mousedown", handleClickFuera);
      window.removeEventListener("keydown", handleEscape);
    };
  }, [abierto]);

  const irAPqrsDesdeNotificacion = (item, e = null) => {
    if (e) e.stopPropagation();
    if (!item || !esNotificacionDePqrs(item)) return;

    if (!item.leida && typeof marcarNotificacionLeida === "function") {
      marcarNotificacionLeida(item.id);
    }

    if (!vistaEsAdmin) {
      return;
    }

    setAbierto(false);

    const esNotifAdmin = item.destinatario === "ADMIN";
    const idObjetivo = item.pqrs_id ?? null;

    if (typeof onSelectPqrs === "function") {
      onSelectPqrs(idObjetivo, item);
    }

    if (esNotifAdmin) {
      if (idObjetivo != null) {
        try {
          sessionStorage.setItem(STORAGE_PQRS_PENDIENTE_ADMIN, String(idObjetivo));
        } catch {
          // Ignorar errores de almacenamiento
        }
      }

      if (typeof onNavigate === "function") {
        onNavigate(rutaPqrsAdmin);
      }

      activarSeccionPqrsEnDom();

      const payload = { detail: { pqrsId: idObjetivo, item } };
      window.dispatchEvent(new CustomEvent(EVENTO_SELECCIONAR_PQRS_ADMIN, payload));
      setTimeout(() => {
        window.dispatchEvent(new CustomEvent(EVENTO_SELECCIONAR_PQRS_ADMIN, payload));
      }, 120);
      return;
    }

    if (typeof onNavigate === "function") {
      onNavigate(rutaPqrsUsuario);
    } else if (typeof window !== "undefined") {
      const rutaActual = window.location.pathname.toLowerCase();
      if (!rutaActual.includes("pqrs")) {
        try {
          window.history.pushState({}, "", rutaPqrsUsuario);
          window.dispatchEvent(new PopStateEvent("popstate"));
        } catch {
          window.location.href = rutaPqrsUsuario;
        }
      }
    }

    window.dispatchEvent(
      new CustomEvent(EVENTO_SELECCIONAR_PQRS_USUARIO, {
        detail: { pqrsId: idObjetivo, item },
      })
    );
  };

  const renderTarjetaNotificacion = (item) => {
    const esJuego = esNotificacionDeJuego(item);
    const mostrarBotonPqrs = esNotificacionDePqrs(item);
    const esNotifAdmin = Boolean(vistaEsAdmin);
    const textoBotonAccion = "Ir a responder →";

    return (
      <div
        key={item.id}
        onClick={() => {
          if (mostrarBotonPqrs && vistaEsAdmin) {
            irAPqrsDesdeNotificacion(item);
          } else if (!item.leida && typeof marcarNotificacionLeida === "function") {
            marcarNotificacionLeida(item.id);
          }
        }}
        style={{
          padding: "12px 14px",
          borderRadius: "12px",
          backgroundColor: item.leida
            ? "rgba(15, 23, 42, 0.72)"
            : "rgba(20, 31, 54, 0.98)",
          border: item.leida
            ? "1px solid rgba(148, 163, 184, 0.18)"
            : "1px solid rgba(0, 255, 102, 0.35)",
          display: "flex",
          flexDirection: "column",
          gap: "5px",
          cursor: mostrarBotonPqrs && vistaEsAdmin ? "pointer" : "default",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px",
          }}
        >
          <span
            style={{
              fontSize: "0.76rem",
              fontWeight: "800",
              color: item.leida ? "#38bdf8" : "#00ff66",
            }}
          >
            {item.titulo ||
              (esJuego
                ? "Nuevo juego añadido al catálogo"
                : mostrarBotonPqrs
                ? "Notificación PQRS"
                : "Novedad en la tienda")}
          </span>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            {!item.leida && (
              <span
                style={{
                  fontSize: "0.66rem",
                  fontWeight: "800",
                  padding: "2px 7px",
                  borderRadius: "999px",
                  backgroundColor: "rgba(239, 68, 68, 0.18)",
                  color: "#fca5a5",
                  border: "1px solid rgba(239, 68, 68, 0.45)",
                }}
              >
                Nueva
              </span>
            )}

            {item.leida && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  eliminarNotificacionLeida(item.id);
                }}
                title="Eliminar notificación leída"
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#94a3b8",
                  cursor: "pointer",
                  padding: "2px",
                  display: "inline-flex",
                  alignItems: "center",
                }}
              >
                <Trash2 size={13} />
              </button>
            )}
          </div>
        </div>

        {(item.asunto_pqrs || item.asunto || item.juegoTitulo) && (
          <div
            style={{
              fontSize: "0.8rem",
              fontWeight: "700",
              color: "#e2e8f0",
            }}
          >
            {esJuego
              ? `Juego: ${item.asunto_pqrs || item.asunto || item.juegoTitulo}`
              : item.asunto_pqrs || item.asunto || item.juegoTitulo}
          </div>
        )}

        {(item.mensaje_respuesta || item.mensaje || item.descripcion) && (
          <p
            style={{
              margin: 0,
              fontSize: "0.83rem",
              color: "#cbd5e1",
              lineHeight: 1.45,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
            }}
          >
            {item.mensaje_respuesta || item.mensaje || item.descripcion}
          </p>
        )}

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: "8px",
            marginTop: "4px",
          }}
        >
          <span style={{ fontSize: "0.71rem", color: "#94a3b8" }}>
            {formatearFechaNotif(item.fecha)}
          </span>

          {mostrarBotonPqrs && vistaEsAdmin && (
            <button
              type="button"
              onClick={(e) => irAPqrsDesdeNotificacion(item, e)}
              style={{
                padding: "4px 10px",
                borderRadius: "8px",
                border: esNotifAdmin
                  ? "1px solid rgba(168, 85, 247, 0.45)"
                  : "1px solid rgba(56, 189, 248, 0.45)",
                backgroundColor: esNotifAdmin
                  ? "rgba(124, 58, 237, 0.24)"
                  : "rgba(56, 189, 248, 0.14)",
                color: esNotifAdmin ? "#e9d5ff" : "#38bdf8",
                fontSize: "0.72rem",
                fontWeight: "800",
                cursor: "pointer",
              }}
            >
              {textoBotonAccion}
            </button>
          )}
        </div>
      </div>
    );
  };

  const panelPortal =
    abierto && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={panelRef}
            data-notif-portal="true"
            style={{
              position: "fixed",
              top: `${coords.top}px`,
              right: `${coords.right}px`,
              width: "min(430px, 92vw)",
              background:
                "linear-gradient(155deg, rgba(16, 23, 40, 0.99), rgba(8, 12, 22, 0.99))",
              border: "1px solid rgba(56, 189, 248, 0.38)",
              borderRadius: "18px",
              boxShadow: "0 26px 65px rgba(0, 0, 0, 0.88)",
              zIndex: 2147483647,
              overflow: "hidden",
              color: "#f8fafc",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "8px",
                padding: "14px 16px 12px",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <Sparkles size={16} color="#00ff66" />
                <span
                  style={{
                    fontSize: "0.94rem",
                    fontWeight: "900",
                    color: "#ffffff",
                  }}
                >
                  Notificaciones ({listaVisible.length})
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      marcarTodasLeidas(vistaEsAdmin ? null : apartadoActivo)
                    }
                    title="Marcar como leídas"
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      padding: "5px 8px",
                      borderRadius: "8px",
                      border: "1px solid rgba(0, 255, 102, 0.3)",
                      backgroundColor: "rgba(0, 255, 102, 0.1)",
                      color: "#00ff66",
                      fontSize: "0.71rem",
                      fontWeight: "700",
                      cursor: "pointer",
                    }}
                  >
                    <CheckCheck size={13} />
                    Leídas
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  aria-label="Cerrar notificaciones"
                  style={{
                    width: "28px",
                    height: "28px",
                    borderRadius: "8px",
                    border: "1px solid rgba(148, 163, 184, 0.25)",
                    backgroundColor: "rgba(15, 23, 42, 0.85)",
                    color: "#cbd5e1",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                  }}
                >
                  <X size={15} />
                </button>
              </div>
            </div>

            {!vistaEsAdmin && (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1fr",
                  gap: "8px",
                  padding: "10px 14px 4px",
                }}
              >
                <button
                  type="button"
                  onClick={() => setApartadoActivo("MENSAJES")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    fontSize: "0.78rem",
                    fontWeight: "800",
                    cursor: "pointer",
                    border:
                      apartadoActivo === "MENSAJES"
                        ? "1px solid rgba(0, 255, 102, 0.5)"
                        : "1px solid rgba(148, 163, 184, 0.2)",
                    backgroundColor:
                      apartadoActivo === "MENSAJES"
                        ? "rgba(0, 255, 102, 0.14)"
                        : "rgba(15, 23, 42, 0.65)",
                    color: apartadoActivo === "MENSAJES" ? "#00ff66" : "#cbd5e1",
                  }}
                >
                  <MessageSquare size={14} />
                  <span>Mensajes</span>
                  {noLeidasMensajes > 0 && (
                    <span
                      style={{
                        padding: "1px 6px",
                        borderRadius: "999px",
                        fontSize: "0.68rem",
                        backgroundColor: "#ef4444",
                        color: "#ffffff",
                      }}
                    >
                      {noLeidasMensajes}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setApartadoActivo("PQRS")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: "6px",
                    padding: "8px 10px",
                    borderRadius: "10px",
                    fontSize: "0.78rem",
                    fontWeight: "800",
                    cursor: "pointer",
                    border:
                      apartadoActivo === "PQRS"
                        ? "1px solid rgba(56, 189, 248, 0.55)"
                        : "1px solid rgba(148, 163, 184, 0.2)",
                    backgroundColor:
                      apartadoActivo === "PQRS"
                        ? "rgba(56, 189, 248, 0.16)"
                        : "rgba(15, 23, 42, 0.65)",
                    color: apartadoActivo === "PQRS" ? "#38bdf8" : "#cbd5e1",
                  }}
                >
                  <FileText size={14} />
                  <span>PQRS</span>
                  {noLeidasPqrs > 0 && (
                    <span
                      style={{
                        padding: "1px 6px",
                        borderRadius: "999px",
                        fontSize: "0.68rem",
                        backgroundColor: "#ef4444",
                        color: "#ffffff",
                      }}
                    >
                      {noLeidasPqrs}
                    </span>
                  )}
                </button>
              </div>
            )}

            <div
              style={{
                maxHeight: "420px",
                overflowY: "auto",
                padding: "12px 14px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              {listaVisible.length === 0 ? (
                <div
                  style={{
                    padding: "28px 16px",
                    textAlign: "center",
                    borderRadius: "12px",
                    backgroundColor: "rgba(15, 23, 42, 0.55)",
                    border: "1px dashed rgba(148, 163, 184, 0.22)",
                  }}
                >
                  <div
                    style={{
                      fontSize: "0.88rem",
                      fontWeight: "700",
                      color: "#e2e8f0",
                    }}
                  >
                    {!vistaEsAdmin && apartadoActivo === "MENSAJES"
                      ? "No tienes mensajes por ahora"
                      : "No tienes notificaciones por ahora"}
                  </div>
                  <p
                    style={{
                      margin: "6px 0 0",
                      fontSize: "0.78rem",
                      color: "#94a3b8",
                      lineHeight: 1.4,
                    }}
                  >
                    {!vistaEsAdmin && apartadoActivo === "MENSAJES"
                      ? "Aquí verás juegos añadidos, tus pedidos realizados o enviados y descuentos."
                      : "Aquí aparecerán las nuevas PQRS y respuestas de soporte."}
                  </p>
                </div>
              ) : (
                listaVisible.map(renderTarjetaNotificacion)
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div
      className="notif-bell-wrapper"
      style={{
        position: "relative",
        display: "inline-flex",
        alignItems: "center",
      }}
    >
      <button
        ref={botonRef}
        type="button"
        onClick={() => {
          const proximo = !abierto;
          if (proximo) {
            actualizarPosicion();
          }
          setAbierto(proximo);
        }}
        aria-label="Notificaciones"
        title="Notificaciones"
        style={{
          position: "relative",
          width: "40px",
          height: "40px",
          borderRadius: "11px",
          border: abierto
            ? "1px solid rgba(0, 255, 102, 0.55)"
            : unreadCount > 0
            ? "1px solid rgba(239, 68, 68, 0.65)"
            : "1px solid rgba(148, 163, 184, 0.22)",
          backgroundColor: abierto
            ? "rgba(0, 255, 102, 0.12)"
            : "rgba(15, 23, 42, 0.78)",
          color: abierto ? "#00ff66" : "#e2e8f0",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          cursor: "pointer",
          transition: "all 0.2s ease",
        }}
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span
            style={{
              position: "absolute",
              top: "-5px",
              right: "-5px",
              minWidth: "18px",
              height: "18px",
              padding: "0 5px",
              borderRadius: "999px",
              backgroundColor: "#ef4444",
              color: "#ffffff",
              fontSize: "0.68rem",
              fontWeight: "900",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              boxShadow: "0 0 10px rgba(239, 68, 68, 0.75)",
            }}
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {panelPortal}
    </div>
  );
}