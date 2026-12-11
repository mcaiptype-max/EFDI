"use client";
// Consejo de primera vez: una tarjeta corta que se cierra con
// "Entendido" y ya no vuelve a salir (ver lib/consejos.ts).
import { useEffect, useState } from "react";
import { Lightbulb } from "lucide-react";
import { TRAZO } from "@/components/Icono";
import { consejoVisto, EVENTO_CONSEJOS, marcarConsejo } from "@/lib/consejos";

export function Consejo({ id, children }: { id: string; children: React.ReactNode }) {
  // Empieza oculto: se decide en el navegador, para no parpadear.
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const revisar = () => setVisible(!consejoVisto(id));
    revisar();
    window.addEventListener(EVENTO_CONSEJOS, revisar);
    return () => window.removeEventListener(EVENTO_CONSEJOS, revisar);
  }, [id]);

  if (!visible) return null;
  return (
    <aside aria-label="Consejo" className="efdi-aparece flex items-start gap-3 rounded-3xl border-2 border-melon bg-melonClaro p-4">
      <Lightbulb aria-hidden size={24} strokeWidth={TRAZO} className="mt-0.5 shrink-0 text-naranjaOscuro" />
      <div className="min-w-0 grow">
        <p className="text-base leading-snug text-tinta">{children}</p>
        <button
          type="button"
          onClick={() => {
            marcarConsejo(id);
            setVisible(false);
          }}
          className="mt-2 min-h-[44px] rounded-xl px-3 text-base font-bold text-naranjaOscuro underline underline-offset-4"
        >
          Entendido
        </button>
      </div>
    </aside>
  );
}

/** Botón para ver los consejos otra vez (Ajustes y Cuenta). */
export function BotonRepetirConsejos() {
  return (
    <button
      type="button"
      onClick={async () => {
        const { repetirConsejos } = await import("@/lib/consejos");
        repetirConsejos();
        window.scrollTo({ top: 0 });
      }}
      className="flex min-h-[48px] w-full items-center justify-center gap-2 text-base font-bold text-naranjaOscuro underline underline-offset-4"
    >
      <Lightbulb aria-hidden size={20} strokeWidth={TRAZO} />
      Ver consejos otra vez
    </button>
  );
}
