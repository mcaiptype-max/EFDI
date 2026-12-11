// EFDI — Cámara del comprador: escanear el QR de la tienda.
// El QR de la tienda es una liga (…/t/<negocio>). Al leerlo se abre la
// tienda. Si el comprador apunta a un QR de cobro CoDi (el del mostrador o
// uno de monto exacto), se le explica que ese se paga con la app de su
// banco: EFDI no puede pagar un QR CoDi (Pey solo sirve para cobrar).
// Lectura: BarcodeDetector del navegador (Chrome en Android) y, si no
// existe, jsQR sobre un canvas. Sin permiso o sin cámara, se puede
// elegir la tienda de la lista.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { getMerchant, MERCHANTS } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarModo } from "@/lib/comprador";
import { enPruebaCliente } from "@/lib/prueba";
import { iconoNegocio } from "@/components/IconoNegocio";
import { Camera, CameraOff, ChevronRight, Landmark } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";

type Estado = "inicio" | "escaneando" | "sin-permiso" | "sin-camara" | "es-codi" | "desconocido" | "simulando";

type Lectura = { tipo: "tienda"; id: string } | { tipo: "codi"; idc?: string } | { tipo: "otro" };

/** ¿Qué dice el QR? Una tienda de EFDI, un cobro CoDi u otra cosa. */
function interpretar(texto: string): Lectura {
  const t = texto.trim();
  try {
    const url = new URL(t);
    const m = url.pathname.match(/^\/(?:t|negocio)\/([a-z0-9-]+)\/?$/i);
    if (m && getMerchant(m[1].toLowerCase())) return { tipo: "tienda", id: m[1].toLowerCase() };
    // Los QR de prueba de EFDI son una liga a /hola: cuentan como cobro de prueba.
    if (/^\/hola\/?$/.test(url.pathname)) return { tipo: "codi" };
  } catch {
    /* no es una liga */
  }
  // Heurística: los QR CoDi llevan un JSON con el campo "TYP". Los de
  // prueba viejos (antes de /hola) empezaban con DEMO-SUPERCODI.
  if (t.startsWith("DEMO-SUPERCODI")) return { tipo: "codi" };
  if (/"TYP"\s*:/.test(t)) {
    // El IDC del QR CoDi es el mismo id que Pey le dio al QR del
    // mostrador: con él se pregunta si es de un negocio de EFDI.
    try {
      const idc = JSON.parse(t)?.ic?.IDC;
      return { tipo: "codi", idc: typeof idc === "string" ? idc : undefined };
    } catch {
      return { tipo: "codi" };
    }
  }
  return { tipo: "otro" };
}

interface Detector {
  detect(fuente: CanvasImageSource): Promise<{ rawValue: string }[]>;
}

export default function Escanear() {
  const router = useRouter();
  const video = useRef<HTMLVideoElement | null>(null);
  const lienzo = useRef<HTMLCanvasElement | null>(null);
  const flujo = useRef<MediaStream | null>(null);
  const activo = useRef(false);
  const [estado, setEstado] = useState<Estado>("inicio");

  const detener = useCallback(() => {
    activo.current = false;
    flujo.current?.getTracks().forEach((t) => t.stop());
    flujo.current = null;
  }, []);

  const alLeer = useCallback(
    (texto: string) => {
      const l = interpretar(texto);
      if (l.tipo === "tienda") {
        detener();
        if (navigator.vibrate) navigator.vibrate(60);
        router.push(`/negocio/${l.id}`);
        return true;
      }
      if (l.tipo === "codi" && l.idc) {
        // ¿Es el QR del mostrador de un negocio de EFDI? Entonces se paga
        // aquí mismo con solicitud a tu banco. Si no, se paga con el banco.
        detener();
        const idc = l.idc;
        void fetch(`/api/qr-codi?idc=${encodeURIComponent(idc)}`)
          .then((r) => r.json())
          .then((d: { encontrado?: boolean }) => {
            if (d.encontrado) {
              if (navigator.vibrate) navigator.vibrate(60);
              router.push(`/negocio/qr-${idc}`);
            } else {
              setEstado("es-codi");
            }
          })
          .catch(() => setEstado("es-codi"));
        return true;
      }
      setEstado(l.tipo === "codi" ? "es-codi" : "desconocido");
      return false;
    },
    [detener, router]
  );

  const iniciar = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia) {
      setEstado("sin-camara");
      return;
    }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
      flujo.current = s;
      if (video.current) {
        video.current.srcObject = s;
        await video.current.play().catch(() => undefined);
      }
      setEstado("escaneando");
      activo.current = true;

      // Lector: el del navegador si existe; si no, jsQR (se carga solo aquí).
      const Nativo = (window as unknown as { BarcodeDetector?: new (o: { formats: string[] }) => Detector }).BarcodeDetector;
      const detector: Detector | null = Nativo ? new Nativo({ formats: ["qr_code"] }) : null;
      const jsQR = detector ? null : (await import("jsqr")).default;

      const leer = async () => {
        if (!activo.current || !video.current) return;
        const v = video.current;
        try {
          if (v.readyState >= 2) {
            let texto: string | null = null;
            if (detector) {
              const r = await detector.detect(v);
              texto = r[0]?.rawValue ?? null;
            } else if (jsQR && lienzo.current) {
              const c = lienzo.current;
              const ancho = 480;
              const alto = Math.round((v.videoHeight / Math.max(1, v.videoWidth)) * ancho) || 480;
              c.width = ancho;
              c.height = alto;
              const ctx = c.getContext("2d", { willReadFrequently: true });
              if (ctx) {
                ctx.drawImage(v, 0, 0, ancho, alto);
                const img = ctx.getImageData(0, 0, ancho, alto);
                texto = jsQR(img.data, ancho, alto)?.data ?? null;
              }
            }
            if (texto && alLeer(texto)) return;
          }
        } catch {
          /* un cuadro que no se pudo leer: se intenta el siguiente */
        }
        setTimeout(() => void leer(), 250);
      };
      void leer();
    } catch (e) {
      const nombre = e instanceof DOMException ? e.name : "";
      setEstado(nombre === "NotAllowedError" || nombre === "SecurityError" ? "sin-permiso" : "sin-camara");
    }
  }, [alLeer]);

  // Modo prueba (la demo de la página): no se pide la cámara. Se ve un
  // video de un celular escaneando el letrero de Frutas El Güero y luego
  // se abre la pantalla para pagarle, como pasaría con un QR de verdad.
  const [quietoPorPreferencia, setQuietoPorPreferencia] = useState(false);
  useEffect(() => {
    guardarModo("compro");
    if (enPruebaCliente()) {
      setQuietoPorPreferencia(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      setEstado("simulando");
      return;
    }
    void iniciar();
    return detener;
  }, [iniciar, detener]);

  function terminarSimulacion() {
    if (navigator.vibrate) navigator.vibrate(60);
    router.push("/negocio/frutas-el-guero");
  }

  function seguir() {
    setEstado("escaneando");
    if (!activo.current) void iniciar();
  }

  const mensaje: Record<Estado, string> = {
    inicio: "Abriendo la cámara…",
    escaneando: "Apunta al QR del negocio.",
    "sin-permiso": "",
    "sin-camara": "",
    "es-codi": "",
    desconocido: "",
    simulando: "Demo: así se ve al escanear el QR de una tienda.",
  };

  return (
    <div>
      <Header titulo="Escanear QR de la tienda" compacto />
      <div className="space-y-5 px-5 pt-4">
        {/* Visor de la cámara */}
        <div className="relative aspect-square w-full overflow-hidden rounded-3xl bg-tinta">
          {estado === "simulando" ? (
            <video
              src="/presentacion/escaneo-demo.mp4"
              poster="/presentacion/escaneo-demo.jpg"
              playsInline
              muted
              autoPlay={!quietoPorPreferencia}
              onEnded={terminarSimulacion}
              aria-label="Video de demostración: la cámara enfoca el letrero de Frutas El Güero y detecta su QR"
              className="h-full w-full object-cover"
            />
          ) : (
            <video ref={video} playsInline muted aria-hidden className="h-full w-full object-cover" />
          )}
          <canvas ref={lienzo} aria-hidden className="hidden" />
          {estado === "escaneando" && (
            <div aria-hidden className="pointer-events-none absolute inset-[14%] rounded-3xl border-4 border-white/90" />
          )}
          {(estado === "sin-permiso" || estado === "sin-camara") && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center text-white">
              <CameraOff aria-hidden size={48} strokeWidth={TRAZO} />
              <p className="text-lg font-bold">
                {estado === "sin-permiso" ? "EFDI no tiene permiso para usar la cámara." : "No encontramos una cámara en este celular."}
              </p>
              {estado === "sin-permiso" && (
                <p className="text-base">Actívalo en los permisos del navegador, o elige la tienda de la lista.</p>
              )}
            </div>
          )}
        </div>

        <p role="status" aria-live="polite" className="text-center text-lg font-bold text-tinta">
          {mensaje[estado]}
        </p>

        {estado === "simulando" && (
          <BigButton onClick={terminarSimulacion} variante="secundario">
            Ir a pagar a Frutas El Güero
          </BigButton>
        )}

        {estado === "es-codi" && (
          <section role="alert" className="rounded-3xl border-2 border-aviso bg-avisoClaro p-4">
            <p className="text-lg font-bold text-tinta">
              <ConIcono icono={Landmark} className="!justify-start">Ese es un QR de cobro</ConIcono>
            </p>
            <p className="mt-1 text-base text-tinta">
              Se paga con la app de tu banco: ábrela, busca &ldquo;CoDi&rdquo; o &ldquo;Pagar con QR&rdquo; y escanéalo desde ahí.
              Aquí se escanea el QR de EFDI del negocio, para pagarle con tu celular.
            </p>
            <div className="mt-3">
              <BigButton onClick={seguir} variante="secundario">Escanear otro</BigButton>
            </div>
          </section>
        )}
        {estado === "desconocido" && (
          <section role="alert" className="rounded-3xl border-2 border-aviso bg-avisoClaro p-4">
            <p className="text-lg font-bold text-tinta">Ese código no es de una tienda de EFDI.</p>
            <div className="mt-3">
              <BigButton onClick={seguir} variante="secundario">Escanear otro</BigButton>
            </div>
          </section>
        )}
        {(estado === "sin-permiso" || estado === "sin-camara") && (
          <BigButton onClick={() => void iniciar()} variante="secundario">
            <ConIcono icono={Camera}>Intentar otra vez</ConIcono>
          </BigButton>
        )}

        {/* Plan B siempre visible: elegir la tienda sin cámara. */}
        <section aria-labelledby="titulo-lista">
          <h2 id="titulo-lista" className="text-lg font-bold text-tinta">¿No funciona la cámara? Elige el negocio</h2>
          <ul className="mt-2 divide-y divide-borde overflow-hidden rounded-3xl border border-borde bg-white">
            {MERCHANTS.map((m) => {
              const Icono = iconoNegocio(m.id);
              return (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      detener();
                      router.push(`/negocio/${m.id}`);
                    }}
                    className="flex min-h-[64px] w-full items-center gap-3 px-4 py-2 text-left transition-colors duration-150 active:bg-tinta/5"
                  >
                    <Icono aria-hidden size={26} strokeWidth={TRAZO} className="shrink-0 text-naranjaOscuro" />
                    <span className="min-w-0 flex-1 text-lg font-bold text-tinta">{m.nombre}</span>
                    <ChevronRight aria-hidden size={22} strokeWidth={TRAZO} className="shrink-0 text-naranja" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <BottomNav />
    </div>
  );
}
