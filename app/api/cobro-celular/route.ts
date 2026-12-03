// EFDI — API: cobro por mensaje (CoDi push) al celular del comprador.
// POST /api/cobro-celular { amount, phoneNumber, concept, bankAccountId? }
// Pey manda la solicitud a la app del banco del comprador; él la aprueba
// ahí. El celular NO se guarda en el servidor: solo se pasa a Pey.
// Sin PEY_API_KEY responde en modo DEMO (no se manda nada a ningún banco).
import { NextResponse } from "next/server";
import { crearCobroCelular, limpiarCelular, validarCobroCelular } from "@/lib/pey";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount);
  const phoneNumber = limpiarCelular(String(body.phoneNumber ?? ""));
  const concept = String(body.concept ?? "").trim();
  const error = validarCobroCelular(amount, phoneNumber, concept);
  if (error) return NextResponse.json({ error }, { status: 400 });
  try {
    const cobro = await crearCobroCelular({
      amount,
      phoneNumber,
      concept,
      bankAccountId: typeof body.bankAccountId === "string" ? body.bankAccountId : undefined,
    });
    return NextResponse.json(cobro, { status: 201 });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "No se pudo enviar la solicitud de pago. Intenta de nuevo." },
      { status: 502 }
    );
  }
}
