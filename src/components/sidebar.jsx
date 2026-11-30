import { useEffect, useMemo, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { useNotifications } from "../context/NotificationsContext";

const SECCIONES = [
  {
    id: "tienda",
    icono: "bi-controller",
    titulo: "Tienda",
    items: [
      { to: "/tienda", icono: "bi-house-door", label: "Inicio" },
      { to: "/catalogo", icono: "bi-grid", label: "Catálogo de Juegos" },
    ],
  },
  {
    id: "compras",
    icono: "bi-bag",
    titulo: "Mis Compras",
    items: [
      { to: "/carrito", icono: "bi-cart", label: "Carrito" },
      { to: "/pedidos", icono: "bi-truck", label: "Seguimiento Pedidos" },
    ],
  },
];

function Sidebar({ abierto = false }) {
  const location = useLocation();
  const { pqrsCount } = useNotifications();

  const seccionActiva = useMemo(() => {
    const encontrada = SECCIONES.find((seccion) =>
      seccion.items.some((item) => location.pathname.startsWith(item.to))
    );
    return encontrada ? encontrada.id : null;
  }, [location.pathname]);

  const [seccionAbierta, setSeccionAbierta] = useState(seccionActiva);

  useEffect(() => {
    if (seccionActiva) setSeccionAbierta(seccionActiva);
  }, [seccionActiva]);

  const alternarSeccion = (id) => {
    setSeccionAbierta((actual) => (actual === id ? null : id));
  };

  return (
    <aside className={abierto ? "sidebar-abierto" : ""}>
      <div className="opciones">
        <NavLink
          to="/admin"
          className={({ isActive }) => `opcion-nav${isActive ? " activo" : ""}`}
        >
          <i className="bi bi-speedometer2"></i>
          <span>Panel Admin</span>
        </NavLink>

        {SECCIONES.map((seccion) => (
          <div
            key={seccion.id}
            className={`item-acordeon${seccionAbierta === seccion.id ? " abierto" : ""}`}
          >
            <button
              type="button"
              className="titulo-menu"
              onClick={() => alternarSeccion(seccion.id)}
              aria-expanded={seccionAbierta === seccion.id}
            >
              <i className={`bi ${seccion.icono}`}></i>
              <span>{seccion.titulo}</span>
              <i className="bi bi-chevron-down flecha-acordeon ms-auto"></i>
            </button>

            <div className="submenu">
              {seccion.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) => (isActive ? "activo" : "")}
                >
                  <i className={`bi ${item.icono}`}></i> {item.label}
                </NavLink>
              ))}
            </div>
          </div>
        ))}

        <NavLink
          to="/pqrs"
          className={({ isActive }) => `opcion-nav${isActive ? " activo" : ""}`}
        >
          <i className="bi bi-chat-left-text"></i>
          <span>PQRS ({pqrsCount})</span>
        </NavLink>
      </div>
    </aside>
  );
}

export default Sidebar;
