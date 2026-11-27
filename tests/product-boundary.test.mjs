import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("청약한눈 운영 식별자는 분양한눈과 분리된다", async () => {
  const [index, app, manifestText, worker, config] = await Promise.all([
    read("public/index.html"), read("public/js/app.js"), read("public/manifest.webmanifest"), read("public/sw.js"), read("public/adfit-config.js")
  ]);
  const manifest = JSON.parse(manifestText);
  assert.equal(manifest.id, "/cheongyakhannun/");
  assert.equal(manifest.scope, "/cheongyakhannun/");
  assert.match(worker, /cheongyakhannun-shell-/);
  assert.match(app, /cheongyakhannun:saved:v1/);
  assert.match(config, /매체\(NKw\)/);
  assert.doesNotMatch(config, /DAN-iRADVNYvQvGxjcdU|DAN-jT5C5ojnNK2xQIkp/);
  assert.match(index, /분양한눈/);
});
