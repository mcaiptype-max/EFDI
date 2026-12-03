/** @type {import('tailwindcss').Config} */
module.exports = {
  // En Android el hover se "pegaba" después de tocar un botón.
  future: { hoverOnlyWhenSupported: true },
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Paleta "Puesto de tianguis" (03/12/2026, revisión de identidad).
        // La materialidad del puesto, no el folclor: papel kraft de la
        // bolsa y la báscula, rosa mexicano de la lona y del rótulo, verde
        // solo para "llegó dinero" y amarillo cartel solo para "prueba".
        // Los nombres de los tokens se conservan (naranja = color de
        // ACCIÓN) para no tocar cada pantalla; renombrar después del 12/12.
        // Contraste calculado (WCAG): ver bitácora.
        //   fondo kraft       -> tinta 14.6:1, tintaSuave 7.5:1, bordeFuerte 3.6:1
        //   naranja (rosa)    -> texto blanco 6.0:1; como texto sobre kraft 5.1:1
        //   naranjaOscuro     -> texto sobre kraft 6.7:1, sobre toldo 6.1:1
        //   dinero            -> texto blanco 7.1:1
        //   prueba            -> texto tinta 12.0:1
        fondo: "#F3EBDD",
        melon: "#FBD9E6", // toldo rosa claro (encabezado)
        melonClaro: "#FDEEF4",
        naranja: "#BE185D", // rosa mexicano: acción principal
        naranjaOscuro: "#9D174D",
        tinta: "#24180F",
        tintaSuave: "#5B4636",
        dinero: "#166534",
        dineroVivo: "#22C55E", // franja "Recibiste $X" (texto tinta 7.6:1)
        dineroClaro: "#DCFCE7",
        exito: "#15803D",
        exitoClaro: "#DCFCE7",
        prueba: "#FCD34D", // amarillo cartel: todo lo que NO es dinero real
        aviso: "#B45309", // borde de avisos (4.2:1 sobre kraft)
        avisoClaro: "#FEF3C7",
        peligro: "#B91C1C",
        peligroClaro: "#FEE2E2",
        borde: "#D8C4B2",
        bordeFuerte: "#8F7563",
      },
      boxShadow: {
        dinero: "0 10px 30px -12px rgba(20, 83, 45, 0.6)",
        boton: "0 8px 20px -8px rgba(157, 23, 77, 0.5)",
      },
      fontFamily: {
        sans: ["var(--font-cuerpo)", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["var(--font-titulo)", "var(--font-cuerpo)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
