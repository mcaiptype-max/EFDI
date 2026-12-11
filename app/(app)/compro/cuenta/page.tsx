// EFDI — Mi cuenta para pagar (modo Compro).
// Solo nombre, celular y (opcional) banco, guardados en ESTE celular.
// EFDI no conecta tu cuenta ni guarda CLABE, tarjeta o contraseñas: el
// pago siempre se aprueba en la app de tu banco.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import BigButton from "@/components/BigButton";
import { BottomNav, Header } from "@/components/Header";
import { BANCOS, borrarCuenta, celularBonito, guardarCuenta, guardarModo, leerCuenta, type CuentaCompra } from "@/lib/comprador";
import { CircleCheck, ShieldCheck, Store } from "lucide-react";
import { ConIcono, TRAZO } from "@/components/Icono";

const CAMPO =
  "mt-2 w-full rounded-2xl border-2 border-bordeFuerte bg-white px-4 py-3 text-lg text-tinta outline-none focus:border-naranja";

export default function MiCuenta() {
  const router = useRouter();
  const [guardada, setGuardada] = useState<CuentaCompra | null>(null);
  const [nombre, setNombre] = useState("");
  const [celular, setCelular] = useState("");
  const [banco, setBanco] = useState("");
  const [error, setError] = useState("");
  const [listo, setListo] = useState(false);

  useEffect(() => {
    const c = leerCuenta();
    setGuardada(c);
    if (c) {
      setNombre(c.nombre);
      setCelular(c.celular);
      setBanco(c.banco ?? "");
    }
  }, []);

  function guardar(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setListo(false);
    const limpio = celular.replace(/[^0-9]/g, "");
    if (!nombre.trim()) return setError("Escribe tu nombre.");
    if (!/^[0-9]{10}$/.test(limpio)) return setError("Escribe tu celular de 10 dígitos, sin +52.");
    const c: CuentaCompra = { nombre: nombre.trim(), celular: limpio, banco: banco || undefined };
    guardarCuenta(c);
    setGuardada(c);
    setCelular(limpio);
    setListo(true);
  }

  function olvidar() {
    borrarCuenta();
    setGuardada(null);
    setNombre("");
    setCelular("");
    setBanco("");
    setListo(false);
  }

  function irAVentas() {
    guardarModo("vendo");
    router.push("/app");
  }

  return (
    <div>
      <Header titulo="Mi cuenta para pagar" subtitulo="Tu celular recibe las solicitudes de cobro de tu banco." />
      <form onSubmit={guardar} className="space-y-4 px-5 pt-5" noValidate>
        <div>
          <label htmlFor="cuenta-nombre" className="text-lg font-bold text-tinta">Tu nombre</label>
          <input id="cuenta-nombre" value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="given-name" placeholder="Ej: Ana" className={CAMPO} />
          <p className="mt-1 text-sm text-tintaSuave">El negocio ve quién le pagó.</p>
        </div>
        <div>
          <label htmlFor="cuenta-celular" className="text-lg font-bold text-tinta">Tu celular</label>
          <input
            id="cuenta-celular"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            maxLength={14}
            value={celular}
            onChange={(e) => setCelular(e.target.value)}
            placeholder="10 dígitos"
            aria-describedby="cuenta-ayuda-celular"
            className={`${CAMPO} tabular-nums`}
          />
          <p id="cuenta-ayuda-celular" className="mt-1 text-sm text-tintaSuave">
            Para recibir la solicitud, tu banco debe tener CoDi activado con este número.
          </p>
        </div>
        <div>
          <label htmlFor="cuenta-banco" className="text-lg font-bold text-tinta">
            Tu banco <span className="font-normal text-tintaSuave">(opcional)</span>
          </label>
          <select id="cuenta-banco" value={banco} onChange={(e) => setBanco(e.target.value)} className={CAMPO}>
            <option value="">Prefiero no decir</option>
            {BANCOS.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
          <p className="mt-1 text-sm text-tintaSuave">Solo para decirte dónde te va a llegar la solicitud.</p>
        </div>

        {error && <p role="alert" className="rounded-2xl bg-peligroClaro p-3 font-bold text-peligro">{error}</p>}
        {listo && guardada && (
          <p role="status" className="rounded-2xl bg-dineroClaro p-3 font-bold text-dinero">
            <ConIcono icono={CircleCheck} className="!justify-start">
              Listo. Te llegará a {celularBonito(guardada.celular)}.
            </ConIcono>
          </p>
        )}

        <BigButton type="submit">{guardada ? "Guardar cambios" : "Guardar"}</BigButton>

        <div className="rounded-3xl bg-white p-4 text-base text-tinta">
          <p className="font-bold">
            <ConIcono icono={ShieldCheck} className="!justify-start">Lo que EFDI no guarda</ConIcono>
          </p>
          <p className="mt-1 text-tintaSuave">
            Ni tu CLABE, ni tu tarjeta, ni tus contraseñas. Cada pago lo apruebas tú en la app de tu banco, y el
            dinero va directo de tu cuenta al negocio.
          </p>
        </div>

        {guardada && (
          <button
            type="button"
            onClick={olvidar}
            className="min-h-[48px] w-full rounded-2xl px-4 text-base font-bold text-peligro underline underline-offset-4 transition-colors duration-150 active:bg-peligro/5"
          >
            Borrar mis datos de este celular
          </button>
        )}
        {/* Igual que en Ajustes (Vendo): el cambio de modo vive aquí, no en Inicio. */}
        <button
          type="button"
          onClick={irAVentas}
          className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-3xl border-2 border-bordeFuerte bg-white px-4 text-lg font-bold text-tinta transition-transform duration-150 ease-out active:scale-[0.98]"
        >
          <Store aria-hidden size={22} strokeWidth={TRAZO} />
          Cambiar a modo Vendo
        </button>
        <a
          href="/"
          className="flex min-h-[48px] items-center justify-center text-base font-bold text-naranjaOscuro underline underline-offset-4"
        >
          Ver la presentación de EFDI
        </a>
      </form>
      <BottomNav />
    </div>
  );
}
