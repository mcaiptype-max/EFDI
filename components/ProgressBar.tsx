// EFDI — barra de progreso para dividir cuenta.
// Muestra cuánto falta de forma visual. La barra crece con transform
// (scaleX), no con width: así no recalcula el layout en cada cuadro.
"use client";

import { mxn } from "@/lib/data";

interface Props {
  pagado: number;
  total: number;
}

export default function ProgressBar({ pagado, total }: Props) {
  const pct = total > 0 ? Math.min(100, Math.round((pagado / total) * 100)) : 0;
  return (
    <div>
      <div className="flex justify-between text-base font-bold text-tinta">
        <span>{mxn(pagado)} de {mxn(total)}</span>
        <span>{pct}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Cuánto se ha pagado"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="mt-2 h-5 w-full overflow-hidden rounded-full bg-melonClaro"
      >
        <div
          className="h-full w-full origin-left rounded-full bg-exito transition-transform duration-300 ease-out motion-reduce:transition-none"
          style={{ transform: `scaleX(${pct / 100})` }}
        />
      </div>
      <p className="mt-2 text-sm text-tintaSuave">
        {pct >= 100 ? "¡Cuenta completa! Ya se puede pagar al negocio." : `Faltan ${mxn(Math.max(0, total - pagado))} para completar.`}
      </p>
    </div>
  );
}
