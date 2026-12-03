// SuperCoDi — tipos compartidos (cliente y comerciante)
// Todo en español, nombres claros para que el equipo de 2 lo entienda rápido.

export type EstadoPago = "pendiente" | "pagado" | "expirado" | "fallido";
export type EstadoPedido =
  | "pendiente" // Pedido creado, esperando que llegue el pago CoDi.
  | "pagado"
  | "en_preparacion"
  | "listo"
  | "entregado";

export interface Merchant {
  id: string;
  nombre: string;
  tipo: "frutas" | "abarrotes" | "ruta";
  descripcion: string;
  ciudad: string; // Puebla, Puebla / Tlaxcala
  distancia: string; // "1.2 km"
  rating: number;
  emoji: string; // Icono grande, sin dependencias de imágenes
  tiempo: string; // "15-25 min"
  // CLABE del negocio en Pey (bankAccountId). En DEMO va vacío.
  bankAccountId?: string;
}

export interface Product {
  id: string;
  merchantId: string;
  nombre: string;
  precio: number; // MXN
  unidad: string; // "kg", "pieza", "litro", "paquete"
  emoji: string;
  categoria: string;
}

export interface CartItem {
  product: Product;
  cantidad: number;
}

export interface Order {
  id: string;
  merchantId: string;
  merchantNombre: string;
  cliente: string;
  items: { nombre: string; cantidad: number; precio: number }[];
  total: number;
  estado: EstadoPedido;
  tipo: "recoger" | "entrega";
  /** Solo si es a domicilio: calle, número o una referencia. */
  direccion?: string;
  createdAt: string;
}

export interface Payment {
  id: string; // Folio interno SuperCoDi, ej: SC-20261201-0001
  peyId?: string; // IDC de Banxico / id de Pey cuando es pago real
  orderId?: string;
  merchantId?: string; // Slug del negocio, ej: frutas-el-guero
  merchantNombre: string;
  concept: string;
  amount: number;
  status: EstadoPago;
  qrString?: string;
  qrImage?: string; // base64 que devuelve Pey (o mock en DEMO)
  modo: "demo" | "real";
  createdAt: string;
  paidAt?: string;
  /** Referencia que Pey devuelve como numRef en el webhook. */
  numRef?: string;
  transactionId?: string;
}

export interface Split {
  id: string;
  titulo: string;
  total: number;
  pagado: number;
  participantes: { nombre: string; monto: number; pagado: boolean }[];
  estado: "abierta" | "completa";
  createdAt: string;
}
