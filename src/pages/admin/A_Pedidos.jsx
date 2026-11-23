import React, { useState } from "react";

export default function A_Pedidos() {
  const [pedidos, setPedidos] = useState([
    { id: 1001, cliente: "usuario", total: "$120.000", estado: "enviado", fecha: "2026-06-20" },
    { id: 1002, cliente: "usuario", total: "$249.800", estado: "preparando", fecha: "2026-06-24" },
    { id: 1003, cliente: "invitado1", total: "$309.800", estado: "entregado", fecha: "2026-06-10" },
  ]);

  const [hoverRow, setHoverRow] = useState(null);

  const cambiarEstado = (id, nuevoEstado) => {
    setPedidos(
      pedidos.map((p) => (p.id === id ? { ...p, estado: nuevoEstado } : p))
    );
  };

  const eliminarPedido = (id) => {
    if (window.confirm("¿Estás seguro de archivar/eliminar este pedido?")) {
      setPedidos(pedidos.filter((p) => p.id !== id));
    }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
      
      {/* Cabecera Interactiva */}
      <div style={{ backgroundColor: "#121422", padding: "28px", borderRadius: "16px", border: "1px solid rgba(56, 189, 248, 0.2)", background: "linear-gradient(135deg, #121422 0%, #151932 100%)", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px" }}>
          <span style={{ width: "8px", height: "8px", backgroundColor: "#38bdf8", borderRadius: "50%", boxShadow: "0 0 10px #38bdf8" }}></span>
          <span style={{ color: "#38bdf8", fontSize: "11px", textTransform: "uppercase", letterSpacing: "1.2px", fontWeight: "700" }}>Módulo de Logística Central</span>
        </div>
        <h3 style={{ fontSize: "20px", margin: "0 0 6px 0", color: "#fff", fontWeight: "800" }}>Control de Órdenes y Envíos</h3>
        <p style={{ color: "#9ca3af", fontSize: "13px", margin: 0 }}>Gestiona con precisión quirúrgica el flujo logístico de las compras realizadas en Elite Games.</p>
      </div>

      {/* Tabla de Pedidos con Animaciones y Hover */}
      <div style={{ backgroundColor: "#121422", padding: "28px", borderRadius: "16px", border: "1px solid rgba(255, 255, 255, 0.06)", boxShadow: "0 10px 30px rgba(0,0,0,0.3)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "20px", marginTop: 0, color: "#fff", fontWeight: "700" }}>Listado de Órdenes Activas</h3>
        
        <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: "13px" }}>
          <thead>
            <tr style={{ borderBottom: "1px solid rgba(255, 255, 255, 0.08)", color: "#9ca3af", fontSize: "12px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
              <th style={{ padding: "14px" }}>ID Pedido</th>
              <th style={{ padding: "14px" }}>Cliente</th>
              <th style={{ padding: "14px" }}>Total</th>
              <th style={{ padding: "14px" }}>Fecha</th>
              <th style={{ padding: "14px" }}>Estado Actual</th>
              <th style={{ padding: "14px", textAlign: "center" }}>Acciones de Logística</th>
            </tr>
          </thead>
          <tbody>
            {pedidos.map((p, index) => (
              <tr 
                key={p.id} 
                onMouseEnter={() => setHoverRow(index)}
                onMouseLeave={() => setHoverRow(null)}
                style={{ 
                  borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                  backgroundColor: hoverRow === index ? "rgba(56, 189, 248, 0.07)" : "transparent",
                  transform: hoverRow === index ? "scale(1.002)" : "scale(1)",
                  transition: "all 0.2s ease"
                }}>
                <td style={{ padding: "16px", fontWeight: "700", color: "#38bdf8" }}>#{p.id}</td>
                <td style={{ padding: "16px", color: "#e2e8f0" }}>{p.cliente}</td>
                <td style={{ padding: "16px", color: "#fff", fontWeight: "700" }}>{p.total}</td>
                <td style={{ padding: "16px", color: "#9ca3af" }}>{p.fecha}</td>
                <td style={{ padding: "16px" }}>
                  <span style={{ 
                    padding: "6px 12px", 
                    borderRadius: "8px", 
                    fontSize: "11px", 
                    fontWeight: "700",
                    backgroundColor: p.estado === "entregado" ? "rgba(74, 222, 128, 0.1)" : p.estado === "preparando" ? "rgba(250, 204, 21, 0.1)" : "rgba(56, 189, 248, 0.1)",
                    color: p.estado === "entregado" ? "#4ade80" : p.estado === "preparando" ? "#facc15" : "#38bdf8",
                    border: `1px solid ${p.estado === "entregado" ? "rgba(74, 222, 128, 0.2)" : p.estado === "preparando" ? "rgba(250, 204, 21, 0.2)" : "rgba(56, 189, 248, 0.2)"}`
                  }}>
                    {p.estado.toUpperCase()}
                  </span>
                </td>
                <td style={{ padding: "16px", textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "6px", justifyContent: "center", flexWrap: "wrap" }}>
                    <button 
                      onClick={() => cambiarEstado(p.id, "preparando")}
                      onMouseEnter={(e) => { e.target.style.backgroundColor = "rgba(250, 204, 21, 0.25)"; e.target.style.borderColor = "#facc15"; e.target.style.color = "#fff"; }}
                      onMouseLeave={(e) => { e.target.style.backgroundColor = "#1b1e36"; e.target.style.borderColor = "#334155"; e.target.style.color = "#facc15"; }}
                      style={{ background: "#1b1e36", color: "#facc15", border: "1px solid #334155", padding: "8px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "700", transition: "all 0.2s ease" }}>
                      Preparar
                    </button>
                    <button 
                      onClick={() => cambiarEstado(p.id, "enviado")}
                      onMouseEnter={(e) => { e.target.style.backgroundColor = "rgba(56, 189, 248, 0.25)"; e.target.style.borderColor = "#38bdf8"; e.target.style.color = "#fff"; }}
                      onMouseLeave={(e) => { e.target.style.backgroundColor = "#1b1e36"; e.target.style.borderColor = "#334155"; e.target.style.color = "#38bdf8"; }}
                      style={{ background: "#1b1e36", color: "#38bdf8", border: "1px solid #334155", padding: "8px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "700", transition: "all 0.2s ease" }}>
                      Enviar
                    </button>
                    <button 
                      onClick={() => cambiarEstado(p.id, "entregado")}
                      onMouseEnter={(e) => { e.target.style.backgroundColor = "rgba(74, 222, 128, 0.25)"; e.target.style.borderColor = "#4ade80"; e.target.style.color = "#fff"; }}
                      onMouseLeave={(e) => { e.target.style.backgroundColor = "#1b1e36"; e.target.style.borderColor = "#334155"; e.target.style.color = "#4ade80"; }}
                      style={{ background: "#1b1e36", color: "#4ade80", border: "1px solid #334155", padding: "8px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "700", transition: "all 0.2s ease" }}>
                      Entregar
                    </button>
                    <button 
                      onClick={() => eliminarPedido(p.id)}
                      onMouseEnter={(e) => { e.target.style.backgroundColor = "rgba(239, 68, 68, 0.25)"; e.target.style.borderColor = "#f87171"; e.target.style.color = "#fff"; }}
                      onMouseLeave={(e) => { e.target.style.backgroundColor = "#1b1e36"; e.target.style.borderColor = "#334155"; e.target.style.color = "#f87171"; }}
                      style={{ background: "#1b1e36", color: "#f87171", border: "1px solid #334155", padding: "8px 12px", borderRadius: "8px", cursor: "pointer", fontSize: "11px", fontWeight: "700", transition: "all 0.2s ease" }}>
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