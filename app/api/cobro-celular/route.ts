// EFDI — API: cobro por mensaje (CoDi push) al celular del comprador.
// POST /api/cobro-celular { amount, phoneNumber, concept, bankAccountId? }
// Pey manda la solicitud a la app del banco del comprador; él la aprueba
// ahí. El celular NO se guarda en el servidor: solo se pasa a Pey.
// Sin PEY_API_KEY responde en modo DEMO (no se manda nada a ningún banco).
import { NextResponse } from "next/server";
import { crearCobroCelular, limpiarCelular, validarCobroCelular } from "@/lib/pey";
import { enModoPrueba } from "@/lib/prueba-servidor";
import { DIEZ_MINUTOS, deOtroSitio, huella, ipDe, mensajeEspera, revisarLimite } from "@/lib/limite";

// Límite contra spam (solo en la app real; el modo prueba no manda nada):
// al mismo celular, 3 solicitudes cada 10 minutos; desde la misma
// conexión, 10 cada 10 minutos.
const POR_CELULAR = 3;
const POR_IP = 10;

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const amount = Number(body.amount);
  const phoneNumber = limpiarCelular(String(body.phoneNumber ?? ""));
  const concept = String(body.concept ?? "").trim();
  const error = validarCobroCelular(amount, phoneNumber, concept);
  if (error) return NextResponse.json({ error }, { status: 400 });
  if (deOtroSitio(req)) return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
  if (!(await enModoPrueba())) {
    for (const [llave, maximo] of [[`pn-cel:${huella(phoneNumber)}`, POR_CELULAR], [`pn-ip:${ipDe(req)}`, POR_IP]] as const) {
      const r = revisarLimite(llave, maximo, DIEZ_MINUTOS);
      if (!r.permitido) {
        return NextResponse.json(
          { error: mensajeEspera(r.esperarSegundos, "solicitudes de pago") },
          { status: 429, headers: { "Retry-After": String(r.esperarSegundos) } }
        );
      }
    }
  }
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
