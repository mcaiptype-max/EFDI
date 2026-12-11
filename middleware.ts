// EFDI — middleware:
// 1) Modo prueba: ?prueba=1 / ?prueba=0 en cualquier pantalla lo enciende
//    o apaga (cookie) y quita el parámetro de la dirección.
// 2) Rutas /api que reciben datos (POST, PUT, PATCH, DELETE): solo se
//    aceptan desde las páginas de EFDI. Si el navegador dice que la
//    petición viene de otro sitio (cabecera Origin), se rechaza.
//    El webhook de Pey no pasa por aquí: lo llama el servidor de Pey (sin
//    Origin) y se protege con su firma.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_PRUEBA } from "@/lib/prueba";

const METODOS_QUE_ESCRIBEN = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function middleware(req: NextRequest) {
  const ruta = req.nextUrl.pathname;

  if (ruta.startsWith("/api/")) {
    if (METODOS_QUE_ESCRIBEN.has(req.method) && !ruta.startsWith("/api/webhooks/")) {
      const origen = req.headers.get("origin");
      if (origen) {
        let ajeno = true;
        try {
          ajeno = new URL(origen).host !== (req.headers.get("x-forwarded-host") ?? req.nextUrl.host);
        } catch {
          ajeno = true;
        }
        if (ajeno) return NextResponse.json({ error: "Solicitud no permitida." }, { status: 403 });
      }
    }
    return NextResponse.next();
  }

  const valor = req.nextUrl.searchParams.get("prueba");
  if (valor !== "1" && valor !== "0") return NextResponse.next();
  const destino = req.nextUrl.clone();
  destino.searchParams.delete("prueba");
  const res = NextResponse.redirect(destino);
  if (valor === "1") {
    res.cookies.set(COOKIE_PRUEBA, "1", { path: "/", maxAge: 60 * 60 * 24, sameSite: "lax" });
  } else {
    res.cookies.delete(COOKIE_PRUEBA);
  }
  return res;
}

// Pantallas y rutas /api; no archivos estáticos.
export const config = {
  matcher: ["/api/:path*", "/((?!api|_next|marca|fonts|.*\\..*).*)"],
};
