// Pruebas de lib/limite.ts: el límite contra spam.
import { test } from "node:test";
import assert from "node:assert/strict";
import { revisarLimite, deOtroSitio, huella, mensajeEspera } from "../lib/limite";

test("límite: deja pasar 3 y frena la cuarta dentro de la ventana", () => {
  const t0 = 1_000_000;
  for (let i = 0; i < 3; i++) assert.equal(revisarLimite("cel:a", 3, 600_000, t0 + i).permitido, true);
  const cuarta = revisarLimite("cel:a", 3, 600_000, t0 + 10);
  assert.equal(cuarta.permitido, false);
  assert.ok(cuarta.esperarSegundos > 590 && cuarta.esperarSegundos <= 600);
});

test("límite: al pasar la ventana se vuelve a permitir, y cada llave cuenta aparte", () => {
  const t0 = 5_000_000;
  for (let i = 0; i < 3; i++) revisarLimite("cel:b", 3, 600_000, t0);
  assert.equal(revisarLimite("cel:b", 3, 600_000, t0 + 1).permitido, false);
  assert.equal(revisarLimite("cel:c", 3, 600_000, t0 + 1).permitido, true);
  assert.equal(revisarLimite("cel:b", 3, 600_000, t0 + 600_001).permitido, true);
});

test("origen: rechaza peticiones de otra página, acepta la propia y las sin Origin", () => {
  const req = (origin?: string) => new Request("https://efdi.vercel.app/api/x", { method: "POST", headers: { host: "efdi.vercel.app", ...(origin ? { origin } : {}) } });
  assert.equal(deOtroSitio(req("https://efdi.vercel.app")), false);
  assert.equal(deOtroSitio(req("https://sitio-ajeno.com")), true);
  assert.equal(deOtroSitio(req()), false);
});

test("el celular se cuenta por huella, no por número", () => {
  assert.notEqual(huella("2221234567"), "2221234567");
  assert.equal(huella("2221234567"), huella("2221234567"));
  assert.match(mensajeEspera(540, "solicitudes de pago"), /Espera 9 minutos/);
});
