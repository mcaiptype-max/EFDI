// EFDI — modo prueba en la MISMA liga que la app real.
// La página de presentación abre la app con ?prueba=1 (el celular de la
// página y el botón "Probar la demo"). El middleware guarda una cookie
// y, mientras exista:
// - el servidor NO llama a Pey ni a Supabase (todo es simulado);
// - el celular guarda sus datos aparte (prefijo "prueba:"), para que los
//   pagos de prueba nunca se mezclen con los reales del negocio.
// ?prueba=0 la borra y regresa a la app real.
export const COOKIE_PRUEBA = "efdi_prueba";

/** ¿Este navegador está en modo prueba? (solo en el navegador) */
export function enPruebaCliente(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie.split("; ").some((c) => c === `${COOKIE_PRUEBA}=1`);
}

/** Nombre de la clave de localStorage: aparte si es modo prueba. */
export function claveLocal(clave: string): string {
  return enPruebaCliente() ? `prueba:${clave}` : clave;
}
