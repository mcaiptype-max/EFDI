// Pruebas de lib/presentacion.ts: el enlace del video se convierte bien.
import { test } from "node:test";
import assert from "node:assert/strict";
import { videoParaInsertar, videoVertical } from "../lib/presentacion";

test("video: enlaces de YouTube (normal, corto, Shorts) se insertan sin rastreo", () => {
  for (const url of ["https://www.youtube.com/watch?v=abc123XYZ_-", "https://youtu.be/abc123XYZ_-", "https://youtube.com/shorts/abc123XYZ_-"]) {
    const r = videoParaInsertar(url);
    assert.ok(r?.startsWith("https://www.youtube-nocookie.com/embed/abc123XYZ_-"), `${url} -> ${r}`);
  }
  assert.equal(videoVertical("https://youtube.com/shorts/abc123XYZ_-"), true);
  assert.equal(videoParaInsertar(""), null);
});
