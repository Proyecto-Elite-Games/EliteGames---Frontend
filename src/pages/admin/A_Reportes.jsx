import React, { useState } from "react";

export default function A_Reportes() {
  const [hoverIndex, setHoverIndex] = useState(null);

  const categorias = [
    { nombre: "Acción / Cyberpunk", porcentaje: "45%", ingresos: "$305.800" },
    { nombre: "Realidad Virtual (VR)", porcentaje: "30%", ingresos: "$203.880" },
    { nombre: "Shooter / Estrategia", porcentaje: "25%", ingresos: "$169.920" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
      
      {/* Panel de exportación de datos */}
      <div style={{ backgroundColor: "#121422", padding: "24px", borderRadius: "14px", border: "1px solid rgba(255, 255, 255, 0.05)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "8px", marginTop: 0, color: "#e2e8f0" }}>Centro de Exportación de Datos</h3>
        <p style={{ color: "#9ca3af", fontSize: "13px", marginBottom: "20px" }}>Genera y descarga reportes detallados del balance financiero de la plataforma en formato CSV o PDF.</p>
        
        <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button 
            onMouseEnter={(e) => { e.target.style.backgroundColor = "#9333ea"; e.target.style.boxShadow = "0 0 12px rgba(168, 85, 247, 0.5)"; }}
            onMouseLeave={(e) => { e.target.style.backgroundColor = "#7c3aed"; e.target.style.boxShadow = "none"; }}
            style={{ padding: "10px 18px", backgroundColor: "#7c3aed", color: "#fff", border: "none", borderRadius: "8px", fontWeight: "600", cursor: "pointer", fontSize: "13px", transition: "all 0.2s ease" }}>
            Exportar Historial de Ventas (CSV)
          </button>
          <button 
            onMouseEnter={(e) => { e.target.style.backgroundColor = "#1e293b"; e.target.style.borderColor = "#38bdf8"; e.target.style.color = "#38bdf8"; }}
            onMouseLeave={(e) => { e.target.style.backgroundColor = "#161827"; e.target.style.borderColor = "#334155"; e.target.style.color = "#9ca3af"; }}
            style={{ padding: "10px 18px", backgroundColor: "#161827", color: "#9ca3af", border: "1px solid #334155", borderRadius: "8px", fontWeight: "600", cursor: "pointer", fontSize: "13px", transition: "all 0.2s ease" }}>
            Generar Reporte Fiscal PDF
          </button>
        </div>
      </div>

      {/* Distribución de ingresos por categoría */}
      <div style={{ backgroundColor: "#121422", padding: "24px", borderRadius: "14px", border: "1px solid rgba(255, 255, 255, 0.05)" }}>
        <h3 style={{ fontSize: "16px", marginBottom: "20px", marginTop: 0, color: "#e2e8f0" }}>Rendimiento por Categoría de Videojuegos</h3>
        
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          {categorias.map((cat, index) => (
            <div 
              key={index}
              onMouseEnter={() => setHoverIndex(index)}
              onMouseLeave={() => setHoverIndex(null)}
              style={{ 
                padding: "16px", 
                backgroundColor: hoverIndex === index ? "rgba(168, 85, 247, 0.06)" : "#0b0c16", 
                borderRadius: "10px", 
                border: `1px solid ${hoverIndex === index ? "rgba(168, 85, 247, 0.3)" : "rgba(255, 255, 255, 0.05)"}`,
                display: "flex", 
                justifyContent: "space-between", 
                alignItems: "center",
                transition: "all 0.2s ease"
              }}>
              <div>
                <div style={{ fontWeight: "600", color: "#fff", fontSize: "14px" }}>{cat.nombre}</div>
                <div style={{ fontSize: "12px", color: "#9ca3af", marginTop: "2px" }}>Participación en mercado: {cat.porcentaje}</div>
              </div>
              <div style={{ fontWeight: "700", color: "#38bdf8", fontSize: "15px" }}>{cat.ingresos}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}