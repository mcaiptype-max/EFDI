// Prueba de seguridad de /api/pagos/guardar (crearPago en lib/db.ts):
// nadie puede inventar un pago "pagado" ni cambiar el monto de un cobro.
// Usa una base de datos simulada (imita la API REST de Supabase).
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import type { AddressInfo } from "node:net";

type Fila = Record<string, unknown>;
const tablas: Record<string, Fila[]> = { payments: [], merchants: [] };
let servidor: http.Server;

function filtros(url: URL): [string, string][] {
  const out: [string, string][] = [];
  url.searchParams.forEach((v, k) => {
    if (["select", "order", "limit", "on_conflict", "columns"].includes(k)) return;
    if (v.startsWith("eq.")) out.push([k, v.slice(3)]);
  });
  return out;
}
const coincide = (f: Fila, fs: [string, string][]) => fs.every(([k, v]) => String(f[k]) === v);

before(async () => {
  servidor = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://x");
    const tabla = url.pathname.split("/").pop() ?? "";
    let cuerpo = "";
    req.on("data", (c) => (cuerpo += c));
    req.on("end", () => {
      const lista = (tablas[tabla] ??= []);
      let filas: Fila[] = [];
      if (req.method === "GET") filas = lista.filter((f) => coincide(f, filtros(url)));
      if (req.method === "POST") {
        const nuevas = ([] as Fila[]).concat(JSON.parse(cuerpo || "{}"));
        nuevas.forEach((f) => lista.push({ ...f }));
        filas = nuevas;
      }
      if (req.method === "PATCH") {
        const cambios = JSON.parse(cuerpo || "{}");
        filas = lista.filter((f) => coincide(f, filtros(url)));
        filas.forEach((f) => Object.assign(f, cambios));
      }
      const objeto = String(req.headers.accept ?? "").includes("vnd.pgrst.object");
      res.setHeader("Content-Type", "application/json");
      if (objeto) {
        if (filas.length !== 1) { res.statusCode = 406; res.end(JSON.stringify({ code: "PGRST116", message: "0 filas" })); return; }
        res.end(JSON.stringify(filas[0]));
        return;
      }
      res.end(JSON.stringify(filas));
    });
  });
  await new Promise<void>((r) => servidor.listen(0, "127.0.0.1", r));
  const { port } = servidor.address() as AddressInfo;
  process.env.NEXT_PUBLIC_SUPABASE_URL = `http://127.0.0.1:${port}`;
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = "anon";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
});
after(() => servidor.close());

const pago = (extra: Fila) => ({ concept: "x", amount: 1, status: "pendiente", modo: "real", createdAt: new Date().toISOString(), ...extra });

test("un pago nuevo siempre entra pendiente, aunque digan que ya está pagado", async () => {
  const { crearPago } = await import("../lib/db");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await crearPago(pago({ id: "QP-01ABC-FALSO", amount: 5000, status: "pagado", paidAt: new Date().toISOString() }) as any);
  const fila = tablas.payments.find((f) => f.folio === "QP-01ABC-FALSO");
  assert.equal(fila?.status, "pendiente");
  assert.equal(fila?.paid_at, null);
});

test("no se puede cambiar el monto de un cobro pendiente; solo su QR", async () => {
  const { crearPago } = await import("../lib/db");
  tablas.payments.push({ folio: "SC-20261211-0007", amount: 85, concept: "2 kg de fresa", status: "pendiente", pey_id: "qr-viejo", qr_string: "viejo", order_id: null });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await crearPago(pago({ id: "SC-20261211-0007", amount: 8500, concept: "otro", status: "pagado", peyId: "qr-nuevo", qrString: "nuevo" }) as any);
  const fila = tablas.payments.find((f) => f.folio === "SC-20261211-0007");
  assert.equal(fila?.amount, 85);
  assert.equal(fila?.concept, "2 kg de fresa");
  assert.equal(fila?.status, "pendiente");
  assert.equal(fila?.pey_id, "qr-nuevo"); // regenerar un QR vencido sí funciona
});

test("un pago ya pagado no se toca", async () => {
  const { crearPago } = await import("../lib/db");
  tablas.payments.push({ folio: "SC-20261211-0003", amount: 50, concept: "Manzanas", status: "pagado", pey_id: "qr-x", paid_at: "2026-12-11T10:00:00Z" });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await crearPago(pago({ id: "SC-20261211-0003", amount: 1, status: "pendiente", peyId: "otro" }) as any);
  const fila = tablas.payments.find((f) => f.folio === "SC-20261211-0003");
  assert.deepEqual([fila?.status, fila?.amount, fila?.pey_id], ["pagado", 50, "qr-x"]);
});

// --- Llave del negocio: solo el celular que creó el QR ve sus cobros ---

test("un QR nuevo recibe su llave; en la base solo queda la huella", async () => {
  const { registrarQrFijo } = await import("../lib/db");
  const r = await registrarQrFijo({ id: "QR-1", peyId: "IDC-NUEVO", concept: "Pago en mostrador", modo: "real", negocio: "Frutas El Güero" });
  assert.equal(r.ok, true);
  assert.ok(r.llave && r.llave.length >= 20);
  const fila = tablas.qr_fijo.find((f) => f.pey_id === "IDC-NUEVO");
  assert.ok(fila?.llave_hash);
  assert.notEqual(fila?.llave_hash, r.llave);
});

test("otro celular sin la llave no puede tomar el QR ni ver sus cobros", async () => {
  const { registrarQrFijo, verificarLlaveQr } = await import("../lib/db");
  const dueno = await registrarQrFijo({ id: "QR-2", peyId: "IDC-DUENO", concept: "x", modo: "real" });
  const intruso = await registrarQrFijo({ id: "QR-X", peyId: "IDC-DUENO", concept: "x", modo: "real", negocio: "Otro" });
  assert.equal(intruso.ajeno, true);
  assert.equal(await verificarLlaveQr("IDC-DUENO", null), "negado");
  assert.equal(await verificarLlaveQr("IDC-DUENO", "llave-inventada"), "negado");
  assert.equal(await verificarLlaveQr("IDC-DUENO", dueno.llave ?? ""), "ok");
  const otraVez = await registrarQrFijo({ id: "QR-2", peyId: "IDC-DUENO", concept: "x", modo: "real" }, dueno.llave);
  assert.equal(otraVez.ok, true);
});

test("un QR de antes de las llaves se liga al primer celular que lo abre", async () => {
  const { registrarQrFijo, verificarLlaveQr } = await import("../lib/db");
  (tablas.qr_fijo ??= []).push({ id: "QR-VIEJO", pey_id: "IDC-VIEJO", concept: "x", modo: "real", negocio: "Frutas El Güero", llave_hash: null });
  assert.equal(await verificarLlaveQr("IDC-VIEJO", null), "negado");
  const r = await registrarQrFijo({ id: "QR-VIEJO", peyId: "IDC-VIEJO", concept: "x", modo: "real" });
  assert.ok(r.llave);
  assert.equal(await verificarLlaveQr("IDC-VIEJO", r.llave ?? ""), "ok");
});

test("un pago al QR fijo confirmado por el webhook de Pey queda pagado y aparece en Mi QR", async () => {
  const { crearPagoQrFijo } = await import("../lib/db");
  const nuevo = await crearPagoQrFijo({ peyId: "35ff2e309d", transactionId: "01M9SJC1X4ESSSGW375V22EH12", amount: 20, concept: "Pago en mostrador" });
  const fila = tablas.payments.find((f) => f.folio === "SC-QF-GW375V22EH12");
  assert.equal(fila?.status, "pagado");
  assert.equal(fila?.amount, 20);
  assert.ok(fila?.paid_at);
  assert.equal(nuevo?.status, "pagado");
  // Si Pey reintenta el mismo aviso, no se duplica
  await crearPagoQrFijo({ peyId: "35ff2e309d", transactionId: "01M9SJC1X4ESSSGW375V22EH12", amount: 20, concept: "Pago en mostrador" });
  assert.equal(tablas.payments.filter((f) => f.folio === "SC-QF-GW375V22EH12").length, 1);
});

test("si un pago al QR fijo quedó pendiente, el reintento de Pey lo confirma", async () => {
  const { crearPagoQrFijo } = await import("../lib/db");
  tablas.payments.push({ folio: "SC-QF-PENDIENTE001", pey_id: "qr-x", amount: 20, concept: "x", status: "pendiente", paid_at: null });
  await crearPagoQrFijo({ peyId: "qr-x", transactionId: "ZZZZPENDIENTE001", amount: 20, concept: "x" });
  const fila = tablas.payments.find((f) => f.folio === "SC-QF-PENDIENTE001");
  assert.equal(fila?.status, "pagado");
  assert.ok(fila?.paid_at);
});
