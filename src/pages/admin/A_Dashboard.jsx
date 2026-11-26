import React, { useEffect, useState } from "react";

const RAW_API_URL =
  (typeof import.meta !== "undefined" &&
    import.meta.env &&
    import.meta.env.VITE_API_URL) ||
  "http://127.0.0.1:8000";

const CLEAN_BASE = String(RAW_API_URL).replace(/\/+$/, "");
const JUEGOS_API_URL = CLEAN_BASE.endsWith("/api/v1")
  ? `${CLEAN_BASE}/juegos`
  : `${CLEAN_BASE}/api/v1/juegos`;

export default function A_Dashboard() {
  const [cardHover, setCardHover] = useState(null);
  const [catalogoStats, setCatalogoStats] = useState({
    total: null,
    stockBajoCount: null,
    loading: true,
    error: false,
  });

  useEffect(() => {
    let active = true;

    async function cargarCatalogoStats() {
      try {
        const res = await fetch(JUEGOS_API_URL);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        if (!active) return;

        setCatalogoStats({
          total: typeof data?.total === "number" ? data.total : 0,
          stockBajoCount:
            typeof data?.stock_bajo_count === "number"
              ? data.stock_bajo_count
              : 0,
          loading: false,
          error: false,
        });
      } catch {
        if (!active) return;
        setCatalogoStats((prev) => ({
          ...prev,
          loading: false,
          error: true,
        }));
      }
    }

    cargarCatalogoStats();
    return () => {
      active = false;
    };
  }, []);

  const juegosActivosValor = catalogoStats.loading
    ? "..."
    : catalogoStats.total !== null
      ? String(catalogoStats.total)
      : "6";

  const juegosActivosDesc = catalogoStats.loading
    ? "Sincronizando catálogo..."
    : catalogoStats.error
      ? "Sin conexión con catálogo"
      : `${catalogoStats.stockBajoCount} con stock bajo`;

  const tarjetas = [
    { titulo: "Ventas Totales", valor: "$679.600", desc: "+12% vs mes anterior", color: "#a855f7" },
    { titulo: "Pedidos Totales", valor: "3", desc: "Sincronizado con logística", color: "#38bdf8" },
    { titulo: "Juegos Activos", valor: juegosActivosValor, desc: juegosActivosDesc, color: "#f43f5e" },
    { titulo: "Cuentas Registradas", valor: "3", desc: "3 roles activos en plataforma", color: "#34d399" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>

      {/* Tarjetas con efecto hover dinámico */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "20px" }}>
        {tarjetas.map((t, index) => (
          <div
            key={index}
            onMouseEnter={() => setCardHover(index)}
            onMouseLeave={() => setCardHover(null)}
            style={{
              backgroundColor: "#121422",
              padding: "24px",
              borderRadius: "14px",
              border: `1px solid ${cardHover === index ? t.color : "rgba(255, 255, 255, 0.05)"}`,
              position: "relative",
              overflow: "hidden",
              transform: cardHover === index ? "translateY(-4px)" : "translateY(0)",
              boxShadow: cardHover === index ? `0 8px 20px rgba(0, 0, 0, 0.4), 0 0 15px ${t.color}22` : "none",
              transition: "all 0.2s ease"
            }}>
            <div style={{ position: "absolute", top: 0, left: 0, width: "4px", height: "100%", backgroundColor: t.color }}></div>
            <div style={{ fontSize: "11px", color: "#9ca3af", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "8px", fontWeight: "600" }}>{t.titulo}</div>
            <div style={{ fontSize: "26px", fontWeight: "700", marginBottom: "4px", color: "#fff" }}>{t.valor}</div>
            <div style={{ fontSize: "12px", color: t.color, fontWeight: "500" }}>{t.desc}</div>
          </div>
        ))}
      </div>

      {/* Sección inferior de notificaciones del sistema */}
      <div style={{ backgroundColor: "#121422", padding: "24px", borderRadius: "14px", border: "1px solid rgba(255, 255, 255, 0.05)" }}>
        <h3 style={{ fontSize: "15px", marginBottom: "16px", marginTop: 0, fontWeight: "600", color: "#e2e8f0" }}>Estado de Servicios del Servidor</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px", color: "#d1d5db" }}>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", backgroundColor: "#0b0c16", borderRadius: "8px" }}>
            <span>API FastAPI Backend (Puerto 8000)</span>
            <span style={{ color: "#4ade80", fontWeight: "600" }}>OPERATIVO</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", backgroundColor: "#0b0c16", borderRadius: "8px" }}>
            <span>Base de Datos Supabase / PostgreSQL</span>
            <span style={{ color: "#4ade80", fontWeight: "600" }}>CONECTADO</span>
          </div>
        </div>
      </div>

    </div>
  );
}