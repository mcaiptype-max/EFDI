import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fuentes autoalojadas (sin pedir nada a Google al abrir la app):
// - Bricolage Grotesque: títulos y montos, con aire de rótulo pintado.
// - Atkinson Hyperlegible: cuerpo; distingue 1/l/I y 0/O, ayuda a quien
//   ve poco o lee bajo el sol. Ambas con licencia libre (SIL OFL).
const titulo = localFont({
  src: "./fonts/bricolage-grotesque-wght.woff2",
  weight: "200 800",
  variable: "--font-titulo",
  display: "swap",
});
const cuerpo = localFont({
  src: [
    { path: "./fonts/atkinson-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/atkinson-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-cuerpo",
  display: "swap",
});

export const metadata: Metadata = {
  // Para que la imagen al compartir la liga (app/opengraph-image.png) lleve
  // la dirección completa.
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://efdi.vercel.app"),
  title: "EFDI: Efectivo Digital",
  description: "EFDI, Efectivo Digital para PyMEs: cobra con tu QR del mostrador, el cliente escribe el monto con la app de su banco. Hackatón México 2026.",
  // Instalada en iPhone ("Agregar a inicio"): se abre como app, sin barra del navegador.
  appleWebApp: { capable: true, title: "EFDI", statusBarStyle: "default" },
};

// viewportFit "cover": la app usa toda la pantalla y respeta el notch y la
// barra de gestos con env(safe-area-inset-*) (barra de abajo, QR en pantalla).
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#552583",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: la revelación del logo marca data-revelado antes de pintar.
    <html lang="es" className={`${titulo.variable} ${cuerpo.variable}`} suppressHydrationWarning>
      <body className="min-h-screen bg-fondo font-sans text-tinta antialiased">
        {children}
      </body>
    </html>
  );
}
