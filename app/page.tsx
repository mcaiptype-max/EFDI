// EFDI — página de presentación (efdi.vercel.app). La app vive en /app.
// Para el jurado del Hackatón México 2026: qué es, cómo funciona, la
// app funcionando en un celular (modo prueba), el video y el estado real.
// Los datos que cambian (video, lista de lo probado) están en
// lib/presentacion.ts.
import type { Metadata } from "next";
import Image from "next/image";
import {
  ArrowRight,
  BadgeCheck,
  Banknote,
  BellRing,
  Building2,
  CircleDashed,
  Code2,
  FlaskConical,
  HandCoins,
  Landmark,
  Printer,
  QrCode,
  ShieldCheck,
  Smartphone,
  Store,
} from "lucide-react";
import { LogoEfdi } from "@/components/Logo";
import { FondoDemo } from "@/components/web/FondoDemo";
import { MarcoTelefono } from "@/components/web/MarcoTelefono";
import { TelefonoDemo } from "@/components/web/TelefonoDemo";
import { ESTADO, ESTADO_FECHA, REPO_URL, VIDEO_URL, videoParaInsertar, videoVertical } from "@/lib/presentacion";

export const metadata: Metadata = {
  title: "EFDI: cobra con CoDi como si fuera efectivo",
  description:
    "Imprime tu QR una vez. Tu cliente lo escanea con la app de su banco, escribe el monto y tú ves el pago al momento. Sin terminal y sin comisión de EFDI.",
};

const DEMO = "/app?prueba=1";
const REAL = "/app?prueba=0";

function Captura({ src, alt, className = "" }: { src: string; alt: string; className?: string }) {
  return (
    <div className={`w-fit rounded-[2.2rem] bg-tinta p-2 shadow-telefono ${className}`}>
      <Image
        src={src}
        alt={alt}
        width={390}
        height={780}
        sizes="(min-width: 1024px) 18rem, 70vw"
        className="block h-auto w-[15rem] rounded-[1.7rem] sm:w-[17rem]"
      />
    </div>
  );
}

function BotonDemo({ claro = false }: { claro?: boolean }) {
  return (
    <a
      href={DEMO}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-4 text-lg font-bold transition-[background-color,transform] duration-150 ease-out active:scale-[0.98] ${
        claro ? "bg-melon text-tinta hover:bg-melonClaro" : "bg-naranja text-white shadow-boton hover:bg-naranjaOscuro"
      }`}
    >
      <FlaskConical aria-hidden className="h-5 w-5" />
      Probar la demo
    </a>
  );
}

function BotonReal({ claro = false }: { claro?: boolean }) {
  return (
    <a
      href={REAL}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl border-2 px-6 py-4 text-lg font-bold transition-[border-color,background-color] duration-150 ease-out ${
        claro ? "border-white/70 text-white hover:border-white hover:bg-white/10" : "border-tinta text-tinta hover:bg-tinta hover:text-white"
      }`}
    >
      Abrir la app real
      <ArrowRight aria-hidden className="h-5 w-5" />
    </a>
  );
}

export default function Presentacion() {
  const video = videoParaInsertar(VIDEO_URL);

  return (
    <div className="efdi-web bg-fondo text-tinta">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-tinta focus:px-4 focus:py-2 focus:text-white">
        Saltar al contenido
      </a>

      {/* Barra superior */}
      <header className="border-b-4 border-naranja bg-melon">
        <nav aria-label="Principal" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-3">
          <a href="#" className="flex items-center gap-2 font-display text-2xl font-extrabold">
            <LogoEfdi tam={36} />
            EFDI
          </a>
          <ul className="hidden grow items-center gap-5 text-base font-bold md:flex">
            <li><a className="underline-offset-4 hover:underline" href="#como-funciona">Cómo funciona</a></li>
            <li><a className="underline-offset-4 hover:underline" href="#confianza">Tu dinero</a></li>
            {video && <li><a className="underline-offset-4 hover:underline" href="#video">Video</a></li>}
            <li><a className="underline-offset-4 hover:underline" href="#tecnico">Cómo está hecho</a></li>
          </ul>
          <a href={REAL} className="ml-auto rounded-xl bg-tinta px-4 py-2 text-base font-bold text-white hover:bg-naranjaOscuro md:ml-0">
            Abrir la app
          </a>
        </nav>
      </header>

      <main id="contenido">
        {/* Portada: la app funcionando */}
        <section aria-labelledby="titulo" className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 lg:grid-cols-[1fr_auto] lg:gap-16 lg:pt-16">
          <div className="max-w-2xl">
            <h1 id="titulo" className="font-display text-5xl font-extrabold leading-[1.02] tracking-[-0.03em] text-balance sm:text-6xl lg:text-7xl">
              Cobra con CoDi como si fuera efectivo.
            </h1>
            <p className="mt-6 max-w-[38rem] text-xl leading-relaxed text-tintaSuave sm:text-2xl">
              Imprime tu QR una vez y pégalo en el mostrador. Tu cliente lo escanea con la app de su banco, escribe el monto y tú ves el pago en tu celular al momento.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2 text-base font-bold">
              <li className="rounded-full bg-melonClaro px-4 py-2">Sin terminal</li>
              <li className="rounded-full bg-melonClaro px-4 py-2">Sin comisión de EFDI</li>
              <li className="rounded-full bg-melonClaro px-4 py-2">EFDI no guarda tu dinero</li>
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="#como-funciona"
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-naranja px-6 py-4 text-lg font-bold text-white shadow-boton transition-[background-color,transform] duration-150 ease-out hover:bg-naranjaOscuro active:scale-[0.98]"
              >
                Ver cómo funciona
                <ArrowRight aria-hidden className="h-5 w-5" />
              </a>
              <a
                href="#probar"
                className="inline-flex items-center justify-center gap-2 rounded-2xl border-2 border-tinta px-6 py-4 text-lg font-bold text-tinta transition-[border-color,background-color] duration-150 ease-out hover:bg-tinta hover:text-white"
              >
                <FlaskConical aria-hidden className="h-5 w-5" />
                Probar la demo
              </a>
            </div>
            <p className="mt-4 max-w-[34rem] text-base text-tintaSuave">
              La demo no mueve dinero real. La app real crea cobros CoDi de verdad con Pey.
            </p>
          </div>
          <figure className="efdi-telefono-entra mx-auto">
            <MarcoTelefono ancho={300} alto={475} escala={0.85}>
              <Image
                src="/presentacion/pago-real.webp"
                alt="EFDI avisando un pago: recibiste 75 pesos, pago 3 de hoy, con la hora, junto al QR de Frutas El Güero"
                width={390}
                height={618}
                priority
                className="block h-full w-full object-cover object-top"
              />
            </MarcoTelefono>
            <figcaption className="mt-4 text-center text-base text-tintaSuave">Así te avisa EFDI cuando te pagan.</figcaption>
          </figure>
        </section>

        {/* Video: cómo funciona, justo después de la portada */}
        {video && (
          <section id="video" aria-labelledby="titulo-video" className="efdi-oscuro scroll-mt-6 bg-naranja text-white">
            <div className="mx-auto max-w-5xl px-5 py-20">
              <h2 id="titulo-video" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl">
                Mira cómo funciona.
              </h2>
              <p className="mt-4 max-w-[40rem] text-lg leading-relaxed text-white/85">
                Un recorrido por EFDI de principio a fin: el QR del mostrador, el pago desde el banco y el aviso en el celular del negocio.
              </p>
              <div
                className={`mt-10 overflow-hidden rounded-[1.5rem] bg-tinta shadow-video ${
                  videoVertical(VIDEO_URL) ? "mx-auto aspect-[9/16] w-full max-w-[22rem]" : "aspect-video"
                }`}
              >
                <iframe
                  src={video}
                  title="Video: cómo funciona EFDI"
                  className="h-full w-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                  referrerPolicy="strict-origin-when-cross-origin"
                  allowFullScreen
                  loading="lazy"
                />
              </div>
              <p className="mt-4 text-base text-white/80">
                ¿No carga? <a className="font-bold underline underline-offset-4" href={VIDEO_URL}>Ábrelo en YouTube</a>.
              </p>
            </div>
          </section>
        )}

        {/* El problema */}
        <section aria-labelledby="titulo-problema" className="efdi-oscuro bg-tinta text-white">
          <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[minmax(0,26rem)_1fr] lg:gap-16">
            <h2 id="titulo-problema" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
              El efectivo es fácil. Lo difícil es todo lo que trae.
            </h2>
            <div className="max-w-[40rem] text-lg leading-relaxed text-white/85">
              <p>
                En un puesto de fruta o una tienda de abarrotes se cobra en efectivo porque es rápido. Pero hay que tener cambio, cuidarse de billetes falsos, ir al banco a depositar y perder la venta cuando el cliente dice que no trae.
              </p>
              <p className="mt-4">
                Una terminal resuelve parte, pero cobra renta o comisión por cada venta. Y muchos clientes ya pagan todo desde la app de su banco.
              </p>
              <p className="mt-6 border-t border-white/20 pt-6 text-xl font-bold text-melon">
                EFDI usa CoDi, el sistema de cobros digitales de Banco de México: el cliente paga desde su banco, sin tarjeta y sin terminal.
              </p>
            </div>
          </div>
        </section>

        {/* Cómo funciona: vendedor */}
        <section id="como-funciona" aria-labelledby="titulo-como" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20">
          <h2 id="titulo-como" className="max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
            Tres pasos, y el primero se hace una sola vez.
          </h2>

          <ol className="mt-14 space-y-20">
            <li className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <Captura src="/presentacion/miqr.webp" alt="Mi QR del mostrador de Frutas El Güero, con botones Mostrar en pantalla, Imprimir y Descargar" className="mx-auto md:order-2" />
              <div className="max-w-[34rem]">
                <p className="flex items-center gap-3 font-display text-xl font-extrabold text-naranja">
                  <Printer aria-hidden className="h-7 w-7" /> Paso 1
                </p>
                <h3 className="mt-2 font-display text-3xl font-extrabold">Crea tu QR e imprímelo</h3>
                <p className="mt-3 text-lg leading-relaxed text-tintaSuave">
                  Escribes el nombre de tu negocio y EFDI crea tu QR CoDi. Lo imprimes y lo pegas en el mostrador, o lo enseñas desde el celular. No hay catálogo ni precios que capturar: el precio se acuerda en persona, como siempre.
                </p>
              </div>
            </li>

            <li className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <figure className="mx-auto w-full max-w-[19rem]">
                <div className="rounded-[2.2rem] bg-tinta p-2 shadow-telefono">
                  <div className="rounded-[1.7rem] bg-white px-5 pb-8 pt-6">
                    <p className="flex items-center gap-2 text-base font-bold text-tintaSuave">
                      <Landmark aria-hidden className="h-5 w-5" /> App de su banco
                    </p>
                    <p className="mt-5 text-base text-tintaSuave">Pagar con CoDi a</p>
                    <p className="font-display text-2xl font-extrabold">Frutas El Güero</p>
                    <p className="mt-5 text-base text-tintaSuave">Monto</p>
                    <p className="mt-1 rounded-2xl border-2 border-naranja px-4 py-3 font-display text-4xl font-extrabold tabular-nums">
                      $75<span aria-hidden className="efdi-cursor ml-1 inline-block h-8 w-[3px] translate-y-1 bg-naranja" />
                    </p>
                    <p className="mt-5 rounded-2xl bg-tinta py-3 text-center text-lg font-bold text-white">Confirmar pago</p>
                  </div>
                </div>
                <figcaption className="mt-3 text-center text-sm text-tintaSuave">Dibujo de ejemplo: cada banco tiene su propia pantalla.</figcaption>
              </figure>
              <div className="max-w-[34rem]">
                <p className="flex items-center gap-3 font-display text-xl font-extrabold text-naranja">
                  <Smartphone aria-hidden className="h-7 w-7" /> Paso 2
                </p>
                <h3 className="mt-2 font-display text-3xl font-extrabold">Tu cliente paga desde su banco</h3>
                <p className="mt-3 text-lg leading-relaxed text-tintaSuave">
                  Escanea el QR con la app de su banco, escribe el monto que acordaron y confirma. No necesita instalar EFDI. El dinero sale de su cuenta y llega a la tuya.
                </p>
              </div>
            </li>

            <li className="grid items-center gap-8 md:grid-cols-2 md:gap-14">
              <Captura src="/presentacion/aviso.webp" alt="Aviso en Mi QR: Prueba, 75 pesos, pago 3 de hoy, con la hora" className="mx-auto md:order-2" />
              <div className="max-w-[34rem]">
                <p className="flex items-center gap-3 font-display text-xl font-extrabold text-naranja">
                  <BellRing aria-hidden className="h-7 w-7" /> Paso 3
                </p>
                <h3 className="mt-2 font-display text-3xl font-extrabold">Lo ves al momento</h3>
                <p className="mt-3 text-lg leading-relaxed text-tintaSuave">
                  Pey le avisa a EFDI y tu celular muestra el monto, la hora y el número de pago del día, con sonido y vibración. Si dos clientes pagan lo mismo, los distingues por la hora y por la confirmación que te enseñan en su banco.
                </p>
              </div>
            </li>
          </ol>

          <div className="mt-20 flex gap-4 rounded-[2rem] border-2 border-naranja p-6 sm:p-10">
            <HandCoins aria-hidden className="mt-1 h-9 w-9 shrink-0 text-naranja" />
            <div className="max-w-[44rem]">
              <h3 className="font-display text-3xl font-extrabold">¿El precio ya está decidido?</h3>
              <p className="mt-3 text-lg leading-relaxed text-tintaSuave">
                Usa <strong className="text-tinta">Cobrar monto exacto</strong> (en Inicio, Más formas de cobrar). Escribes tú el monto y EFDI crea un QR solo para esa venta. Tu cliente lo escanea con su banco y solo confirma, sin escribir nada.
              </p>
            </div>
          </div>

          <div className="mt-10 grid items-center gap-8 rounded-[2rem] bg-melonClaro p-6 sm:p-10 md:grid-cols-2 md:gap-14">
            <Captura src="/presentacion/cobros.webp" alt="Pantalla Cobros: 243 pesos cobrados hoy en 3 cobros, con la lista de pagos" className="mx-auto" />
            <div className="max-w-[34rem]">
              <h3 className="flex items-center gap-3 font-display text-3xl font-extrabold">
                <Banknote aria-hidden className="h-8 w-8 text-naranja" /> Al cerrar el día
              </h3>
              <p className="mt-3 text-lg leading-relaxed text-tintaSuave">
                Cobros suma lo de hoy y guarda los días anteriores, con la hora de cada pago. Los pagos de prueba se ven en celeste y nunca se mezclan con los reales.
              </p>
            </div>
          </div>
        </section>

        {/* Cómo funciona: comprador */}
        <section id="comprador" aria-labelledby="titulo-comprador" className="border-y border-borde bg-white">
          <div className="mx-auto max-w-6xl px-5 py-20">
            <div className="grid gap-6 lg:grid-cols-[minmax(0,28rem)_1fr] lg:gap-16">
              <h2 id="titulo-comprador" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
                ¿Tu cliente también usa EFDI?
              </h2>
              <p className="max-w-[38rem] self-end text-lg leading-relaxed text-tintaSuave">
                Entonces paga sin abrir su banco para escanear. Con EFDI en modo Compro escanea el QR de tu tienda, escribe el monto y le llega una solicitud de cobro CoDi a su banco. La aprueba con su huella o NIP y los dos ven el pago confirmado.
              </p>
            </div>
            <ol className="mt-14 grid gap-10 sm:grid-cols-3 sm:gap-6">
              {[
                { src: "/presentacion/pagar.webp", alt: "Pagar a Frutas y Verduras El Güero: 50 pesos, manzanas y plátano", t: "Elige el monto", d: "Montos rápidos o el que quiera. Su celular se guarda para la próxima." },
                { src: "/presentacion/aprobar.webp", alt: "Aprueba en tu banco: solicitud de 50 pesos con los pasos para aceptarla", t: "Lo aprueba en su banco", d: "Le llega la solicitud de cobro. Tiene 10 minutos para aceptarla." },
                { src: "/presentacion/pagaste.webp", alt: "Pagaste 50 pesos: comprobante con monto, negocio y hora", t: "Listo, con comprobante", d: "La pantalla cambia sola cuando el banco confirma." },
              ].map((paso) => (
                <li key={paso.src} className="flex flex-col items-center text-center">
                  <Captura src={paso.src} alt={paso.alt} />
                  <h3 className="mt-6 font-display text-2xl font-extrabold">{paso.t}</h3>
                  <p className="mt-2 max-w-[18rem] text-base leading-relaxed text-tintaSuave">{paso.d}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pruébalo: ya que leyeron cómo funciona, la app de verdad */}
        <section id="probar" aria-labelledby="titulo-probar" className="scroll-mt-6 bg-melonClaro">
          {/* Las fotos solo van detrás del título y el teléfono; los pasos
              de abajo quedan sobre el color liso. */}
          <div className="relative">
          <FondoDemo />
          <div className="relative mx-auto max-w-6xl px-5 pb-12 pt-20">
            <div className="mx-auto max-w-[40rem] text-center">
              <h2 id="titulo-probar" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
                Ahora pruébalo tú.
              </h2>
              <p className="mt-4 text-lg leading-relaxed text-tintaSuave">
                Es la app de verdad en modo prueba: ningún pago mueve dinero. Mientras avanzas, las notas te explican lo que ves.
              </p>
            </div>

            <div className="mt-12">
              <TelefonoDemo />
            </div>
          </div>
          </div>

          <div className="mx-auto max-w-6xl px-5 pb-20 pt-14">
            <div className="mx-auto grid max-w-4xl gap-10 md:grid-cols-2">
              <div>
                <h3 className="font-display text-2xl font-extrabold">Como vendedor</h3>
                <ol className="mt-3 list-decimal space-y-2 pl-6 text-lg leading-relaxed">
                  <li>Toca <strong>Vendo</strong> y entra a <strong>Mi QR</strong>.</li>
                  <li>Escribe el nombre de un negocio y toca <strong>Crear mi QR</strong>.</li>
                  <li>Abajo, toca <strong>Simular pago</strong>: verás el aviso con el monto y la hora.</li>
                </ol>
              </div>
              <div>
                <h3 className="font-display text-2xl font-extrabold">Como cliente</h3>
                <ol start={4} className="mt-3 list-decimal space-y-2 pl-6 text-lg leading-relaxed">
                  <li>En <strong>Ajustes</strong>, toca <strong>Cambiar a modo Compro</strong>.</li>
                  <li>Toca <strong>Escanear</strong>: en la demo verás un video del escaneo en lugar de tu cámara.</li>
                  <li>Elige el monto, paga y toca <strong>Hacer como que aprobé en mi banco</strong>.</li>
                </ol>
              </div>
            </div>
            <div className="mt-10 flex justify-center lg:hidden">
              <BotonDemo />
            </div>
          </div>
        </section>

        {/* Tu dinero */}
        <section id="confianza" aria-labelledby="titulo-confianza" className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20">
          <h2 id="titulo-confianza" className="max-w-3xl font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
            Tu dinero nunca pasa por EFDI.
          </h2>
          <ul className="mt-12 grid gap-x-14 gap-y-10 md:grid-cols-2">
            {[
              { i: Building2, t: "Directo a tu CLABE", d: "El pago va de la cuenta del cliente a la cuenta de banco del negocio por CoDi. EFDI solo te avisa que llegó." },
              { i: ShieldCheck, t: "Sin saldo y sin tarjetas", d: "EFDI no es una billetera: no guarda dinero ni datos de tarjetas. Por eso no hay nada que retirar." },
              { i: Banknote, t: "Sin comisión de EFDI", d: "EFDI no cobra por venta. Pey, el servicio que conecta con CoDi, no cobra por usar su API por ahora." },
              { i: BadgeCheck, t: "Solo cuenta lo confirmado", d: "Un pago se marca como recibido únicamente cuando Pey lo confirma con un aviso firmado. Nadie puede inventar un pago desde fuera." },
            ].map(({ i: Icono, t, d }) => (
              <li key={t} className="flex gap-4">
                <Icono aria-hidden className="mt-1 h-8 w-8 shrink-0 text-naranja" />
                <div>
                  <h3 className="font-display text-2xl font-extrabold">{t}</h3>
                  <p className="mt-2 max-w-[30rem] text-lg leading-relaxed text-tintaSuave">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Cómo está hecho */}
        <section id="tecnico" aria-labelledby="titulo-tecnico" className="efdi-oscuro bg-tinta text-white">
          <div className="mx-auto max-w-6xl scroll-mt-6 px-5 py-20">
            <h2 id="titulo-tecnico" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl">
              Cómo está hecho
            </h2>
            <p className="mt-4 max-w-[40rem] text-lg leading-relaxed text-white/80">
              Para quien quiera revisar por dentro. El recorrido de un pago al QR del mostrador:
            </p>

            <ol className="mt-10 flex flex-col gap-3 lg:flex-row lg:items-stretch">
              {[
                { i: Smartphone, t: "App del banco", d: "El cliente escanea y paga" },
                { i: Landmark, t: "CoDi", d: "Banco de México mueve el dinero" },
                { i: Store, t: "Pey", d: "Manda un webhook firmado" },
                { i: QrCode, t: "EFDI", d: "Verifica la firma y guarda el pago" },
                { i: BellRing, t: "Tu celular", d: "Aviso con monto y hora" },
              ].map(({ i: Icono, t, d }, n, todos) => (
                <li key={t} className="flex items-center gap-3 lg:flex-1">
                  <div className="flex grow items-center gap-3 rounded-2xl border border-white/20 px-4 py-4 lg:h-full lg:flex-col lg:items-start">
                    <Icono aria-hidden className="h-7 w-7 shrink-0 text-melon" />
                    <div>
                      <p className="font-display text-xl font-extrabold">{t}</p>
                      <p className="text-base text-white/75">{d}</p>
                    </div>
                  </div>
                  {n < todos.length - 1 && <ArrowRight aria-hidden className="hidden h-6 w-6 shrink-0 text-melon lg:block" />}
                </li>
              ))}
            </ol>

            <dl className="mt-14 grid gap-x-14 gap-y-8 text-lg md:grid-cols-2">
              <div>
                <dt className="font-bold text-melon">Aplicación</dt>
                <dd className="mt-1 text-white/85">Next.js 14 (App Router), TypeScript y Tailwind. Pensada para celular: botones grandes y una acción por pantalla.</dd>
              </div>
              <div>
                <dt className="font-bold text-melon">Cobros con Pey</dt>
                <dd className="mt-1 text-white/85">
                  <code className="font-mono text-base">POST /codi/qr</code> con monto 0 para el QR del mostrador (el cliente escribe el monto) y{" "}
                  <code className="font-mono text-base">POST /codi/pn</code> para el cobro por mensaje al celular.
                </dd>
              </div>
              <div>
                <dt className="font-bold text-melon">Confirmación del pago</dt>
                <dd className="mt-1 text-white/85">
                  Webhook en <code className="font-mono text-base">/api/webhooks/pey</code>: firma HMAC-SHA256 (Standard Webhooks), tolerancia de 5 minutos y cada aviso se procesa una sola vez.
                </dd>
              </div>
              <div>
                <dt className="font-bold text-melon">Datos y tiempo real</dt>
                <dd className="mt-1 text-white/85">Supabase guarda los QR y los pagos. El panel se actualiza con Realtime y una consulta cada 3 segundos por si se cae la conexión.</dd>
              </div>
              <div>
                <dt className="font-bold text-melon">Modo prueba en la misma liga</dt>
                <dd className="mt-1 text-white/85">
                  Con <code className="font-mono text-base">?prueba=1</code> la app no llama a Pey ni a Supabase y guarda sus datos aparte en el celular. Así el jurado puede probar sin pagar y sin tocar los cobros reales.
                </dd>
              </div>
              <div>
                <dt className="font-bold text-melon">Código</dt>
                <dd className="mt-1 text-white/85">
                  <a href={REPO_URL} className="inline-flex items-center gap-2 font-bold underline underline-offset-4">
                    <Code2 aria-hidden className="h-5 w-5" /> Repositorio en GitHub
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </section>

        {/* Qué ya funciona */}
        <section id="estado" aria-labelledby="titulo-estado" className="mx-auto max-w-6xl px-5 py-20">
          <h2 id="titulo-estado" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] sm:text-5xl">
            Qué ya funciona
          </h2>
          <p className="mt-4 max-w-[40rem] text-lg text-tintaSuave">Probado con dinero real y en modo prueba, al {ESTADO_FECHA}.</p>
          <ul className="mt-10 max-w-4xl divide-y divide-borde border-y border-borde">
            {ESTADO.map((e) => (
              <li key={e.texto} className="flex items-start gap-4 py-5">
                {e.estado === "probado" ? (
                  <BadgeCheck aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-exito" />
                ) : (
                  <CircleDashed aria-hidden className="mt-0.5 h-7 w-7 shrink-0 text-aviso" />
                )}
                <p className="grow text-lg leading-relaxed">{e.texto}</p>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-sm font-bold ${
                    e.estado === "probado" ? "bg-exitoClaro text-dinero" : "bg-avisoClaro text-tinta"
                  }`}
                >
                  {e.estado === "probado" ? "Probado" : "Por probar"}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* Equipo y cierre */}
        <section aria-labelledby="titulo-cierre" className="efdi-oscuro bg-naranja text-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-20 lg:grid-cols-[1fr_minmax(0,24rem)] lg:gap-16">
            <div>
              <h2 id="titulo-cierre" className="font-display text-4xl font-extrabold leading-tight tracking-[-0.02em] text-balance sm:text-5xl">
                Cobra hoy como si fuera efectivo.
              </h2>
              <p className="mt-4 max-w-[36rem] text-lg leading-relaxed text-white/85">
                Sin terminal y sin comisión de EFDI. Explora la demo sin mover dinero, o abre la app real y cobra con CoDi.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <BotonDemo claro />
                <BotonReal claro />
              </div>
            </div>
            <div className="self-end border-t border-white/25 pt-6 lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
              <h3 className="font-display text-3xl font-extrabold">Hecho por Max</h3>
              <p className="mt-2 text-lg text-white/85">Estudiante de Comercio Internacional en la BUAP, Puebla.</p>
            </div>
          </div>
        </section>
      </main>

      <footer className="efdi-oscuro bg-tinta text-white/75">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-5 py-8 text-base">
          <span className="flex items-center gap-2 font-display text-xl font-extrabold text-white">
            <LogoEfdi tam={28} /> EFDI: Efectivo Digital
          </span>
          <span>Hackatón México 2026, categoría 1: Negocios que cobran y entregan.</span>
          <a href={REPO_URL} className="font-bold text-white underline underline-offset-4 sm:ml-auto">Código en GitHub</a>
        </div>
      </footer>
    </div>
  );
}
