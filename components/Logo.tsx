// EFDI — logo: billete con "$" cuyo lado derecho se vuelve QR (efectivo
// que se vuelve digital), en blanco sobre un cuadro morado. Es el mismo
// dibujo del ícono del sitio (app/icon.svg). Todas las versiones (a color,
// negro, sobre morado, PNG para publicidad) están en public/marca/.
// Decorativo: el nombre "EFDI" va siempre en texto al lado.
export function LogoEfdi({ tam = 32, className = "" }: { tam?: number; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/marca/efdi-icono.svg" alt="" aria-hidden width={tam} height={tam} className={`shrink-0 ${className}`} />
  );
}
