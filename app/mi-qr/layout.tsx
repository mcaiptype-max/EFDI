// Título propio de la pestaña para esta pantalla (WCAG 2.4.2): antes
// todas las rutas decían solo "EFDI — Efectivo Digital".
import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Mi QR del mostrador · EFDI",
};

export default function MiQrLayout({ children }: { children: ReactNode }) {
  return children;
}
