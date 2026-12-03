// EFDI — letrero del QR del mostrador (lo que ve CADA cliente).
// Se usa igual para imprimir (componente en mi-qr) y para descargar
// como imagen PNG (este archivo dibuja el letrero en un canvas).
"use client";

import { COLOR } from "./colores";

/** Textos del letrero: hablan al CLIENTE, no al vendedor. */
export const LETRERO = {
  titulo: "Paga aquí con tu banco",
  subtitulo: "Con la app de tu banco, por CoDi",
  pasos: [
    "Abre la app de tu banco y busca “CoDi” o “Pagar con QR”.",
    "Escanea este código.",
    "Escribe el monto que te dijimos, en pesos, y confirma.",
  ],
  aviso: "Revisa bien el monto antes de pagar.",
  cierre: "Enséñanos la confirmación de tu banco.",
  demo: "MUESTRA DE PRUEBA · NO PAGAR",
  pie: "EFDI · Efectivo Digital",
};

function cargarImagen(src: string): Promise<HTMLImageElement> {
  return new Promise((ok, falla) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = falla;
    img.src = src;
  });
}

/** Parte un texto en líneas que quepan en `ancho` px. */
function partir(ctx: CanvasRenderingContext2D, texto: string, ancho: number): string[] {
  const lineas: string[] = [];
  let actual = "";
  for (const palabra of texto.split(" ")) {
    const prueba = actual ? `${actual} ${palabra}` : palabra;
    if (ctx.measureText(prueba).width > ancho && actual) {
      lineas.push(actual);
      actual = palabra;
    } else actual = prueba;
  }
  if (actual) lineas.push(actual);
  return lineas;
}

/** Dibuja el letrero (1275 × 1650 px = carta a 150 ppp) y lo devuelve como PNG. */
export async function letreroPng(qrDataUrl: string, esDemo: boolean, negocio?: string): Promise<string> {
  const W = 1275;
  const H = 1650;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("Sin canvas");
  // El canvas no entiende var(--…): se lee el nombre real de la fuente de
  // títulos que puso next/font y se espera a que esté cargada.
  const familia = getComputedStyle(document.documentElement).getPropertyValue("--font-titulo").trim();
  const fuente = `${familia ? `${familia}, ` : ""}system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
  if (familia && document.fonts) {
    await Promise.all([document.fonts.load(`800 96px ${familia}`), document.fonts.load(`600 40px ${familia}`)]).catch(() => undefined);
  }
  const tinta = COLOR.tinta;

  ctx.fillStyle = COLOR.blanco;
  ctx.fillRect(0, 0, W, H);
  // Franja superior en naranja de la marca, con el nombre del negocio
  // (si lo escribieron): el cliente confía más en un letrero con nombre.
  const nombre = (negocio ?? "").trim();
  const alto = nombre ? 300 : 230;
  ctx.fillStyle = COLOR.accion;
  ctx.fillRect(0, 0, W, alto);
  ctx.fillStyle = COLOR.blanco;
  ctx.textAlign = "center";
  let base = 128;
  if (nombre) {
    ctx.font = `800 56px ${fuente}`;
    ctx.fillText(nombre.length > 32 ? `${nombre.slice(0, 31)}…` : nombre, W / 2, 84);
    base = 190;
  }
  ctx.font = `900 96px ${fuente}`;
  ctx.fillText(LETRERO.titulo, W / 2, base);
  ctx.font = `600 40px ${fuente}`;
  ctx.fillText(LETRERO.subtitulo, W / 2, base + 62);

  // QR grande (~11 cm al imprimir), con su margen blanco.
  const qr = await cargarImagen(qrDataUrl);
  const lado = 660;
  const x = (W - lado) / 2;
  const y = alto + 50;
  ctx.drawImage(qr, x, y, lado, lado);
  ctx.strokeStyle = COLOR.tinta;
  ctx.lineWidth = 6;
  ctx.strokeRect(x - 24, y - 24, lado + 48, lado + 48);

  // Pasos numerados.
  ctx.textAlign = "left";
  let yy = y + lado + 110;
  LETRERO.pasos.forEach((paso, i) => {
    ctx.fillStyle = COLOR.accion;
    ctx.beginPath();
    ctx.arc(150, yy - 16, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLOR.blanco;
    ctx.font = `900 44px ${fuente}`;
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), 150, yy);
    ctx.textAlign = "left";
    ctx.fillStyle = tinta;
    ctx.font = `600 44px ${fuente}`;
    const lineas = partir(ctx, paso, W - 330);
    lineas.forEach((l, j) => ctx.fillText(l, 215, yy + j * 54));
    yy += 54 * lineas.length + 40;
  });

  // Aviso del monto, en recuadro.
  yy += 10;
  ctx.fillStyle = COLOR.toldoClaro;
  ctx.fillRect(110, yy - 60, W - 220, 150);
  ctx.fillStyle = COLOR.accionOscuro;
  ctx.textAlign = "center";
  ctx.font = `800 46px ${fuente}`;
  ctx.fillText(`⚠ ${LETRERO.aviso}`, W / 2, yy);
  ctx.fillStyle = tinta;
  ctx.font = `500 38px ${fuente}`;
  ctx.fillText(LETRERO.cierre, W / 2, yy + 56);

  ctx.font = `600 30px ${fuente}`;
  ctx.fillStyle = COLOR.tintaSuave;
  ctx.fillText(LETRERO.pie, W / 2, H - 50);

  // DEMO: marca de agua diagonal, imposible de confundir con un QR real.
  if (esDemo) {
    ctx.save();
    ctx.translate(W / 2, y + lado / 2);
    ctx.rotate(-Math.PI / 7);
    ctx.fillStyle = COLOR.sello;
    ctx.fillRect(-640, -70, 1280, 140);
    ctx.fillStyle = COLOR.blanco;
    ctx.font = `900 64px ${fuente}`;
    ctx.fillText(LETRERO.demo, 0, 22);
    ctx.restore();
  }
  return c.toDataURL("image/png");
}
