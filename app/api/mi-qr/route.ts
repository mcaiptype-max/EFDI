// SuperCoDi — API: registrar el QR fijo (v2) en Supabase.
// POST /api/mi-qr { qrFijo: { id, peyId, qrString, qrImage?, concept, modo } }
// Guarda el QR en la tabla `qr_fijo` para que el webhook sepa que ese
// codiQrId es un QR fijo y cree UN pago nuevo por cada cobro que llegue.
// Si Supabase no está configurado, responde { supabase: false } y el
// cliente sigue con el QR guardado en localStorage (modo DEMO).
// El QR fijo NO se guarda como un Payment de amount 0: un QR fijo
// cobra muchas veces y una sola fila de pago no las representa.
// LLAVE DEL NEGOCIO: la primera vez responde { llave } y el celular la
// guarda; después debe mandarla. Si el QR ya es de otro celular, 403.
import { NextResponse } from "next/server";
import { dbActivo, registrarQrFijo } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const qr = body.qrFijo as { id?: string; peyId?: string; qrString?: string; concept?: string; modo?: string; negocio?: string } | undefined;
    if (!qr?.id || !qr?.peyId) {
      return NextResponse.json({ error: "Falta el QR fijo (folio y peyId)." }, { status: 400 });
    }
    if (!(await dbActivo())) {
      return NextResponse.json({ supabase: false });
    }
    const r = await registrarQrFijo({
      id: String(qr.id),
      peyId: String(qr.peyId),
      concept: String(qr.concept ?? "Pago en mostrador"),
      qrString: qr.qrString ? String(qr.qrString) : null,
      modo: qr.modo === "real" ? "real" : "demo",
      negocio: qr.negocio ? String(qr.negocio) : null,
    }, typeof body.llave === "string" ? body.llave : null);
    if (r.ajeno) {
      return NextResponse.json({ supabase: true, ajeno: true, error: "Este QR ya está ligado al celular del negocio." }, { status: 403 });
    }
    if (!r.ok) {
      return NextResponse.json({ error: "No se pudo registrar el QR fijo en Supabase." }, { status: 500 });
    }
    return NextResponse.json({ supabase: true, llave: r.llave ?? null });
  } catch (e) {
    console.error("Error al registrar QR fijo:", e);
    return NextResponse.json({ error: "No se pudo registrar el QR fijo." }, { status: 500 });
  }
}
