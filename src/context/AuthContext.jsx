import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import authService from "../api/authService";
import {
  guardarToken,
  eliminarToken,
  obtenerToken,
} from "../api/http";

const AuthContext = createContext(undefined);

const nombresRoles = {
  1: "cliente",
  2: "proveedor",
  3: "jefe",
  4: "empleado",
  5: "administrador",
};

function construirNombreUsuario(usuario) {
  if (!usuario) return "";
  if (usuario.nombre && String(usuario.nombre).trim()) {
    return String(usuario.nombre).trim();
  }
  const combinado = [usuario.first_name, usuario.last_name]
    .filter(Boolean)
    .join(" ")
    .trim();
  return combinado || usuario.usuario || usuario.email || "";
}

function adaptarPerfil(usuario) {
  if (!usuario) return null;

  const rolOriginal = usuario.rol ?? usuario.role;
  const nombreNormalizado = construirNombreUsuario(usuario);

  return {
    ...usuario,
    nombre: nombreNormalizado,
    rol:
      nombresRoles[rolOriginal] ||
      nombresRoles[Number(rolOriginal)] ||
      String(rolOriginal || "").toLowerCase(),
  };
}

function notificarCambioCuenta(perfilAdaptado) {
  if (typeof window === "undefined") return;
  try {
    if (perfilAdaptado) {
      localStorage.setItem("usuario_elite", JSON.stringify(perfilAdaptado));
    } else {
      localStorage.removeItem("usuario_elite");
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
  window.dispatchEvent(
    new CustomEvent("elitegames:cuenta-cambiada", {
      detail: { usuario: perfilAdaptado || null },
    })
  );
}

export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(null);
  const [perfil, setPerfil] = useState(null);
  const [cargandoSesion, setCargandoSesion] = useState(true);

  const cargarPerfil = async () => {
    const usuario = await authService.obtenerPerfil();
    const perfilAdaptado = adaptarPerfil(usuario);

    setPerfil(perfilAdaptado);
    setSesion({
      access_token: obtenerToken(),
      user: perfilAdaptado,
    });
    notificarCambioCuenta(perfilAdaptado);

    return perfilAdaptado;
  };

  useEffect(() => {
    let activo = true;

    const verificarSesion = async () => {
      if (!obtenerToken()) {
        notificarCambioCuenta(null);
        if (activo) setCargandoSesion(false);
        return;
      }

      try {
        await cargarPerfil();
      } catch (error) {
        eliminarToken();
        notificarCambioCuenta(null);
        if (activo) {
          setSesion(null);
          setPerfil(null);
        }
      } finally {
        if (activo) setCargandoSesion(false);
      }
    };

    verificarSesion();

    return () => {
      activo = false;
    };
  }, []);

  const iniciarSesion = async (email, password) => {
    const respuesta = await authService.login({ email, password });
    const tokenRecibido = respuesta?.access_token || respuesta?.token;

    if (!tokenRecibido) {
      throw new Error("El servidor no devolvió un token de acceso válido.");
    }

    guardarToken(tokenRecibido);

    try {
      const usuario = await cargarPerfil();
      return {
        ...respuesta,
        access_token: tokenRecibido,
        user: usuario,
      };
    } catch (error) {
      eliminarToken();
      setSesion(null);
      setPerfil(null);
      notificarCambioCuenta(null);
      throw error;
    }
  };

  const registrarse = async (datosRegistro) => {
    return await authService.register(datosRegistro);
  };

  const cerrarSesion = async () => {
    try {
      if (obtenerToken()) {
        await authService.logout();
      }
    } catch {
      // Limpia la sesión local incluso si el backend rechaza o ya expiró el token
    } finally {
      eliminarToken();
      setSesion(null);
      setPerfil(null);
      notificarCambioCuenta(null);
    }
  };

  const recargarPerfil = async () => {
    if (!obtenerToken()) return null;
    return await cargarPerfil();
  };

  const valor = useMemo(
    () => ({
      sesion,
      usuario: sesion?.user || null,
      perfil,
      rol: perfil?.rol || null,
      cargandoSesion,
      iniciarSesion,
      registrarse,
      cerrarSesion,
      recargarPerfil,
    }),
    [sesion, perfil, cargandoSesion]
  );

  return (
    <AuthContext.Provider value={valor}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const contexto = useContext(AuthContext);

  if (contexto === undefined) {
    throw new Error("useAuth debe usarse dentro de <AuthProvider>");
  }

  return contexto;
}