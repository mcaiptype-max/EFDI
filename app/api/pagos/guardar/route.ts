// SuperCoDi — API: guardar un pago (y su pedido) en Supabase.
// POST /api/pagos/guardar { pago, pedido? }
// El cliente llama aquí JUSTO DESPUÉS de crear el cobro en Pey,
// ANTES de mostrar el QR. Así el webhook de Pey, que llega después,
// encuentra el pago por codiQrId o por numRef (folio) y lo marca pagado.
// Es idempotente: si el mismo folio ya existe, no se duplica.
// SEGURIDAD: esta ruta es pública. Nunca acepta el estado ni la fecha de
// pago que mande el navegador: todo entra "pendiente" y solo el webhook
// firmado de Pey lo marca pagado. Si el folio ya existe, no se cambian
// monto ni concepto (ver crearPago en lib/db.ts).
// Si Supabase no está configurado, responde { supabase: false } y el
// cliente guarda todo en local (modo DEMO).
import { NextResponse } from "next/server";
import { crearPago, crearPedido, dbActivo } from "@/lib/db";
import type { Order, Payment } from "@/lib/types";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const pago = body.pago as Payment | undefined;
  const pedido = body.pedido as Order | undefined;
  // amount puede ser 0: es el QR fijo (v2, monto libre). Solo se exige
  // que el campo exista y sea un número válido, no que sea > 0.
  // OJO: la tabla payments en Supabase acepta amount >= 0 (ver
  // supabase/schema.sql); un QR fijo NO se guarda aquí como pago,
  // se registra en la tabla qr_fijo (ver /api/mi-qr).
  if (!pago?.id || !pago?.concept || typeof pago?.amount !== "number" || Number.isNaN(pago.amount) || pago.amount < 0) {
    return NextResponse.json({ error: "Falta el pago (folio, concepto y monto)." }, { status: 400 });
  }
  if (!(await dbActivo())) {
    return NextResponse.json({ supabase: false, pago, pedido: pedido ?? null });
  }

  // Primero el pedido (estado "pendiente"), luego el pago ligado a él.
  let pedidoDbId: string | null = null;
  let pedidoGuardado: Order | null = null;
  if (pedido) {
    const creado = await crearPedido(pedido);
    if (creado) { pedidoDbId = creado.id; pedidoGuardado = creado.pedido; }
  }

  const pagoGuardado = await crearPago(pago, pedidoDbId);
  if (!pagoGuardado) {
    return NextResponse.json({ error: "No se pudo guardar el pago en Supabase." }, { status: 500 });
  }
  return NextResponse.json({ supabase: true, pago: pagoGuardado, pedido: pedidoGuardado });
}
