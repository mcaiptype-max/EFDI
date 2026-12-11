"use client";
// Fondo de la sección "Ahora pruébalo tú": cuatro negocios mexicanos que
// se alternan despacio detrás del teléfono. Es decoración: no se anuncia
// al lector de pantalla. Si la persona pidió menos movimiento, se queda
// la primera foto quieta.
import { useEffect, useState } from "react";
import Image from "next/image";

const FOTOS = ["/presentacion/fondo-frutas.webp", "/presentacion/fondo-tienda.webp", "/presentacion/fondo-comal.webp", "/presentacion/fondo-carrito.webp"];
const CADA_MS = 7000;

/** `capa`: color encima de las fotos. `siempre`: también en celular (en la
 *  presentación solo se ve en pantallas grandes). */
export function FondoDemo({ siempre = false, capa }: { siempre?: boolean; capa?: string } = {}) {
  const [actual, setActual] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setActual((i) => (i + 1) % FOTOS.length), CADA_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 overflow-hidden ${siempre ? "" : "hidden lg:block"}`}>
      {FOTOS.map((src, i) => (
        <Image
          key={src}
          src={src}
          alt=""
          fill
          sizes="100vw"
          quality={90}
          className={`object-cover transition-opacity duration-[1500ms] ease-in-out ${i === actual ? "opacity-100" : "opacity-0"}`}
        />
      ))}
      {/* Capa del color de la marca: más fuerte arriba (detrás del título)
          y casi transparente en medio, para que las fotos se vean nítidas. */}
      <div className={`absolute inset-0 ${capa ?? "bg-gradient-to-b from-melonClaro from-[8%] via-melonClaro/15 via-[45%] to-melonClaro/70"}`} />
    </div>
  );
}
