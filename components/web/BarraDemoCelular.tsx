"use client";
// EFDI — en celular, botón fijo "Probar la demo" abajo de la pantalla
// mientras se lee la presentación. No sale en la portada (ahí ya están los
// botones) ni cuando la sección "Pruébalo" o el cierre están a la vista.
// Va sobre una franja dorada (como el encabezado) para que el texto de
// atrás no se vea cortado.
import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";

export function BarraDemoCelular({ href }: { href: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const ocultas = new Set<Element>();
    const objetivos = ["probar", "cierre"].map((id) => document.getElementById(id)).filter(Boolean) as Element[];
    const obs = new IntersectionObserver((entradas) => {
      entradas.forEach((e) => (e.isIntersecting ? ocultas.add(e.target) : ocultas.delete(e.target)));
      revisar();
    });
    objetivos.forEach((o) => obs.observe(o));
    function revisar() {
      setVisible(window.scrollY > window.innerHeight * 0.9 && ocultas.size === 0);
    }
    window.addEventListener("scroll", revisar, { passive: true });
    revisar();
    return () => {
      obs.disconnect();
      window.removeEventListener("scroll", revisar);
    };
  }, []);

  return (
    <div
      aria-hidden={!visible}
      className={`fixed inset-x-0 bottom-0 z-30 border-t-4 border-naranja bg-melon px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 shadow-barraAbajo transition-[transform,opacity] duration-300 md:hidden ${
        visible ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
      }`}
    >
      <a
        href={href}
        tabIndex={visible ? undefined : -1}
        className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-naranja text-lg font-bold text-white shadow-boton active:scale-[0.98]"
      >
        <FlaskConical aria-hidden className="h-5 w-5" />
        Probar la demo
      </a>
    </div>
  );
}
