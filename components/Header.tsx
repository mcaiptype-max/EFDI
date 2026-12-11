// EFDI — encabezado tipo toldo + navegación inferior.
// Una sola acción por pantalla, botones enormes.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Banknote, House, QrCode, ReceiptText, ScanLine, Settings, UserRound } from "lucide-react";
import { TRAZO } from "./Icono";
import { LogoEfdi } from "./Logo";
import { repetirConsejos } from "@/lib/consejos";

export function Header({ titulo, subtitulo, compacto }: { titulo: string; subtitulo?: string; compacto?: boolean }) {
  // Compacto (modo caja): una sola línea de ~56 px para que el último pago,
  // el total y los pagos recientes quepan en la pantalla sin scroll.
  if (compacto) {
    return (
      <header className="flex flex-wrap items-center gap-x-3 border-b-4 border-naranja bg-melon px-5 py-3">
        <a href="/" target="_top" aria-label="EFDI: ver la presentación" className="-my-2 flex min-h-[44px] items-center gap-1.5 font-display text-base font-extrabold text-naranjaOscuro">
          <LogoEfdi tam={24} />
          EFDI
        </a>
        <h1 id="titulo-pagina" tabIndex={-1} className="min-w-0 break-words text-xl font-extrabold leading-tight text-tinta">
          {titulo}
        </h1>
      </header>
    );
  }
  return (
    // Franja recta color oro, con un remate morado abajo (antes: esquinas
    // redondeadas y "EFDI" en mayúsculas espaciadas, de plantilla).
    <header className="border-b-4 border-naranja bg-melon px-5 pb-5 pt-5">
      <div className="flex items-center justify-between gap-3">
        <a href="/" target="_top" aria-label="EFDI: ver la presentación" className="-my-2 flex min-h-[44px] w-fit items-center gap-2 font-display text-lg font-extrabold leading-none text-naranjaOscuro">
          <LogoEfdi tam={32} />
          EFDI
        </a>
        {/* En la bienvenida: vuelve a mostrar los consejos de esta pantalla. */}
        <button
          type="button"
          onClick={() => {
            repetirConsejos();
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
          aria-label="Ver los consejos otra vez"
          title="Ver los consejos otra vez"
          className="-my-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-naranja bg-white/70 font-display text-xl font-extrabold text-naranjaOscuro transition-transform duration-150 ease-out active:scale-95"
        >
          ?
        </button>
      </div>
      <h1 id="titulo-pagina" tabIndex={-1} className="mt-2 text-3xl font-extrabold leading-tight text-tinta">
        {titulo}
      </h1>
      {subtitulo && <p className="mt-1 text-base text-tintaSuave">{subtitulo}</p>}
    </header>
  );
}

/** Rutas del modo Compro: tienen su propia barra inferior. */
export function esRutaCompro(ruta: string | null): boolean {
  return !!ruta && (ruta.startsWith("/compro") || ruta.startsWith("/negocio") || ruta.startsWith("/carrito") || ruta.startsWith("/t/"));
}

export function BottomNav() {
  const ruta = usePathname();
  const compro = esRutaCompro(ruta);
  // Dos modos, dos barras: el vendedor no ve cosas de comprador y al revés.
  const items = compro
    ? [
        { href: "/compro", label: "Inicio", icono: House },
        { href: "/compro/escanear", label: "Escanear", icono: ScanLine },
        { href: "/compro/pedidos", label: "Pagos", icono: ReceiptText },
        { href: "/compro/cuenta", label: "Cuenta", icono: UserRound },
      ]
    : [
        { href: "/app", label: "Inicio", icono: House },
        { href: "/mi-qr", label: "Mi QR", icono: QrCode },
        { href: "/comerciante", label: "Cobros", icono: Banknote },
        { href: "/ajustes", label: "Ajustes", icono: Settings },
      ];
  const esActiva = (href: string) => {
    if (href === "/app") return ruta === "/app";
    // "Pagar a un negocio" cuelga de Inicio del comprador.
    if (href === "/compro") return ruta === "/compro" || !!ruta?.startsWith("/negocio");
    // El QR para pagar con EFDI se abre desde Ajustes.
    if (href === "/ajustes") return !!ruta?.startsWith("/ajustes") || ruta === "/comerciante/qr-tienda";
    if (href === "/comerciante") return ruta === "/comerciante";
    return !!ruta?.startsWith(href);
  };
  return (
    <nav
      aria-label={compro ? "Navegación de compras" : "Navegación principal"}
      className="fixed bottom-0 left-0 right-0 mx-auto flex max-w-md bg-tinta px-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-1 shadow-lg"
    >
      {items.map((item) => {
        // Pestaña activa: marcada con color, barra superior y aria-current
        // (antes no se sabía en qué pantalla estabas).
        const activa = esActiva(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={activa ? "page" : undefined}
            className={`relative flex min-h-[60px] min-w-0 flex-1 flex-col items-center justify-center break-words rounded-xl text-center text-sm font-bold ${
              activa ? "text-melon" : "text-white"
            }`}
          >
            {/* Barra negra: la pestaña activa va en oro, con su marca arriba. */}
            {activa && <span aria-hidden className="absolute top-0 h-1 w-10 rounded-full bg-melon" />}
            <item.icono aria-hidden size={26} strokeWidth={activa ? 2.5 : TRAZO} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
