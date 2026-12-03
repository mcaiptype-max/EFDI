// EFDI — íconos de negocio y de producto (lucide), en lugar de emojis.
// Un emoji como ícono se ve distinto en cada celular y no se puede
// teñir con la paleta; aquí todos salen del mismo juego de íconos.
import { Apple, Carrot, Cookie, Package, ShoppingBasket, SprayCan, Truck, type LucideIcon } from "lucide-react";

export const ICONO_NEGOCIO: Record<string, LucideIcon> = {
  "frutas-el-guero": Apple,
  "abarrotes-dona-mary": ShoppingBasket,
  "ruta-puebla": Truck,
};

export const ICONO_CATEGORIA: Record<string, LucideIcon> = {
  Frutas: Apple,
  Verduras: Carrot,
  Antojos: Cookie,
  Despensa: ShoppingBasket,
  Limpieza: SprayCan,
  Envíos: Truck,
  Paquetes: Package,
};

export function iconoNegocio(id: string): LucideIcon {
  return ICONO_NEGOCIO[id] ?? ShoppingBasket;
}
export function iconoCategoria(categoria: string): LucideIcon {
  return ICONO_CATEGORIA[categoria] ?? Package;
}
