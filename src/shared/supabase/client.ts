import { env, hasSupabaseConfig } from "../config/env";
import { isSecretSupabaseKey } from "../config/secretKeys";
import type { Database } from "./database.types";

type Functions = Database["public"]["Functions"];
export type RpcName = keyof Functions;

/** Pasado esto sin respuesta, la consulta se da por fallida y la página muestra el aviso. */
export const RPC_TIMEOUT_MS = 12_000;

export class RpcError extends Error {
  constructor(message: string, readonly status?: number) {
    super(message);
    this.name = "RpcError";
  }
}

type RpcConfig = { url: string; key: string; fetcher?: typeof fetch; timeoutMs?: number };

/**
 * Llama a una de las consultas públicas del sistema (database.types.ts) por la API REST de
 * Supabase, igual que lo hace supabase-js: POST a /rest/v1/rpc/<nombre> con la clave pública en
 * `apikey` y `Authorization`. El sitio sólo usa estas tres consultas de lectura y no tiene
 * sesión, así que no carga la librería entera (eran unos 90 KB menos de JavaScript).
 */
export async function callRpc<N extends RpcName>(
  name: N,
  args: Functions[N]["Args"] = {} as Functions[N]["Args"],
  config: RpcConfig = { url: env.supabaseUrl, key: env.supabaseAnonKey }
): Promise<Functions[N]["Returns"]> {
  if (isSecretSupabaseKey(config.key)) {
    throw new RpcError("VITE_SUPABASE_ANON_KEY tiene la clave secreta de Supabase: no se usa en el navegador. Configurá la clave pública anon/publishable.");
  }
  if (config.url === env.supabaseUrl && !hasSupabaseConfig) {
    throw new RpcError("Falta configurar VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY.");
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs ?? RPC_TIMEOUT_MS);
  try {
    const response = await (config.fetcher ?? fetch)(`${config.url.replace(/\/+$/, "")}/rest/v1/rpc/${name}`, {
      method: "POST",
      headers: {
        apikey: config.key,
        Authorization: `Bearer ${config.key}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(args),
      signal: controller.signal,
      cache: "no-store"
    });
    if (!response.ok) throw new RpcError(`La consulta ${name} respondió ${response.status}.`, response.status);
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new RpcError(`La consulta ${name} no devolvió una lista.`);
    return data as Functions[N]["Returns"];
  } catch (error) {
    if (error instanceof RpcError) throw error;
    throw new RpcError(controller.signal.aborted ? `La consulta ${name} tardó demasiado.` : `No se pudo hacer la consulta ${name}.`);
  } finally {
    clearTimeout(timer);
  }
}
