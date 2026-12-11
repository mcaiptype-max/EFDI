"use client";
// EFDI — celular de la portada: pasa solo por la revelación del logo, el
// aviso de un pago y el QR del mostrador. Se pausa al pasar el mouse o
// con el teclado, tiene botón de pausa y puntos para elegir pantalla.
// Con "reducir movimiento" no avanza solo.
import Image from "next/image";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { MarcoTelefono } from "@/components/web/MarcoTelefono";
import { LogoRevelacion } from "@/components/LogoRevelacion";

const PANTALLAS = [
  { nombre: "Logo de EFDI", pie: "EFDI: cobra con CoDi como si fuera efectivo.", ms: 3600 },
  {
    nombre: "Aviso de pago",
    pie: "Así te avisa EFDI cuando te pagan.",
    ms: 4500,
    img: "/presentacion/pago-real.webp",
    alt: "EFDI avisando un pago: recibiste 75 pesos, pago 3 de hoy, con la hora, junto al QR de Frutas El Güero",
    w: 780,
    h: 1236,
  },
  {
    nombre: "QR del mostrador",
    pie: "Tu QR del mostrador: lo imprimes una sola vez.",
    ms: 4500,
    img: "/presentacion/miqr.webp",
    alt: "Mi QR del mostrador de Frutas El Güero, listo para imprimir",
    w: 780,
    h: 1560,
  },
] as const;

export function CarruselHero() {
  const [activa, setActiva] = useState(0);
  const [vuelta, setVuelta] = useState(0); // para repetir la revelación
  const [pausado, setPausado] = useState(false); // botón
  const [encima, setEncima] = useState(false); // mouse o foco dentro

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPausado(true);
  }, []);

  useEffect(() => {
    if (pausado || encima) return;
    const t = setTimeout(() => ir((activa + 1) % PANTALLAS.length), PANTALLAS[activa].ms);
    return () => clearTimeout(t);
  }, [activa, pausado, encima]);

  function ir(i: number) {
    if (i === 0) setVuelta((v) => v + 1);
    setActiva(i);
  }

  return (
    <figure
      className="efdi-telefono-entra mx-auto"
      aria-roledescription="carrusel"
      aria-label="Pantallas de EFDI"
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setEncima(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setEncima(false)}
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
                <Image src={p.img} alt={p.alt} width={p.w / 2} height={p.h / 2} priority={i === 1} className="block h-full w-full object-cover object-top" />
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
            <span aria-hidden className={`h-2.5 rounded-full transition-colors duration-300 ${i === activa ? "w-6 bg-naranja" : "w-2.5 bg-bordeFuerte"}`} />
          </button>
        ))}
      </div>
    </figure>
  );
}
