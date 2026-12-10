// EFDI — enciende o apaga el modo prueba con ?prueba=1 / ?prueba=0 en
// cualquier pantalla, y quita el parámetro de la dirección.
import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_PRUEBA } from "@/lib/prueba";

export function middleware(req: NextRequest) {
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

// Solo pantallas: ni /api ni archivos estáticos.
export const config = {
  matcher: ["/((?!api|_next|marca|fonts|.*\\..*).*)"],
};
