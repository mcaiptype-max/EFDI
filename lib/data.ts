// SuperCoDi — datos semilla: 3 negocios piloto de Puebla / Tlaxcala
// Son negocios de ejemplo (sin datos personales reales).
// Cuando se conecte Supabase, estos mismos datos viven en las tablas
// merchants y products (ver supabase/schema.sql).

import type { Merchant, Product } from "./types";

export const MERCHANTS: Merchant[] = [
  {
    id: "frutas-el-guero",
    nombre: "Frutas y Verduras El Güero",
    tipo: "frutas",
    descripcion: "Fruta y verdura fresca del día, por kilo. Recoge en el puesto o te lo llevan.",
    ciudad: "Puebla, Puebla",
    distancia: "0.8 km",
    rating: 4.8,
    emoji: "🍎",
    tiempo: "15-25 min",
  },
  {
    id: "abarrotes-dona-mary",
    nombre: "Abarrotes Doña Mary",
    tipo: "abarrotes",
    descripcion: "Tu tiendita de siempre: despensa, limpieza y antojos. Paga con CoDi, sin efectivo.",
    ciudad: "Puebla, Puebla",
    distancia: "1.2 km",
    rating: 4.9,
    emoji: "🛒",
    tiempo: "10-20 min",
  },
  {
    id: "ruta-puebla",
    nombre: "Ruta Puebla, reparto del barrio",
    tipo: "ruta",
    descripcion: "Reparto en ruta por colonias: tus pedidos de frutas y abarrotes llegan juntos en una sola entrega.",
    ciudad: "Tlaxcala",
    distancia: "Ruta de hoy: 3 paradas",
    rating: 4.7,
    emoji: "🚚",
    tiempo: "Hoy 4:00 - 6:00 p.m.",
  },
];

export const PRODUCTS: Product[] = [
  // --- Frutas y Verduras El Güero (precios por kilo, referenciales) ---
  { id: "f-aguacate", merchantId: "frutas-el-guero", nombre: "Aguacate Hass", precio: 68, unidad: "kg", emoji: "🥑", categoria: "Frutas" },
  { id: "f-jitomate", merchantId: "frutas-el-guero", nombre: "Jitomate saladet", precio: 28, unidad: "kg", emoji: "🍅", categoria: "Verduras" },
  { id: "f-platano", merchantId: "frutas-el-guero", nombre: "Plátano de Chiapas", precio: 24, unidad: "kg", emoji: "🍌", categoria: "Frutas" },
  { id: "f-naranja", merchantId: "frutas-el-guero", nombre: "Naranja para jugo", precio: 22, unidad: "kg", emoji: "🍊", categoria: "Frutas" },
  { id: "f-cebolla", merchantId: "frutas-el-guero", nombre: "Cebolla blanca", precio: 32, unidad: "kg", emoji: "🧅", categoria: "Verduras" },
  { id: "f-limon", merchantId: "frutas-el-guero", nombre: "Limón sin semilla", precio: 36, unidad: "kg", emoji: "🍋", categoria: "Frutas" },
  { id: "f-fresa", merchantId: "frutas-el-guero", nombre: "Fresa fresca", precio: 85, unidad: "kg", emoji: "🍓", categoria: "Frutas" },
  { id: "f-papa", merchantId: "frutas-el-guero", nombre: "Papa blanca", precio: 26, unidad: "kg", emoji: "🥔", categoria: "Verduras" },

  // --- Abarrotes Doña Mary ---
  { id: "a-huevo", merchantId: "abarrotes-dona-mary", nombre: "Huevo blanco (12 pzas)", precio: 48, unidad: "paquete", emoji: "🥚", categoria: "Despensa" },
  { id: "a-leche", merchantId: "abarrotes-dona-mary", nombre: "Leche entera 1 L", precio: 29, unidad: "litro", emoji: "🥛", categoria: "Despensa" },
  { id: "a-tortilla", merchantId: "abarrotes-dona-mary", nombre: "Tortillas (1 kg)", precio: 24, unidad: "kg", emoji: "🌮", categoria: "Despensa" },
  { id: "a-arroz", merchantId: "abarrotes-dona-mary", nombre: "Arroz (1 kg)", precio: 28, unidad: "kg", emoji: "🍚", categoria: "Despensa" },
  { id: "a-frijol", merchantId: "abarrotes-dona-mary", nombre: "Frijol negro (1 kg)", precio: 34, unidad: "kg", emoji: "🫘", categoria: "Despensa" },
  { id: "a-aceite", merchantId: "abarrotes-dona-mary", nombre: "Aceite vegetal 1 L", precio: 52, unidad: "litro", emoji: "🫗", categoria: "Despensa" },
  { id: "a-cafe", merchantId: "abarrotes-dona-mary", nombre: "Café molido 250 g", precio: 65, unidad: "paquete", emoji: "☕", categoria: "Despensa" },
  { id: "a-pan", merchantId: "abarrotes-dona-mary", nombre: "Pan dulce (pieza)", precio: 12, unidad: "pieza", emoji: "🥐", categoria: "Antojos" },
  { id: "a-refresco", merchantId: "abarrotes-dona-mary", nombre: "Refresco 600 ml", precio: 18, unidad: "pieza", emoji: "🥤", categoria: "Antojos" },
  { id: "a-jabon", merchantId: "abarrotes-dona-mary", nombre: "Jabón en polvo 1 kg", precio: 46, unidad: "kg", emoji: "🧼", categoria: "Limpieza" },

  // --- Ruta Puebla (paquetes de entrega en ruta) ---
  { id: "r-canasta", merchantId: "ruta-puebla", nombre: "Canasta básica de la semana", precio: 299, unidad: "paquete", emoji: "🧺", categoria: "Paquetes" },
  { id: "r-fruta", merchantId: "ruta-puebla", nombre: "Canasta de fruta (5 kg)", precio: 149, unidad: "paquete", emoji: "🍇", categoria: "Paquetes" },
  { id: "r-despensa", merchantId: "ruta-puebla", nombre: "Despensa express", precio: 199, unidad: "paquete", emoji: "📦", categoria: "Paquetes" },
  { id: "r-envio", merchantId: "ruta-puebla", nombre: "Envío en ruta (1 parada)", precio: 25, unidad: "pieza", emoji: "🚚", categoria: "Envíos" },
];

export function getMerchant(id: string): Merchant | undefined {
  return MERCHANTS.find((m) => m.id === id);
}

export function getProducts(merchantId: string): Product[] {
  return PRODUCTS.filter((p) => p.merchantId === merchantId);
}

// --- Fechas en hora de México --------------------------------------------
// toISOString() da la fecha en UTC: en México (UTC-6) después de las
// 6:00 p.m. ya es "mañana" en UTC y los totales "de hoy" se reiniciaban
// a $0. Estas funciones usan siempre la zona America/Mexico_City.
export const ZONA_MX = "America/Mexico_City";

/** Fecha "YYYY-MM-DD" en hora de México (de ahora o de una fecha ISO). */
export function fechaMx(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  // en-CA da el formato AAAA-MM-DD.
  return d.toLocaleDateString("en-CA", { timeZone: ZONA_MX });
}

/** ¿Esta fecha ISO cae hoy, en hora de México? */
export function esHoyMx(iso?: string): boolean {
  if (!iso) return false;
  return fechaMx(iso) === fechaMx();
}

/** Hora corta en formato de 12 h, ej: "10:52 p.m.", en hora de México. */
export function horaMx(iso?: string, conSegundos = false): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("es-MX", {
    hour: "numeric",
    minute: "2-digit",
    ...(conSegundos ? { second: "2-digit" } : {}),
    hour12: true,
    timeZone: ZONA_MX,
  });
}

/** Folio corto para decirlo en voz alta o compararlo: "…0003". */
export function folioCorto(id?: string): string {
  if (!id) return "";
  const limpio = id.replace(/[^0-9A-Za-z]/g, "");
  return `…${limpio.slice(-4)}`;
}

/** Dinero corto para el puesto: "$75" o "$75.50" (sin "MXN" ni ".00"). */
export function mxnCorto(n: number): string {
  return Number.isInteger(n)
    ? `$${n.toLocaleString("es-MX")}`
    : `$${n.toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

/** "hace 12 s", "hace 3 min", "hace 2 h" (o la hora si fue otro día). */
export function haceCuanto(iso?: string, ahora: number = Date.now()): string {
  if (!iso) return "";
  const seg = Math.max(0, Math.floor((ahora - new Date(iso).getTime()) / 1000));
  if (seg < 5) return "justo ahora";
  if (seg < 60) return `hace ${seg} s`;
  const min = Math.floor(seg / 60);
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24 && esHoyMx(iso)) return `hace ${h} h`;
  return horaMx(iso);
}

/** Fecha corta en hora de México: "ayer" o "1 dic". */
export function fechaCortaMx(iso?: string): string {
  if (!iso) return "";
  const ayer = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  if (fechaMx(iso) === fechaMx(ayer)) return "ayer";
  return new Date(iso).toLocaleDateString("es-MX", { day: "numeric", month: "short", timeZone: ZONA_MX }).replace(".", "");
}

/** Formato de dinero en MXN, siempre igual en toda la app. */
export function mxn(n: number): string {
  // Un solo formato en toda la app: "$75" o "$75.50", sin "MXN" repetido.
  return mxnCorto(n);
}
