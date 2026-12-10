// EFDI — logo: una moneda dorada (efectivo) cuyo borde se vuelve pixeles
// (digital), con la "E" de EFDI, sobre un cuadro morado. El mismo dibujo
// es el ícono del sitio (app/icon.svg). Decorativo: el nombre "EFDI" va
// siempre en texto al lado.
export function LogoEfdi({ tam = 32, className = "" }: { tam?: number; className?: string }) {
  return (
    <svg aria-hidden width={tam} height={tam} viewBox="0 0 512 512" className={`shrink-0 ${className}`}>
      <rect width="512" height="512" rx="116" fill="#552583" />
      <circle cx="226" cy="256" r="156" fill="#FDB927" />
      <circle cx="226" cy="256" r="124" fill="none" stroke="#3B1561" strokeWidth="14" opacity="0.28" />
      <g fill="#3B1561">
        <rect x="164" y="166" width="52" height="180" rx="10" />
        <rect x="164" y="166" width="132" height="44" rx="10" />
        <rect x="164" y="234" width="108" height="44" rx="10" />
        <rect x="164" y="302" width="132" height="44" rx="10" />
      </g>
      <g fill="#FDB927">
        <rect x="384" y="150" width="44" height="44" rx="8" />
        <rect x="384" y="234" width="44" height="44" rx="8" />
        <rect x="384" y="318" width="44" height="44" rx="8" />
        <rect x="446" y="192" width="30" height="30" rx="6" />
        <rect x="446" y="290" width="30" height="30" rx="6" />
      </g>
    </svg>
  );
}
