// EFDI — datos de la página de presentación (/). Lo que Max actualiza
// antes de enviar al hackatón está aquí, sin tocar el diseño.

/** Liga del video "Mira cómo funciona" (sale justo después de la
 *  portada). Pega aquí la liga de YouTube tal cual la copias: sirve la
 *  normal (youtube.com/watch?v=...), la corta (youtu.be/...) y Shorts.
 *  Súbelo como "No listado" para que solo lo vea quien tenga la liga.
 *  Vacía = la sección del video no aparece. */
export const VIDEO_URL = "https://youtu.be/K1Ia6SeLbPg";

export const REPO_URL = "https://github.com/mcaiptype-max/EFDI";

/** Fecha de la lista "Qué ya funciona". Cámbiala cuando la actualices. */
export const ESTADO_FECHA = "15 de diciembre de 2026";

/** Qué ya se probó y qué falta. Cambia "pendiente" por "probado" (y el
 *  texto) cuando lo pruebes. */
export const ESTADO: { texto: string; estado: "probado" | "pendiente" }[] = [
  { texto: "Pago real con CoDi al QR del mostrador, con monto libre: el cliente pagó desde la app de su banco.", estado: "probado" },
  { texto: "Aviso firmado de Pey (webhook) verificado y guardado: el pago aparece solo en el panel del negocio.", estado: "probado" },
  { texto: "Cobro por mensaje real: escanear con EFDI, recibir la solicitud en el banco, aprobarla y verla confirmada.", estado: "probado" },
  { texto: "Cobro real con QR de monto exacto: el negocio escribe la cantidad y el cliente solo confirma en su banco.", estado: "probado" },
  { texto: "Flujo completo en modo prueba, sin dinero: crear el QR, simular pagos, ver Cobros y pagar desde Compro.", estado: "probado" },
  { texto: "Pantallas revisadas con teclado, lector de pantalla y a 320 px de ancho.", estado: "probado" },
  { texto: "Pagos protegidos: solo el aviso firmado de Pey marca un pago como pagado y nadie puede cambiar el monto de un cobro. Con pruebas automáticas.", estado: "probado" },
  { texto: "Límite contra spam en las solicitudes de cobro y 0 vulnerabilidades conocidas en las dependencias.", estado: "probado" },
];

/** Convierte una liga de YouTube (normal, corta, Shorts o embed) o de
 *  Google Drive en la liga para insertarla en la página. */
export function videoParaInsertar(url: string): string | null {
  if (!url) return null;
  try {
    const u = new URL(url.trim());
    const yt = (id: string | null | undefined) => (id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0` : null);
    if (u.hostname.includes("youtu.be")) return yt(u.pathname.slice(1).split("/")[0]);
    if (u.hostname.includes("youtube.com")) {
      const partes = u.pathname.split("/").filter(Boolean); // watch | shorts/ID | embed/ID | live/ID
      if (partes[0] === "watch") return yt(u.searchParams.get("v"));
      if (["shorts", "embed", "live"].includes(partes[0])) return yt(partes[1]);
      return null;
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

/** Los YouTube Shorts son verticales: se muestran como celular. */
export function videoVertical(url: string): boolean {
  return /youtube\.com\/shorts\//.test(url);
}
