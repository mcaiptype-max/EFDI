// SuperCoDi — botón grande, una sola acción por pantalla.
// Regla de diseño: enorme, texto grande, imposible fallar al tocarlo.
"use client";

import Link from "next/link";
import type { ReactNode } from "react";

interface Props {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  variante?: "principal" | "secundario" | "exito" | "peligro";
  type?: "button" | "submit";
  disabled?: boolean;
}

export default function BigButton({ children, href, onClick, variante = "principal", type = "button", disabled }: Props) {
  const estilos = {
    // Colores "Mercado al sol": texto blanco ≥ 5:1, bordes de control ≥ 3:1.
    principal: "bg-naranja text-white shadow-boton hover:bg-naranjaOscuro",
    secundario: "bg-white text-tinta border-2 border-bordeFuerte hover:border-naranja",
    exito: "bg-exito text-white shadow-[0_8px_20px_-8px_rgba(21,128,61,0.5)]",
    peligro: "bg-peligro text-white",
  }[variante];

  // Transiciones solo de lo que cambia (antes "transition" animaba todo).
  const clase = `block w-full rounded-3xl px-6 py-5 text-center text-xl font-bold ${estilos} ${
    disabled ? "opacity-50" : "active:scale-[0.98]"
  } transition-[transform,background-color,border-color] duration-150 ease-out`;

  if (href) {
    return (
      <Link href={href} className={clase}>
        {children}
      </Link>
    );
  }
  return (
    <button type={type} onClick={onClick} disabled={disabled} className={clase}>
      {children}
    </button>
  );
}
