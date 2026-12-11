// EFDI — API: estado de UN pedido (para el seguimiento del comprador).
// GET /api/pedido/[id]
// Si Supabase no está configurado, responde { supabase: false } y la
// pantalla usa los datos de este celular (modo DEMO).
import { NextResponse } from "next/server";
import { dbActivo, listarPedidos } from "@/lib/db";

export async function GET(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  if (!(await dbActivo())) return NextResponse.json({ supabase: false, pedido: null });
  const id = decodeURIComponent(params.id);
  const pedidos = await listarPedidos();
  const pedido = (pedidos ?? []).find((p) => p.id === id) ?? null;
  return NextResponse.json({ supabase: true, pedido }, { status: pedido ? 200 : 404 });
}
