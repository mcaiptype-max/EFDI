// EFDI — datos de la página de presentación (/). Lo que Max actualiza
// antes de enviar al hackatón está aquí, sin tocar el diseño.

/** Liga del video de la demo. Sirve YouTube (mejor "No listado") o
 *  Google Drive ("Cualquier persona con el enlace"). Vacía = la sección
 *  del video no aparece. */
export const VIDEO_URL = "";

export const REPO_URL = "https://github.com/mcaiptype-max/EFDI";

/** Fecha de la lista "Qué ya funciona". Cámbiala cuando la actualices. */
export const ESTADO_FECHA = "10 de diciembre de 2026";

/** Qué ya se probó y qué falta. Cambia "pendiente" por "probado" (y el
 *  texto) cuando lo pruebes. */
export const ESTADO: { texto: string; estado: "probado" | "pendiente" }[] = [
  { texto: "Pago real con CoDi al QR del mostrador, con monto libre: el cliente pagó desde la app de su banco.", estado: "probado" },
  { texto: "Aviso firmado de Pey (webhook) verificado y guardado: el pago aparece solo en el panel del negocio.", estado: "probado" },
  { texto: "Cobro por mensaje real: escanear con EFDI, recibir la solicitud en el banco, aprobarla y verla confirmada.", estado: "probado" },
  { texto: "Flujo completo en modo prueba, sin dinero: crear el QR, simular pagos, ver Cobros y pagar desde Compro.", estado: "probado" },
  { texto: "Pantallas revisadas con teclado, lector de pantalla y a 320 px de ancho.", estado: "probado" },
  { texto: "Que cada negocio registre su propia CLABE (la API de Pey ya lo permite con POST /bank-account). Hoy el piloto cobra a una sola cuenta.", estado: "pendiente" },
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
