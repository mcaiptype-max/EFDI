"use client";
// EFDI — pantalla de entrada: la revelación del logo cada vez que la app
// se abre o se refresca. Un script en el layout marca <html data-revelado>
// ANTES de pintar cuando la app va dentro del celular de la presentación,
// para que ahí no salga. Se quita sola con CSS a los ~2.9 s, o al tocarla.
import { useState } from "react";
import { LogoRevelacion } from "@/components/LogoRevelacion";

// Completa (2.5 s) en cada carga de la página; nunca dentro de un iframe.
export const SCRIPT_REVELACION = `try{if(window.self!==window.top){document.documentElement.dataset.revelado="1"}}catch(e){document.documentElement.dataset.revelado="1"}`;

export function Revelacion() {
  const [cerrada, setCerrada] = useState(false);
  if (cerrada) return null;
  return (
    <div className="efdi-revelacion" aria-hidden onClick={() => setCerrada(true)}>
      <LogoRevelacion className="h-full w-full" />
    </div>
  );
}
