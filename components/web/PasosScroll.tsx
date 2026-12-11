"use client";
// Pasos que se quedan fijos en pantalla mientras haces scroll: el paso 1
// se queda y, al seguir bajando, cambia al 2 y al 3 con una transición,
// en vez de bajar por tres bloques largos. Todos los pasos están en la
// página (el lector de pantalla los lee todos); solo se ve uno a la vez.
// Si la persona pidió menos movimiento, se ven los tres uno debajo de
// otro, sin efecto.
import { useEffect, useRef, useState } from "react";

export interface Paso {
  icono: React.ReactNode;
  etiqueta: string;
  titulo: string;
  texto: React.ReactNode;
  visual: React.ReactNode;
}

export function PasosScroll({ titulo, idTitulo, pasos }: { titulo: string; idTitulo: string; pasos: Paso[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const [activo, setActivo] = useState(0);
  const [quieto, setQuieto] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setQuieto(mq.matches);
    const alCambiar = () => setQuieto(mq.matches);
    mq.addEventListener("change", alCambiar);
    return () => mq.removeEventListener("change", alCambiar);
  }, []);

  useEffect(() => {
    if (quieto) return;
    let pendiente = false;
    const medir = () => {
      pendiente = false;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const recorrido = r.height - window.innerHeight;
      const avance = recorrido > 0 ? Math.min(1, Math.max(0, -r.top / recorrido)) : 0;
      setActivo(Math.min(pasos.length - 1, Math.floor(avance * pasos.length)));
    };
    const alMover = () => {
      if (!pendiente) {
        pendiente = true;
        requestAnimationFrame(medir);
      }
    };
    medir();
    window.addEventListener("scroll", alMover, { passive: true });
    window.addEventListener("resize", alMover);
    return () => {
      window.removeEventListener("scroll", alMover);
      window.removeEventListener("resize", alMover);
    };
  }, [quieto, pasos.length]);

  const encabezado = (
    <h2 id={idTitulo} className="max-w-3xl font-display text-3xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
      {titulo}
    </h2>
  );

  // Sin movimiento: los pasos uno debajo de otro.
  if (quieto) {
    return (
      <div>
        {encabezado}
        <ol className="mt-12 space-y-16">
          {pasos.map((p) => (
            <li key={p.etiqueta} className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <div className="mx-auto md:order-2">{p.visual}</div>
              <TextoPaso paso={p} />
            </li>
          ))}
        </ol>
      </div>
    );
  }

  return (
    // Alto = un tramo de scroll por paso; adentro, todo se queda fijo.
    <div ref={ref} style={{ height: `${pasos.length * 85 + 15}vh` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center gap-6 py-6 md:gap-10">
        {encabezado}

        <div className="grid items-center gap-6 md:grid-cols-2 md:gap-14">
          {/* Texto: los tres en la misma celda; solo se ve el activo. */}
          <div className="order-2 md:order-1">
            <ol className="grid">
              {pasos.map((p, i) => (
                <li
                  key={p.etiqueta}
                  aria-current={i === activo ? "step" : undefined}
                  className={`[grid-area:1/1] transition-[opacity,transform] duration-500 ease-out ${
                    i === activo ? "translate-y-0 opacity-100" : i < activo ? "-translate-y-4 opacity-0" : "translate-y-4 opacity-0"
                  }`}
                >
                  <TextoPaso paso={p} />
                </li>
              ))}
            </ol>
            {/* Avance: paso 1, 2, 3 */}
            <div aria-hidden className="mt-5 flex gap-2">
              {pasos.map((p, i) => (
                <span key={p.etiqueta} className={`h-2 rounded-full transition-all duration-300 ${i === activo ? "w-10 bg-naranja" : "w-2 bg-bordeFuerte"}`} />
              ))}
            </div>
          </div>
          {/* Imagen: también una sobre otra, con fundido (el texto ya explica cada una). */}
          <div aria-hidden className="order-1 grid justify-items-center md:order-2">
            {pasos.map((p, i) => (
              <div
                key={p.etiqueta}
                className={`[grid-area:1/1] transition-[opacity,transform] duration-500 ease-out ${i === activo ? "scale-100 opacity-100" : "scale-95 opacity-0"}`}
              >
                {p.visual}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function TextoPaso({ paso }: { paso: Paso }) {
  return (
    <div className="max-w-[34rem]">
      <p className="flex items-center gap-3 font-display text-xl font-extrabold text-naranja">
        {paso.icono} {paso.etiqueta}
      </p>
      <h3 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">{paso.titulo}</h3>
      <p className="mt-3 text-base leading-relaxed text-tintaSuave sm:text-lg">{paso.texto}</p>
    </div>
  );
}
