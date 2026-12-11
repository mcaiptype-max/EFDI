"use client";
// Celular de la página de presentación: la app REAL en modo prueba,
// dentro de un marco de teléfono, al centro. En pantallas anchas, a los
// lados salen notas con una línea hacia el elemento que explican, y
// cambian según la pantalla en la que vaya la persona (lib/guia-demo.ts).
// En un celular no se incrusta (un celular dentro de otro no se usa):
// ahí se ve una captura y el botón abre la demo a pantalla completa.
import { useEffect, useRef, useState } from "react";
import { FlaskConical, Monitor } from "lucide-react";
import { MarcoTelefono } from "@/components/web/MarcoTelefono";
import { notasDe, type Lado } from "@/lib/guia-demo";

interface NotaVisible {
  id: string;
  lado: Lado;
  texto: string;
  /** Punto del elemento, en px dentro del escenario. */
  ex: number;
  ey: number;
  /** Altura de la nota, en px dentro del escenario. */
  ny: number;
}

const ANCHO_NOTA = 280;
const ALTO_NOTA = 92; // estimado, para que no se encimen
const SEPARACION = 40; // del borde del celular a la nota
// Tamaño real de la pantalla de la app dentro del celular (proporción
// de un teléfono). En pantallas bajas se encoge TODO junto, un poco,
// para que no se achate.
const PANTALLA_ANCHO = 360;
const PANTALLA_ALTO = 720;
const ESCALA_MAX = 0.92;
const ESCALA_MIN = 0.78;

export function TelefonoDemo() {
  const [ancho, setAncho] = useState<boolean | null>(null);
  const [escala, setEscala] = useState(ESCALA_MAX);
  const [conNotas, setConNotas] = useState(false);
  const [enfocado, setEnfocado] = useState(false);
  const [notas, setNotas] = useState<NotaVisible[]>([]);
  const [marco, setMarco] = useState({ izq: 0, der: 0 });
  const refIframe = useRef<HTMLIFrameElement>(null);
  const refEscenario = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const mqNotas = window.matchMedia("(min-width: 1200px)");
    const leer = () => {
      setAncho(mq.matches);
      setConNotas(mqNotas.matches);
      // Que el celular completo (pantalla + marco) quepa en la ventana.
      const cabe = (window.innerHeight - 150) / (PANTALLA_ALTO + 24 + 50 + 24);
      setEscala(Math.min(ESCALA_MAX, Math.max(ESCALA_MIN, cabe)));
    };
    leer();
    mq.addEventListener("change", leer);
    mqNotas.addEventListener("change", leer);
    window.addEventListener("resize", leer);
    return () => {
      mq.removeEventListener("change", leer);
      mqNotas.removeEventListener("change", leer);
      window.removeEventListener("resize", leer);
    };
  }, []);

  // El foco dentro de un iframe no activa :focus en esta página: se
  // detecta a mano para dibujar el anillo alrededor del celular.
  useEffect(() => {
    const revisar = () => setTimeout(() => setEnfocado(document.activeElement === refIframe.current), 0);
    window.addEventListener("blur", revisar);
    window.addEventListener("focus", revisar);
    document.addEventListener("focusin", revisar);
    return () => {
      window.removeEventListener("blur", revisar);
      window.removeEventListener("focus", revisar);
      document.removeEventListener("focusin", revisar);
    };
  }, []);

  // Cada 250 ms: ¿en qué pantalla va y dónde están los elementos? Se
  // compara con lo anterior para no redibujar si nada cambió.
  useEffect(() => {
    if (!conNotas) {
      setNotas([]);
      return;
    }
    let anterior = "";
    const medir = () => {
      const iframe = refIframe.current;
      const escenario = refEscenario.current;
      const doc = iframe?.contentDocument;
      const ruta = iframe?.contentWindow?.location.pathname;
      if (!iframe || !escenario || !doc || !ruta) return;
      const rE = escenario.getBoundingClientRect();
      const rI = iframe.getBoundingClientRect();
      const izq = rI.left - rE.left;
      const der = rI.right - rE.left;
      const arriba = rI.top - rE.top;
      const visibles: NotaVisible[] = [];
      for (const n of notasDe(ruta, doc)) {
        const el = n.buscar(doc);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0) continue;
        // Dentro del iframe las medidas van sin escalar: se ajustan aquí.
        const k = rI.width / PANTALLA_ANCHO;
        if (r.bottom * k < 8 || r.top * k > rI.height - 8) continue;
        const cy = Math.min(Math.max((r.top + r.height / 2) * k, 12), rI.height - 12);
        visibles.push({
          id: n.id,
          lado: n.lado,
          texto: n.texto,
          ex: izq + (n.lado === "izq" ? Math.max(r.left, 0) * k + 6 : Math.min(r.right, PANTALLA_ANCHO) * k - 6),
          ey: arriba + cy,
          ny: 0,
        });
      }
      // Acomodo por lado: en orden de arriba abajo, sin encimarse y sin
      // salirse por abajo (si no caben, se suben).
      const altoEscenario = escenario.clientHeight;
      for (const lado of ["izq", "der"] as Lado[]) {
        const grupo = visibles.filter((v) => v.lado === lado).sort((a, b) => a.ey - b.ey);
        let tope = -Infinity;
        grupo.forEach((v) => {
          v.ny = Math.max(v.ey - ALTO_NOTA / 2, tope + 16, 0);
          tope = v.ny + ALTO_NOTA;
        });
        let piso = altoEscenario;
        for (let k = grupo.length - 1; k >= 0; k--) {
          grupo[k].ny = Math.max(0, Math.min(grupo[k].ny, piso - ALTO_NOTA));
          piso = grupo[k].ny - 16;
        }
      }
      const firma = JSON.stringify([izq, der, visibles.map((v) => [v.id, Math.round(v.ex), Math.round(v.ey), Math.round(v.ny)])]);
      if (firma === anterior) return;
      anterior = firma;
      setMarco({ izq, der });
      setNotas(visibles);
    };
    const t = setInterval(medir, 250);
    return () => clearInterval(t);
  }, [conNotas]);

  const telefono = (
    <MarcoTelefono ancho={PANTALLA_ANCHO * escala} alto={PANTALLA_ALTO * escala} escala={escala} resaltado={enfocado}>
      {ancho ? (
        <iframe
          ref={refIframe}
          src="/app?prueba=1"
          title="EFDI funcionando en modo prueba"
          loading="lazy"
          className="block origin-top-left border-0"
          style={{ width: PANTALLA_ANCHO, height: PANTALLA_ALTO, transform: `scale(${escala})` }}
        />
      ) : null}
    </MarcoTelefono>
  );

  return (
    <figure className="mx-auto w-full">
      <div ref={refEscenario} className="relative mx-auto w-full">
        {ancho && telefono}

        {/* Líneas: del elemento al borde del celular y de ahí a la nota. */}
        {notas.length > 0 && (
          <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            {notas.map((n) => {
              const borde = n.lado === "izq" ? marco.izq - 14 : marco.der + 14;
              const fin = n.lado === "izq" ? marco.izq - SEPARACION : marco.der + SEPARACION;
              const ly = n.ny + 22;
              return (
                <g key={n.id} className="efdi-guia-linea">
                  {/* Dentro del celular: punteada y tenue, para no tapar la app. */}
                  <line x1={n.ex} y1={n.ey} x2={borde} y2={n.ey} className="stroke-naranja" strokeWidth={2} strokeDasharray="4 5" opacity={0.55} />
                  <circle cx={n.ex} cy={n.ey} r={7} className="fill-melon stroke-naranja" strokeWidth={3} />
                  <path
                    d={`M ${borde} ${n.ey} L ${fin} ${ly}`}
                    pathLength={1}
                    fill="none"
                    className="stroke-naranja"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </g>
              );
            })}
          </svg>
        )}

        {/* Notas a los lados (solo pantallas anchas). */}
        {notas.map((n) => (
          <p
            key={n.id}
            className={`efdi-guia-nota absolute rounded-2xl border-2 border-naranja bg-white px-4 py-3 text-base font-bold leading-snug text-tinta shadow-telefono ${
              n.lado === "izq" ? "text-right" : "text-left"
            }`}
            style={{
              top: n.ny,
              width: ANCHO_NOTA,
              left: n.lado === "izq" ? marco.izq - SEPARACION - ANCHO_NOTA : marco.der + SEPARACION,
            }}
          >
            {n.texto}
          </p>
        ))}
      </div>
      {ancho === false ? (
        // Celular o tablet: el celular con notas no cabe; se avisa y se abre la demo completa.
        <figcaption className="mx-auto max-w-[30rem] rounded-[1.5rem] border-2 border-naranja bg-white p-5 text-center">
          <p className="flex items-center justify-center gap-2 font-display text-xl font-extrabold">
            <Monitor aria-hidden className="h-6 w-6 text-naranja" /> La demo guiada se ve en computadora
          </p>
          <p className="mt-2 text-base leading-relaxed text-tintaSuave">
            Ahí la app va dentro de un celular con notas que explican cada pantalla. Aquí puedes abrir la misma demo en pantalla completa.
          </p>
          <a
            href="/app?prueba=1"
            className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-naranja px-6 text-lg font-bold text-white shadow-boton active:scale-[0.98]"
          >
            <FlaskConical aria-hidden className="h-5 w-5" /> Abrir la demo
          </a>
        </figcaption>
      ) : (
        <figcaption className="mx-auto mt-5 max-w-[30rem] text-center text-base text-tintaSuave">
          {conNotas
            ? "Es la app de verdad, en modo prueba: no mueve dinero. Las notas cambian según la pantalla en la que vayas."
            : "Es la app de verdad, en modo prueba: no mueve dinero. En una pantalla más ancha verás notas que explican cada pantalla."}
        </figcaption>
      )}
    </figure>
  );
}
