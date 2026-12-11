// SuperCoDi — API solo para DEMO: simular que llegó el pago.
// POST /api/simular-pago { paymentId }
// BLOQUEADA en producción: si hay PEY_API_KEY, responde 403.
// En modo real el pago lo confirma el webhook de Pey, nunca este endpoint.
import { NextResponse } from "next/server";
import { enModoPrueba } from "@/lib/prueba-servidor";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  if (process.env.PEY_API_KEY && !(await enModoPrueba())) {
    return NextResponse.json(
      { ok: false, error: "Modo real activo: usa el webhook de Pey, no la simulación." },
      { status: 403 }
    );
  }
  console.log("[DEMO] Pago simulado:", body.paymentId);
  return NextResponse.json({ ok: true, simulado: true, paymentId: body.paymentId ?? null });
}
