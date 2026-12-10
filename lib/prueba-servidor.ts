// Lectura del modo prueba en el servidor (rutas /api). Ver lib/prueba.ts.
import { cookies } from "next/headers";
import { COOKIE_PRUEBA } from "@/lib/prueba";

/** true si la petición viene del modo prueba: no se usa Pey ni Supabase. */
export function enModoPrueba(): boolean {
  try {
    return cookies().get(COOKIE_PRUEBA)?.value === "1";
  } catch {
    return false; // fuera de una petición (no debería pasar)
  }
}
