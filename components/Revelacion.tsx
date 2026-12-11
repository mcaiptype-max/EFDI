"use client";
// EFDI — pantalla de entrada: la revelación del logo al abrir la app,
// una vez por visita (sessionStorage). Un script en el layout marca
// <html data-revelado> ANTES de pintar si ya se vio (o si la app va
// dentro del celular de la presentación), para que no parpadee.
// Se quita sola con CSS a los ~2.9 s, o al tocarla.
import { useState } from "react";
import { LogoRevelacion } from "@/components/LogoRevelacion";

// Completa (2.5 s) solo la primera vez en ese celular; después, al abrir
// de nuevo (por ejemplo la app instalada), una versión corta de ~0.8 s.
export const SCRIPT_REVELACION = `try{var d=document.documentElement;if(sessionStorage.getItem("efdi:revelado")||window.self!==window.top){d.dataset.revelado="1"}else{sessionStorage.setItem("efdi:revelado","1");if(localStorage.getItem("efdi:revelado-antes")){d.dataset.revelacionCorta="1"}else{localStorage.setItem("efdi:revelado-antes","1")}}}catch(e){document.documentElement.dataset.revelado="1"}`;

export function Revelacion() {
  const [cerrada, setCerrada] = useState(false);
  if (cerrada) return null;
  return (
    <div className="efdi-revelacion" aria-hidden onClick={() => setCerrada(true)}>
      <LogoRevelacion className="h-full w-full" />
    </div>
  );
}
