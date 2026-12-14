// SuperCoDi — capa de datos del servidor (Supabase)
// SOLO se usa en el servidor (rutas API y webhook). Nunca se importa
// desde un componente "use client": la clave de servicio no debe
// llegar al navegador.
// Si Supabase no está configurado, cada función devuelve null y quien
// llama hace fallback a localStorage (modo DEMO). Con Supabase
// configurado, TODO va a Supabase: pagos, pedidos y splits.
// Esquema en supabase/schema.sql. Nombres de tablas y columnas:
// users, merchants (slug, bank_account_id), products, orders,
// payments (folio único, pey_id, order_id, status, paid_at),
// splits, webhook_events (idempotencia del webhook).

import { createHash, randomBytes } from "node:crypto";
import { enModoPrueba } from "@/lib/prueba-servidor";
import { getSupabaseServidor } from "./supabase";
import type { Order, Payment, Split, EstadoPedido } from "./types";

/** ¿Hay Supabase configurado en el servidor? */
export async function dbActivo(): Promise<boolean> {
  // Modo prueba: nada se lee ni se guarda en Supabase (ver lib/prueba.ts).
  if (await enModoPrueba()) return false;
  return getSupabaseServidor() !== null;
}

// --- Conversión fila de Supabase -> tipos de la app -----------------------

function filaAPago(fila: Record<string, unknown>, merchantNombre = ""): Payment {
  return {
    id: String(fila.folio ?? fila.id ?? ""),
    peyId: (fila.pey_id as string | null) ?? undefined,
    orderId: (fila.order_id as string | null) ?? undefined,
    merchantNombre,
    concept: String(fila.concept ?? ""),
    amount: Number(fila.amount ?? 0),
    status: (fila.status as Payment["status"]) ?? "pendiente",
    qrString: (fila.qr_string as string | null) ?? undefined,
    modo: (fila.modo as Payment["modo"]) ?? "demo",
    createdAt: String(fila.created_at ?? new Date().toISOString()),
    paidAt: (fila.paid_at as string | null) ?? undefined,
  };
}

function filaAPedido(fila: Record<string, unknown>, merchantSlug: string, merchantNombre: string): Order {
  const items = Array.isArray(fila.items) ? fila.items : [];
  return {
    id: String(fila.id ?? ""),
    merchantId: merchantSlug,
    merchantNombre,
    cliente: String(fila.cliente_nombre ?? "Cliente"),
    items: items as Order["items"],
    total: Number(fila.total ?? 0),
    estado: (fila.estado as EstadoPedido) ?? "pendiente",
    tipo: (fila.tipo as Order["tipo"]) ?? "recoger",
    createdAt: String(fila.created_at ?? new Date().toISOString()),
  };
}

async function resolverMerchant(slug: string): Promise<{ id: string; nombre: string } | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  const { data } = await db.from("merchants").select("id, nombre").eq("slug", slug).maybeSingle();
  if (!data) return null;
  return { id: String(data.id), nombre: String(data.nombre) };
}

async function mapaMerchants(): Promise<Map<string, { id: string; nombre: string; slug: string }>> {
  const mapa = new Map<string, { id: string; nombre: string; slug: string }>();
  const db = getSupabaseServidor();
  if (!db) return mapa;
  const { data } = await db.from("merchants").select("id, slug, nombre");
  for (const m of data ?? []) {
    mapa.set(String(m.id), { id: String(m.id), nombre: String(m.nombre), slug: String(m.slug) });
  }
  return mapa;
}

// --- Pagos ------------------------------------------------------------------

export async function crearPago(pago: Payment, pedidoDbId?: string | null): Promise<Payment | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  // Resolvemos el merchant por nombre/slug si viene en el pago; si no,
  // se guarda sin merchant_id y el folio sigue siendo la clave.
  let merchantId: string | null = null;
  let merchantNombre = pago.merchantNombre;
  // El merchantId del cliente es el slug (ej: frutas-el-guero).
  const slug = (pago as unknown as { merchantId?: string }).merchantId;
  if (slug) {
    const resuelto = await resolverMerchant(slug);
    if (resuelto) { merchantId = resuelto.id; merchantNombre = resuelto.nombre; }
  }
  // order_id en Supabase es UUID. El id local del cliente
  // (ej: "pedido-abc") NO es UUID y rompería la FK: solo se usa
  // si es un UUID válido (el que devuelve crearPedido).
  const esUuid = (v: string | null | undefined): v is string =>
    !!v && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  const orderIdDb = esUuid(pedidoDbId) ? pedidoDbId : esUuid(pago.orderId) ? pago.orderId : null;
  // SEGURIDAD: esta función la usa /api/pagos/guardar, que cualquiera
  // puede llamar. Por eso:
  //  - Un pago NUEVO siempre entra como "pendiente" y sin fecha de pago:
  //    solo el webhook firmado de Pey lo marca "pagado" (marcarPagado...).
  //  - Si el folio YA existe, nunca se cambian monto, concepto ni estado.
  //    Solo se actualiza el QR (pey_id y qr_string) mientras siga
  //    pendiente: es lo que hace la app al regenerar un QR vencido.
  //    Así nadie puede inventar un pago ni cambiar el monto de uno real.
  const { data: existente, error: errorLectura } = await db
    .from("payments")
    .select("*")
    .eq("folio", pago.id)
    .maybeSingle();
  if (errorLectura) { console.error("[db] crearPago (leer):", errorLectura.message); return null; }

  if (existente) {
    const fila = existente as unknown as Record<string, unknown>;
    if (fila.status !== "pendiente") return filaAPago(fila, merchantNombre);
    const cambios: Record<string, unknown> = {};
    if (pago.peyId) cambios.pey_id = pago.peyId;
    if (pago.qrString) cambios.qr_string = pago.qrString;
    if (!fila.order_id && orderIdDb) cambios.order_id = orderIdDb;
    if (Object.keys(cambios).length === 0) return filaAPago(fila, merchantNombre);
    const { data, error } = await db
      .from("payments")
      .update(cambios)
      .eq("folio", pago.id)
      .eq("status", "pendiente")
      .select()
      .maybeSingle();
    if (error) { console.error("[db] crearPago (actualizar QR):", error.message); return null; }
    return filaAPago((data ?? fila) as unknown as Record<string, unknown>, merchantNombre);
  }

  const { data, error } = await db
    .from("payments")
    .insert({
      folio: pago.id,
      pey_id: pago.peyId ?? null,
      order_id: orderIdDb,
      merchant_id: merchantId,
      concept: pago.concept,
      amount: pago.amount,
      status: "pendiente",
      modo: pago.modo === "demo" ? "demo" : "real",
      qr_string: pago.qrString ?? null,
      paid_at: null,
    })
    .select()
    .single();
  if (error) { console.error("[db] crearPago:", error.message); return null; }
  return filaAPago(data as unknown as Record<string, unknown>, merchantNombre);
}

export async function buscarPagoPorId(folio: string): Promise<Payment | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  const { data, error } = await db.from("payments").select("*").eq("folio", folio).maybeSingle();
  if (error || !data) return null;
  const mapa = await mapaMerchants();
  const nombre = data.merchant_id ? mapa.get(String(data.merchant_id))?.nombre ?? "" : "";
  return filaAPago(data as unknown as Record<string, unknown>, nombre);
}

export async function buscarPagoPorPeyId(peyId: string): Promise<Payment | null> {
  const db = getSupabaseServidor();
  if (!db || !peyId) return null;
  // Un codiQrId puede tener VARIOS pagos cuando es un QR fijo (v2):
  // por eso se toma el más reciente PENDIENTE (el cobro dinámico en
  // espera). Los pagos de QR fijo ya pagados se listan aparte con
  // listarPagosPorPeyId y nunca se buscan con esta función para
  // marcarlos pagados (el webhook crea uno nuevo por cada cobro).
  const { data, error } = await db
    .from("payments")
    .select("*")
    .eq("pey_id", peyId)
    .eq("status", "pendiente")
    .order("created_at", { ascending: false })
    .limit(1);
  if (error || !data || data.length === 0) return null;
  const mapa = await mapaMerchants();
  const fila = data[0] as unknown as Record<string, unknown>;
  const nombre = fila.merchant_id ? mapa.get(String(fila.merchant_id))?.nombre ?? "" : "";
  return filaAPago(fila, nombre);
}

/** Todos los pagos (pagados) que llegaron a un codiQrId, el más reciente primero.
 *  Es la lista en vivo del QR fijo (v2). */
export async function listarPagosPorPeyId(peyId: string): Promise<Payment[] | null> {
  const db = getSupabaseServidor();
  if (!db || !peyId) return null;
  const { data, error } = await db
    .from("payments")
    .select("*")
    // Pagos al QR (pey_id) y cobros por mensaje hechos al escanear este
    // mismo QR con EFDI (folio "QP-<codiQrId>-...", ver /negocio/qr-...).
    .or(`pey_id.eq.${peyId.replace(/[^A-Za-z0-9]/g, "")},folio.like.QP-${peyId.replace(/[^A-Za-z0-9]/g, "")}-*`)
    .eq("status", "pagado")
    .order("paid_at", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) { console.error("[db] listarPagosPorPeyId:", error.message); return null; }
  const mapa = await mapaMerchants();
  return (data ?? []).map((f) => {
    const r = f as unknown as Record<string, unknown>;
    return filaAPago(r, r.merchant_id ? mapa.get(String(r.merchant_id))?.nombre ?? "" : "");
  });
}

export async function listarPagos(): Promise<Payment[] | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  const { data, error } = await db.from("payments").select("*").order("created_at", { ascending: false }).limit(50);
  if (error) { console.error("[db] listarPagos:", error.message); return null; }
  const mapa = await mapaMerchants();
  return (data ?? []).map((f) => {
    const r = f as unknown as Record<string, unknown>;
    return filaAPago(r, r.merchant_id ? mapa.get(String(r.merchant_id))?.nombre ?? "" : "");
  });
}

/**
 * Marca un pago como pagado. IDEMPOTENTE: si ya estaba pagado, no lo
 * vuelve a actualizar ni avanza el pedido dos veces.
 * Devuelve { pago, yaPagado } o null si no se encontró / no hay DB.
 */
export async function marcarPagoPagado(
  identificador: { peyId?: string; folio?: string }
): Promise<{ pago: Payment; yaPagado: boolean } | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  let pago = identificador.peyId ? await buscarPagoPorPeyId(identificador.peyId) : null;
  if (!pago && identificador.folio) pago = await buscarPagoPorId(identificador.folio);
  if (!pago) return null;
  if (pago.status === "pagado") return { pago, yaPagado: true };

  const { data, error } = await db
    .from("payments")
    .update({ status: "pagado", paid_at: new Date().toISOString() })
    .eq("folio", pago.id)
    .eq("status", "pendiente")
    .select()
    .maybeSingle();
  if (error) { console.error("[db] marcarPagoPagado:", error.message); return null; }
  // Si otro proceso ya lo marcó entre la lectura y la actualización,
  // el update no devuelve fila: lo volvemos a leer para confirmar.
  const actualizado = data
    ? filaAPago(data as unknown as Record<string, unknown>, pago.merchantNombre)
    : await buscarPagoPorId(pago.id);
  if (!actualizado) return null;

  // El pedido pasa de "pendiente" a "pagado" (recibido, por preparar).
  // Si ya estaba en preparación o más avanzado, NO se regresa.
  if (actualizado.orderId) {
    await db.from("orders").update({ estado: "pagado" }).eq("id", actualizado.orderId).eq("estado", "pendiente");
  }
  return { pago: actualizado, yaPagado: false };
}

// --- Pedidos ----------------------------------------------------------------

export async function crearPedido(pedido: Order): Promise<{ id: string; pedido: Order } | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  const resuelto = await resolverMerchant(pedido.merchantId);
  if (!resuelto) { console.error("[db] crearPedido: negocio no encontrado en Supabase:", pedido.merchantId); return null; }
  const { data, error } = await db
    .from("orders")
    .insert({
      merchant_id: resuelto.id,
      cliente_nombre: pedido.cliente,
      items: pedido.items,
      total: pedido.total,
      estado: "pendiente",
      tipo: pedido.tipo,
    })
    .select()
    .single();
  if (error) { console.error("[db] crearPedido:", error.message); return null; }
  const creado = filaAPedido(data as unknown as Record<string, unknown>, pedido.merchantId, resuelto.nombre);
  return { id: creado.id, pedido: creado };
}

export async function listarPedidos(merchantSlug?: string): Promise<Order[] | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  let query = db.from("orders").select("*").order("created_at", { ascending: false }).limit(50);
  if (merchantSlug) {
    const resuelto = await resolverMerchant(merchantSlug);
    if (!resuelto) return [];
    query = query.eq("merchant_id", resuelto.id);
  }
  const { data, error } = await query;
  if (error) { console.error("[db] listarPedidos:", error.message); return null; }
  const mapa = await mapaMerchants();
  return (data ?? []).map((f) => {
    const r = f as unknown as Record<string, unknown>;
    const m = mapa.get(String(r.merchant_id));
    return filaAPedido(r, m?.slug ?? "", m?.nombre ?? "");
  });
}

export async function listarPedidosPorMerchant(merchantSlug: string): Promise<Order[] | null> {
  return listarPedidos(merchantSlug);
}

const SIGUIENTE_ESTADO: Record<string, EstadoPedido> = {
  pendiente: "pendiente", // Un pedido pendiente NO avanza sin pago.
  pagado: "en_preparacion",
  en_preparacion: "listo",
  listo: "entregado",
  entregado: "entregado",
};

export async function avanzarPedido(id: string): Promise<Order | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  const { data: actual } = await db.from("orders").select("*").eq("id", id).maybeSingle();
  if (!actual) return null;
  const siguiente = SIGUIENTE_ESTADO[String(actual.estado)] ?? "pagado";
  if (siguiente === String(actual.estado)) return filaAPedido(actual as unknown as Record<string, unknown>, "", "");
  const { data, error } = await db.from("orders").update({ estado: siguiente }).eq("id", id).select().single();
  if (error) { console.error("[db] avanzarPedido:", error.message); return null; }
  const mapa = await mapaMerchants();
  const m = mapa.get(String((data as unknown as Record<string, unknown>).merchant_id));
  return filaAPedido(data as unknown as Record<string, unknown>, m?.slug ?? "", m?.nombre ?? "");
}

// --- Cuentas divididas ------------------------------------------------------

export async function crearSplit(split: Split): Promise<Split | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  const { error } = await db
    .from("splits")
    .upsert(
      { id: split.id, titulo: split.titulo, total: split.total, pagado: split.pagado, participantes: split.participantes, estado: split.estado },
      { onConflict: "id" }
    )
    .select()
    .single();
  if (error) { console.error("[db] crearSplit:", error.message); return null; }
  return split;
}

export async function actualizarSplit(split: Split): Promise<Split | null> {
  return crearSplit(split);
}

// --- QR fijo (v2) ----------------------------------------------------------
// Un QR fijo es UN codiQrId que cobra MUCHAS veces. Por eso vive en su
// propia tabla `qr_fijo` y cada cobro que llega crea UN pago nuevo en
// `payments` (con su folio, monto real y hora), en vez de marcar como
// pagado una única fila de amount 0.

export interface QrFijoDb {
  id: string;
  peyId: string;
  concept: string;
  qrString?: string | null;
  modo: string;
  /** Nombre del negocio, para que un cliente con EFDI sepa a quién paga. */
  negocio?: string | null;
}

/** Registra (o actualiza) el QR fijo en Supabase. Idempotente por pey_id. */
// --- Llave del negocio --------------------------------------------------------
// EFDI no tiene cuentas: el negocio es el celular que creó el QR. Al
// registrar el QR, el servidor le da a ese celular una LLAVE secreta y en
// la base solo guarda su huella (SHA-256). Para ver los cobros de un QR
// hay que mandar esa llave: así nadie que escanee el letrero (el codiQrId
// va impreso en el QR) puede ver cuánto vende el negocio.

function huellaLlave(llave: string): string {
  return createHash("sha256").update(`efdi-llave:${llave}`).digest("hex");
}

/** La base todavía no tiene la columna llave_hash (falta correr el SQL). */
const sinColumnaLlave = (mensaje?: string) => /llave_hash/i.test(mensaje ?? "");

export type ResultadoRegistroQr = { ok: boolean; llave?: string; ajeno?: boolean };

export async function registrarQrFijo(qr: QrFijoDb, llave?: string | null): Promise<ResultadoRegistroQr> {
  const db = getSupabaseServidor();
  if (!db) return { ok: false };
  const fila: Record<string, unknown> = { id: qr.id, pey_id: qr.peyId, concept: qr.concept, qr_string: qr.qrString ?? null, modo: qr.modo };
  if (qr.negocio) fila.negocio = qr.negocio.slice(0, 60);
  const llaveNueva = randomBytes(24).toString("base64url");

  // SEGURIDAD: el codiQrId va impreso dentro del QR del mostrador (es
  // público). Si ese QR ya está registrado, no se reescribe: así nadie
  // puede cambiar el nombre del negocio que ven los clientes al escanear.
  let conLlave = true;
  let consulta = await db.from("qr_fijo").select("pey_id, negocio, llave_hash").eq("pey_id", qr.peyId).maybeSingle();
  if (consulta.error && sinColumnaLlave(consulta.error.message)) {
    conLlave = false;
    console.warn("[db] qr_fijo sin columna llave_hash: corre la migración de privacidad (supabase/schema.sql).");
    consulta = await db.from("qr_fijo").select("pey_id, negocio").eq("pey_id", qr.peyId).maybeSingle();
  }
  const previo = consulta.data as Record<string, unknown> | null;

  if (previo) {
    const huellaGuardada = conLlave ? (previo.llave_hash as string | null) : null;
    // Ya tiene dueño: solo el celular con la llave correcta sigue.
    if (huellaGuardada) {
      if (!llave || huellaLlave(llave) !== huellaGuardada) return { ok: false, ajeno: true };
      if (!previo.negocio && fila.negocio) await db.from("qr_fijo").update({ negocio: fila.negocio }).eq("pey_id", qr.peyId);
      return { ok: true, llave };
    }
    // Sin dueño todavía (QR registrado antes de las llaves): este celular lo reclama.
    const cambios: Record<string, unknown> = {};
    if (!previo.negocio && fila.negocio) cambios.negocio = fila.negocio;
    if (conLlave) cambios.llave_hash = huellaLlave(llaveNueva);
    if (Object.keys(cambios).length) await db.from("qr_fijo").update(cambios).eq("pey_id", qr.peyId);
    return { ok: true, llave: conLlave ? llaveNueva : undefined };
  }

  if (conLlave) fila.llave_hash = huellaLlave(llaveNueva);
  let { error } = await db.from("qr_fijo").insert(fila);
  // Base sin la columna "negocio" (esquema viejo): se guarda sin el nombre.
  if (error && /negocio/i.test(error.message)) {
    delete fila.negocio;
    ({ error } = await db.from("qr_fijo").insert(fila));
  }
  if (error) { console.error("[db] registrarQrFijo:", error.message); return { ok: false }; }
  return { ok: true, llave: conLlave ? llaveNueva : undefined };
}

/** ¿Esta llave abre los cobros de este QR? */
export async function verificarLlaveQr(peyId: string, llave: string | null): Promise<"ok" | "negado"> {
  const db = getSupabaseServidor();
  if (!db) return "negado";
  const { data, error } = await db.from("qr_fijo").select("pey_id, llave_hash").eq("pey_id", peyId).maybeSingle();
  if (error) {
    // Sin la columna (falta el SQL): se permite para no dejar al negocio
    // sin ver sus cobros, y se avisa en el registro del servidor.
    if (sinColumnaLlave(error.message)) {
      console.warn("[db] verificarLlaveQr: falta la columna llave_hash; se permite sin llave.");
      return "ok";
    }
    console.error("[db] verificarLlaveQr:", error.message);
    return "negado";
  }
  const huellaGuardada = (data as Record<string, unknown> | null)?.llave_hash as string | null | undefined;
  if (!huellaGuardada || !llave) return "negado";
  return huellaLlave(llave) === huellaGuardada ? "ok" : "negado";
}

/** ¿Este codiQrId es un QR fijo registrado? */
export async function buscarQrFijoPorPeyId(peyId: string): Promise<QrFijoDb | null> {
  const db = getSupabaseServidor();
  if (!db || !peyId) return null;
  const { data, error } = await db.from("qr_fijo").select("*").eq("pey_id", peyId).maybeSingle();
  if (error || !data) return null;
  const r = data as unknown as Record<string, unknown>;
  return {
    id: String(r.id ?? ""),
    peyId: String(r.pey_id ?? ""),
    concept: String(r.concept ?? "Pago en mostrador"),
    qrString: (r.qr_string as string | null) ?? undefined,
    modo: String(r.modo ?? "demo"),
    negocio: (r.negocio as string | null) ?? null,
  };
}

/**
 * Crea UN pago nuevo por un cobro que llegó al QR fijo.
 * Folio único por transacción (de transactionId si viene, si no de
 * fecha+hora), para que el mismo webhook no cree dos filas y dos
 * cobros distintos al mismo QR no se confundan. Idempotente por folio.
 */
export async function crearPagoQrFijo(args: {
  peyId: string;
  transactionId?: string;
  amount: number;
  concept: string;
  numRef?: string;
}): Promise<Payment | null> {
  const db = getSupabaseServidor();
  if (!db) return null;
  if (!Number.isFinite(args.amount) || args.amount <= 0) return null;
  const sufijo = args.transactionId
    ? args.transactionId.replace(/[^A-Za-z0-9]/g, "").slice(-12) || String(Date.now())
    : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const folio = `SC-QF-${sufijo}`.slice(0, 40);
  // Esta función SOLO la llama el webhook de Pey ya verificado con su
  // firma, así que aquí sí se guarda como "pagado". No usar crearPago():
  // esa, por seguridad, guarda todo pago nuevo como "pendiente".
  const ahora = new Date().toISOString();
  const { data: existente, error: errorLectura } = await db
    .from("payments").select("*").eq("folio", folio).maybeSingle();
  if (errorLectura) { console.error("[db] crearPagoQrFijo (leer):", errorLectura.message); return null; }
  if (existente) {
    const fila = existente as unknown as Record<string, unknown>;
    if (fila.status === "pagado") return filaAPago(fila, "Mi negocio");
    // Reintento de Pey sobre una fila que quedó pendiente: se confirma.
    const { data, error } = await db.from("payments")
      .update({ status: "pagado", paid_at: ahora, amount: args.amount })
      .eq("folio", folio).select().maybeSingle();
    if (error) { console.error("[db] crearPagoQrFijo (confirmar):", error.message); return null; }
    return filaAPago((data ?? fila) as unknown as Record<string, unknown>, "Mi negocio");
  }
  const { data, error } = await db
    .from("payments")
    .insert({
      folio,
      pey_id: args.peyId,
      concept: args.concept.slice(0, 40),
      amount: args.amount,
      status: "pagado",
      modo: "real",
      paid_at: ahora,
    })
    .select()
    .single();
  if (error) { console.error("[db] crearPagoQrFijo:", error.message); return null; }
  return filaAPago(data as unknown as Record<string, unknown>, "Mi negocio");
}

// --- Idempotencia del webhook ------------------------------------------------

/** ¿Ya procesamos este webhook-id? Si sí, no se vuelve a procesar. */
export async function webhookYaProcesado(webhookId: string): Promise<boolean> {
  const db = getSupabaseServidor();
  if (!db) return false;
  const { data } = await db.from("webhook_events").select("id").eq("id", webhookId).maybeSingle();
  return Boolean(data);
}

export async function registrarWebhook(webhookId: string, tipo: string, payload: unknown): Promise<void> {
  const db = getSupabaseServidor();
  if (!db) return;
  await db.from("webhook_events").upsert({ id: webhookId, tipo, payload }).select();
}
