// EFDI — avisos de "¡llegó un pago!" para el modo caja de Mi QR fijo.
// El efectivo se ve y se toca; un pago digital tiene que sentirse igual:
// - Vibración (Android): funciona sin hacer ruido.
// - Sonido corto tipo caja registradora, sintetizado con Web Audio (sin
//   archivos que descargar, pesa 0 KB). Los navegadores solo permiten
//   sonar DESPUÉS de que la persona toque la pantalla una vez: por eso
//   hay un botón "Activar sonido" que desbloquea el audio.
// - Pantalla siempre encendida (Wake Lock) mientras el modo caja está
//   abierto, para dejar el celular junto a la caja.
// Todo falla en silencio: si el navegador no lo soporta, no pasa nada.
"use client";

const KEY_SONIDO = "efdi:sonido-activado";

let audioCtx: AudioContext | null = null;

/** ¿Debe sonar? Por defecto SÍ (como una caja registradora); solo se
 *  apaga si la persona lo silenció a propósito. */
export function sonidoGuardado(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(KEY_SONIDO) !== "0";
  } catch {
    return false;
  }
}

export function guardarPreferenciaSonido(activado: boolean) {
  try {
    localStorage.setItem(KEY_SONIDO, activado ? "1" : "0");
  } catch {
    // Sin almacenamiento: la preferencia dura solo esta visita.
  }
}

/** Crea o reanuda el audio. DEBE llamarse dentro de un toque (gesto). */
export async function desbloquearAudio(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  try {
    const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return false;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === "suspended") await audioCtx.resume();
    const listo = audioCtx.state === "running";
    if (listo) mantenerDespierto(audioCtx);
    return listo;
  } catch {
    return false;
  }
}

// Un tono inaudible que corre siempre: si el audio queda en silencio, el
// navegador lo pausa al rato y el "tin-tin" del pago tardaba ~10 s en sonar.
let despierto: OscillatorNode | null = null;
function mantenerDespierto(ctx: AudioContext) {
  if (despierto) return;
  try {
    const osc = ctx.createOscillator();
    const vol = ctx.createGain();
    vol.gain.value = 0.00001; // no se oye
    osc.frequency.value = 30;
    osc.connect(vol).connect(ctx.destination);
    osc.start();
    despierto = osc;
  } catch {
    // Si no se puede, el sonido sigue funcionando como antes.
  }
}

/** ¿El audio ya está listo para sonar sin otro toque? */
export function audioListo(): boolean {
  return audioCtx?.state === "running";
}

/** Dos notas cortas y brillantes, como el "tin-tin" de una caja. */
export function sonarPago() {
  if (!audioCtx) return;
  if (audioCtx.state !== "running") {
    // Pausado por el navegador (pestaña en segundo plano): se intenta
    // reanudar y sonar; si no deja, quedan la vibración y el aviso.
    audioCtx.resume().then(() => { if (audioCtx?.state === "running") sonarPago(); }).catch(() => {});
    return;
  }
  const ahora = audioCtx.currentTime;
  const notas: [number, number][] = [
    [1046.5, 0], // Do6
    [1568, 0.11], // Sol6
  ];
  for (const [frecuencia, inicio] of notas) {
    const osc = audioCtx.createOscillator();
    const vol = audioCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = frecuencia;
    vol.gain.setValueAtTime(0.0001, ahora + inicio);
    vol.gain.exponentialRampToValueAtTime(0.35, ahora + inicio + 0.01);
    vol.gain.exponentialRampToValueAtTime(0.0001, ahora + inicio + 0.32);
    osc.connect(vol).connect(audioCtx.destination);
    osc.start(ahora + inicio);
    osc.stop(ahora + inicio + 0.34);
  }
}

/** Vibración corta-pausa-corta. Android sí; iPhone la ignora. */
export function vibrarPago() {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate([200, 100, 200]);
  } catch {
    // Sin vibración disponible.
  }
}

// --- Pantalla siempre encendida (Wake Lock) ---------------------------------

type Candado = { release: () => Promise<void>; released?: boolean };
let candado: Candado | null = null;

/** Pide que la pantalla no se apague. Devuelve true si lo logró. */
export async function mantenerPantallaEncendida(): Promise<boolean> {
  try {
    const wl = (navigator as unknown as { wakeLock?: { request: (t: "screen") => Promise<Candado> } }).wakeLock;
    if (!wl || document.visibilityState !== "visible") return false;
    if (candado && !candado.released) return true;
    candado = await wl.request("screen");
    return true;
  } catch {
    return false;
  }
}

export async function soltarPantalla() {
  try {
    await candado?.release();
  } catch {
    // Ya estaba suelta.
  }
  candado = null;
}
