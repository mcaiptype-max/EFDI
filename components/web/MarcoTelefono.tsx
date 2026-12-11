"use client";
// Marco de teléfono realista (borde metálico, isla de la cámara, barra
// de estado con la hora, botones laterales y barra de inicio). Lo usan
// la portada y la demo guiada, para que los dos se vean iguales.
import { useEffect, useState } from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";

export function MarcoTelefono({
  ancho,
  alto,
  escala = 1,
  resaltado = false,
  children,
}: {
  /** Medidas de la pantalla (sin barras), en px ya escalados. */
  ancho: number;
  alto: number;
  /** Para escalar las barras y la isla junto con la pantalla. */
  escala?: number;
  /** Anillo de foco (cuando se usa con teclado dentro del teléfono). */
  resaltado?: boolean;
  children: React.ReactNode;
}) {
  const [hora, setHora] = useState("");
  useEffect(() => {
    // Hora del teléfono en 12 h, sin "a. m./p. m.", como en un celular.
    const poner = () =>
      setHora(new Date().toLocaleTimeString("es-MX", { hour: "numeric", minute: "2-digit", hour12: true }).replace(/\s?[ap]\.?\s?m\.?/i, "").trim());
    poner();
    const t = setInterval(poner, 30000);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      className={`relative mx-auto w-fit rounded-[3.2rem] bg-gradient-to-b from-neutral-600 via-neutral-800 to-neutral-700 p-[3px] shadow-telefonoGrande ${
        resaltado ? "outline outline-4 outline-offset-4 outline-naranja" : ""
      }`}
    >
      {/* Botones laterales: volumen a la izquierda, encendido a la derecha. */}
      <span aria-hidden className="absolute -left-[3px] top-[22%] h-12 w-[4px] rounded-l bg-neutral-600" />
      <span aria-hidden className="absolute -left-[3px] top-[31%] h-12 w-[4px] rounded-l bg-neutral-600" />
      <span aria-hidden className="absolute -right-[3px] top-[26%] h-20 w-[4px] rounded-r bg-neutral-600" />

      {/* Bisel negro delgado alrededor de la pantalla. */}
      <div className="rounded-[3rem] bg-tinta p-[9px]">
        <div className="relative overflow-hidden bg-tinta" style={{ borderRadius: 40 * escala }}>
          <div
            aria-hidden
            className="relative flex items-center justify-between bg-tinta px-6 font-bold text-white"
            style={{ height: 30 * escala, fontSize: 13 * escala }}
          >
            <span>{hora}</span>
            <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black" style={{ width: 92 * escala, height: 22 * escala }} />
            <span className="flex items-center gap-1">
              <Signal size={13 * escala} strokeWidth={2.5} />
              <Wifi size={13 * escala} strokeWidth={2.5} />
              <BatteryFull size={16 * escala} strokeWidth={2} />
            </span>
          </div>
          <div className="relative overflow-hidden bg-fondo" style={{ width: ancho, height: alto }}>
            {children}
          </div>
          <div aria-hidden className="flex items-center justify-center bg-tinta" style={{ height: 20 * escala }}>
            <span className="rounded-full bg-white/80" style={{ width: 110 * escala, height: 4 * escala }} />
          </div>
        </div>
      </div>
    </div>
  );
}
