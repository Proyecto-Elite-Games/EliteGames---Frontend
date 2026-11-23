import { Navigate, Route, Routes } from "react-router-dom";
import Login from "./pages/auth/login";
import Registrarse from "./pages/auth/Registrarse";
import OlvidoContra from "./pages/auth/OlvidoContra";
import M_index from "./pages/clients/M_index";
import M_CatalogoJuegos from "./pages/clients/M_CatalogoJuegos";
import M_Carrito from "./pages/clients/M_Carrito";
import M_SeguimientoPedidos from "./pages/clients/M_SeguimientoPedidos";
import A_index from "./pages/admin/A_index";

function App() {
  return (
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

      {/* Panel de Administración */}
      <Route path="/admin" element={<A_index />} />

      {/* Redirección por defecto */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;