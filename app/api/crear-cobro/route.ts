// SuperCoDi — API: crear un cobro CoDi con Pey.
// POST /api/crear-cobro  { amount, concept, bankAccountId?, numRef?, expiration? }
// Responde { id, qrString, qrImage, modo, numRef }.
// Sin PEY_API_KEY responde en modo DEMO (ver lib/pey.ts).
// El cliente manda una clave de idempotencia (X-Idempotency-Key) por
// intento, para que un doble clic no cree dos cobros distintos.
import { NextResponse } from "next/server";
import { crearCobro, validarCobro, mensajeErrorPey, QR_DINAMICO_EXPIRACION_SEGUNDOS } from "@/lib/pey";
import { enModoPrueba } from "@/lib/prueba-servidor";
import { DIEZ_MINUTOS, deOtroSitio, ipDe, mensajeEspera, revisarLimite } from "@/lib/limite";

// Límite contra spam (solo en la app real): 30 QR cada 10 minutos desde la
// misma conexión. Un negocio normal crea muchos menos.
const QR_POR_IP = 30;

export async function POST(req: Request) {
  if (deOtroSitio(req)) return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
  if (!(await enModoPrueba())) {
    const r = revisarLimite(`qr-ip:${ipDe(req)}`, QR_POR_IP, DIEZ_MINUTOS);
    if (!r.permitido) {
      return NextResponse.json(
        { error: mensajeEspera(r.esperarSegundos, "solicitudes de QR") },
        { status: 429, headers: { "Retry-After": String(r.esperarSegundos) } }
      );
    }
  }
  try {
    const body = await req.json().catch(() => ({}));
    const amount = Number(body.amount);
    const concept = String(body.concept ?? "Pago EFDI");
    const bankAccountId = body.bankAccountId ? String(body.bankAccountId) : undefined;
    // numRef: Pey solo acepta 1 a 7 dígitos. Si el cliente manda el
    // folio interno (SC-...), lib/pey.ts no lo envía a Pey.
    const numRef = body.numRef ? String(body.numRef) : undefined;
    const idempotencyKey = req.headers.get("x-idempotency-key") ?? undefined;
    // Expiración opcional (segundos). Según Pey: 0 = sin vencimiento
    // (QR fijo permanente, v2); si se fija, mínimo 360. Si no viene,
    // el QR dinámico (v1) usa 600 s (10 min).
    let expiration: number | undefined;
    if (body.expiration !== undefined && body.expiration !== null) {
      const expirationRaw = Number(body.expiration);
      if (!Number.isInteger(expirationRaw) || expirationRaw < 0 || (expirationRaw > 0 && expirationRaw < 360)) {
        return NextResponse.json(
          { error: "La vigencia del QR debe ser 0 (permanente) o de al menos 360 segundos." },
          { status: 400 }
        );
      }
      expiration = expirationRaw;
    }

    const errorValidacion = validarCobro(amount, concept);
    if (errorValidacion) {
      return NextResponse.json({ error: errorValidacion }, { status: 400 });
    }

    const cobro = await crearCobro({
      amount,
      concept,
      bankAccountId,
      numRef,
      expiration: expiration ?? QR_DINAMICO_EXPIRACION_SEGUNDOS,
    });

    const respuesta = NextResponse.json(cobro, { status: 201 });
    if (idempotencyKey) respuesta.headers.set("x-idempotency-key", idempotencyKey);
    return respuesta;
  } catch (e) {
    console.error("Error al crear cobro Pey:", e);
    const mensaje = e instanceof Error ? e.message : "No se pudo crear el cobro.";
    // Si el mensaje ya viene traducido desde lib/pey.ts, se usa tal cual.
    const esMensajePey = mensaje.startsWith("Pey") || mensaje.startsWith("La API key");
    return NextResponse.json(
      { error: esMensajePey ? mensaje : mensajeErrorPey(500, mensaje) },
      { status: 500 }
    );
  }
}
