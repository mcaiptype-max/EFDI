// SuperCoDi — API: estado actual de un pago (por folio).
// GET /api/pago/[id]
// La pantalla de pago consulta aquí cada 3 segundos. Cuando el webhook
// de Pey marca el pago en Supabase, esta ruta lo devuelve como pagado
// y la pantalla del cliente cambia sola a ¡PAGADO!, sin tocar nada.
// Si Supabase no está configurado, responde { supabase: false } y el
// cliente usa sus datos locales (modo DEMO).
import { NextResponse } from "next/server";
import { buscarPagoPorId, dbActivo } from "@/lib/db";

export async function GET(_req: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const folio = decodeURIComponent(params.id);
  if (!(await dbActivo())) {
    return NextResponse.json({ supabase: false, pago: null });
  }
  const pago = await buscarPagoPorId(folio);
  if (!pago) {
    return NextResponse.json({ supabase: true, pago: null }, { status: 404 });
  }
  return NextResponse.json({ supabase: true, pago });
}
