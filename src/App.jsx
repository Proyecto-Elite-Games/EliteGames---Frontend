import { Navigate, Route, Routes } from "react-router-dom";
import { NotificationsProvider } from "./context/NotificationsContext";
import Login from "./pages/auth/login";
import Registrarse from "./pages/auth/Registrarse";
import OlvidoContra from "./pages/auth/OlvidoContra";
import M_index from "./pages/clients/M_index";
import M_CatalogoJuegos from "./pages/clients/M_CatalogoJuegos";
import M_Carrito from "./pages/clients/M_Carrito";
import M_SeguimientoPedidos from "./pages/clients/M_SeguimientoPedidos";
import M_PQRS from "./pages/clients/M_PQRS";
import A_index from "./pages/admin/A_index";
import A_PQRS from "./pages/admin/A_PQRS";
import "./assets/css/pages/notif_pqrs.css";

function App() {
  return (
    <NotificationsProvider>
      <Routes>
        {/* Rutas de Autenticación */}
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registrarse />} />
        <Route path="/recuperar" element={<OlvidoContra />} />

        {/* Vistas de Clientes */}
        <Route path="/tienda" element={<M_index />} />
        <Route path="/catalogo" element={<M_CatalogoJuegos />} />
        <Route path="/carrito" element={<M_Carrito />} />
        <Route path="/pedidos" element={<M_SeguimientoPedidos />} />
        <Route path="/pqrs" element={<M_PQRS />} />

        {/* Panel de Administración */}
        <Route path="/admin" element={<A_index />} />
        <Route path="/admin/pqrs" element={<A_PQRS />} />

        {/* Redirección por defecto */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </NotificationsProvider>
  );
}

export default App;