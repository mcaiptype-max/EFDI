// EFDI — ¿Este QR CoDi es el QR del mostrador de un negocio de EFDI?
// Lo usa el escáner de Compro: si el cliente escanea con EFDI el QR del
// mostrador, en vez de mandarlo a su banco se le ofrece pagar con
// "cobro por mensaje". Solo responde que sí cuando el QR está
// registrado en EFDI; el QR CoDi de cualquier otra tienda NO se paga
// así (EFDI le estaría cobrando a nombre del negocio equivocado).
import { NextResponse } from "next/server";
import { buscarQrFijoPorPeyId, dbActivo } from "@/lib/db";

export async function GET(req: Request) {
  const idc = (new URL(req.url).searchParams.get("idc") ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
  if (!idc) return NextResponse.json({ encontrado: false }, { status: 400 });
  if (!(await dbActivo())) return NextResponse.json({ encontrado: false });
  const qr = await buscarQrFijoPorPeyId(idc);
  if (!qr || qr.modo !== "real") return NextResponse.json({ encontrado: false });
  return NextResponse.json({ encontrado: true, idc, negocio: qr.negocio || null });
}
