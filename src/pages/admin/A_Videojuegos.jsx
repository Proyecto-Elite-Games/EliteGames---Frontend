import React, { useState, useEffect, useCallback } from "react";

const RAW_API_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, "");
const JUEGOS_API_URL = CLEAN_BASE.endsWith("/api/v1")
  ? `${CLEAN_BASE}/juegos`
  : `${CLEAN_BASE}/api/v1/juegos`;

function obtenerTokenAuth() {
  const keys = [
    "access_token",
    "token",
    "auth_token",
    "elite_token",
    "jwt",
  ];

  for (const k of keys) {
    const val = localStorage.getItem(k) || sessionStorage.getItem(k);
    if (val && typeof val === "string" && val.trim()) {
      return val.replace(/^Bearer\s+/i, "").trim();
    }
  }

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    const raw = localStorage.getItem(key);
    if (!raw) continue;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === "object") {
        const found =
          parsed.access_token ||
          parsed.token ||
          parsed.accessToken ||
          parsed?.session?.access_token;
        if (found && typeof found === "string") {
          return found.replace(/^Bearer\s+/i, "").trim();
        }
      }
    } catch {
      // Ignorar entradas que no sean JSON
    }
  }

  return null;
}

export default function A_Videojuegos() {
  const [juegos, setJuegos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensajeError, setMensajeError] = useState("");
  const [mensajeExito, setMensajeExito] = useState("");

  const [modoEdicion, setModoEdicion] = useState(false);
  const [idEditando, setIdEditando] = useState(null);
  const [form, setForm] = useState({
    titulo: "",
    genero: "",
    precio: "",
    stock: "",
    idProveedor: "1",
    idCategoria: "1",
  });
  const [hoverRow, setHoverRow] = useState(null);
  const [hoverBtnAdd, setHoverBtnAdd] = useState(false);

  const cargarJuegos = useCallback(async () => {
    setCargando(true);
    setMensajeError("");
    try {
      const res = await fetch(JUEGOS_API_URL);
      if (!res.ok) {
        throw new Error(`Error al cargar catálogo (${res.status})`);
      }
      const data = await res.json();
      const lista = Array.isArray(data?.items) ? data.items : [];

      const normalizados = lista.map((item) => {
        const stockNum =
          typeof item.stock_disponible === "number" ? item.stock_disponible : 0;
        return {
          id: item.idJuego,
          titulo: item.nombre || "Sin título",
          genero: item.desarrollador || item.descripcion || `Cat. #${item.idCategoria ?? 1}`,
          precio: item.descripcion || "Catálogo activo",
          stock: stockNum,
          idProveedor: item.idProveedor ?? 1,
          idCategoria: item.idCategoria ?? 1,
          descripcion: item.descripcion || "",
          desarrollador: item.desarrollador || "",
          fecha_lanzamiento: item.fecha_lanzamiento || null,
          imagen_url: item.imagen_url || null,
        };
      });

      setJuegos(normalizados);
    } catch (err) {
      setMensajeError(
        err?.message || "No se pudo conectar con el servidor de catálogo."
      );
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarJuegos();
  }, [cargarJuegos]);

  const guardarJuego = async (e) => {
    e.preventDefault();
    setMensajeError("");
    setMensajeExito("");

    if (!form.titulo.trim() || form.stock === "") {
      setMensajeError("Completa al menos el título y el stock del juego.");
      return;
    }

    const stockNum = Number(form.stock);
    if (Number.isNaN(stockNum) || stockNum < 0) {
      setMensajeError("El stock debe ser un número mayor o igual a 0.");
      return;
    }

    const token = obtenerTokenAuth();
    if (!token) {
      setMensajeError(
        "No se encontró sesión activa. Inicia sesión como administrador para guardar cambios."
      );
      return;
    }

    const headers = {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    };

    const detallesTexto = [
      form.genero.trim() ? `Género: ${form.genero.trim()}` : "",
      form.precio.trim()
        ? `Precio: ${form.precio.trim().startsWith("$") ? form.precio.trim() : `$${form.precio.trim()}`}`
        : "",
    ]
      .filter(Boolean)
      .join(" | ");

    setGuardando(true);
    try {
      if (modoEdicion && idEditando !== null) {
        const bodyUpdate = {
          nombre: form.titulo.trim(),
          stock_disponible: stockNum,
          idProveedor: Number(form.idProveedor) || 1,
          idCategoria: Number(form.idCategoria) || 1,
        };
        if (detallesTexto) {
          bodyUpdate.descripcion = detallesTexto;
        }
        if (form.genero.trim()) {
          bodyUpdate.desarrollador = form.genero.trim();
        }

        const res = await fetch(`${JUEGOS_API_URL}/${idEditando}`, {
          method: "PUT",
          headers,
          body: JSON.stringify(bodyUpdate),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.detail || `No se pudo actualizar (${res.status})`);
        }

        setMensajeExito("Videojuego actualizado en la base de datos.");
        setModoEdicion(false);
        setIdEditando(null);
      } else {
        const bodyCreate = {
          nombre: form.titulo.trim(),
          descripcion: detallesTexto || "Registrado desde panel de administración",
          desarrollador: form.genero.trim() || "Elite Games",
          fecha_lanzamiento: null,
          imagen_url: null,
          idProveedor: Number(form.idProveedor) || 1,
          idCategoria: Number(form.idCategoria) || 1,
          stock_disponible: stockNum,
        };

        const res = await fetch(JUEGOS_API_URL, {
          method: "POST",
          headers,
          body: JSON.stringify(bodyCreate),
        });

        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data?.detail || `No se pudo crear el juego (${res.status})`);
        }

        setMensajeExito("Videojuego guardado en el catálogo.");
      }

      setForm({
        titulo: "",
        genero: "",
        precio: "",
        stock: "",
        idProveedor: "1",
        idCategoria: "1",
      });
      await cargarJuegos();
    } catch (err) {
      setMensajeError(err?.message || "Error al guardar el videojuego.");
    } finally {
      setGuardando(false);
    }
  };

  const prepararEdicion = (juego) => {
    setMensajeError("");
    setMensajeExito("");
    setModoEdicion(true);
    setIdEditando(juego.id);
    setForm({
      titulo: juego.titulo,
      genero: juego.desarrollador || juego.genero || "",
      precio: juego.precio || "",
      stock: String(juego.stock),
      idProveedor: String(juego.idProveedor || 1),
      idCategoria: String(juego.idCategoria || 1),
    });
  };

  const eliminarJuego = async (id) => {
    if (!window.confirm("¿Estás seguro de eliminar este videojuego del catálogo?")) {
      return;
    }

    setMensajeError("");
    setMensajeExito("");
    const token = obtenerTokenAuth();
    if (!token) {
      setMensajeError(
        "No se encontró sesión activa. Inicia sesión como administrador para eliminar."
      );
      return;
    }

    try {
      const res = await fetch(`${JUEGOS_API_URL}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.detail || `No se pudo eliminar (${res.status})`);
      }

      setMensajeExito("Videojuego eliminado del catálogo.");
      await cargarJuegos();
    } catch (err) {
      setMensajeError(err?.message || "Error al eliminar el videojuego.");
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      {/* Tarjetas Resumen */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
          gap: "16px",
        }}
      >
        <div
          style={{
            backgroundColor: "#121422",
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid rgba(168, 85, 247, 0.2)",
            background: "linear-gradient(135deg, #121422 0%, #17192d 100%)",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              color: "#a855f7",
              textTransform: "uppercase",
              fontWeight: "700",
              letterSpacing: "1px",
            }}
          >
            Total Títulos
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "800",
              color: "#fff",
              marginTop: "4px",
            }}
          >
            {cargando ? "..." : juegos.length}
          </div>
        </div>
        <div
          style={{
            backgroundColor: "#121422",
            padding: "18px 20px",
            borderRadius: "12px",
            border: "1px solid rgba(56, 189, 248, 0.2)",
            background: "linear-gradient(135deg, #121422 0%, #17192d 100%)",
          }}
        >
          <div
            style={{
              fontSize: "11px",
              color: "#38bdf8",
              textTransform: "uppercase",
              fontWeight: "700",
              letterSpacing: "1px",
            }}
          >
            En Stock
          </div>
          <div
            style={{
              fontSize: "24px",
              fontWeight: "800",
              color: "#fff",
              marginTop: "4px",
            }}
          >
            {cargando ? "..." : juegos.filter((j) => j.stock > 0).length}
          </div>
        </div>
      </div>

      {/* Mensajes de estado */}
      {mensajeError && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "rgba(239, 68, 68, 0.12)",
            border: "1px solid rgba(239, 68, 68, 0.35)",
            color: "#fca5a5",
            fontSize: "13px",
          }}
        >
          {mensajeError}
        </div>
      )}
      {mensajeExito && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "10px",
            backgroundColor: "rgba(74, 222, 128, 0.12)",
            border: "1px solid rgba(74, 222, 128, 0.35)",
            color: "#4ade80",
            fontSize: "13px",
          }}
        >
          {mensajeExito}
        </div>
      )}

      {/* Formulario */}
      <div
        style={{
          backgroundColor: "#121422",
          padding: "28px",
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.06)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        }}
      >
        <h3
          style={{
            fontSize: "16px",
            marginBottom: "8px",
            marginTop: 0,
            color: "#fff",
            fontWeight: "700",
          }}
        >
          {modoEdicion
            ? "Modificar Videojuego Existente"
            : "Registro de Nuevo Videojuego"}
        </h3>
        <p
          style={{
            color: "#9ca3af",
            fontSize: "13px",
            marginBottom: "24px",
          }}
        >
          {modoEdicion
            ? "Actualiza los campos para guardar los cambios en MySQL."
            : "Introduce la información del título para guardarlo en el catálogo."}
        </p>

        <form
          onSubmit={guardarJuego}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
            gap: "16px",
          }}
        >
          <input
            type="text"
            placeholder="Título del juego *"
            value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            style={{
              padding: "12px 16px",
              backgroundColor: "#0b0c16",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "10px",
              color: "#fff",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <input
            type="text"
            placeholder="Género / Desarrollador"
            value={form.genero}
            onChange={(e) => setForm({ ...form, genero: e.target.value })}
            style={{
              padding: "12px 16px",
              backgroundColor: "#0b0c16",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "10px",
              color: "#fff",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <input
            type="text"
            placeholder="Precio / Detalle (ej: $95.000)"
            value={form.precio}
            onChange={(e) => setForm({ ...form, precio: e.target.value })}
            style={{
              padding: "12px 16px",
              backgroundColor: "#0b0c16",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "10px",
              color: "#fff",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <input
            type="number"
            min="0"
            placeholder="Stock (unidades) *"
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            style={{
              padding: "12px 16px",
              backgroundColor: "#0b0c16",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "10px",
              color: "#fff",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <input
            type="number"
            min="1"
            placeholder="ID Proveedor (ej: 1)"
            value={form.idProveedor}
            onChange={(e) => setForm({ ...form, idProveedor: e.target.value })}
            style={{
              padding: "12px 16px",
              backgroundColor: "#0b0c16",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "10px",
              color: "#fff",
              fontSize: "13px",
              outline: "none",
            }}
          />
          <input
            type="number"
            min="1"
            placeholder="ID Categoría (ej: 1)"
            value={form.idCategoria}
            onChange={(e) => setForm({ ...form, idCategoria: e.target.value })}
            style={{
              padding: "12px 16px",
              backgroundColor: "#0b0c16",
              border: "1px solid rgba(255, 255, 255, 0.1)",
              borderRadius: "10px",
              color: "#fff",
              fontSize: "13px",
              outline: "none",
            }}
          />

          <div
            style={{
              display: "flex",
              gap: "10px",
              gridColumn: "1 / -1",
              marginTop: "6px",
            }}
          >
            <button
              type="submit"
              disabled={guardando}
              onMouseEnter={() => setHoverBtnAdd(true)}
              onMouseLeave={() => setHoverBtnAdd(false)}
              style={{
                padding: "12px 24px",
                backgroundColor: hoverBtnAdd ? "#9333ea" : "#7c3aed",
                color: "#fff",
                border: "none",
                borderRadius: "10px",
                fontWeight: "700",
                cursor: guardando ? "not-allowed" : "pointer",
                fontSize: "13px",
                opacity: guardando ? 0.7 : 1,
                boxShadow: hoverBtnAdd
                  ? "0 0 15px rgba(168, 85, 247, 0.5)"
                  : "none",
                transition: "all 0.2s ease",
              }}
            >
              {guardando
                ? "Guardando..."
                : modoEdicion
                  ? "Actualizar Registro"
                  : "Añadir al Catálogo Principal"}
            </button>
            {modoEdicion && (
              <button
                type="button"
                onClick={() => {
                  setModoEdicion(false);
                  setIdEditando(null);
                  setForm({
                    titulo: "",
                    genero: "",
                    precio: "",
                    stock: "",
                    idProveedor: "1",
                    idCategoria: "1",
                  });
                }}
                style={{
                  padding: "12px 24px",
                  backgroundColor: "#1e293b",
                  color: "#9ca3af",
                  border: "1px solid #334155",
                  borderRadius: "10px",
                  fontWeight: "600",
                  cursor: "pointer",
                  fontSize: "13px",
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tabla Interactiva */}
      <div
        style={{
          backgroundColor: "#121422",
          padding: "28px",
          borderRadius: "16px",
          border: "1px solid rgba(255, 255, 255, 0.06)",
          boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
        }}
      >
        <h3
          style={{
            fontSize: "16px",
            marginBottom: "20px",
            marginTop: 0,
            color: "#fff",
            fontWeight: "700",
          }}
        >
          Inventario Sincronizado
        </h3>

        {cargando ? (
          <div style={{ color: "#9ca3af", fontSize: "13px", padding: "12px 0" }}>
            Cargando catálogo desde el servidor...
          </div>
        ) : juegos.length === 0 ? (
          <div style={{ color: "#9ca3af", fontSize: "13px", padding: "12px 0" }}>
            No hay videojuegos registrados en el catálogo.
          </div>
        ) : (
          <table
            style={{
              width: "100%",
              borderCollapse: "collapse",
              textAlign: "left",
              fontSize: "13px",
            }}
          >
            <thead>
              <tr
                style={{
                  borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                  color: "#9ca3af",
                  fontSize: "12px",
                  textTransform: "uppercase",
                  letterSpacing: "0.5px",
                }}
              >
                <th style={{ padding: "14px" }}>Título</th>
                <th style={{ padding: "14px" }}>Género / Info</th>
                <th style={{ padding: "14px" }}>Detalle</th>
                <th style={{ padding: "14px" }}>Stock</th>
                <th style={{ padding: "14px", textAlign: "center" }}>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {juegos.map((j, index) => (
                <tr
                  key={j.id}
                  onMouseEnter={() => setHoverRow(index)}
                  onMouseLeave={() => setHoverRow(null)}
                  style={{
                    borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                    backgroundColor:
                      hoverRow === index
                        ? "rgba(168, 85, 247, 0.07)"
                        : "transparent",
                    transition: "all 0.2s ease",
                  }}
                >
                  <td
                    style={{
                      padding: "16px",
                      fontWeight: "700",
                      color: "#fff",
                    }}
                  >
                    {j.titulo}
                  </td>
                  <td style={{ padding: "16px", color: "#9ca3af" }}>
                    {j.genero}
                  </td>
                  <td
                    style={{
                      padding: "16px",
                      color: "#38bdf8",
                      fontWeight: "600",
                    }}
                  >
                    {j.precio}
                  </td>
                  <td style={{ padding: "16px" }}>
                    <span
                      style={{
                        padding: "6px 12px",
                        borderRadius: "8px",
                        fontSize: "11px",
                        fontWeight: "700",
                        backgroundColor:
                          j.stock > 0
                            ? "rgba(74, 222, 128, 0.1)"
                            : "rgba(239, 68, 68, 0.1)",
                        color: j.stock > 0 ? "#4ade80" : "#fca5a5",
                      }}
                    >
                      {j.stock > 0 ? `${j.stock} unidades` : "Agotado"}
                    </span>
                  </td>
                  <td style={{ padding: "16px", textAlign: "center" }}>
                    <div
                      style={{
                        display: "flex",
                        gap: "8px",
                        justifyContent: "center",
                      }}
                    >
                      <button
                        onClick={() => prepararEdicion(j)}
                        style={{
                          background: "#1b1e36",
                          color: "#38bdf8",
                          border: "1px solid #334155",
                          padding: "8px 14px",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontWeight: "700",
                        }}
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => eliminarJuego(j.id)}
                        style={{
                          background: "#1b1e36",
                          color: "#f87171",
                          border: "1px solid #334155",
                          padding: "8px 14px",
                          borderRadius: "8px",
                          cursor: "pointer",
                          fontSize: "11px",
                          fontWeight: "700",
                        }}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}