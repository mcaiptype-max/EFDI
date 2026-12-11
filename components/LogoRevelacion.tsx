// EFDI — revelación del logo: pantalla morada, una línea dorada "escanea"
// y aparece un billete; el lado derecho del billete se deshace en los
// cuadros de un QR y lo que queda es el logo de EFDI (billete + QR).
// Todo es CSS (app/globals.css, clases efdi-rev*): funciona sin JS y
// respeta "reducir movimiento". Para repetirla, vuelve a montarla (key).
const CUADROS: { x: number; y: number; w: number; h: number; blanco?: boolean }[] = [
  { x: 336, y: 136, w: 62, h: 42 },
  { x: 290, y: 174, w: 46, h: 46 },
  { x: 437, y: 148, w: 44, h: 46 },
  { x: 336, y: 220, w: 40, h: 40 },
  { x: 256, y: 263, w: 80, h: 67 },
  { x: 292, y: 348, w: 43, h: 40 },
  { x: 398, y: 193, w: 47, h: 45, blanco: true },
];
const ORO = "#FDB927";

export function LogoRevelacion({ className = "" }: { className?: string }) {
  return (
    <div className={`efdi-rev ${className}`} role="img" aria-label="EFDI, efectivo digital">
      <div className="efdi-rev__marco">
        <svg className="efdi-rev__svg" viewBox="0 0 500 400" aria-hidden>
          {/* Billete: la parte que se queda en el logo… */}
          <path d="M314,117 L314,59 L106.8,59 A101,101 0 0 1 29,136.8 L29,271.2 A101,101 0 0 1 106.8,349 L258,349" fill="none" stroke={ORO} strokeWidth="42" />
          {/* …y el lado derecho, que se deshace en el QR */}
          <path className="efdi-rev__derecha" pathLength={1} d="M314,59 L398.2,59 A101,101 0 0 0 476,136.8 L476,271.2 A101,101 0 0 0 398.2,349 L258,349" fill="none" stroke={ORO} strokeWidth="42" />
          <path fill={ORO} d="M177.25 126.625 170.75 91.125H207.75L201.25 126.625ZM170.75 318.875 177.25 283.625H201.25L207.75 318.875ZM192.0 286.875Q176.5 286.875 163.75 284.0Q151.0 281.125 141.625 275.25Q132.25 269.375 126.875 260.375Q121.5 251.375 120.5 239.125L155.0 227.875Q155.75 238.125 161.0 244.75Q166.25 251.375 174.875 254.625Q183.5 257.875 194.25 257.875Q204.5 257.875 211.5 255.375Q218.5 252.875 222.125 248.875Q225.75 244.875 225.75 240.375Q225.75 235.125 221.125 231.625Q216.5 228.125 208.25 225.625Q200.0 223.125 189.5 220.625Q177.0 217.875 165.25 214.5Q153.5 211.125 144.0 205.75Q134.5 200.375 129.0 191.875Q123.5 183.375 123.5 170.375Q123.5 155.875 131.125 145.0Q138.75 134.125 153.375 128.0Q168.0 121.875 189.75 121.875Q210.75 121.875 225.75 127.875Q240.75 133.875 248.875 144.5Q257.0 155.125 257.75 169.375L222.5 179.125Q222.5 172.375 220.25 167.125Q218.0 161.875 213.75 158.25Q209.5 154.625 203.375 152.875Q197.25 151.125 189.5 151.125Q180.0 151.125 173.625 153.25Q167.25 155.375 164.0 159.0Q160.75 162.625 160.75 166.875Q160.75 172.625 165.75 176.375Q170.75 180.125 179.5 182.75Q188.25 185.375 198.75 187.625Q209.25 189.875 220.5 193.0Q231.75 196.125 241.5 201.5Q251.25 206.875 257.375 215.75Q263.5 224.625 263.5 238.625Q263.5 253.375 255.375 264.25Q247.25 275.125 231.375 281.0Q215.5 286.875 192.0 286.875Z" />
          {/* Cuadros del QR (esquinas y módulos) */}
          <path className="efdi-rev__cuadro" style={{ ["--d" as string]: "1.25s" }} fill={ORO} fillRule="evenodd" d="M375,7 h97 a8,8 0 0 1 8,8 v97 a8,8 0 0 1 -8,8 h-97 a8,8 0 0 1 -8,-8 v-97 a8,8 0 0 1 8,-8 z M387,27 v73 h73 v-73 z M402,42 h43 v43 h-43 z" />
          <path className="efdi-rev__cuadro" style={{ ["--d" as string]: "1.35s" }} fill={ORO} fillRule="evenodd" d="M375,272 h97 a8,8 0 0 1 8,8 v97 a8,8 0 0 1 -8,8 h-97 a8,8 0 0 1 -8,-8 v-97 a8,8 0 0 1 8,-8 z M387,292 v73 h73 v-73 z M402,307 h43 v43 h-43 z" />
          {CUADROS.map((c, i) => (
            <rect
              key={i}
              className="efdi-rev__cuadro"
              style={{ ["--d" as string]: `${1.45 + i * 0.06}s` }}
              x={c.x}
              y={c.y}
              width={c.w}
              height={c.h}
              fill={c.blanco ? "#FFFFFF" : ORO}
            />
          ))}
        </svg>
        <span aria-hidden className="efdi-rev__linea" />
      </div>
      {/* "EFDI" va por CSS (::before): es decorativo; el nombre accesible está en aria-label. */}
      <span aria-hidden className="efdi-rev__nombre" />
    </div>
  );
}
