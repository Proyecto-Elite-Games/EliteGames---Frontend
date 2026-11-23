import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="py-3 px-4 mt-auto border-top border-secondary text-center text-md-start">
      <div className="container-fluid d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
        <span className="small text-secondary">
          © {new Date().getFullYear()} <strong>Elite Games</strong> · Todos los derechos reservados
        </span>

        <div className="d-flex gap-3 small">
          <Link to="/tienda" className="text-decoration-none text-secondary">
            Inicio
          </Link>
          <Link to="/catalogo" className="text-decoration-none text-secondary">
            Catálogo
          </Link>
          <Link to="/pedidos" className="text-decoration-none text-secondary">
            Mis Pedidos
          </Link>
        </div>
      </div>
    </footer>
  );
}