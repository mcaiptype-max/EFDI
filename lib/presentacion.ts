// EFDI — datos de la página de presentación (/). Lo que Max actualiza
// antes de enviar al hackatón está aquí, sin tocar el diseño.

/** Liga del video de la demo. Sirve YouTube (mejor "No listado") o
 *  Google Drive ("Cualquier persona con el enlace"). Vacía = la sección
 *  del video no aparece. */
export const VIDEO_URL = "";

export const REPO_URL = "https://github.com/mcaiptype-max/EFDI";

/** Fecha de la lista "Qué ya funciona". Cámbiala cuando la actualices. */
export const ESTADO_FECHA = "9 de diciembre de 2026";

/** Qué ya se probó y qué falta. Cambia "pendiente" por "probado" (y el
 *  texto) cuando hagas los pagos reales de $1. */
export const ESTADO: { texto: string; estado: "probado" | "pendiente" }[] = [
  { texto: "Flujo completo en modo prueba: crear el QR, recibir el aviso de pago, ver Cobros y pagar desde Compro.", estado: "probado" },
  { texto: "Pantallas revisadas con teclado, lector de pantalla y a 320 px de ancho.", estado: "probado" },
  { texto: "Cuenta de Pey activa con la CLABE del negocio.", estado: "probado" },
  { texto: "Pago real con CoDi al QR del mostrador, con monto libre ($0.01 y luego $1).", estado: "pendiente" },
  { texto: "Que el aviso de Pey (webhook) registre ese pago con su monto real en el panel.", estado: "pendiente" },
  { texto: "Cobro por mensaje: solicitud CoDi al celular del cliente con un banco real.", estado: "pendiente" },
];

/** Convierte una liga de YouTube o Drive en la de "insertar". */
export function videoParaInsertar(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.includes("youtube.com")) {
      const id = u.searchParams.get("v") ?? u.pathname.split("/").pop();
      return id ? `https://www.youtube-nocookie.com/embed/${id}` : null;
    }
    if (u.hostname.includes("drive.google.com")) {
      const m = u.pathname.match(/\/file\/d\/([^/]+)/);
      return m ? `https://drive.google.com/file/d/${m[1]}/preview` : null;
    }
  } catch {
    return null;
  }
  return null;
}
