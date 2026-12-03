// SuperCoDi — API: avanzar un pedido (comerciante).
// POST /api/pedidos/avanzar { id }
// pagado -> en_preparacion -> listo -> entregado.
// Un pedido "pendiente" NO avanza: primero debe llegar el pago.
// Si Supabase no está configurado, responde { supabase: false } y el
// cliente avanza el pedido en local.
import { NextResponse } from "next/server";
import { avanzarPedido, dbActivo } from "@/lib/db";

export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const id = String(body.id ?? "");
  if (!id) return NextResponse.json({ error: "Falta el id del pedido." }, { status: 400 });
  if (!dbActivo()) {
    return NextResponse.json({ supabase: false, pedido: null });
  }
  const pedido = await avanzarPedido(id);
  if (!pedido) return NextResponse.json({ error: "Pedido no encontrado." }, { status: 404 });
  return NextResponse.json({ supabase: true, pedido });
}
