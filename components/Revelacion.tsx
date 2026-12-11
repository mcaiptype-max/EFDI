"use client";
// EFDI — pantalla de entrada: la revelación del logo al abrir la app,
// una vez por visita (sessionStorage). Un script en el layout marca
// <html data-revelado> ANTES de pintar si ya se vio (o si la app va
// dentro del celular de la presentación), para que no parpadee.
// Se quita sola con CSS a los ~2.9 s, o al tocarla.
import { useState } from "react";
import { LogoRevelacion } from "@/components/LogoRevelacion";

export const SCRIPT_REVELACION = `try{var d=document.documentElement;if(sessionStorage.getItem("efdi:revelado")||window.self!==window.top){d.dataset.revelado="1"}else{sessionStorage.setItem("efdi:revelado","1")}}catch(e){document.documentElement.dataset.revelado="1"}`;

export function Revelacion() {
  const [cerrada, setCerrada] = useState(false);
  if (cerrada) return null;
  return (
    <div className="efdi-revelacion" aria-hidden onClick={() => setCerrada(true)}>
      <LogoRevelacion className="h-full w-full" />
    </div>
  );
}
