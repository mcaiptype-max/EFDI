// EFDI — QR para pagar con EFDI (modo Vendo).
// Distinto del QR del mostrador (que se paga con la app del banco): este
// es una liga que abre "Pagar a <negocio>" en EFDI. El cliente escribe el
// monto y le llega la solicitud a su banco (cobro por mensaje). En la
// demo se elige uno de los negocios de ejemplo.
"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { MERCHANTS } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { COLOR } from "@/lib/colores";
import { Download, Printer } from "lucide-react";
import { ConIcono } from "@/components/Icono";

export default function QrTienda() {
  const [id, setId] = useState(MERCHANTS[0].id);
  const [liga, setLiga] = useState("");
  const [imagen, setImagen] = useState("");
  const negocio = MERCHANTS.find((m) => m.id === id)!;

  useEffect(() => {
    const url = `${window.location.origin}/t/${id}`;
    setLiga(url);
    let vivo = true;
    QRCode.toDataURL(url, { width: 800, margin: 2, errorCorrectionLevel: "M", color: { dark: COLOR.tinta, light: COLOR.blanco } })
      .then((d) => vivo && setImagen(d))
      .catch(() => vivo && setImagen(""));
    return () => {
      vivo = false;
    };
  }, [id]);

  function descargar() {
    if (!imagen) return;
    const a = document.createElement("a");
    a.href = imagen;
    a.download = `qr-tienda-${id}.png`;
    a.click();
  }

  return (
    <div>
      <div className="no-imprimir">
        <Header titulo="QR para pagar con EFDI" />
        <div className="space-y-4 px-5 pt-5">
          <div className="rounded-3xl border-2 border-aviso bg-avisoClaro p-4 text-base text-tinta">
            Tu cliente lo escanea con <b>EFDI o la cámara de su celular</b>, escribe cuánto paga y lo aprueba en su banco. Es <b>otro QR</b>, distinto del QR del mostrador.
          </div>
          <div>
            <label htmlFor="negocio-qr" className="text-lg font-bold text-tinta">Negocio</label>
            <select
              id="negocio-qr"
              value={id}
              onChange={(e) => setId(e.target.value)}
              className="mt-2 w-full rounded-2xl border-2 border-bordeFuerte bg-white px-4 py-3 text-lg text-tinta outline-none focus:border-naranja"
            >
              {MERCHANTS.map((m) => (
                <option key={m.id} value={m.id}>{m.nombre}</option>
              ))}
            </select>
            <p className="mt-1 text-sm text-tintaSuave">En la demo hay tres negocios de ejemplo con catálogo.</p>
          </div>
          <figure className="rounded-3xl border border-borde bg-white p-5 text-center">
            {imagen ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={imagen} alt={`QR para pagar a ${negocio.nombre} con EFDI`} className="mx-auto aspect-square w-64 max-w-full" />
            ) : (
              <div aria-busy="true" className="mx-auto aspect-square w-64 max-w-full rounded-2xl bg-melonClaro" />
            )}
            <figcaption className="mt-3 break-all text-sm text-tintaSuave">{liga}</figcaption>
          </figure>
          <BigButton onClick={() => window.print()}><ConIcono icono={Printer}>Imprimir</ConIcono></BigButton>
          <BigButton onClick={descargar} variante="secundario"><ConIcono icono={Download}>Descargar imagen</ConIcono></BigButton>
        </div>
        <BottomNav />
      </div>

      {/* Solo al imprimir: hoja para el cliente. */}
      {imagen && (
        <div className="letrero-impresion">
          <div style={{ fontFamily: "var(--font-cuerpo), system-ui, sans-serif", color: COLOR.tinta, textAlign: "center" }}>
            <div style={{ background: COLOR.accion, color: COLOR.blanco, padding: "18px 12px", borderRadius: 16 }}>
              <p style={{ fontSize: 34, fontWeight: 800, margin: "0 0 6px" }}>{negocio.nombre}</p>
              <p style={{ fontSize: 52, fontWeight: 800, margin: 0, lineHeight: 1.05 }}>Paga con EFDI</p>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={imagen} alt="" style={{ width: "11cm", height: "11cm", margin: "24px auto 0", display: "block" }} />
            <p style={{ fontSize: 26, fontWeight: 700, margin: "20px 0 0" }}>Escanéalo con la cámara de tu celular o con EFDI.</p>
            <p style={{ fontSize: 22, margin: "10px 0 0" }}>Escribe cuánto pagas y apruébalo en tu banco con tu huella.</p>
            <p style={{ fontSize: 13, color: COLOR.tintaSuave, marginTop: 24 }}>EFDI · Efectivo Digital</p>
          </div>
        </div>
      )}
    </div>
  );
}
