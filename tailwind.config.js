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
      // Pantallas bajas (celular chico, laptop con la barra del navegador): versión compacta.
      screens: { bajo: { raw: "(max-height: 700px)" } },
      colors: {
        // Paleta "Morado, oro y negro" (08/12/2026, la pidió Max).
        // Morado = acción, oro = encabezado y lo activo, negro = texto y
        // barra inferior. Verde SOLO para "llegó dinero" y celeste SOLO
        // para "prueba" (antes era amarillo, pero el oro ya es la marca).
        // Los nombres de los tokens se conservan (naranja = color de
        // ACCIÓN) para no tocar cada pantalla; renombrar después del 12/12.
        // Contraste calculado (WCAG):
        //   naranja (morado)   -> texto blanco 10.6:1; como texto sobre fondo 10.0:1
        //   naranjaOscuro      -> sobre fondo 13.5:1, sobre oro 8.3:1
        //   melon (oro)        -> texto negro 10.9:1, morado 6.1:1
        //   tinta / tintaSuave -> sobre fondo 17.8:1 / 8.8:1; bordeFuerte 4.4:1
        //   prueba (celeste)   -> texto negro 11.3:1
        fondo: "#FAF8F3",
        melon: "#FDB927", // oro (encabezado)
        melonClaro: "#FFF3D1",
        naranja: "#552583", // morado: acción principal
        naranjaOscuro: "#3B1561",
        tinta: "#111111",
        tintaSuave: "#4B4357",
        dinero: "#166534",
        dineroVivo: "#22C55E", // franja "Recibiste $X" (texto tinta 7.6:1)
        dineroClaro: "#DCFCE7",
        exito: "#15803D",
        exitoClaro: "#DCFCE7",
        prueba: "#7DD3FC", // celeste: todo lo que NO es dinero real
        aviso: "#B45309", // borde de avisos (4.2:1 sobre kraft)
        avisoClaro: "#FEF3C7",
        peligro: "#B91C1C",
        peligroClaro: "#FEE2E2",
        borde: "#DCD5E3",
        bordeFuerte: "#7B7088",
      },
      boxShadow: {
        dinero: "0 10px 30px -12px rgba(20, 83, 45, 0.6)",
        boton: "0 8px 20px -8px rgba(85, 37, 131, 0.5)",
        // Página de presentación: celulares y video.
        telefono: "0 24px 48px -24px rgba(17, 17, 17, 0.5)",
        telefonoGrande: "0 30px 60px -20px rgba(59, 21, 97, 0.55)",
        video: "0 30px 60px -24px rgba(0, 0, 0, 0.6)",
        // Botón fijo de abajo en celular (sombra hacia arriba).
        barraAbajo: "0 -6px 20px rgba(43, 33, 24, 0.12)",
      },
      fontFamily: {
        sans: ["var(--font-cuerpo)", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
        display: ["var(--font-titulo)", "var(--font-cuerpo)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
