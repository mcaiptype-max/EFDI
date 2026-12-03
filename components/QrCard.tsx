// SuperCoDi — QrCard: muestra el QR de cobro CoDi.
// - Modo REAL: si Pey devuelve qrImage (base64), se muestra esa imagen.
// - Si no, genera el QR desde qrString con la librería `qrcode`.
// - Modo DEMO: el QR es simulado y lleva la etiqueta DEMO bien visible.
// Nunca inventa un pago: el QR solo existe después de crear el cobro.
"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { mxn } from "@/lib/data";

interface Props {
  qrString: string;
  qrImage?: string | null;
  amount: number;
  concept: string;
  modo: "demo" | "real";
  /** QR fijo (v2): monto libre. El cliente escribe el monto en su banco,
   *  así que NO se muestra $0.00, se muestra "Monto libre". */
  montoLibre?: boolean;
  /** Sin marco propio: para ponerlo dentro de otra tarjeta sin anidar
   *  tarjetas (tarjeta dentro de tarjeta = ruido visual). */
  plano?: boolean;
}

export default function QrCard({ qrString, qrImage, amount, concept, modo, montoLibre, plano }: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (qrImage) return; // Pey ya nos dio la imagen, no generamos otra.
    QRCode.toDataURL(qrString, { width: 400, margin: 1 })
      .then(setDataUrl)
      .catch(() => setDataUrl(null));
  }, [qrString, qrImage]);

  const src = qrImage ? `data:image/png;base64,${qrImage}` : dataUrl;

  return (
    <div className={plano ? "text-center" : "rounded-3xl border-2 border-borde bg-white p-6 text-center shadow-sm"}>
      {modo === "demo" && (
        <p className="mb-3 inline-block rounded-full bg-melonClaro px-4 py-1 text-sm font-bold text-naranjaOscuro">
          Prueba: QR simulado, no cobra
        </p>
      )}
      {modo === "real" && (
        <p className="mb-3 inline-block rounded-full bg-exitoClaro px-4 py-1 text-sm font-bold text-exito">
          QR real: escanéalo con tu banco
        </p>
      )}
      <p className="text-lg font-bold text-tinta">{concept}</p>
      {montoLibre ? (
        <p className="mt-1 text-4xl font-extrabold text-tinta">Monto libre</p>
      ) : (
        <p className="mt-1 text-4xl font-extrabold text-tinta">{mxn(amount)}</p>
      )}

      <div className="mx-auto mt-5 flex aspect-square w-64 max-w-full items-center justify-center rounded-2xl border border-borde bg-white p-3">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="Código QR CoDi para pagar" className="h-full w-full" />
        ) : (
          <p className="text-tintaSuave">Generando QR…</p>
        )}
      </div>

      <p className="mt-4 text-base text-tintaSuave">
        {montoLibre ? (
          <>
            El cliente escanea con su banco y <b>escribe el monto que acordaron</b>, como si pagara en efectivo.
            <br />
            El dinero llega directo al negocio.
          </>
        ) : (
          <>
            Abre la app de tu banco, busca “CoDi” o “Pagar con QR” y escanea este código.
            <br />
            El dinero llega directo al negocio.
          </>
        )}
      </p>
    </div>
  );
}
