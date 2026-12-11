// EFDI — Notas de la demo guiada de la página de presentación.
// Para cada pantalla de la app: qué elemento señalar, de qué lado del
// celular va la nota y qué dice. La página lee la pantalla dentro del
// celular (es la misma web) y dibuja una línea del elemento a la nota.
// Para cambiar un texto, se cambia aquí.

export type Lado = "izq" | "der";

export interface Nota {
  id: string;
  lado: Lado;
  texto: string;
  /** Encuentra el elemento dentro de la pantalla de la app. */
  buscar: (doc: Document) => Element | null;
}

const porTexto = (doc: Document, selector: string, texto: string) =>
  Array.from(doc.querySelectorAll(selector)).find((e) => (e as HTMLElement).innerText?.includes(texto)) ?? null;

const enBarra = (doc: Document, href: string) => doc.querySelector(`nav a[href="${href}"]`);

/** Las notas que aplican a la pantalla actual. */
export function notasDe(ruta: string, doc: Document): Nota[] {
  if (ruta === "/app") {
    if (porTexto(doc, "button", "Compro")) {
      return [
        { id: "elegir-vendo", lado: "izq", texto: "Vendo es para el negocio: cobras con tu QR del mostrador.", buscar: (d) => porTexto(d, "button", "Vendo") },
        { id: "elegir-compro", lado: "der", texto: "Compro es para el cliente: pagas escaneando el QR de la tienda.", buscar: (d) => porTexto(d, "button", "Compro") },
      ];
    }
    return [
      { id: "inicio-miqr", lado: "izq", texto: "Tu QR fijo del mostrador: lo creas una vez y lo imprimes.", buscar: (d) => d.querySelector('main a[href="/mi-qr"]') },
      { id: "inicio-cobros", lado: "der", texto: "Cobros: lo que te han pagado hoy y los días anteriores.", buscar: (d) => enBarra(d, "/comerciante") },
      { id: "inicio-ajustes", lado: "der", texto: "Ajustes: datos de tu negocio, sonido y la opción para cambiar a modo Compro.", buscar: (d) => enBarra(d, "/ajustes") },
    ];
  }
  if (ruta === "/mi-qr") {
    return [
      { id: "qr-nombre", lado: "izq", texto: "El nombre de tu negocio sale grande en el letrero impreso.", buscar: (d) => d.getElementById("nombre-negocio") },
      { id: "qr-crear", lado: "der", texto: "Pey crea tu QR CoDi. Sin catálogo: el monto lo escribe el cliente.", buscar: (d) => porTexto(d, "button", "Crear mi QR") },
      { id: "qr-codigo", lado: "izq", texto: "El código QR fijo de tu negocio: el cliente lo escanea con su banco y escribe el monto.", buscar: (d) => d.querySelector('section[aria-labelledby="titulo-qr"] img') },
      { id: "qr-imprimir", lado: "der", texto: "Imprímelo o descárgalo para pegarlo en el mostrador.", buscar: (d) => porTexto(d, "button", "Imprimir") },
      { id: "qr-aviso", lado: "der", texto: "Llegó un pago: monto, hora y número del día, con sonido y vibración.", buscar: (d) => porTexto(d, "button", "Cerrar aviso")?.parentElement ?? null },
      { id: "qr-simular", lado: "izq", texto: "Solo en la demo: simula que un cliente te pagó.", buscar: (d) => porTexto(d, "button", "Simular pago") },
    ];
  }
  if (ruta === "/comerciante") {
    return [
      { id: "cobros-total", lado: "izq", texto: "Lo cobrado hoy, sumado solo.", buscar: (d) => d.querySelector('section[aria-labelledby="titulo-hoy"]') },
      { id: "cobros-lista", lado: "der", texto: "Cada pago con su hora, para cuadrar la caja al cerrar.", buscar: (d) => d.querySelector('section[aria-labelledby="titulo-lista-hoy"]') },
    ];
  }
  if (ruta === "/ajustes") {
    return [
      { id: "ajustes-negocio", lado: "izq", texto: "La información de tu negocio: el nombre que ve tu cliente.", buscar: (d) => d.querySelector('section[aria-labelledby="titulo-negocio"]') },
      { id: "ajustes-sonido", lado: "der", texto: "Sonido y vibración cuando te pagan.", buscar: (d) => d.querySelector('section[aria-labelledby="titulo-avisos"]') },
      { id: "ajustes-compro", lado: "izq", texto: "Aquí cambias a modo Compro para pagar como cliente.", buscar: (d) => porTexto(d, "button", "Cambiar a modo Compro") },
    ];
  }
  if (ruta === "/compro") {
    return [
      { id: "compro-escanear", lado: "izq", texto: "Escanea el QR de la tienda y paga desde tu celular.", buscar: (d) => d.querySelector('main a[href="/compro/escanear"]') },
      { id: "compro-celular", lado: "der", texto: "Tu celular: ahí te llega la solicitud de cobro de tu banco.", buscar: (d) => d.querySelector('main a[href="/compro/cuenta"]') },
      { id: "compro-cuenta", lado: "der", texto: "Cuenta: tus datos y la opción para cambiar a modo Vendo.", buscar: (d) => enBarra(d, "/compro/cuenta") },
    ];
  }
  if (ruta === "/compro/escanear") {
    return [
      { id: "escanear-video", lado: "izq", texto: "En la demo, un video simula tu cámara. En la app real se abre la cámara.", buscar: (d) => d.querySelector('video[src*="escaneo-demo"]') },
      { id: "escanear-saltar", lado: "der", texto: "Al detectar el QR, se abre la tienda para pagarle.", buscar: (d) => porTexto(d, "button", "Ir a pagar") },
    ];
  }
  if (ruta.startsWith("/negocio/")) {
    return [
      { id: "pagar-monto", lado: "izq", texto: "Escribes el monto acordado, como si pagaras en efectivo.", buscar: (d) => d.getElementById("monto-pago") },
      { id: "pagar-celular", lado: "der", texto: "A este celular llega la solicitud CoDi de tu banco.", buscar: (d) => d.getElementById("celular-comprador") },
      { id: "pagar-boton", lado: "izq", texto: "EFDI le pide el cobro a Pey; tú lo apruebas en tu banco.", buscar: (d) => porTexto(d, "button", "Pagar $") },
    ];
  }
  if (ruta.startsWith("/compro/pedido/")) {
    return [
      { id: "pedido-aprobar", lado: "der", texto: "En la vida real, aquí apruebas en tu banco con tu huella o NIP.", buscar: (d) => porTexto(d, "button", "aprobé en mi banco") },
      { id: "pedido-pagado", lado: "izq", texto: "Pago confirmado, con su comprobante. El negocio lo ve al mismo tiempo.", buscar: (d) => d.getElementById("titulo-pagado") },
    ];
  }
  if (ruta === "/compro/cuenta") {
    return [
      { id: "cuenta-celular", lado: "der", texto: "A este celular te llegan las solicitudes de cobro.", buscar: (d) => d.getElementById("cuenta-celular") },
      { id: "cuenta-vendo", lado: "izq", texto: "Aquí regresas a modo Vendo.", buscar: (d) => porTexto(d, "button", "Cambiar a modo Vendo") },
    ];
  }
  return [];
}
