// SuperCoDi — cliente de Supabase
// - Cliente (navegador): solo con la clave anónima pública.
// - Servidor (rutas API y webhook): con la clave de servicio si existe,
//   si no con la anónima. La clave de servicio NUNCA va al navegador.
// Si no hay URL/key, la app sigue funcionando con datos locales (lib/store.ts).
// Para activarlo: llena NEXT_PUBLIC_SUPABASE_URL y
// NEXT_PUBLIC_SUPABASE_ANON_KEY en .env.local y ejecuta supabase/schema.sql.

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

export const supabaseActivo = Boolean(url && anonKey);

// Cliente para el navegador (solo anon key, nunca la de servicio).
export const supabase: SupabaseClient | null = supabaseActivo
  ? createClient(url, anonKey)
  : null;

/** ¿Supabase está configurado en el servidor? */
export function supabaseServidorActivo(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
}

let clienteServidor: SupabaseClient | null = null;

/**
 * Cliente para usar SOLO en el servidor (rutas API y webhook).
 * Devuelve null si Supabase no está configurado; quien llama debe
 * hacer fallback a localStorage / log, nunca romper la petición.
 */
export function getSupabaseServidor(): SupabaseClient | null {
  if (clienteServidor) return clienteServidor;
  const serverUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
  const key = serviceKey || anonKey;
  if (!serverUrl || !key) return null;
  clienteServidor = createClient(serverUrl, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return clienteServidor;
}
