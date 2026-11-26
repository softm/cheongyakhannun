import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("분양한눈 AdFit 단위를 재사용하지 않고 신규 등록 전 비활성화한다", async () => {
  const config = await read("public/adfit-config.js");
  const units = [...config.matchAll(/unit:\s*"(DAN-[^"]+)"/g)].map((match) => match[1]);
  assert.equal(units.length, 0, "청약한눈 전용으로 발급되지 않은 AdFit ID를 넣으면 안 됩니다.");
  assert.match(config, /enabled:\s*false/);
  assert.doesNotMatch(config, /DAN-iRADVNYvQvGxjcdU|DAN-jT5C5ojnNK2xQIkp/);
  assert.match(config, /hostname:\s*"softm\.github\.io"/);
  assert.match(config, /pathname:\s*"\/cheongyakhannun\/"/);
  assert.match(config, /AdMobNative\\\/1/);
});

test("AdFit은 지연 요청하고 실패 시 광고와 빈 공간을 제거한다", async () => {
  const adfit = await read("public/js/adfit.js");
  const styles = await read("public/styles.css");
  assert.match(adfit, /new IntersectionObserver/);
  assert.match(adfit, /document\.hidden/);
  assert.match(adfit, /dataset\.adOnfail/);
  assert.match(adfit, /10_000/);
  assert.match(adfit, /shell\.remove\(\)/);
  assert.match(adfit, /--adfit-bottom-ad-space/);
  assert.match(styles, /min-height:48px/);
  assert.match(styles, /body\.adfit-bottom-ad-active \.bottom-nav/);
});

test("빌드 자산과 웹 광고 진입점을 연결한다", async () => {
  const [build, app] = await Promise.all([
    read("scripts/build.mjs"),
    read("public/js/app.js")
  ]);
  assert.match(build, /"adfit-config\.js"/);
  assert.match(app, /mountBottomAd\(\)/);
  assert.doesNotMatch(app, /showAdPrivacyOptions/);
});
