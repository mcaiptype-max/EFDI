"use client";
// Celular de la página de presentación: la app REAL en modo prueba,
// dentro de un marco de teléfono. Solo se carga en pantallas anchas (en
// un celular, un celular dentro de otro no se puede usar): ahí se ve una
// captura y el botón abre la demo a pantalla completa.
import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export function TelefonoDemo() {
  const [ancho, setAncho] = useState<boolean | null>(null);
  // El foco dentro de un iframe no activa :focus en esta página: se
  // detecta a mano para dibujar el anillo alrededor del celular.
  const [enfocado, setEnfocado] = useState(false);
  const refIframe = useRef<HTMLIFrameElement>(null);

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

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const leer = () => setAncho(mq.matches);
    leer();
    mq.addEventListener("change", leer);
    return () => mq.removeEventListener("change", leer);
  }, []);

  return (
    <figure className="efdi-telefono-entra mx-auto w-full max-w-[22rem] lg:max-w-none">
      <div className={`mx-auto w-fit rounded-[3rem] bg-tinta p-3 shadow-telefonoGrande ${enfocado ? "outline outline-4 outline-offset-4 outline-naranja" : ""}`}>
        <div className="relative overflow-hidden rounded-[2.4rem] bg-fondo">
          {ancho ? (
            <iframe
              ref={refIframe}
              src="/app?prueba=1"
              title="EFDI funcionando en modo prueba"
              className="block h-[720px] w-[360px] border-0"
            />
          ) : (
            <Image
              src="/presentacion/miqr.webp"
              alt="Pantalla Mi QR de EFDI con el QR de Frutas El Güero"
              width={390}
              height={780}
              priority
              className="block h-auto w-[18rem] sm:w-[20rem]"
            />
          )}
        </div>
      </div>
      <figcaption className="mx-auto mt-4 max-w-[22rem] text-center text-base text-tintaSuave">
        {ancho === false
          ? "Así se ve Mi QR. Toca Probar la demo para usar la app."
          : "Es la app de verdad, en modo prueba. Entra a Vendo, crea tu QR y toca Simular pago."}
      </figcaption>
    </figure>
  );
}
