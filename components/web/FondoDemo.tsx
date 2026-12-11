"use client";
// Fondo de la sección "Ahora pruébalo tú": cuatro negocios mexicanos que
// se alternan despacio detrás del teléfono. Es decoración: no se anuncia
// al lector de pantalla. Si la persona pidió menos movimiento, se queda
// la primera foto quieta.
import { useEffect, useState } from "react";
import Image from "next/image";

const FOTOS = ["/presentacion/fondo-frutas.webp", "/presentacion/fondo-tienda.webp", "/presentacion/fondo-comal.webp", "/presentacion/fondo-carrito.webp"];
const CADA_MS = 7000;

export function FondoDemo() {
  const [actual, setActual] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActual((i) => (i + 1) % FOTOS.length), CADA_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
      {FOTOS.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes="100vw"
          className={`object-cover transition-opacity duration-[1500ms] ease-in-out ${i === actual ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      {/* Capa del color de la marca: sólida arriba y abajo (títulos y
          pasos), más transparente en medio para que se vean las fotos. */}
      <div className="absolute inset-0 bg-gradient-to-b from-melonClaro via-melonClaro/55 to-melonClaro" />
    </div>
  );
}
