import api, { guardarToken, eliminarToken } from "./http";

function obtenerMensajeError(error, mensajePorDefecto) {
  const detail = error?.response?.data?.detail;

  if (Array.isArray(detail)) {
    return detail
      .map((item) => item?.msg || JSON.stringify(item))
      .join(" | ");
  }

  return (
    detail ||
    error?.response?.data?.message ||
    error?.message ||
    mensajePorDefecto
  );
}

const authService = {
  async login(credentials) {
    try {
      const response = await api.post("/auth/login", credentials);
      const data = response.data;
      const token = data?.access_token || data?.token;

      if (token) {
        guardarToken(token);
      }

      return data;
    } catch (error) {
      throw new Error(
        obtenerMensajeError(error, "No fue posible iniciar sesión.")
      );
    }
  },

  async register(userData) {
    try {
      const response = await api.post("/auth/register", userData);
      return response.data;
    } catch (error) {
      throw new Error(
        obtenerMensajeError(error, "No fue posible registrar el usuario.")
      );
    }
  },

  async obtenerPerfil() {
    try {
      const response = await api.get("/auth/me");
      return response.data;
    } catch (error) {
      throw new Error(
        obtenerMensajeError(error, "No fue posible obtener el perfil.")
      );
    }
  },

  async logout() {
    try {
      const response = await api.post("/auth/logout");
      return response.data;
    } catch (error) {
      throw new Error(
        obtenerMensajeError(error, "No fue posible cerrar sesión.")
      );
    } finally {
      eliminarToken();
    }
  },
};

export default authService;