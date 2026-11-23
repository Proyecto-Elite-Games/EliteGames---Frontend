import React, { useState, useEffect } from "react";

export default function A_Videojuegos() {
  // Cargar juegos desde localStorage o usar los predeterminados
  const [juegos, setJuegos] = useState(() => {
    const guardados = localStorage.getItem("elite_juegos_catalogo");
    if (guardados) {
      return JSON.parse(guardados);
    }
    return [
      { id: 1, titulo: "Shadow Circuit", genero: "Cyberpunk / Acción", precio: "$89.900", stock: 7 },
      { id: 2, titulo: "Mind Maze VR", genero: "Realidad Virtual / Puzzle", precio: "$110.000", stock: 0 },
      { id: 3, titulo: "Apex Legends Offline", genero: "Shooter / Acción", precio: "$75.000", stock: 15 },
    ];
  });

  const [modoEdicion, setModoEdicion] = useState(false);
  const [idEditando, setIdEditando] = useState(null);
  const [form, setForm] = useState({ titulo: "", genero: "", precio: "", stock: "" });
  const [hoverRow, setHoverRow] = useState(null);
  const [hoverBtnAdd, setHoverBtnAdd] = useState(false);

  // Sincronizar con localStorage cada vez que la lista de juegos cambie
  useEffect(() => {
    localStorage.setItem("elite_juegos_catalogo", JSON.stringify(juegos));
  }, [juegos]);

  const guardarJuego = (e) => {
    e.preventDefault();
    if (!form.titulo || !form.genero || !form.precio || !form.stock) {
      alert("Por favor completa todos los campos.");
      return;
    }

    let nuevosJuegos;
    if (modoEdicion) {
      nuevosJuegos = juegos.map((j) => (j.id === idEditando ? { ...j, ...form, stock: Number(form.stock) } : j));
      setModoEdicion(false);
      setIdEditando(null);
    } else {
      const nuevoJuego = {
        id: Date.now(),
        titulo: form.titulo,
        genero: form.genero,
        precio: form.precio.startsWith("$") ? form.precio : `$${form.precio}`,
        stock: Number(form.stock),
      };
      nuevosJuegos = [...juegos, nuevoJuego];
    }

    setJuegos(nuevosJuegos);
    setForm({ titulo: "", genero: "", precio: "", stock: "" });
  };

  const prepararEdicion = (juego) => {
    setModoEdicion(true);
    setIdEditando(juego.id);
    setForm({ titulo: juego.titulo, genero: juego.genero, precio: juego.precio, stock: juego.stock });
  };

  const eliminarJuego = (id) => {
    if (window.confirm("¿Estás seguro de eliminar este videojuego del catálogo?")) {
      const filtrados = juegos.filter((j) => j.id !== id);
      setJuegos(filtrados);
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      
      {/* Tarjetas Resumen */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px" }}>
        <div style={{ backgroundColor: "#121422", padding: "18px 20px", borderRadius: "12px", border: "1px solid rgba(168, 85, 247, 0.2)", background: "linear-gradient(135deg, #121422 0%, #17192d 100%)" }}>
          <div style={{ fontSize: "11px", color: "#a855f7", textTransform: "uppercase", fontWeight: "700", letterSpacing: "1px" }}>Total Títulos</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#fff", marginTop: "4px" }}>{juegos.length}</div>
        </div>
        <div style={{ backgroundColor: "#121422", padding: "18px 20px", borderRadius: "12px", border: "1px solid rgba(56, 189, 248, 0.2)", background: "linear-gradient(135deg, #121422 0%, #17192d 100%)" }}>
          <div style={{ fontSize: "11px", color: "#38bdf8", textTransform: "uppercase", fontWeight: "700", letterSpacing: "1px" }}>En Stock</div>
          <div style={{ fontSize: "24px", fontWeight: "800", color: "#fff", marginTop: "4px" }}>{juegos.filter(j => j.stock > 0).length}</div>
        </div>
      </div>

      {/* Formulario */}
      <div style={{ backgroundColor: "#121422", padding: "28px", borderRadius: "16px", border: "1px solid rgba(255, 255, 255, 0.06)", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "8px", marginTop: 0, color: "#fff", fontWeight: "700" }}>
          {modoEdicion ? "Modificar Videojuego Existente" : "Registro de Nuevo Videojuego"}
        </h3>
        <p style={{ color: "#9ca3af", fontSize: "13px", marginBottom: "24px" }}>
          {modoEdicion ? "Actualiza los campos para reflejar los cambios en el catálogo de clientes." : "Introduce la información del título para publicarlo instantáneamente."}
        </p>

        <form onSubmit={guardarJuego} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "16px" }}>
          <input 
            type="text" 
            placeholder="Título del juego" 
            value={form.titulo}
            onChange={(e) => setForm({ ...form, titulo: e.target.value })}
            style={{ padding: "12px 16px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "10px", color: "#fff", fontSize: "13px", outline: "none" }}
          />
          <input 
            type="text" 
            placeholder="Género" 
            value={form.genero}
            onChange={(e) => setForm({ ...form, genero: e.target.value })}
            style={{ padding: "12px 16px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "10px", color: "#fff", fontSize: "13px", outline: "none" }}
          />
          <input 
            type="text" 
            placeholder="Precio (ej: $95.000)" 
            value={form.precio}
            onChange={(e) => setForm({ ...form, precio: e.target.value })}
            style={{ padding: "12px 16px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "10px", color: "#fff", fontSize: "13px", outline: "none" }}
          />
          <input 
            type="number" 
            placeholder="Stock (unidades)" 
            value={form.stock}
            onChange={(e) => setForm({ ...form, stock: e.target.value })}
            style={{ padding: "12px 16px", backgroundColor: "#0b0c16", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: "10px", color: "#fff", fontSize: "13px", outline: "none" }}
          />
          <div style={{ display: "flex", gap: "10px", gridColumn: "1 / -1", marginTop: "6px" }}>
            <button 
              type="submit" 
              onMouseEnter={() => setHoverBtnAdd(true)}
              onMouseLeave={() => setHoverBtnAdd(false)}
              style={{ padding: "12px 24px", backgroundColor: hoverBtnAdd ? "#9333ea" : "#7c3aed", color: "#fff", border: "none", borderRadius: "10px", fontWeight: "700", cursor: "pointer", fontSize: "13px", boxShadow: hoverBtnAdd ? "0 0 15px rgba(168, 85, 247, 0.5)" : "none", transition: "all 0.2s ease" }}>
              {modoEdicion ? "Actualizar Registro" : "Añadir al Catálogo Principal"}
            </button>
            {modoEdicion && (
              <button 
                type="button" 
                onClick={() => { setModoEdicion(false); setForm({ titulo: "", genero: "", precio: "", stock: "" }); }}
                style={{ padding: "12px 24px", backgroundColor: "#1e293b", color: "#9ca3af", border: "1px solid #334155", borderRadius: "10px", fontWeight: "600", cursor: "pointer", fontSize: "13px" }}>
                Cancelar
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Tabla Interactiva */}
      <div style={{ backgroundColor: "#121422", padding: "28px", borderRadius: "16px", border: "1px solid rgba(255, 255, 255, 0.06)", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "20px", marginTop: 0, color: "#fff", fontWeight: "700" }}>Inventario Sincronizado</h3>
        
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.08)", color: "#9ca3af", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              <th style={{ padding: "14px" }}>Título</th>
              <th style={{ padding: "14px" }}>Género</th>
              <th style={{ padding: "14px" }}>Precio</th>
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
                  backgroundColor: hoverRow === index ? "rgba(168, 85, 247, 0.07)" : "transparent",
                  transition: "all 0.2s ease"
                }}>
                <td style={{ padding: "16px", fontWeight: "700", color: "#fff" }}>{j.titulo}</td>
                <td style={{ padding: "16px", color: "#9ca3af" }}>{j.genero}</td>
                <td style={{ padding: "16px", color: "#38bdf8", fontWeight: "700" }}>{j.precio}</td>
                <td style={{ padding: "16px" }}>
                  <span style={{ 
                    padding: "6px 12px", 
                    borderRadius: "8px", 
                    fontSize: "11px", 
                    fontWeight: "700",
                    backgroundColor: j.stock > 0 ? "rgba(74, 222, 128, 0.1)" : "rgba(239, 68, 68, 0.1)",
                    color: j.stock > 0 ? "#4ade80" : "#fca5a5"
                  }}>
                    {j.stock > 0 ? `${j.stock} unidades` : "Agotado"}
                  </span>
                </td>
                <td style={{ padding: "16px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                    <button 
                      onClick={() => prepararEdicion(j)}
                      style={{ background: "#1b1e36", color: "#38bdf8", border: "1px solid #334155", padding: "8px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "700" }}>
                      Editar
                    </button>
                    <button 
                      onClick={() => eliminarJuego(j.id)}
                      style={{ background: "#1b1e36", color: "#f87171", border: "1px solid #334155", padding: "8px 14px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "700" }}>
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>
  );
}