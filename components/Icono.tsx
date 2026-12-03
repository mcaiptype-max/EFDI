// EFDI — íconos de la interfaz.
// Todos los íconos salen de una sola familia (lucide-react), con el mismo
// grosor de línea, en lugar de emojis: los emojis cambian de dibujo según
// el celular y no se pueden colorear. Los emojis de PRODUCTOS (🍎, 🍌…)
// sí se quedan: son el "dibujo" de cada producto, no íconos de la app.
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

/** Grosor de línea único para toda la app. */
export const TRAZO = 2.25;

/** Texto con ícono a la izquierda, alineados (para botones y avisos). */
export function ConIcono({
  icono: Icono,
  children,
  tam = 22,
  className = "",
}: {
  icono: LucideIcon;
  children: ReactNode;
  tam?: number;
  className?: string;
}) {
  return (
    <span className={`inline-flex max-w-full items-center justify-center gap-2 ${className}`}>
      <Icono aria-hidden size={tam} strokeWidth={TRAZO} className="shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </span>
  );
}
