// Pruebas de lib/pey.ts: validaciones del cobro y firma del webhook de Pey.
// Correr: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  validarCobro,
  validarCobroCelular,
  limpiarCelular,
  verificarFirmaWebhook,
  esPagoCompletado,
} from "../lib/pey";

test("validarCobro: monto libre (0) del QR del mostrador es válido", () => {
  assert.equal(validarCobro(0, "Pago en mostrador"), null);
});

test("validarCobro: rechaza negativos, más de $20,000 y concepto vacío o largo", () => {
  assert.ok(validarCobro(-5, "x"));
  assert.ok(validarCobro(Number.NaN, "x"));
  assert.ok(validarCobro(20000.01, "x"));
  assert.ok(validarCobro(50, "   "));
  assert.ok(validarCobro(50, "a".repeat(41)));
  assert.equal(validarCobro(20000, "a".repeat(40)), null);
});

test("cobro al celular: 10 dígitos, quita +52 y exige monto mayor a 0", () => {
  assert.equal(limpiarCelular("+52 222 123 4567"), "2221234567");
  assert.equal(limpiarCelular("222-123-4567"), "2221234567");
  assert.equal(validarCobroCelular(75, "2221234567", "Manzanas"), null);
  assert.ok(validarCobroCelular(0, "2221234567", "Manzanas"));
  assert.ok(validarCobroCelular(75, "22212345", "Manzanas"));
  assert.ok(validarCobroCelular(75, "2221234567", ""));
});

// Firma estilo Standard Webhooks, como la manda Pey.
const SECRETO = "whsec_" + Buffer.from("secreto-de-prueba-efdi").toString("base64");
function firmar(id: string, ts: string, cuerpo: string): string {
  const clave = Buffer.from(SECRETO.slice("whsec_".length), "base64");
  return "v1," + createHmac("sha256", clave).update(`${id}.${ts}.${cuerpo}`, "utf8").digest("base64");
}
const ahora = () => String(Math.floor(Date.now() / 1000));
const cuerpo = JSON.stringify({ type: "codi.qr.payment_received", amount: 75, codiQrId: "01ABC" });

test("webhook: acepta una firma correcta", () => {
  const ts = ahora();
  const r = verificarFirmaWebhook(cuerpo, { id: "msg_1", timestamp: ts, firma: firmar("msg_1", ts, cuerpo) }, SECRETO);
  assert.equal(r.valido, true);
});

test("webhook: rechaza si cambian el monto en el cuerpo", () => {
  const ts = ahora();
  const firma = firmar("msg_1", ts, cuerpo);
  const alterado = cuerpo.replace('"amount":75', '"amount":7500');
  assert.equal(verificarFirmaWebhook(alterado, { id: "msg_1", timestamp: ts, firma }, SECRETO).valido, false);
});

test("webhook: rechaza firmas con otro secreto, sin cabeceras o viejas (replay)", () => {
  const ts = ahora();
  const otra = "whsec_" + Buffer.from("otro").toString("base64");
  assert.equal(verificarFirmaWebhook(cuerpo, { id: "msg_1", timestamp: ts, firma: firmar("msg_1", ts, cuerpo) }, otra).valido, false);
  assert.equal(verificarFirmaWebhook(cuerpo, { id: "msg_1", timestamp: ts, firma: "" }, SECRETO).valido, false);
  const viejo = String(Math.floor(Date.now() / 1000) - 3600);
  assert.equal(verificarFirmaWebhook(cuerpo, { id: "msg_1", timestamp: viejo, firma: firmar("msg_1", viejo, cuerpo) }, SECRETO).valido, false);
});

test("webhook: solo cuenta como pagado un evento de pago recibido", () => {
  assert.equal(esPagoCompletado({ type: "codi.qr.payment_received" }), true);
  assert.equal(esPagoCompletado({ type: "codi.pn.payment_received" }), true);
  assert.equal(esPagoCompletado({ type: "codi.qr.created" }), false);
});
