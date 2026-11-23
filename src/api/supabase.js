import { createClient } from "@supabase/supabase-js";

/**
 * Cliente único de Supabase para Elite Games.
 * Lee las credenciales desde las variables de entorno de Vite (.env).
 */
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  // eslint-disable-next-line no-console
  console.error(
    "Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY / VITE_SUPABASE_PUBLISHABLE_KEY en el archivo .env"
  );
}

export const supabase = createClient(supabaseUrl || "", supabaseKey || "");

/**
 * Roles de usuario en Elite Games.
 */
export const ROLES = {
  ADMIN: "admin",
  ADMINISTRADOR: "administrador",
  USUARIO: "usuario",
  CLIENTE: "cliente",
};
