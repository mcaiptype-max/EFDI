// SuperCoDi — Mi QR fijo (v2, la forma PRINCIPAL de cobrar).
// El negocio genera UN solo QR CoDi con monto libre (amount 0) y lo
// pega en el mostrador. El cliente escanea con su banco, escribe el
// monto que acordaron (como si pagara en efectivo) y paga. El vendedor
// lo ve automático en esta pantalla, sin revisar su banco.
// - Sin catálogo: no hay precios que actualizar ni stock que se acabe.
// - El QR se genera UNA vez y se guarda en localStorage + Supabase
//   (tabla `qr_fijo`, vía POST /api/mi-qr).
// - Los pagos que llegan a ese QR se listan en vivo: se consulta
//   GET /api/mi-qr/pagos cada 3 s + Realtime de Supabase; en DEMO se
//   usan los pagos locales. Cada cobro es UN pago nuevo con su monto,
//   hora y folio: por eso dos clientes que pagan lo mismo a la vez se
//   distinguen por la hora y por la confirmación que enseña el cliente.
// - QR permanente: se pide a Pey expiration 0 (sin vencimiento),
//   según docs.pey.mx/openapi.json. Falta probarlo con una key real.
// - MODO CAJA (impeccable critique P0, 02/12/2026): con el QR ya
//   generado, lo primero en pantalla es el ÚLTIMO PAGO en grande. Al
//   llegar uno nuevo: destello verde, vibración, sonido corto (si se
//   activó) y aviso para lector de pantalla. La pantalla se mantiene
//   encendida. El QR para imprimir pasa a una sección plegable.
"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import QrCard from "@/components/QrCard";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { guardarPago, listarPagos, nuevoFolio } from "@/lib/store";
import { supabase } from "@/lib/supabase";
import { esHoyMx, fechaCortaMx, folioCorto, haceCuanto, horaMx, mxnCorto } from "@/lib/data";
import {
  desbloquearAudio,
  guardarPreferenciaSonido,
  mantenerPantallaEncendida,
  sonarPago,
  sonidoGuardado,
  soltarPantalla,
  vibrarPago,
} from "@/lib/aviso-pago";
import {
  leerQrFijo,
  guardarQrFijo,
  borrarQrFijo,
  nuevoFolioQrFijo,
  registrarQrFijoEnServidor,
  type QrFijo,
} from "@/lib/qr-fijo";
import { nuevaClaveIdempotencia } from "@/lib/sync";
import { LETRERO, letreroPng } from "@/lib/letrero";
import { COLOR, FUENTE_TITULO } from "@/lib/colores";
import type { Payment } from "@/lib/types";
import { BellOff, BellRing, CircleCheck, Download, FlaskConical, Printer, QrCode, Smartphone, TriangleAlert, WifiOff } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";

// Mismo valor que QR_FIJO_EXPIRACION_SEGUNDOS en lib/pey.ts (no se
// importa lib/pey.ts aquí porque usa node:crypto, solo servidor).
const EXPIRACION_QR_FIJO_SEGUNDOS = 0; // 0 = permanente, sin vencimiento
const CONCEPTO_QR_FIJO = "Pago en mostrador";

/** Pagos simulados en DEMO que viven solo en este celular. */
function pagosLocales(peyId?: string): Payment[] {
  if (!peyId) return [];
  return listarPagos().filter((p) => p.peyId === peyId && p.status === "pagado");
}

export default function MiQrPage() {
  const [qr, setQr] = useState<QrFijo | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [pagos, setPagos] = useState<Payment[]>([]);
  const [enVivo, setEnVivo] = useState(false);
  const [montoSimulado, setMontoSimulado] = useState("75");
  const consultaEnCurso = useRef(false);

  // --- Modo caja ---
  const [sinConexion, setSinConexion] = useState(false);
  // Hasta que llegue la primera consulta no se sabe si hay pagos: antes
  // se mostraba "Esperando el primer pago" aunque ya hubiera pagos.
  const [cargandoPagos, setCargandoPagos] = useState(true);
  const [ahora, setAhora] = useState(() => Date.now()); // para "hace 12 s"
  const [destacadoId, setDestacadoId] = useState<string | null>(null); // pago que acaba de llegar
  const [nuevoHasta, setNuevoHasta] = useState(0); // la etiqueta NUEVO dura 10 s
  // Franja "✓ Llegaron $75" arriba: se queda hasta que la toquen, para que
  // un pago no se pierda aunque el vendedor no estuviera viendo.
  const [aviso1, setAviso1] = useState<Payment | null>(null);
  const [aviso, setAviso] = useState(""); // texto para lector de pantalla
  const [sonidoOn, setSonidoOn] = useState(false);
  // Al reabrir la app, los navegadores bloquean sonido y vibración hasta
  // el primer toque: se avisa con una franja en vez de quedar mudo.
  const [audioPendiente, setAudioPendiente] = useState(false);
  const [avisoSaliendo, setAvisoSaliendo] = useState(false); // salida de la franja (150 ms)
  const [pantallaOn, setPantallaOn] = useState(false);
  const [qrAbierto, setQrAbierto] = useState(false); // sección "Mi QR" desplegada
  // QR en pantalla completa: para enseñarlo desde el celular (también se
  // abre solo después de imprimir o descargar el letrero).
  const [mostrarQr, setMostrarQr] = useState(false);
  const refCerrarQr = useRef<HTMLButtonElement | null>(null);
  const conocidos = useRef<Set<string> | null>(null); // ids ya vistos (null = primera carga)
  const tituloOriginal = useRef<string>("");
  const timerTitulo = useRef<ReturnType<typeof setTimeout> | null>(null);

  // --- Letrero imprimible y borrado seguro (impeccable harden) ---
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [confirmarBorrar, setConfirmarBorrar] = useState(false);
  const [negocio, setNegocio] = useState(""); // nombre para el letrero

  // --- Foco de teclado (accessibility-review, WCAG 2.4.3) ---
  const refUltimo = useRef<HTMLElement | null>(null); // tarjeta del último pago
  const refPasos = useRef<HTMLElement | null>(null); // "Primeros pasos"
  const refBorrar = useRef<HTMLButtonElement | null>(null); // "Borrar mi QR…"
  const refNoBorrar = useRef<HTMLButtonElement | null>(null); // "No, conservar"
  const borrarAbiertoAntes = useRef(false);

  useEffect(() => {
    const guardado = leerQrFijo();
    setQr(guardado);
    setNegocio(guardado?.negocio ?? "");
  }, []);

  // Diálogo de borrar: el foco entra a "No, conservar" al abrir y vuelve a
  // "Borrar mi QR…" al cerrar (antes caía en <body> y se perdía).
  useEffect(() => {
    if (confirmarBorrar) refNoBorrar.current?.focus();
    else if (borrarAbiertoAntes.current) refBorrar.current?.focus();
    borrarAbiertoAntes.current = confirmarBorrar;
  }, [confirmarBorrar]);

  // Solo actualiza la lista si cambió algo (antes cada consulta de 3 s
  // redibujaba toda la pantalla aunque no llegara nada).
  const ponerPagos = useCallback((nuevos: Payment[]) => {
    setPagos((previos) =>
      previos.length === nuevos.length && previos.every((p, i) => p.id === nuevos[i].id && p.amount === nuevos[i].amount)
        ? previos
        : nuevos
    );
  }, []);

  const refrescarPagos = useCallback(async (qrActual: QrFijo | null) => {
    if (!qrActual?.peyId || consultaEnCurso.current) return;
    consultaEnCurso.current = true;
    try {
      const res = await fetch(`/api/mi-qr/pagos?peyId=${encodeURIComponent(qrActual.peyId)}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json().catch(() => ({}));
      setSinConexion(false);
      if (data.supabase && Array.isArray(data.pagos)) {
        // Con Supabase: pagos del servidor + pagos simulados en DEMO de
        // este celular (el simulador solo guarda en local), sin repetir.
        const remotos = data.pagos as Payment[];
        const ids = new Set(remotos.map((p) => p.id));
        const demo = qrActual.modo === "demo" ? pagosLocales(qrActual.peyId).filter((p) => !ids.has(p.id)) : [];
        const todos = [...remotos, ...demo].sort(
          (a, b) => new Date(b.paidAt ?? b.createdAt).getTime() - new Date(a.paidAt ?? a.createdAt).getTime()
        );
        ponerPagos(todos);
        setEnVivo(true);
        return;
      }
      // Fallback DEMO: pagos locales de este celular con ese peyId.
      setEnVivo(false);
      ponerPagos(pagosLocales(qrActual.peyId));
    } catch {
      // Sin red o servidor caído: se AVISA en pantalla (antes caía a
      // local en silencio y el vendedor podía creer que no le pagaron).
      setSinConexion(true);
      setPagos((previos) => (previos.length ? previos : pagosLocales(qrActual.peyId)));
    } finally {
      consultaEnCurso.current = false;
      setCargandoPagos(false);
    }
  }, [ponerPagos]);

  useEffect(() => {
    if (!qr) return;
    void refrescarPagos(qr);
    const t = setInterval(() => void refrescarPagos(qr), 3000);
    // Realtime: si hay Supabase, cualquier pago nuevo refresca al instante.
    let canal: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;
    if (supabase) {
      canal = supabase
        .channel("pagos-qr-fijo")
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "payments" }, () => void refrescarPagos(qr))
        .subscribe();
    }
    return () => {
      clearInterval(t);
      if (canal && supabase) void supabase.removeChannel(canal);
    };
  }, [qr, refrescarPagos]);

  // Imagen del QR para el letrero (imprimir y descargar).
  useEffect(() => {
    if (!qr) {
      setQrDataUrl("");
      return;
    }
    if (qr.qrImage) {
      setQrDataUrl(`data:image/png;base64,${qr.qrImage}`);
      return;
    }
    let vivo = true;
    QRCode.toDataURL(qr.qrString, { width: 900, margin: 2, errorCorrectionLevel: "M" })
      .then((url) => vivo && setQrDataUrl(url))
      .catch(() => vivo && setQrDataUrl(""));
    return () => {
      vivo = false;
    };
  }, [qr]);

  // Reloj para "hace 12 s" (solo con QR; cada segundo es barato).
  useEffect(() => {
    if (!qr) return;
    // Cada 5 s basta para "hace X s" y redibuja 5 veces menos la pantalla.
    const t = setInterval(() => setAhora(Date.now()), 5000);
    return () => clearInterval(t);
  }, [qr]);

  // Pantalla siempre encendida mientras el modo caja está abierto.
  useEffect(() => {
    if (!qr) return;
    let vivo = true;
    const pedir = () => void mantenerPantallaEncendida().then((ok) => vivo && setPantallaOn(ok));
    pedir();
    const alVolver = () => {
      if (document.visibilityState === "visible") pedir();
    };
    document.addEventListener("visibilitychange", alVolver);
    return () => {
      vivo = false;
      document.removeEventListener("visibilitychange", alVolver);
      void soltarPantalla();
    };
  }, [qr]);

  // Sonido: si la persona lo dejó activado, se desbloquea solo con su
  // primer toque en la pantalla (regla de los navegadores).
  useEffect(() => {
    if (!sonidoGuardado()) return;
    setAudioPendiente(true);
    const alTocar = () => {
      setAudioPendiente(false);
      void desbloquearAudio().then((ok) => setSonidoOn(ok));
    };
    window.addEventListener("pointerdown", alTocar, { once: true });
    return () => window.removeEventListener("pointerdown", alTocar);
  }, []);

  // Cada QR nuevo empieza sin pagos "conocidos".
  useEffect(() => {
    conocidos.current = null;
  }, [qr?.peyId]);

  // ¡Llegó un pago! Se compara con los ids ya vistos. En la primera
  // carga solo se memorizan (no se celebra lo que ya estaba).
  useEffect(() => {
    if (!qr) return;
    const ids = pagos.map((p) => p.id);
    if (conocidos.current === null) {
      conocidos.current = new Set(ids);
      return;
    }
    const nuevos = pagos.filter((p) => !conocidos.current!.has(p.id));
    ids.forEach((id) => conocidos.current!.add(id));
    if (nuevos.length === 0) return;
    const pago = nuevos[0]; // la lista viene del más reciente al más viejo
    setDestacadoId(pago.id);
    setNuevoHasta(Date.now() + 10_000);
    setAvisoSaliendo(false);
    setAviso1(pago);
    // Lector de pantalla (WCAG 4.1.3): se anuncian TODOS los pagos nuevos,
    // con su número del día y la hora con segundos. Antes, un 2.º pago de
    // $75 en el mismo minuto daba el mismo texto y no se anunciaba.
    const delDia = pagos
      .filter((p) => esHoyMx(p.paidAt ?? p.createdAt))
      .sort((a, b) => new Date(a.paidAt ?? a.createdAt).getTime() - new Date(b.paidAt ?? b.createdAt).getTime())
      .map((p) => p.id);
    const frase = (p: Payment) => {
      const n = delDia.indexOf(p.id) + 1;
      const base = `${n > 0 ? `Pago ${n} de hoy: ` : ""}recibiste ${mxnCorto(p.amount)} a las ${horaMx(p.paidAt ?? p.createdAt, true)}`;
      return p.modo !== "real" ? `Prueba, no es dinero real. ${base}` : base;
    };
    const texto =
      nuevos.length === 1
        ? frase(pago)
        : `Llegaron ${nuevos.length} pagos. ${[...nuevos].reverse().map(frase).join(". ")}`;
    setAviso(""); // vaciar primero para que el lector lo lea aunque se repita
    setTimeout(() => setAviso(texto), 120);
    vibrarPago();
    if (sonidoOn) sonarPago();
    // La pestaña también avisa, por si el vendedor está en otra app.
    if (!tituloOriginal.current) tituloOriginal.current = document.title;
    document.title =
      pago.modo !== "real"
        ? `Prueba: ${mxnCorto(pago.amount)} (no es dinero real)`
        : nuevos.length > 1
          ? `💰 ${nuevos.length} pagos recibidos`
          : `💰 Recibiste ${mxnCorto(pago.amount)}`;
    // El regreso al título va en un ref: la consulta de cada 3 s vuelve
    // a correr este efecto y, con un cleanup, el título nunca regresaba.
    if (timerTitulo.current) clearTimeout(timerTitulo.current);
    timerTitulo.current = setTimeout(() => {
      document.title = tituloOriginal.current;
    }, 8000);
  }, [pagos, qr, sonidoOn]);

  // Al salir de la pantalla, el título vuelve a la normalidad.
  useEffect(
    () => () => {
      if (timerTitulo.current) clearTimeout(timerTitulo.current);
      if (tituloOriginal.current) document.title = tituloOriginal.current;
    },
    []
  );

  async function alternarSonido() {
    if (sonidoOn) {
      setSonidoOn(false);
      guardarPreferenciaSonido(false);
      return;
    }
    const ok = await desbloquearAudio();
    setSonidoOn(ok);
    guardarPreferenciaSonido(ok);
    if (ok) sonarPago(); // muestra cómo va a sonar
    else setError("Tu navegador no deja reproducir sonido. La vibración y el aviso en pantalla siguen funcionando.");
  }

  async function generarQr() {
    // El sonido se activa con este mismo toque (los navegadores solo dejan
    // sonar después de un toque). Así suena desde el primer pago; se puede
    // silenciar con el botón.
    if (sonidoGuardado()) {
      void desbloquearAudio().then((ok) => {
        setSonidoOn(ok);
        if (ok) guardarPreferenciaSonido(true);
      });
    }
    setCargando(true);
    setError("");
    try {
      const folio = nuevoFolioQrFijo();
      const res = await fetch("/api/crear-cobro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-idempotency-key": nuevaClaveIdempotencia(),
        },
        body: JSON.stringify({
          amount: 0, // Monto libre: el cliente escribe el monto en su banco.
          concept: CONCEPTO_QR_FIJO,
          // Sin numRef: Pey solo acepta 1-7 dígitos y el folio QR-FIJO-...
          // es interno. El webhook empareja por codiQrId.
          expiration: EXPIRACION_QR_FIJO_SEGUNDOS, // 0 = permanente
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "No se pudo crear tu QR del mostrador.");
      const nuevo: QrFijo = {
        id: folio,
        peyId: data.id,
        qrString: data.qrString,
        qrImage: data.qrImage ?? null,
        concept: CONCEPTO_QR_FIJO,
        modo: data.modo,
        createdAt: new Date().toISOString(),
        negocio: negocio.trim() || undefined,
      };
      guardarQrFijo(nuevo);
      // Registrar en Supabase para que el webhook reconozca este QR.
      // Si no hay Supabase, sigue funcionando en local (DEMO).
      await registrarQrFijoEnServidor(nuevo);
      setQr(nuevo);
      setPagos([]);
      setCargandoPagos(false);
      // Recién generado: el foco va a "Primeros pasos" (imprimir).
      setTimeout(() => refPasos.current?.focus(), 50);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo generar tu QR del mostrador.");
    } finally {
      setCargando(false);
    }
  }

  /** Descarga el LETRERO completo (no solo el QR), listo para imprimir. */
  async function descargarQr() {
    if (!qr || !qrDataUrl) return;
    try {
      const url = await letreroPng(qrDataUrl, qr.modo === "demo", qr.negocio);
      const a = document.createElement("a");
      a.href = url;
      a.download = qr.modo === "demo" ? "letrero-qr-efdi-DEMO.png" : "letrero-qr-efdi.png";
      a.click();
      setMostrarQr(true);
    } catch {
      setError("No se pudo descargar el letrero. Intenta con Imprimir.");
    }
  }

  function imprimirLetrero() {
    if (!qrDataUrl) {
      setError("El QR todavía se está preparando. Intenta de nuevo en un segundo.");
      return;
    }
    window.print(); // el navegador espera aquí hasta que se cierra el diálogo
    setMostrarQr(true);
  }

  function simularPago() {
    if (!qr || qr.modo !== "demo") return;
    const amount = Number(montoSimulado);
    if (!amount || amount <= 0) {
      setError("Escribe un monto válido para simular, por ejemplo 75.");
      return;
    }
    setError("");
    const pago: Payment = {
      id: nuevoFolio(),
      peyId: qr.peyId,
      merchantNombre: "Mi negocio",
      concept: CONCEPTO_QR_FIJO,
      amount,
      status: "pagado",
      qrString: qr.qrString,
      qrImage: qr.qrImage ?? undefined,
      modo: "demo",
      createdAt: new Date().toISOString(),
      paidAt: new Date().toISOString(),
    };
    guardarPago(pago);
    void refrescarPagos(qr);
  }

  function eliminarQr() {
    borrarAbiertoAntes.current = false; // el botón "Borrar" ya no existirá
    setConfirmarBorrar(false);
    borrarQrFijo();
    setQr(null);
    setPagos([]);
    setError("");
    setTimeout(() => document.getElementById("titulo-pagina")?.focus(), 50);
  }

  function guardarNegocio() {
    if (!qr) return;
    const actualizado = { ...qr, negocio: negocio.trim() || undefined };
    guardarQrFijo(actualizado);
    setQr(actualizado);
  }

  function cerrarAviso() {
    // Sale hacia arriba en 150 ms y luego se desmonta. Como la franja va
    // encima (fixed), el contenido de abajo no se mueve bajo el dedo.
    setAvisoSaliendo(true);
    setTimeout(() => {
      setAviso1(null);
      setAvisoSaliendo(false);
      // El botón desaparece: el foco pasa a la tarjeta del último pago.
      refUltimo.current?.focus();
    }, 150);
  }

  // "Hoy" en hora de México (antes era UTC y se reiniciaba a las 6 p.m.).
  const totalHoy = pagos
    .filter((p) => esHoyMx(p.paidAt ?? p.createdAt))
    .reduce((s, p) => s + p.amount, 0);

  // --- Sin QR todavía: generar uno ---
  if (!qr) {
    return (
      <div>
        <Header titulo="Mi QR del mostrador" subtitulo="Imprímelo, pégalo en tu mostrador y cobra todo el día." />
        <div className="space-y-4 px-5 pt-5">
          {/* El botón va primero: antes quedaba debajo de la barra inferior. */}
          {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}
          <div>
            <label htmlFor="nombre-negocio" className="block text-lg font-bold text-tinta">
              Nombre de tu negocio <span className="font-bold text-tintaSuave">(sale en tu letrero)</span>
            </label>
            <input
              id="nombre-negocio"
              type="text"
              maxLength={40}
              autoComplete="organization"
              value={negocio}
              onChange={(e) => setNegocio(e.target.value)}
              placeholder="Ej: Frutas El Güero"
              className="mt-2 w-full rounded-2xl border-2 border-bordeFuerte bg-white px-4 py-3 text-xl font-bold text-tinta outline-none focus:border-naranja"
            />
          </div>
          <BigButton onClick={generarQr} disabled={cargando}>
            {cargando ? "Creando tu QR…" : "Crear mi QR"}
          </BigButton>
          <p className="text-center text-sm text-tintaSuave">
            Sin terminal. El dinero llega directo a tu cuenta de banco.
          </p>
          <div className="rounded-3xl border border-borde bg-white p-5 text-lg leading-relaxed">
            <QrCode aria-hidden size={32} strokeWidth={TRAZO} className="text-naranjaOscuro" />
            <p className="mt-2 font-bold text-tinta">¿Cómo funciona?</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-tinta">
              <li>Creas tu QR del mostrador.</li>
              <li>Lo imprimes y lo pegas en tu mostrador.</li>
              <li>El cliente lo escanea con su banco y <b>escribe el monto que acordaron</b>, como si pagara en efectivo.</li>
              <li>Tú lo ves aquí al instante, sin revisar tu banco.</li>
            </ol>
            <p className="mt-3 text-tintaSuave">
              No tienes que capturar productos ni precios: el precio lo acuerdas en persona, como siempre.
            </p>
          </div>
          <div className="mt-2">
            <p className="mb-2 text-center text-base text-tintaSuave">¿Ya sabes el total? Crea un QR solo para esa venta.</p>
            <BigButton href="/cobrar" variante="secundario">Cobrar monto exacto</BigButton>
          </div>
        </div>
        <BottomNav />
      </div>
    );
  }


  // Monto del último pago: grande pero FLUIDO. clamp() lo limita por el
  // ancho de la pantalla, así "$20,000" o "$1,234.50" caben en 320 px y
  // con letra al 200 % (WCAG 1.4.4 / 1.4.10).
  const estiloMonto = (n: number) => {
    const largo = mxnCorto(n).length;
    const [vw, max] = largo <= 5 ? [20, 4.5] : largo <= 7 ? [15, 3.75] : [12, 3];
    return { fontSize: `clamp(2rem, ${vw}vw, ${max}rem)` };
  };

  // --- MODO CAJA: con QR, lo primero es el último pago ---
  const ultimo = pagos[0];
  const pagosHoy = pagos.filter((p) => esHoyMx(p.paidAt ?? p.createdAt));
  const recienLlegado = !!ultimo && ultimo.id === destacadoId;
  // Dos pagos de $75 en el mismo minuto deben poder distinguirse: cada
  // pago de hoy lleva su número (1, 2, 3…) y la hora con segundos.
  const numeroHoy = new Map(
    [...pagosHoy]
      .sort((a, b) => new Date(a.paidAt ?? a.createdAt).getTime() - new Date(b.paidAt ?? b.createdAt).getTime())
      .map((p, i) => [p.id, i + 1] as const)
  );
  const esNuevo = (id: string) => id === destacadoId && ahora < nuevoHasta;
  const sinPagos = !cargandoPagos && pagos.length === 0;

  const estadoConexion = sinConexion
    ? { punto: "bg-amber-300", texto: "Sin internet" }
    : enVivo
      ? { punto: "bg-lime-300 efdi-latido", texto: "Conectado" }
      : { punto: "bg-white", texto: "Modo prueba" };

  // Interruptor de sonido pequeño (antes era un botón de 56 px que ocupaba
  // el mejor lugar). Nombre fijo + aria-pressed (WCAG 4.1.2).
  const botonSonido = (sobreVerde: boolean) => (
    <button
      type="button"
      onClick={() => void alternarSonido()}
      aria-pressed={sonidoOn}
      aria-label="Sonido de pago"
      title={sonidoOn ? "Sonido activado: toca para silenciar" : "Sonido apagado: toca para activar"}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 transition-transform duration-150 ease-out active:scale-[0.94] ${
        sobreVerde ? "border-white/80 text-white" : "border-bordeFuerte text-tinta"
      } ${sonidoOn ? (sobreVerde ? "bg-white/15" : "bg-dineroClaro") : ""}`}
    >
      {sonidoOn ? <BellRing aria-hidden size={22} strokeWidth={TRAZO} /> : <BellOff aria-hidden size={22} strokeWidth={TRAZO} />}
    </button>
  );

  // Mi QR del mostrador: SIEMPRE al final y en el mismo lugar (antes
  // saltaba de arriba a abajo con el primer pago).
  const seccionQr = (
    <details
      className="efdi-plegable rounded-3xl border border-tinta/15 bg-white"
      open={qrAbierto}
      onToggle={(e) => setQrAbierto((e.currentTarget as HTMLDetailsElement).open)}
    >
      <summary className="flex min-h-[64px] cursor-pointer items-center justify-between gap-3 rounded-3xl px-4 text-lg font-bold text-tinta transition-colors duration-150 active:bg-tinta/5">
        <ConIcono icono={QrCode} className="!justify-start">Ver e imprimir mi QR</ConIcono>
        <span aria-hidden className="text-2xl">{qrAbierto ? "−" : "+"}</span>
      </summary>
      <div className="space-y-4 px-4 pb-4">
        <div className="space-y-3">
          <BigButton onClick={imprimirLetrero}><ConIcono icono={Printer}>Imprimir letrero</ConIcono></BigButton>
          <BigButton onClick={() => void descargarQr()} variante="secundario"><ConIcono icono={Download}>Descargar letrero</ConIcono></BigButton>
          <BigButton onClick={() => setMostrarQr(true)} variante="secundario"><ConIcono icono={Smartphone}>Mostrar en pantalla</ConIcono></BigButton>
        </div>
        <div>
          <label htmlFor="negocio-letrero" className="block text-base font-bold text-tinta">Nombre en el letrero</label>
          <div className="mt-2 flex flex-wrap gap-2">
            <input
              id="negocio-letrero"
              type="text"
              maxLength={40}
              value={negocio}
              onChange={(e) => setNegocio(e.target.value)}
              placeholder="Ej: Frutas El Güero"
              className="min-w-0 flex-1 rounded-2xl border-2 border-bordeFuerte bg-white px-3 py-3 text-lg font-bold text-tinta outline-none focus:border-naranja"
            />
            <button
              type="button"
              onClick={guardarNegocio}
              disabled={(qr.negocio ?? "") === negocio.trim()}
              className="min-h-[52px] rounded-2xl bg-tinta px-4 text-base font-bold text-white transition-transform duration-150 ease-out active:scale-[0.97] disabled:opacity-40"
            >
              Guardar nombre
            </button>
          </div>
          <p className="mt-1 text-sm text-tintaSuave">Si lo cambias, vuelve a imprimir tu letrero.</p>
        </div>
        <QrCard
          qrString={qr.qrString}
          qrImage={qr.qrImage}
          amount={0}
          concept={qr.concept}
          modo={qr.modo}
          montoLibre
          plano
        />
        <div className="border-t border-tinta/10 pt-4">
          {!confirmarBorrar ? (
            <button
              ref={refBorrar}
              type="button"
              onClick={() => setConfirmarBorrar(true)}
              className="min-h-[48px] w-full rounded-2xl px-4 text-base font-bold text-peligro underline underline-offset-4 transition-colors duration-150 active:bg-peligro/5"
            >
              Borrar mi QR…
            </button>
          ) : (
            <div
              role="alertdialog"
              aria-labelledby="titulo-borrar"
              aria-describedby="texto-borrar"
              onKeyDown={(e) => {
                if (e.key === "Escape") setConfirmarBorrar(false); // Escape cancela
              }}
              className="scroll-mb-28 rounded-2xl border-2 border-peligro bg-peligroClaro p-4"
            >
              <p id="titulo-borrar" className="text-lg font-bold text-tinta">¿Borrar tu QR del mostrador?</p>
              <p id="texto-borrar" className="mt-1 text-base text-tinta">
                Si alguien paga con el letrero que ya pegaste, <b>el dinero sí llega a tu banco, pero aquí ya no
                lo verás</b>. Quita ese letrero de tu mostrador y luego crea e imprime uno nuevo.
              </p>
              <div className="mt-4 space-y-3">
                <button
                  ref={refNoBorrar}
                  type="button"
                  onClick={() => setConfirmarBorrar(false)}
                  className="block w-full rounded-3xl bg-naranja px-6 py-5 text-center text-xl font-bold text-white transition-transform duration-150 ease-out active:scale-[0.98]"
                >
                  No, conservar mi QR
                </button>
                <button
                  type="button"
                  onClick={eliminarQr}
                  className="min-h-[48px] w-full rounded-2xl border-2 border-peligro bg-white px-4 text-base font-bold text-peligro transition-transform duration-150 ease-out active:scale-[0.98]"
                >
                  Sí, borrar mi QR
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </details>
  );

  return (
    <div>
      {/* Franja de pago: va ENCIMA (fixed), así no empuja el contenido al
          aparecer ni al cerrarse. Pago real = verde "Recibiste $75".
          Pago de prueba = amarilla y lo dice: nunca parece dinero real. */}
      {aviso1 && (
        <div className="fixed inset-x-0 top-0 z-50 mx-auto max-w-md no-imprimir">
          <button
            type="button"
            onClick={cerrarAviso}
            className={`${avisoSaliendo ? "efdi-aviso-sube" : "efdi-aviso-baja"} efdi-foco-oscuro flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-5 py-3 text-left text-tinta shadow-lg transition-transform duration-150 ease-out active:scale-[0.99] ${
              aviso1.modo === "real" ? "bg-dineroVivo" : "bg-prueba"
            }`}
          >
            <span key={aviso1.id} className="efdi-aparece flex min-w-0 grow basis-60 items-center gap-3">
              {aviso1.modo === "real" ? (
                <CircleCheck aria-hidden size={32} strokeWidth={2.5} className="shrink-0" />
              ) : (
                <FlaskConical aria-hidden size={32} strokeWidth={2.5} className="shrink-0" />
              )}
              <span className="min-w-0">
                <span className="block break-words font-display text-2xl font-extrabold leading-tight tabular-nums">
                  {aviso1.modo === "real" ? `Recibiste ${mxnCorto(aviso1.amount)}` : `Prueba: ${mxnCorto(aviso1.amount)}`}
                </span>
                {aviso1.modo !== "real" && <span className="block text-base font-bold">No es dinero real</span>}
                <span className="block break-words text-base font-bold">
                  {numeroHoy.has(aviso1.id) ? `Pago ${numeroHoy.get(aviso1.id)} de hoy, ` : ""}
                  {horaMx(aviso1.paidAt ?? aviso1.createdAt, true)}
                </span>
              </span>
            </span>
            {/* Sin aria-label: el nombre es el texto visible (WCAG 2.5.3). */}
            <span className="ml-auto shrink-0 text-base font-bold underline underline-offset-4">Cerrar aviso</span>
          </button>
        </div>
      )}

      {/* Sonido y vibración bloqueados hasta el primer toque (regla de los
          navegadores): se avisa para que el primer pago no llegue mudo. */}
      {audioPendiente && !aviso1 && (
        <div className="fixed inset-x-0 top-0 z-40 mx-auto max-w-md no-imprimir">
          <button
            type="button"
            onClick={() => setAudioPendiente(false)}
            className="efdi-aviso-baja efdi-foco-oscuro flex w-full items-center gap-3 bg-prueba px-5 py-3 text-left text-base font-bold text-tinta shadow-lg"
          >
            <BellRing aria-hidden size={24} strokeWidth={TRAZO} className="shrink-0" />
            Toca para activar sonido y vibración
          </button>
        </div>
      )}

      {/* Al imprimir, todo esto desaparece y solo queda el letrero. */}
      <div className="no-imprimir">
      <Header titulo="Mi QR del mostrador" compacto />
      <div className="space-y-4 px-5 pt-4">
        {/* Aviso para lector de pantalla: anuncia CADA pago nuevo. */}
        <p className="sr-only" role="status" aria-live="polite">{aviso}</p>

        {sinConexion && (
          <p role="alert" className="rounded-2xl border-2 border-aviso bg-avisoClaro p-3 text-lg font-bold text-tinta">
            <ConIcono icono={WifiOff} className="!justify-start">Sin internet. Si te pagan, el dinero sí llega a tu banco; aquí lo verás cuando vuelva la señal.</ConIcono>
          </p>
        )}

        {/* Primeros pasos: solo mientras no hay pagos. */}
        {sinPagos && (
          <section
            ref={refPasos}
            tabIndex={-1}
            aria-labelledby="titulo-pasos"
            className="rounded-3xl border-2 border-naranja bg-white p-4"
          >
            <h2 id="titulo-pasos" className="text-xl font-extrabold text-tinta">Primeros pasos</h2>
            <ol className="mt-3 space-y-4">
              <li>
                <p className="text-lg font-bold text-tinta">1. Imprime tu letrero y pégalo en tu mostrador</p>
                <div className="mt-3 space-y-3">
                  <BigButton onClick={imprimirLetrero}><ConIcono icono={Printer}>Imprimir letrero</ConIcono></BigButton>
                  <BigButton onClick={() => void descargarQr()} variante="secundario"><ConIcono icono={Download}>Descargar letrero</ConIcono></BigButton>
                  <BigButton onClick={() => setMostrarQr(true)} variante="secundario"><ConIcono icono={Smartphone}>Mostrar en pantalla</ConIcono></BigButton>
                </div>
                <p className="mt-2 text-sm text-tintaSuave">¿Aún no lo imprimes? Enséñalo desde tu celular.</p>
              </li>
              <li>
                <p className="text-lg font-bold text-tinta">2. Deja esta pantalla abierta junto a la caja</p>
                <p className="text-base text-tinta">
                  Aquí aparece cada pago en grande{sonidoOn ? ", suena" : ""} y vibra. La pantalla no se apaga.
                </p>
              </li>
              <li>
                <p className="text-lg font-bold text-tinta">3. Haz una prueba con tu propio banco</p>
                <p className="text-base text-tinta">Escanea tu letrero y págate $1. Debe aparecer aquí en unos segundos.</p>
              </li>
            </ol>
          </section>
        )}

        {/* 1. ÚLTIMO PAGO: lo más grande de la pantalla. */}
        {cargandoPagos && !ultimo ? (
          <section aria-label="Cargando pagos" aria-busy="true" className="rounded-3xl bg-white p-5">
            <p className="text-lg font-bold text-tinta">Revisando tus pagos…</p>
            <div aria-hidden className="mt-3 h-14 w-48 rounded-2xl bg-melonClaro efdi-latido" />
          </section>
        ) : ultimo ? (
          <section
            key={ultimo.id}
            ref={refUltimo}
            tabIndex={-1}
            aria-labelledby="titulo-ultimo"
            className={`relative rounded-3xl bg-dinero p-5 text-white shadow-dinero ${recienLlegado ? "efdi-destello" : ""}`}
          >
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
              <h2 id="titulo-ultimo" className="flex flex-wrap items-center gap-2 text-lg font-bold">
                {numeroHoy.has(ultimo.id) ? `Pago ${numeroHoy.get(ultimo.id)} de hoy` : "Último pago"}
                {ultimo.modo !== "real" && (
                  <span className="rounded-full bg-prueba px-2.5 py-0.5 text-sm font-extrabold text-tinta">Prueba: no es dinero real</span>
                )}
              </h2>
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex items-center gap-2 text-base font-bold">
                  <span aria-hidden className={`inline-block h-3 w-3 rounded-full ${estadoConexion.punto}`} />
                  {estadoConexion.texto}
                </p>
                {botonSonido(true)}
              </div>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <p
                style={estiloMonto(ultimo.amount)}
                className={`break-all font-display font-extrabold leading-none tracking-tight tabular-nums ${recienLlegado ? "efdi-monto-entra" : ""}`}
              >
                {mxnCorto(ultimo.amount)}
              </p>
              {esNuevo(ultimo.id) && (
                <span className="rounded-full bg-white px-3 py-1 text-base font-extrabold text-dinero">Nuevo</span>
              )}
            </div>
            <p className="mt-3 text-xl font-bold tabular-nums">
              {horaMx(ultimo.paidAt ?? ultimo.createdAt, true)}
              <span className="font-bold">
                {" · "}
                {esHoyMx(ultimo.paidAt ?? ultimo.createdAt)
                  ? haceCuanto(ultimo.paidAt ?? ultimo.createdAt, ahora)
                  : fechaCortaMx(ultimo.paidAt ?? ultimo.createdAt)}
              </span>
            </p>
          </section>
        ) : (
          <section aria-labelledby="titulo-esperando" className="rounded-3xl border-2 border-dashed border-tinta/30 bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="titulo-esperando" className="text-lg font-bold text-tinta">Tu QR está listo. Esperando el primer pago…</h2>
              <div className="flex flex-wrap items-center gap-3">
                <p className="flex items-center gap-2 text-base font-bold text-tinta">
                  <span aria-hidden className={`inline-block h-3 w-3 rounded-full ${sinConexion ? "bg-aviso" : enVivo ? "bg-exito efdi-latido" : "bg-tinta/60"}`} />
                  {estadoConexion.texto}
                </p>
                {botonSonido(false)}
              </div>
            </div>
          </section>
        )}

        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}

        {/* 2. Cobrado hoy (compacto). */}
        <section aria-labelledby="titulo-cobrado" className="flex flex-wrap items-center justify-between gap-x-4 rounded-3xl bg-tinta px-5 py-3 text-white">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3">
            <h2 id="titulo-cobrado" className="text-base font-bold">Cobrado hoy</h2>
            <p className="break-all font-display text-3xl font-extrabold tabular-nums">{mxnCorto(totalHoy)}</p>
          </div>
          <p className="text-lg font-bold">
            {pagosHoy.length} pago{pagosHoy.length === 1 ? "" : "s"}
          </p>
        </section>

        {/* 3. Lista: número, monto y hora con segundos; detalles al tocar. */}
        {pagos.length > 0 && (
          <section aria-labelledby="titulo-pagos">
            <h2 id="titulo-pagos" className="text-xl font-bold text-tinta">Pagos recibidos</h2>
            <ul className="mt-2 divide-y divide-tinta/10 rounded-3xl border border-tinta/15 bg-white">
              {pagos.map((p) => (
                <li key={p.id} className={`transition-colors duration-700 ${p.id === destacadoId && esNuevo(p.id) ? "efdi-fila-entra rounded-3xl bg-dineroClaro" : ""}`}>
                  <details className="efdi-plegable">
                    <summary className="flex min-h-[64px] cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 transition-colors duration-150 active:bg-tinta/5">
                      <span className="flex min-w-0 items-baseline gap-3">
                        {numeroHoy.has(p.id) && (
                          <span className="text-base font-bold tabular-nums text-tinta/70">#{numeroHoy.get(p.id)}</span>
                        )}
                        <span className="break-all font-display text-2xl font-extrabold tabular-nums text-tinta">{mxnCorto(p.amount)}</span>
                        {p.modo !== "real" && <span className="rounded-full bg-prueba px-2 py-0.5 text-sm font-bold text-tinta">Prueba</span>}
                        {esNuevo(p.id) && <span className="sr-only">(nuevo)</span>}
                      </span>
                      <span className="text-right">
                        <span className="block text-base font-bold tabular-nums text-tinta">{horaMx(p.paidAt ?? p.createdAt, true)}</span>
                        <span className="block text-sm font-bold tabular-nums text-tinta/80">
                          {esHoyMx(p.paidAt ?? p.createdAt) ? haceCuanto(p.paidAt ?? p.createdAt, ahora) : fechaCortaMx(p.paidAt ?? p.createdAt)}
                        </span>
                      </span>
                    </summary>
                    <dl className="grid grid-cols-[auto,minmax(0,1fr)] gap-x-3 gap-y-1 px-4 pb-4 text-base text-tinta">
                      <dt className="font-bold">Número EFDI</dt>
                      <dd className="break-all">{folioCorto(p.id)}</dd>
                      {p.transactionId && (
                        <>
                          <dt className="font-bold">Referencia</dt>
                          <dd className="break-all">{p.transactionId}</dd>
                        </>
                      )}
                      <dt className="font-bold">Lo que ve el cliente</dt>
                      <dd className="break-words">{p.concept}</dd>
                      <dt className="font-bold">Tipo</dt>
                      <dd>{p.modo === "real" ? "Pago real" : "Prueba (no es dinero real)"}</dd>
                    </dl>
                  </details>
                </li>
              ))}
            </ul>
          </section>
        )}

        <details className="efdi-plegable group rounded-3xl border border-tinta/15 bg-melonClaro">
          <summary className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-3xl px-4 text-lg font-bold text-tinta transition-colors duration-150 active:bg-tinta/5">
            <span className="min-w-0">¿Dos pagos iguales a la vez?</span>
            <span aria-hidden className="text-2xl transition-transform duration-200 ease-out group-open:rotate-45">+</span>
          </summary>
          <p className="px-4 pb-4 text-base leading-relaxed text-tinta">
            Cada pago llega aparte, con su <b>número del día y su hora con segundos</b>. Si hay duda, pídele al
            cliente que te enseñe la confirmación de su banco: ahí vienen el monto y la hora, y los comparas con esta lista.
          </p>
        </details>

        {seccionQr}

        <BigButton href="/comerciante" variante="secundario">Ver todos mis cobros</BigButton>

        {/* Herramienta de prueba: al final y con aspecto de herramienta. */}
        {qr.modo === "demo" && (
          <div id="simulador" className="rounded-3xl border-2 border-dashed border-tinta/30 p-4">
            <p id="texto-simulador" className="font-bold text-tinta">
              <ConIcono icono={FlaskConical} className="!justify-start">Practicar: hacer como que un cliente te pagó</ConIcono>
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <label className="sr-only" htmlFor="monto-simulado">Monto de práctica en pesos</label>
              <input
                id="monto-simulado"
                aria-describedby="texto-simulador"
                type="number" min="1" step="0.01" inputMode="decimal"
                value={montoSimulado} onChange={(e) => setMontoSimulado(e.target.value)}
                className="w-28 rounded-2xl border-2 border-bordeFuerte bg-white px-3 py-3 text-xl font-extrabold text-tinta outline-none focus:border-naranja"
              />
              <button
                type="button" onClick={simularPago}
                className="min-h-[56px] flex-1 rounded-2xl bg-tinta px-4 py-3 text-lg font-bold text-white transition-transform duration-150 ease-out active:scale-[0.97]"
              >
                Simular pago
              </button>
            </div>
            <p className="mt-2 text-sm text-tinta/80">Solo para practicar. Con clientes reales, el pago aparece solo.</p>
          </div>
        )}
      </div>
      </div>

      {/* Solo existe al imprimir: el letrero para el cliente. */}
      {qrDataUrl && (
        <div className="letrero-impresion" aria-hidden>
          <div style={{ fontFamily: "var(--font-cuerpo), system-ui, sans-serif", color: COLOR.tinta, textAlign: "center" }}>
            <div style={{ background: COLOR.accion, color: COLOR.blanco, padding: "18px 12px", borderRadius: 16 }}>
              {qr.negocio && <p style={{ fontSize: 34, fontWeight: 800, margin: "0 0 6px" }}>{qr.negocio}</p>}
              <p style={{ fontFamily: FUENTE_TITULO, fontSize: 56, fontWeight: 800, margin: 0, lineHeight: 1.05 }}>{LETRERO.titulo}</p>
              <p style={{ fontSize: 24, fontWeight: 600, margin: "8px 0 0" }}>{LETRERO.subtitulo}</p>
            </div>
            <div style={{ position: "relative", width: qr.negocio ? "10cm" : "11cm", margin: "20px auto 0", border: `3px solid ${COLOR.tinta}`, padding: 12 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={qrDataUrl} alt="" style={{ width: "100%", display: "block" }} />
              {qr.modo === "demo" && (
                <p style={{ position: "absolute", left: "-8%", right: "-8%", top: "44%", transform: "rotate(-24deg)", background: COLOR.sello, color: COLOR.blanco, fontSize: 26, fontWeight: 900, padding: "8px 0", margin: 0 }}>
                  {LETRERO.demo}
                </p>
              )}
            </div>
            <ol style={{ listStyle: "decimal", textAlign: "left", fontSize: 26, fontWeight: 600, margin: "20px auto 0", maxWidth: "17cm", paddingLeft: 34, lineHeight: 1.4 }}>
              {LETRERO.pasos.map((paso) => (
                <li key={paso}>{paso}</li>
              ))}
            </ol>
            <div style={{ background: COLOR.toldoClaro, borderRadius: 12, padding: "12px 10px", margin: "18px auto 0", maxWidth: "17cm" }}>
              <p style={{ color: COLOR.accionOscuro, fontSize: 28, fontWeight: 800, margin: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}>
                <TriangleAlert aria-hidden size={26} strokeWidth={2.5} />
                {LETRERO.aviso}
              </p>
              <p style={{ fontSize: 21, margin: "6px 0 0" }}>{LETRERO.cierre}</p>
            </div>
            <p style={{ fontSize: 13, color: COLOR.tintaSuave, marginTop: 18 }}>{LETRERO.pie}</p>
          </div>
        </div>
      )}
      {/* QR en pantalla completa: el vendedor lo enseña desde su celular.
          Encima de todo; Escape o "Listo" lo cierran. */}
      {mostrarQr && qrDataUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-qr-pantalla"
          onKeyDown={(e) => {
            if (e.key === "Escape") setMostrarQr(false);
          }}
          className="no-imprimir fixed inset-0 z-[60] mx-auto flex max-w-md flex-col items-center justify-between overflow-y-auto bg-white px-5 pb-6 pt-5 text-center"
        >
          <div className="w-full">
            {qr.negocio && <p className="font-display text-xl font-extrabold text-naranjaOscuro">{qr.negocio}</p>}
            <h2 id="titulo-qr-pantalla" className="font-display text-3xl font-extrabold leading-tight text-tinta">
              {LETRERO.titulo}
            </h2>
          </div>
          <div className="relative my-4 w-full max-w-[min(86vw,62vh)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qrDataUrl} alt="Código QR de cobro de tu negocio" className="block aspect-square w-full" />
            {qr.modo === "demo" && (
              <p className="absolute inset-x-[-4%] top-[44%] -rotate-[20deg] bg-peligro py-1 text-base font-extrabold text-white">
                {LETRERO.demo}
              </p>
            )}
          </div>
          <div className="w-full space-y-3">
            <p className="text-lg font-bold text-tinta">Abre la app de tu banco, escanea y escribe el monto.</p>
            <p className="text-base text-tintaSuave">Sube el brillo de tu pantalla para que se lea mejor.</p>
            <button
              ref={refCerrarQr}
              type="button"
              autoFocus
              onClick={() => setMostrarQr(false)}
              className="block min-h-[60px] w-full rounded-3xl bg-tinta px-6 text-xl font-bold text-white transition-transform duration-150 ease-out active:scale-[0.98]"
            >
              Listo
            </button>
          </div>
        </div>
      )}

      <div className="no-imprimir">
        <BottomNav />
      </div>
    </div>
  );
}
