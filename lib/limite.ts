// EFDI — límite de solicitudes contra spam (rutas que usan la cuenta de Pey).
// Ventana deslizante en memoria del servidor: cuenta cuántas veces se usó
// una "llave" (la IP de quien llama, o el celular al que se cobra) en los
// últimos minutos. El celular se guarda solo como huella (hash), nunca
// el número.
// Límite honesto: vive en cada instancia del servidor. Frena el spam
// normal (alguien que manda solicitudes una tras otra); no sustituye un
// límite global en la base de datos si EFDI crece.
import { createHash } from "node:crypto";

const usos = new Map<string, number[]>();

/** Registra un uso y dice si se pasó del límite. */
export function revisarLimite(
  llave: string,
  maximo: number,
  ventanaMs: number,
  ahora = Date.now()
): { permitido: boolean; esperarSegundos: number } {
  const recientes = (usos.get(llave) ?? []).filter((t) => ahora - t < ventanaMs);
  if (recientes.length >= maximo) {
    usos.set(llave, recientes);
    return { permitido: false, esperarSegundos: Math.max(1, Math.ceil((recientes[0] + ventanaMs - ahora) / 1000)) };
  }
  recientes.push(ahora);
  usos.set(llave, recientes);
  // Limpieza ocasional para que el mapa no crezca sin fin.
  if (usos.size > 5000) {
    for (const [k, v] of usos) if (!v.some((t) => ahora - t < ventanaMs)) usos.delete(k);
  }
  return { permitido: true, esperarSegundos: 0 };
}

/** IP de quien llama (Vercel la pone en x-forwarded-for). */
export function ipDe(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "desconocida";
}

/** Huella del celular: sirve para contar sin guardar el número. */
export function huella(texto: string): string {
  return createHash("sha256").update(`efdi:${texto}`).digest("hex").slice(0, 24);
}

/**
 * ¿La petición viene de otra página? Los navegadores mandan "Origin" en
 * un POST; si es de otro sitio, se rechaza (evita que una página ajena
 * use las rutas de EFDI con los visitantes de esa página).
 */
export function deOtroSitio(req: Request): boolean {
  const origen = req.headers.get("origin");
  if (!origen) return false;
  try {
    const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "";
    return new URL(origen).host !== host;
  } catch {
    return true;
  }
}

export const DIEZ_MINUTOS = 10 * 60 * 1000;

/** Mensaje para la persona, en minutos. */
export function mensajeEspera(segundos: number, que: string): string {
  const minutos = Math.ceil(segundos / 60);
  return `Se mandaron muchas ${que} seguidas. Espera ${minutos === 1 ? "1 minuto" : `${minutos} minutos`} e intenta de nuevo.`;
}
