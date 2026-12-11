"use client";
// EFDI — celular de la portada: pasa siempre, en ciclo, por la revelación
// del logo, los cobros del día y el pago confirmado. Tiene botón de
// pausa y puntos para elegir pantalla.
// Con "reducir movimiento" no avanza solo.
import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { MarcoTelefono } from "@/components/web/MarcoTelefono";
import { LogoRevelacion } from "@/components/LogoRevelacion";

// Orden fijo y en ciclo: logo → cobros del día → pago confirmado → logo…
// El pago se queda 4 s antes de volver a la revelación del logo.
const PANTALLAS = [
  { nombre: "Logo de EFDI", pie: "EFDI: cobra con CoDi como si fuera efectivo.", ms: 4500 },
  {
    // Cobros (no Mi QR): Mi QR ya sale justo abajo, en el Paso 1.
    nombre: "Cobros del día",
    pie: "Al cerrar el día, todo lo cobrado ya está sumado.",
    ms: 4000,
    img: "/presentacion/cobros.webp",
    alt: "Pantalla Cobros: 243 pesos cobrados hoy en 3 cobros, con la lista de pagos",
    w: 780,
    h: 1560,
  },
  {
    nombre: "Pago confirmado",
    pie: "Así te avisa EFDI cuando te pagan.",
    ms: 4000,
    img: "/presentacion/pago-real.webp",
    alt: "EFDI avisando un pago: recibiste 75 pesos, pago 3 de hoy, con la hora, junto al QR de Frutas El Güero",
    w: 780,
    h: 1236,
  },
] as const;

export function CarruselHero() {
  const [activa, setActiva] = useState(0);
  const [vuelta, setVuelta] = useState(0); // para repetir la revelación
  const [pausado, setPausado] = useState(false); // botón

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPausado(true);
  }, []);

  useEffect(() => {
    if (pausado) return;
    const t = setTimeout(() => ir((activa + 1) % PANTALLAS.length), PANTALLAS[activa].ms);
    return () => clearTimeout(t);
  }, [activa, pausado]);

  function ir(i: number) {
    if (i === 0) setVuelta((v) => v + 1);
    setActiva(i);
  }

  return (
    <figure
      className="efdi-telefono-entra mx-auto"
      aria-roledescription="carrusel"
      aria-label="Pantallas de EFDI"
    >
      <MarcoTelefono ancho={300} alto={475} escala={0.85}>
        <div className="relative h-full w-full" aria-live={pausado ? "polite" : "off"}>
          {PANTALLAS.map((p, i) => (
            <div
              key={p.nombre}
              role="group"
              aria-roledescription="pantalla"
              aria-label={`${i + 1} de ${PANTALLAS.length}: ${p.nombre}`}
              aria-hidden={i !== activa}
              className={`absolute inset-0 transition-opacity duration-500 ${i === activa ? "opacity-100" : "opacity-0"}`}
            >
              {"img" in p ? (
                <Image src={p.img} alt={p.alt} width={p.w / 2} height={p.h / 2} priority={i === 2} className="block h-full w-full object-cover object-top" />
              ) : (
                i === activa && <LogoRevelacion key={vuelta} className="h-full w-full" />
              )}
            </div>
          ))}
        </div>
      </MarcoTelefono>

      <figcaption className="mt-4 text-center text-base text-tintaSuave">{PANTALLAS[activa].pie}</figcaption>

      <div className="mt-2 flex items-center justify-center gap-1">
        <button
          type="button"
          onClick={() => setPausado((v) => !v)}
          aria-label={pausado ? "Reproducir el carrusel" : "Pausar el carrusel"}
          className="grid h-11 w-11 place-items-center rounded-full text-tintaSuave hover:bg-melonClaro focus-visible:outline focus-visible:outline-4 focus-visible:outline-naranja"
        >
          {pausado ? <Play aria-hidden className="h-5 w-5" /> : <Pause aria-hidden className="h-5 w-5" />}
        </button>
        {PANTALLAS.map((p, i) => (
          <button
            key={p.nombre}
            type="button"
            onClick={() => ir(i)}
            aria-label={`Ver pantalla ${i + 1}: ${p.nombre}`}
            aria-current={i === activa ? "true" : undefined}
            className="grid h-11 w-8 place-items-center rounded-full focus-visible:outline focus-visible:outline-4 focus-visible:outline-naranja"
          >
            <span aria-hidden className={`h-3 rounded-full transition-colors duration-300 ${i === activa ? "w-7 bg-naranja" : "w-3 bg-tintaSuave/70"}`} />
          </button>
        ))}
      </div>
    </figure>
  );
}
