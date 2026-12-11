"use client";
// EFDI — menú ☰ del encabezado en celular (en pantallas medianas y grandes
// los enlaces ya se ven en la barra). Se cierra al elegir, con Escape o al
// tocar fuera.
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";

export function MenuCelular({ enlaces }: { enlaces: { href: string; texto: string }[] }) {
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAbierto(false);
        boton.current?.focus();
      }
    };
    const fuera = (e: PointerEvent) => {
      if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener("keydown", tecla);
    document.addEventListener("pointerdown", fuera);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("pointerdown", fuera);
    };
  }, [abierto]);

  return (
    <div ref={caja} className="md:hidden">
      <button
        ref={boton}
        type="button"
        aria-expanded={abierto}
        aria-controls="menu-celular"
        aria-label={abierto ? "Cerrar menú" : "Abrir menú"}
        onClick={() => setAbierto((v) => !v)}
        className="grid h-11 w-11 place-items-center rounded-xl hover:bg-melonClaro"
      >
        {abierto ? <X aria-hidden className="h-7 w-7" /> : <Menu aria-hidden className="h-7 w-7" />}
      </button>
      <ul
        id="menu-celular"
        hidden={!abierto}
        className="absolute inset-x-0 top-full z-40 border-b-4 border-naranja bg-melon px-5 pb-4 shadow-lg"
      >
        {enlaces.map((e) => (
          <li key={e.href}>
            <a
              href={e.href}
              onClick={() => setAbierto(false)}
              className="flex min-h-[52px] items-center border-t border-tinta/15 text-lg font-bold"
            >
              {e.texto}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
