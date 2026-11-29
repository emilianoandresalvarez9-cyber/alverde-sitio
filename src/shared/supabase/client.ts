import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { env, hasSupabaseConfig } from "../config/env";
import { isSecretSupabaseKey } from "../config/secretKeys";
import type { Database } from "./database.types";

/**
 * Cliente tipado contra las dos consultas públicas del sistema (database.types.ts).
 */
export type AppSupabaseClient = SupabaseClient<Database>;

let client: AppSupabaseClient | undefined;

export function getSupabase(): AppSupabaseClient {
  if (isSecretSupabaseKey(env.supabaseAnonKey)) {
    throw new Error("VITE_SUPABASE_ANON_KEY tiene la clave secreta de Supabase: no se usa en el navegador. Configurá la clave pública anon/publishable.");
  }
  if (!hasSupabaseConfig) {
    throw new Error("Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.");
  }

  client ??= createClient<Database>(env.supabaseUrl, env.supabaseAnonKey, {
    // El sitio no tiene inicio de sesión: no guarda ni renueva nada en el equipo del visitante.
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false }
  });

  return client;
}

/**
 * `null` para argumentos de RPC que la función SQL acepta nulos pero que el generador marca como
 * obligatorios (misma limitación que `supabase gen types`).
 */
export const SQL_NULL = null as unknown as never;
