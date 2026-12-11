// SuperCoDi — API: pagos que llegaron al QR fijo (v2).
// GET /api/mi-qr/pagos?peyId=<codiQrId>  (cabecera x-efdi-llave: la llave del negocio)
// Solo el celular con la llave del negocio ve sus cobros: el codiQrId va
// impreso en el QR, así que por sí solo no basta.
// La pantalla "Mi QR fijo" consulta aquí cada 3 segundos. Cuando el
// webhook de Pey crea un pago nuevo para ese codiQrId, aparece en la
// lista al instante, con su monto real, hora y folio.
// Si Supabase no está configurado, responde { supabase: false } y la
// pantalla usa los pagos locales (modo DEMO).
import { NextResponse } from "next/server";
import { dbActivo, listarPagosPorPeyId, verificarLlaveQr } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const peyId = searchParams.get("peyId") ?? "";
  if (!peyId) {
    return NextResponse.json({ error: "Falta peyId." }, { status: 400 });
  }
  if (!(await dbActivo())) {
    return NextResponse.json({ supabase: false, pagos: [] });
  }
  if ((await verificarLlaveQr(peyId, req.headers.get("x-efdi-llave"))) !== "ok") {
    return NextResponse.json({ supabase: true, ajeno: true, error: "Estos cobros son del celular del negocio." }, { status: 403 });
  }
  const pagos = await listarPagosPorPeyId(peyId);
  return NextResponse.json({ supabase: true, pagos: pagos ?? [] });
}
