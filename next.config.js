// EFDI — configuración de Next.js.
// Cabeceras de seguridad para todas las páginas y rutas:
// - CSP: solo carga código, estilos, imágenes y fuentes de EFDI; el único
//   iframe externo permitido es el video de YouTube (sin cookies).
//   'unsafe-inline' en scripts es necesario para Next.js y para el script
//   de la entrada animada (sin él, la página no arranca).
// - frame-ancestors 'self' / X-Frame-Options: ninguna página ajena puede
//   meter a EFDI en un iframe (evita páginas falsas que la imiten).
// - Permissions-Policy: la cámara solo para EFDI (escanear); nada más.
const desarrollo = process.env.NODE_ENV !== "production";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${desarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "media-src 'self' blob:",
  "connect-src 'self'",
  "frame-src 'self' https://www.youtube-nocookie.com",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const cabeceras = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  // No anunciar en cada respuesta que el servidor es Next.js.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: cabeceras }];
  },
};
module.exports = nextConfig;
