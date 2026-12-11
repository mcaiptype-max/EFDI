// SuperCoDi — integración REAL con Pey (API CoDi)
// Documentación oficial: https://docs.pey.mx
// Endpoint real: POST https://api.pey.mx/codi/qr
// Auth: Authorization: Bearer <PEY_API_KEY>
//
// REGLAS IMPORTANTES:
// 1. Nunca guardamos dinero: Pey no es monedero. El dinero va directo
//    de la cuenta del cliente a la CLABE del negocio, con CoDi (SPEI).
// 2. Sin PEY_API_KEY la app entra en modo DEMO (ver crearCobro).
//    Así el equipo puede probar todo sin cuenta y sin gastar.
// 3. El webhook se verifica con Standard Webhooks (HMAC-SHA256).
//    Si la firma no coincide, se rechaza. Nunca se marca un pago
//    como pagado sin verificar la firma.

import { enModoPrueba } from "@/lib/prueba-servidor";
import { createHmac, timingSafeEqual } from "node:crypto";

export interface CrearCobroInput {
  amount: number; // MXN. 0 = monto libre (el cliente escribe el monto)
  concept: string; // Texto corto que ve quien paga, ej: "Pedido Frutas El Güero"
  bankAccountId?: string; // CLABE del negocio en Pey (opcional en DEMO)
  // Segundos. Según docs.pey.mx/openapi.json: 0 = SIN vencimiento
  // (QR permanente, lo usa el QR fijo v2); si se fija, mínimo 360.
  // El QR dinámico (v1) usa 600 (10 min).
  expiration?: number;
  /** Referencia numérica opcional para Pey. Según openapi.json solo
   *  acepta DÍGITOS, de 1 a 7 (`^[0-9]{1,7}$`). Nuestro folio interno
   *  (ej: SC-20261201-0001) NO cumple ese formato: si llega un valor
   *  inválido, crearCobro() no lo manda a Pey (evita un error 400).
   *  El pago se empareja en el webhook por codiQrId, no por numRef. */
  numRef?: string;
}

/** Expiración del QR fijo (v2): 0 = permanente, sin vencimiento.
 *  Documentado en docs.pey.mx/openapi.json ("Use 0 for no expiration").
 *  Falta probarlo con una API key real. */
export const QR_FIJO_EXPIRACION_SEGUNDOS = 0;

/** Expiración del QR dinámico (v1): 10 minutos. */
export const QR_DINAMICO_EXPIRACION_SEGUNDOS = 600;

/** ¿El numRef cumple el formato de Pey (1 a 7 dígitos)? */
export function numRefValido(numRef?: string | null): numRef is string {
  return typeof numRef === "string" && /^[0-9]{1,7}$/.test(numRef);
}
/** Concepto del QR fijo (v2): lo que ve quien paga en su banco. */
export const QR_FIJO_CONCEPTO = "Pago en mostrador";

export interface CrearCobroResult {
  id: string; // IDC de Banxico / id de Pey (codiQrId)
  qrString: string; // Cadena CoDi para generar el QR
  qrImage?: string | null; // Imagen base64 que devuelve Pey (puede ser null)
  amount: number;
  concept: string;
  modo: "demo" | "real";
  numRef?: string;
}

export const PEY_API_URL = "https://api.pey.mx";
export const PEY_QR_ENDPOINT = `${PEY_API_URL}/codi/qr`;
/** Cobro por mensaje: solicitud de pago CoDi al celular del comprador.
 *  docs.pey.mx/openapi.json: POST /codi/pn "Create Push Notification". */
export const PEY_PN_ENDPOINT = `${PEY_API_URL}/codi/pn`;

/** Tolerancia de tiempo del webhook: 5 minutos (estándar Standard Webhooks). */
export const WEBHOOK_TOLERANCIA_SEGUNDOS = 300;

/** ¿Hay llave real configurada? Solo se lee en el servidor. */
export async function tieneKeyReal(): Promise<boolean> {
  return !(await enModoPrueba()) && Boolean(process.env.PEY_API_KEY);
}

// ---------------------------------------------------------------------------
// Validación del cobro (antes de llamar a Pey, para no mostrar pantalla blanca)
// ---------------------------------------------------------------------------

/** Devuelve un mensaje de error en español, o null si el cobro es válido.
 * amount = 0 significa MONTO LIBRE (QR fijo, v2 principal): el cliente
 * escribe el monto en su banco, como si pagara en efectivo. Por eso 0
 * es válido aquí; solo se rechazan montos negativos o no numéricos.
 * amount > 0 sigue siendo el QR dinámico (v1, pedidos en la app). */
export function validarCobro(amount: number, concept: string): string | null {
  if (!Number.isFinite(amount) || amount < 0) {
    return "Escribe un monto mayor a $0.";
  }
  // Límite NUESTRO para la demo (Pey no documenta un máximo).
  if (amount > 20000) {
    return "Puedes cobrar hasta $20,000 por venta.";
  }
  if (!concept || !concept.trim()) {
    return "Escribe qué vendiste, por ejemplo: 2 kg de fresa.";
  }
  if (concept.trim().length > 40) {
    return "Usa 40 letras o menos. Es lo que tu cliente ve en su banco.";
  }
  return null;
}

/** Traduce un error HTTP de Pey a un mensaje claro en español. */
export function mensajeErrorPey(status: number, detalle: string): string {
  // El detalle técnico (código HTTP, texto de Pey) va solo al log del
  // servidor. Al vendedor se le dice qué pasó y qué hacer, sin jerga.
  console.error(`[Pey] error ${status}: ${detalle.slice(0, 300)}`);
  switch (status) {
    case 400:
      return "No se pudo crear el QR. Revisa el monto e intenta de nuevo.";
    case 401:
      return "No pudimos conectar tu cuenta de cobro. Avísale a quien te instaló EFDI.";
    case 403:
      return "Tu cuenta para cobrar todavía no está activa (tarda unos 5 días hábiles). Mientras, puedes usar el modo de prueba.";
    case 429:
      return "Hay muchos cobros al mismo tiempo. Espera un minuto e intenta de nuevo.";
    default:
      return "El servicio de cobro no responde. Intenta de nuevo en un minuto.";
  }
}

// ---------------------------------------------------------------------------
// Crear cobro CoDi con Pey
// ---------------------------------------------------------------------------

/** Página a la que llevan los QR de prueba (y los de las capturas). */
export const URL_HOLA = `${(process.env.NEXT_PUBLIC_APP_URL || "https://efdi.vercel.app").replace(/\/$/, "")}/hola`;

export async function crearCobro(input: CrearCobroInput): Promise<CrearCobroResult> {
  const apiKey = (await enModoPrueba()) ? undefined : process.env.PEY_API_KEY;

  // --- MODO DEMO: sin llave, QR simulado ---
  if (!apiKey) {
    const id = `demo-${Date.now().toString(36)}`;
    return {
      id,
      // QR de prueba: es una liga a /hola. Si alguien lo escanea con la
      // cámara (en la presentación, en el video o en la app de prueba) ve
      // una página de bienvenida, nunca un cobro. El escáner de EFDI lo
      // reconoce como QR de cobro de prueba.
      qrString: `${URL_HOLA}?qr=${encodeURIComponent(id)}`,
      qrImage: null,
      amount: input.amount,
      concept: input.concept,
      modo: "demo",
      numRef: input.numRef,
    };
  }

  // --- MODO REAL: API de Pey ---
  const res = await fetch(PEY_QR_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      amount: input.amount,
      concept: input.concept.slice(0, 40),
      ...(input.bankAccountId ? { bankAccountId: input.bankAccountId } : {}),
      // Solo se manda si cumple el formato de Pey (1 a 7 dígitos).
      ...(numRefValido(input.numRef) ? { numRef: input.numRef } : {}),
      // 0 = permanente (QR fijo). Si no viene, 10 min (QR dinámico).
      expiration: input.expiration ?? QR_DINAMICO_EXPIRACION_SEGUNDOS,
    }),
  });

  if (!res.ok) {
    const texto = await res.text().catch(() => "");
    throw new Error(mensajeErrorPey(res.status, texto));
  }

  const data = await res.json();
  // Pey devuelve el id del QR (codiQrId) en `id` o en `codiQrId`.
  const id = String(data.id ?? data.codiQrId ?? data.qrId ?? "");
  if (!id || !data.qrString) {
    console.error("[Pey] respuesta sin qrString", data);
    throw new Error("No se pudo crear el QR. Intenta de nuevo.");
  }
  return {
    id,
    qrString: data.qrString,
    qrImage: data.qrImage ?? null,
    amount: input.amount,
    concept: input.concept,
    modo: "real",
    numRef: input.numRef,
  };
}

// ---------------------------------------------------------------------------
// Verificación del webhook — Standard Webhooks (HMAC-SHA256)
// ---------------------------------------------------------------------------
// Especificación (https://www.standardwebhooks.com):
//   - Cabeceras: webhook-id, webhook-timestamp, webhook-signature.
//   - Contenido firmado: "{webhook-id}.{webhook-timestamp}.{cuerpo crudo}"
//   - Clave: se quita el prefijo "whsec_" del secreto y se decodifica
//     en base64; esos bytes son la clave HMAC.
//   - Firma: HMAC-SHA256 del contenido firmado, en base64, con el
//     formato "v1,<base64>". Puede haber varias entradas separadas por
//     espacio (rotación de secreto): basta con que una coincida.
//   - Se rechaza si el timestamp tiene más de 5 minutos de diferencia.
// El cuerpo debe ser el texto crudo tal como llegó, sin volver a
// serializar el JSON (cambiaría espacios/orden y rompería la firma).
// ---------------------------------------------------------------------------

export interface CabecerasWebhook {
  firma: string | null;
  id: string | null;
  timestamp: string | null;
}

export function leerCabecerasWebhook(req: Request): CabecerasWebhook {
  return {
    firma: req.headers.get("webhook-signature"),
    id: req.headers.get("webhook-id"),
    timestamp: req.headers.get("webhook-timestamp"),
  };
}

/** Convierte el secreto de Pey a los bytes de la clave HMAC. */
function derivarClaveHmac(secreto: string): Buffer {
  const sinPrefijo = secreto.startsWith("whsec_") ? secreto.slice("whsec_".length) : secreto;
  // Si es base64 válido, se decodifica (caso estándar whsec_...).
  // Si no, se usa el texto tal cual en UTF-8 (compatibilidad con
  // secretos que Pey entregue sin codificar en base64).
  try {
    const decodificado = Buffer.from(sinPrefijo, "base64");
    if (decodificado.length > 0 && decodificado.toString("base64") === sinPrefijo.replace(/=+$/, "") + "=".repeat((4 - (sinPrefijo.length % 4)) % 4)) {
      return decodificado;
    }
    // Si el round-trip no coincide, puede ser base64 sin padding.
    if (decodificado.length >= 16) return decodificado;
  } catch {
    // Cae al uso del texto en crudo.
  }
  return Buffer.from(secreto, "utf8");
}

/** Comparación en tiempo constante para no filtrar la firma por timing. */
function comparacionSegura(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Verifica de verdad la firma de un webhook de Pey.
 * Devuelve { valido: true } solo si todo coincide.
 * Nunca devuelve true si falta el secreto, la firma, el id o el timestamp.
 */
export function verificarFirmaWebhook(
  cuerpoCrudo: string,
  cabeceras: CabecerasWebhook,
  secreto?: string
): { valido: boolean; error?: string } {
  const secretoReal = secreto ?? process.env.PEY_WEBHOOK_SECRET ?? "";
  if (!secretoReal) return { valido: false, error: "Falta PEY_WEBHOOK_SECRET." };
  if (!cabeceras.firma) return { valido: false, error: "Falta la cabecera webhook-signature." };
  if (!cabeceras.id) return { valido: false, error: "Falta la cabecera webhook-id." };
  if (!cabeceras.timestamp) return { valido: false, error: "Falta la cabecera webhook-timestamp." };

  const ts = Number(cabeceras.timestamp);
  if (!Number.isFinite(ts)) return { valido: false, error: "webhook-timestamp no es un número." };
  const ahora = Math.floor(Date.now() / 1000);
  if (Math.abs(ahora - ts) > WEBHOOK_TOLERANCIA_SEGUNDOS) {
    return { valido: false, error: "El webhook es demasiado viejo (posible replay). Se rechaza." };
  }

  const contenidoFirmado = `${cabeceras.id}.${cabeceras.timestamp}.${cuerpoCrudo}`;
  const clave = derivarClaveHmac(secretoReal);
  const esperado = createHmac("sha256", clave).update(contenidoFirmado, "utf8").digest("base64");

  // La cabecera puede traer varias firmas separadas por espacio (rotación).
  const firmas = cabeceras.firma.split(" ").map((s) => s.trim()).filter(Boolean);
  for (const firma of firmas) {
    if (!firma.startsWith("v1,")) continue;
    if (comparacionSegura(firma.slice(3), esperado)) return { valido: true };
  }
  return { valido: false, error: "La firma del webhook no coincide." };
}

// ---------------------------------------------------------------------------
// Interpretar el evento de Pey (payload real de docs.pey.mx)
// ---------------------------------------------------------------------------
// Ejemplo real que envía Pey:
// {
//   "amount": 150, "apiKeyId": "01M3Q...", "codiQrId": "01HXYZQR...",
//   "concept": "Pedido #12345", "datePaid": 1790724818, "numRef": "12345",
//   "transactionId": "01HXYZTXN...", "type": "codi.qr.payment_received"
// }
// ---------------------------------------------------------------------------

export interface EventoPey {
  type?: string;
  codiQrId?: string;
  transactionId?: string;
  amount?: number;
  concept?: string;
  numRef?: string;
  datePaid?: number;
  status?: string;
  [clave: string]: unknown;
}

/** ¿Este evento indica que el pago ya se completó? Solo así se marca pagado. */
export function esPagoCompletado(evento: EventoPey): boolean {
  const tipo = String(evento.type ?? "").toLowerCase();
  if (tipo === "codi.qr.payment_received") return true;
  if (tipo.includes("payment_received") || tipo.includes("payment.completed") || tipo.includes("payment.paid")) return true;
  const estado = String(evento.status ?? "").toLowerCase();
  if (estado === "paid" || estado === "completed" || estado === "pagado") return true;
  return false;
}

export function parsearEventoPey(payload: unknown): EventoPey {
  if (payload && typeof payload === "object") return payload as EventoPey;
  return {};
}

// ---------------------------------------------------------------------------
// Cobro por mensaje (CoDi push): la solicitud llega a la app del banco del
// comprador, en su mismo celular, y él la aprueba ahí. EFDI nunca toca el
// dinero ni guarda datos bancarios: solo manda monto, celular y concepto.
// Verificado en docs.pey.mx/openapi.json (POST /codi/pn):
//   amount > 0 (máx. 1,000,000), phoneNumber de 10 dígitos (obligatorios);
//   concept, expiration (mín. 360, por defecto 360), numRef (1-7 dígitos),
//   bankAccountId y metadata opcionales. Respuesta: transactionId y codiId.
// SIN VERIFICAR: el tipo de webhook que manda Pey al pagarse (la doc no
// lo nombra; esPagoCompletado acepta cualquier "...payment_received").
// ---------------------------------------------------------------------------

export const COBRO_CELULAR_EXPIRACION_SEGUNDOS = 600; // 10 minutos

export interface CrearCobroCelularInput {
  amount: number;
  phoneNumber: string; // 10 dígitos, sin +52
  concept: string;
  bankAccountId?: string;
  expiration?: number;
}

export interface CrearCobroCelularResult {
  transactionId: string; // ULID de Pey para seguir el pago
  codiId?: string; // Folio CoDi de 20 dígitos (Banxico)
  amount: number;
  concept: string;
  modo: "demo" | "real";
}

/** Celular mexicano de 10 dígitos (sin +52 ni espacios). */
export function celularValido(tel: string): boolean {
  return /^[0-9]{10}$/.test(tel);
}

/** Quita espacios, guiones y un +52 inicial. */
export function limpiarCelular(tel: string): string {
  const solo = String(tel ?? "").replace(/[^0-9]/g, "");
  return solo.length === 12 && solo.startsWith("52") ? solo.slice(2) : solo;
}

export function validarCobroCelular(amount: number, phoneNumber: string, concept: string): string | null {
  if (!Number.isFinite(amount) || amount <= 0) return "Escribe un monto mayor a $0.";
  if (amount > 20000) return "Puedes pagar hasta $20,000 por compra."; // límite nuestro, igual que validarCobro
  if (!celularValido(phoneNumber)) return "Escribe tu celular de 10 dígitos, sin +52.";
  if (!concept?.trim()) return "Falta decir qué estás pagando.";
  return null;
}

export async function crearCobroCelular(input: CrearCobroCelularInput): Promise<CrearCobroCelularResult> {
  const apiKey = (await enModoPrueba()) ? undefined : process.env.PEY_API_KEY;
  if (!apiKey) {
    // DEMO: no se manda nada a ningún banco.
    return {
      transactionId: `demo-pn-${Date.now().toString(36)}`,
      amount: input.amount,
      concept: input.concept,
      modo: "demo",
    };
  }
  const res = await fetch(PEY_PN_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      amount: input.amount,
      phoneNumber: input.phoneNumber,
      concept: input.concept.slice(0, 40),
      expiration: Math.max(360, input.expiration ?? COBRO_CELULAR_EXPIRACION_SEGUNDOS),
      ...(input.bankAccountId ? { bankAccountId: input.bankAccountId } : {}),
    }),
  });
  if (!res.ok) {
    const texto = await res.text().catch(() => "");
    throw new Error(mensajeErrorPey(res.status, texto));
  }
  const data = await res.json();
  const transactionId = String(data.transactionId ?? data.id ?? "");
  if (!transactionId) {
    console.error("[Pey] cobro por mensaje sin transactionId", data);
    throw new Error("No se pudo enviar la solicitud de pago. Intenta de nuevo.");
  }
  return {
    transactionId,
    codiId: data.codiId ? String(data.codiId) : undefined,
    amount: input.amount,
    concept: input.concept,
    modo: "real",
  };
}
