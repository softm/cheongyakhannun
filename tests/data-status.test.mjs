import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const root = new URL("../public/", import.meta.url);

test("데이터 현황 페이지는 모집공고와 LH 공급계획을 구분한다", async () => {
  const [html, script] = await Promise.all([
    readFile(new URL("data-status.html", root), "utf8"),
    readFile(new URL("data-status.js", root), "utf8")
  ]);
  assert.match(html, /데이터 수집 현황 — 청약한눈/);
  assert.match(html, /id="applyhome"/);
  assert.match(html, /id="lh"/);
  assert.match(html, /id="lh-plan"/);
  assert.match(html, /id="sh"/);
  assert.match(html, /공고·계획 구분/);
  assert.match(script, /data\/notices\.json/);
  assert.match(script, /envelope\.sources/);
  assert.match(script, /counts\.lh_plan/);
});
