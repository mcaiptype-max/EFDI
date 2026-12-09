// EFDI — Tienda de un negocio (modo Compro).
// Se llega desde la lista de negocios o escaneando el QR de la tienda
// (/t/<id>). Productos con + y −; abajo, el pedido y su total. Si el
// precio ya se acordó en el puesto, "Pagar un monto" salta el catálogo.
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { getMerchant, getProducts, mxn } from "@/lib/data";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import type { CartItem } from "@/lib/types";
import { TRAZO } from "@/components/Icono";
import { iconoCategoria } from "@/components/IconoNegocio";
import { guardarModo, KEY_CARRITO, type CarritoGuardado } from "@/lib/comprador";
import { HandCoins, Minus, Plus } from "lucide-react";

export default function NegocioPage({ params }: { params: { id: string } }) {
  const merchant = getMerchant(params.id);
  const products = getProducts(params.id);
  const router = useRouter();
  const [carrito, setCarrito] = useState<CartItem[]>([]);

  // Si regresas del pedido, tu carrito sigue ahí (antes se vaciaba).
  useEffect(() => {
    guardarModo("compro");
    try {
      const raw = sessionStorage.getItem(KEY_CARRITO);
      const c = raw ? (JSON.parse(raw) as CarritoGuardado) : null;
      if (c && c.merchantId === params.id && !c.montoLibre) setCarrito(c.items);
    } catch {
      /* carrito dañado: se empieza vacío */
    }
  }, [params.id]);

  const total = useMemo(() => carrito.reduce((s, i) => s + i.product.precio * i.cantidad, 0), [carrito]);
  const piezas = carrito.reduce((s, i) => s + i.cantidad, 0);

  if (!merchant) {
    return (
      <div>
        <Header titulo="No encontramos esa tienda" subtitulo="Puede que el código esté dañado o el negocio ya no esté en EFDI." />
        <div className="space-y-3 px-5 pt-5">
          <BigButton href="/compro/escanear">Escanear otra vez</BigButton>
          <BigButton href="/compro" variante="secundario">Ver negocios</BigButton>
        </div>
        <BottomNav />
      </div>
    );
  }

  function cambiar(productId: string, delta: number) {
    setCarrito((prev) => {
      const item = prev.find((i) => i.product.id === productId);
      const product = products.find((p) => p.id === productId)!;
      if (!item && delta > 0) return [...prev, { product, cantidad: 1 }];
      return prev
        .map((i) => (i.product.id === productId ? { ...i, cantidad: i.cantidad + delta } : i))
        .filter((i) => i.cantidad > 0);
    });
  }

  function continuar(montoLibre = false) {
    const guardado: CarritoGuardado = montoLibre
      ? { merchantId: merchant!.id, items: [], total: 0, montoLibre: true }
      : { merchantId: merchant!.id, items: carrito, total };
    sessionStorage.setItem(KEY_CARRITO, JSON.stringify(guardado));
    router.push("/carrito");
  }

  return (
    <div>
      <Header titulo={merchant.nombre} subtitulo={`${merchant.descripcion.replace(/\.+$/, "")}. ${merchant.ciudad}.`} />
      <div className="space-y-4 px-5 pt-5">
        <button
          type="button"
          onClick={() => continuar(true)}
          className="flex w-full items-center gap-3 rounded-3xl border-2 border-bordeFuerte bg-white px-4 py-3 text-left transition-transform duration-150 ease-out active:scale-[0.99]"
        >
          <HandCoins aria-hidden size={28} strokeWidth={TRAZO} className="shrink-0 text-naranjaOscuro" />
          <span className="min-w-0">
            <span className="block text-lg font-bold text-tinta">Pagar un monto</span>
            <span className="block text-sm text-tintaSuave">Si ya acordaste el precio en el puesto</span>
          </span>
        </button>

        <section aria-labelledby="titulo-productos">
          <h2 id="titulo-productos" className="text-xl font-bold text-tinta">O arma tu pedido</h2>
          <ul className="mt-3 divide-y divide-borde overflow-hidden rounded-3xl border border-borde bg-white">
            {products.map((p) => {
              const enCarrito = carrito.find((i) => i.product.id === p.id)?.cantidad ?? 0;
              const IconoProducto = iconoCategoria(p.categoria);
              return (
                <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-melonClaro text-naranjaOscuro">
                    <IconoProducto aria-hidden size={26} strokeWidth={TRAZO} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold leading-snug text-tinta">{p.nombre}</p>
                    <p className="text-sm text-tintaSuave">
                      <span className="font-bold tabular-nums text-tinta">{mxn(p.precio)}</span> por {p.unidad}
                    </p>
                  </div>
                  {enCarrito === 0 ? (
                    <button
                      type="button"
                      aria-label={`Agregar ${p.nombre}`}
                      onClick={() => cambiar(p.id, 1)}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-naranja text-white transition-transform duration-150 ease-out active:scale-[0.94]"
                    >
                      <Plus aria-hidden size={22} strokeWidth={2.5} />
                    </button>
                  ) : (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        aria-label={`Quitar uno de ${p.nombre}`}
                        onClick={() => cambiar(p.id, -1)}
                        className="flex h-11 w-11 items-center justify-center rounded-full bg-melonClaro text-naranjaOscuro transition-transform duration-150 ease-out active:scale-[0.94]"
                      >
                        <Minus aria-hidden size={22} strokeWidth={2.5} />
                      </button>
                      <span aria-live="polite" className="w-7 text-center text-xl font-bold tabular-nums">
                        {enCarrito}
                      </span>
                      <button
                        type="button"
                        aria-label={`Agregar uno más de ${p.nombre}`}
                        onClick={() => cambiar(p.id, 1)}
                        className="flex h-11 w-11 items-center justify-center rounded-full bg-naranja text-white transition-transform duration-150 ease-out active:scale-[0.94]"
                      >
                        <Plus aria-hidden size={22} strokeWidth={2.5} />
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <p className="text-center text-sm text-tintaSuave">
          ¿No es esta tienda? <Link href="/compro/escanear" className="font-bold text-naranjaOscuro underline underline-offset-4">Escanear otra</Link>
        </p>

        {/* Espacio para que la barra del pedido no tape el último producto. */}
        {total > 0 && <div aria-hidden className="h-28" />}
      </div>

      {total > 0 && (
        <div className="fixed inset-x-0 bottom-[84px] z-30 mx-auto max-w-md px-4">
          <button
            type="button"
            onClick={() => continuar(false)}
            className="flex w-full items-center justify-between gap-3 rounded-3xl bg-tinta px-5 py-4 text-left text-white shadow-lg transition-transform duration-150 ease-out active:scale-[0.99]"
          >
            <span>
              <span className="block text-base">Tu pedido: {piezas} {piezas === 1 ? "pieza" : "piezas"}</span>
              <span className="block font-display text-2xl font-extrabold tabular-nums">{mxn(total)}</span>
            </span>
            <span className="rounded-full bg-melon px-4 py-2 text-lg font-bold text-tinta">Continuar</span>
          </button>
        </div>
      )}
      <BottomNav />
    </div>
  );
}
