// SuperCoDi — Webhook de Pey (CoDi).
// POST /api/webhooks/pey
// Pey avisa aquí en el momento en que llega un pago real.
// Flujo: leer cuerpo crudo -> verificar firma Standard Webhooks
// -> idempotencia por webhook-id -> buscar el pago por codiQrId
// -> marcar pagado en Supabase (pago + pedido) -> SOLO ENTONCES
// registrar el webhook-id como procesado.
//
// SEGURIDAD:
// - Sin PEY_WEBHOOK_SECRET, se rechaza con 401.
// - Sin firma, sin webhook-id o sin timestamp, se rechaza con 401.
// - Firma inválida o timestamp con más de 5 minutos, se rechaza con 401.
// - Solo se marca pagado si el evento indica pago completado
//   (type "codi.qr.payment_received"). Otros tipos se confirman
//   con 200 pero se ignoran, para no reintentarlos.
// - Un mismo webhook-id o un mismo peyId pagado NO se procesa dos veces.
// - El webhook-id se registra como procesado DESPUÉS de guardar el pago.
//   Si Supabase falla (500), Pey reintenta y el reintento sí se procesa;
//   antes se registraba primero y el reintento se ignoraba (pago perdido).
// El cuerpo debe leerse en crudo: volver a serializar el JSON rompería
// la firma HMAC. El payload completo se registra en los logs para depurar.
import { NextResponse } from "next/server";
import {
  leerCabecerasWebhook,
  verificarFirmaWebhook,
  parsearEventoPey,
  esPagoCompletado,
} from "@/lib/pey";
import {
  dbActivo,
  buscarPagoPorPeyId,
  buscarPagoPorId,
  marcarPagoPagado,
  webhookYaProcesado,
  registrarWebhook,
  buscarQrFijoPorPeyId,
  crearPagoQrFijo,
  registrarQrFijo,
} from "@/lib/db";

export async function POST(req: Request) {
  const cabeceras = leerCabecerasWebhook(req);
  const cuerpoCrudo = await req.text();

  // 1. Sin secreto no se puede verificar: se rechaza, no se confía.
  if (!process.env.PEY_WEBHOOK_SECRET) {
    console.warn("[webhook Pey] Sin PEY_WEBHOOK_SECRET: evento rechazado.");
    return NextResponse.json(
      { ok: false, error: "Webhook no verificado: falta PEY_WEBHOOK_SECRET. Configúralo en el portal de Pey." },
      { status: 401 }
    );
  }

  // 2. Verificación real de la firma (Standard Webhooks, HMAC-SHA256).
  const verificacion = verificarFirmaWebhook(cuerpoCrudo, cabeceras);
  if (!verificacion.valido) {
    console.warn("[webhook Pey] Firma inválida:", verificacion.error);
    return NextResponse.json({ ok: false, error: verificacion.error ?? "Firma inválida." }, { status: 401 });
  }

  let evento: ReturnType<typeof parsearEventoPey>;
  try {
    evento = parsearEventoPey(JSON.parse(cuerpoCrudo));
  } catch {
    return NextResponse.json({ ok: false, error: "JSON inválido." }, { status: 400 });
  }

  // Log completo para depurar (sin secretos): qué mandó Pey realmente.
  console.log("[webhook Pey] Evento verificado:", JSON.stringify(evento));

  // 3. Idempotencia por webhook-id: si ya se procesó, se confirma sin repetir.
  if (cabeceras.id && (await dbActivo())) {
    if (await webhookYaProcesado(cabeceras.id)) {
      console.log("[webhook Pey] Evento ya procesado, se ignora:", cabeceras.id);
      return NextResponse.json({ ok: true, yaProcesado: true });
    }
  }

  /** Marca el webhook-id como procesado. Se llama SOLO cuando el evento
   *  ya quedó resuelto (guardado o ignorado a propósito), nunca antes. */
  const marcarProcesado = async () => {
    if (cabeceras.id && (await dbActivo())) {
      await registrarWebhook(cabeceras.id, String(evento.type ?? ""), evento);
    }
  };

  // 4. Solo los pagos completados marcan un pago como pagado.
  if (!esPagoCompletado(evento)) {
    console.log("[webhook Pey] Tipo no es pago completado, se ignora:", evento.type);
    await marcarProcesado();
    return NextResponse.json({ ok: true, ignorado: true, type: evento.type ?? null });
  }

  const codiQrId = String(evento.codiQrId ?? "");
  const numRef = String(evento.numRef ?? "");
  const transactionId = String(evento.transactionId ?? "");
  const montoEvento = Number(evento.amount ?? 0);

  // 5a. QR FIJO (v2, principal): un mismo codiQrId cobra muchas veces.
  // Si está registrado en `qr_fijo`, cada cobro crea UN pago nuevo con
  // su monto real, folio y hora. NO se marca pagado un único registro
  // de amount 0: eso solo representaría un pago y el 2º cobro al mismo
  // QR ya no aparecería. La idempotencia aquí vive en el folio, que
  // deriva de transactionId (el mismo webhook reintentado no duplica).
  if (codiQrId && (await dbActivo())) {
    const qrFijo = await buscarQrFijoPorPeyId(codiQrId);
    if (qrFijo) {
      if (!Number.isFinite(montoEvento) || montoEvento <= 0) {
        console.warn("[webhook Pey] QR fijo sin monto válido en el evento:", { codiQrId, montoEvento });
        return NextResponse.json({ ok: true, ignorado: true, mensaje: "Evento de QR fijo sin monto." }, { status: 200 });
      }
      const nuevo = await crearPagoQrFijo({
        peyId: codiQrId,
        transactionId: transactionId || undefined,
        amount: montoEvento,
        concept: String(evento.concept ?? qrFijo.concept ?? "Pago en mostrador"),
        numRef: numRef || undefined,
      });
      if (!nuevo) {
        return NextResponse.json({ ok: false, error: "No se pudo guardar el pago del QR fijo en Supabase." }, { status: 500 });
      }
      console.log("[webhook Pey] Pago de QR fijo confirmado:", nuevo.id, "monto:", montoEvento, "transactionId:", transactionId);
      await marcarProcesado();
      return NextResponse.json({ ok: true, pagado: true, qrFijo: true, folio: nuevo.id });
    }
  }

  // 5b. QR DINÁMICO (v1): buscar el pago pendiente por codiQrId.
  // (Respaldo por numRef: solo sirve si algún día guardamos el numRef
  // numérico como folio; Pey lo describe como referencia de Banxico.)
  let pago = codiQrId ? await buscarPagoPorPeyId(codiQrId) : null;
  // 5c. COBRO POR MENSAJE (comprador): el pago se guardó con peyId =
  // transactionId que devolvió POST /codi/pn. SIN VERIFICAR qué campos
  // trae este webhook en producción; se prueba con transactionId.
  if (!pago && transactionId) pago = await buscarPagoPorPeyId(transactionId);
  if (!pago && numRef) pago = await buscarPagoPorId(numRef);

  // 5d. Pago a un QR que no quedó registrado (por ejemplo, la base no
  // tenía permisos cuando se creó el QR). El aviso viene FIRMADO por
  // Pey con nuestro secreto, así que el pago es real y es nuestro: se
  // registra el QR como QR del mostrador y se guarda el pago, en vez de
  // perderlo.
  if (!pago && codiQrId && (await dbActivo()) && String(evento.type ?? "").includes("qr") && Number.isFinite(montoEvento) && montoEvento > 0) {
    const concepto = String(evento.concept ?? "Pago en mostrador");
    const registrado = await registrarQrFijo({
      id: `QR-FIJO-AUTO-${codiQrId}`.slice(0, 40),
      peyId: codiQrId,
      concept: concepto,
      modo: "real",
    });
    const nuevo = registrado
      ? await crearPagoQrFijo({ peyId: codiQrId, transactionId: transactionId || undefined, amount: montoEvento, concept: concepto, numRef: numRef || undefined })
      : null;
    if (!nuevo) {
      // La base falló: se responde con error para que Pey REINTENTE el
      // aviso más tarde y el pago no se pierda.
      console.error("[webhook Pey] No se pudo guardar el pago (se pedirá reintento):", { codiQrId, transactionId });
      return NextResponse.json({ ok: false, error: "No se pudo guardar el pago en Supabase." }, { status: 500 });
    }
    console.log("[webhook Pey] Pago a QR no registrado, guardado:", nuevo.id, "monto:", montoEvento);
    await marcarProcesado();
    return NextResponse.json({ ok: true, pagado: true, qrFijo: true, autoRegistrado: true, folio: nuevo.id });
  }

  if (!pago) {
    // El pago debe haberse guardado antes vía /api/pagos/guardar.
    // Si Supabase no está configurado, no hay dónde buscarlo.
    console.warn("[webhook Pey] Pago no encontrado en Supabase:", { codiQrId, numRef, transactionId });
    return NextResponse.json(
      { ok: true, encontrado: false, mensaje: "Pago no encontrado. Asegúrate de que Supabase esté configurado y el pago se haya guardado antes del webhook." },
      { status: 200 }
    );
  }

  if (pago.status === "pagado") {
    await marcarProcesado();
    return NextResponse.json({ ok: true, yaPagado: true, folio: pago.id });
  }

  // 6. Marcar pagado (idempotente en la base de datos).
  const resultado = await marcarPagoPagado({ peyId: pago.peyId || codiQrId || undefined, folio: pago.id });
  if (!resultado) {
    return NextResponse.json({ ok: false, error: "No se pudo actualizar el pago en Supabase." }, { status: 500 });
  }

  console.log("[webhook Pey] Pago confirmado:", resultado.pago.id, "transactionId:", transactionId);
  await marcarProcesado();
  return NextResponse.json({ ok: true, pagado: true, folio: resultado.pago.id, yaPagado: resultado.yaPagado });
}
