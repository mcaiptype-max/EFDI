// SuperCoDi — API: pedidos en vivo.
// GET /api/pedidos?merchantId=frutas-el-guero
// El panel del comerciante consulta aquí cada 3 segundos. Cuando un
// cliente paga en su celular, el pedido aparece en el celular del
// comerciante sin recargar la página.
// También devuelve los últimos pagos (QR fijo + QR dinámico) para que
// "Ventas de hoy" sume TODO lo cobrado, no solo los pedidos de la app.
// Si Supabase no está configurado, responde { supabase: false } y el
// panel usa sus datos locales (modo DEMO).
import { NextResponse } from "next/server";
import { listarPedidos, listarPagos, dbActivo } from "@/lib/db";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const merchantId = searchParams.get("merchantId") ?? undefined;
  if (!(await dbActivo())) {
    return NextResponse.json({ supabase: false, pedidos: [] });
  }
  const [pedidos, pagos] = await Promise.all([listarPedidos(merchantId), listarPagos()]);
  return NextResponse.json({ supabase: true, pedidos: pedidos ?? [], pagos: pagos ?? [] });
}
