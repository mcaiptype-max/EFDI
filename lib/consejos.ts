// EFDI — Consejos de primera vez.
// Cada pantalla explica lo importante UNA vez (un consejo corto). Al
// tocar "Entendido" ya no vuelve a salir en este celular. El botón "?"
// del encabezado y "Ver consejos otra vez" (Ajustes / Cuenta) los
// regresan todos.
import { claveLocal } from "@/lib/prueba";

const KEY = "efdi:consejos-vistos";
export const EVENTO_CONSEJOS = "efdi:consejos";

function leer(): string[] {
  try {
    const crudo = localStorage.getItem(claveLocal(KEY));
    const lista = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(lista) ? lista.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function consejoVisto(id: string): boolean {
  return leer().includes(id);
}

export function marcarConsejo(id: string) {
  try {
    const vistos = new Set(leer());
    vistos.add(id);
    localStorage.setItem(claveLocal(KEY), JSON.stringify(Array.from(vistos)));
  } catch {
    // Sin almacenamiento: el consejo solo se oculta en esta visita.
  }
}

/** Vuelve a mostrar todos los consejos (botón "?" y Ajustes / Cuenta). */
export function repetirConsejos() {
  try {
    localStorage.removeItem(claveLocal(KEY));
  } catch {
    /* sin almacenamiento */
  }
  window.dispatchEvent(new Event(EVENTO_CONSEJOS));
}
