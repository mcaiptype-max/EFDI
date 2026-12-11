import type { MetadataRoute } from "next";

// Para instalar EFDI en el celular ("Agregar a pantalla de inicio"): abre
// directo en la app, sin barra del navegador, con fondo morado mientras
// carga (la revelación del logo sigue después).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EFDI: Efectivo Digital",
    short_name: "EFDI",
    description: "Cobra con CoDi como si fuera efectivo.",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#552583",
    theme_color: "#552583",
    lang: "es-MX",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icono-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
