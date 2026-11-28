import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { normaliseApplyhomeRow, normaliseLhRow, parseLhSupplyPlan, parseShBoard, SH_BOARDS, dedupeNotices } from "../scripts/sources.mjs";

const applyhomeRow = JSON.parse(await readFile(new URL("./fixtures/applyhome-row.json", import.meta.url), "utf8"));
const shHtml = await readFile(new URL("./fixtures/sh-board.html", import.meta.url), "utf8");

test("청약홈 공고의 일정과 지역을 공통 계약으로 정규화한다", () => {
  const notice = normaliseApplyhomeRow(applyhomeRow, "민간분양");
  assert.equal(notice.id, "applyhome:민간분양:2026000123:2026000123:테스트 로즈 아파트");
  assert.equal(notice.region, "서울");
  assert.equal(notice.district, "서초구");
  assert.equal(notice.applyStart, "2026-11-25");
  assert.equal(notice.applyEnd, "2026-11-27");
  assert.equal(notice.totalUnits, 120);
  assert.ok(notice.tags.includes("분양가상한제"));
});

test("LH 공고의 기관·유형·마감일을 정규화한다", () => {
  const notice = normaliseLhRow({
    PAN_ID: "LH-1", PAN_NM: "고양 행복주택", UPP_AIS_TP_NM: "임대주택", AIS_TP_CD_NM: "행복주택",
    CNP_CD_NM: "경기도", PAN_NT_ST_DT: "2026.11.20", CLSG_DT: "2026.12.01", PAN_SS: "접수중", DTL_URL: "https://apply.lh.or.kr/detail"
  });
  assert.equal(notice.source, "lh");
  assert.equal(notice.region, "경기");
  assert.equal(notice.type, "공공임대");
  assert.equal(notice.applyEnd, "2026-12-01");
});

test("LH 공급계획을 지구·월별로 묶고 3기 신도시로 분류한다", () => {
  const html = `<table><tbody>
    <tr><td>공공분양</td><td>경기도</td><td>남양주왕숙2 A01</td><td>812</td><td>59</td><td>538</td><td>2026년12월</td><td>경기북부지역본부</td><td>'21년 사전청약(2차)</td></tr>
    <tr><td>공공분양</td><td>경기도</td><td>남양주왕숙2 A01</td><td>812</td><td>84</td><td>274</td><td>2026년12월</td><td>경기북부지역본부</td><td>'21년 사전청약(2차)</td></tr>
  </tbody></table>`;
  const plans = parseLhSupplyPlan(html);
  assert.equal(plans.length, 1);
  assert.equal(plans[0].dataKind, "supply_plan");
  assert.equal(plans[0].supplyUnits, 812);
  assert.deepEqual(plans[0].supplyAreas, [59, 84]);
  const enriched = dedupeNotices(plans)[0];
  assert.equal(enriched.program, "third-new-town");
  assert.equal(enriched.programDistrictId, "namyangju-wangsuk");
  assert.deepEqual(enriched.tags.slice(0, 2), ["3기 신도시", "남양주 왕숙·왕숙2"]);
});

test("통합 행정구역은 법정 약칭 광주특별시로 정규화한다", () => {
  const applyhome = normaliseApplyhomeRow({
    HOUSE_MANAGE_NO: "GJ-1", PBLANC_NO: "GJ-1", HOUSE_NM: "광주 테스트 단지",
    HSSPLY_ADRES: "전남광주통합특별시 광산구 하산동", SUBSCRPT_AREA_CODE_NM: "전남광주통합특별시"
  }, "민간분양");
  const lh = normaliseLhRow({ PAN_ID: "GJ-2", PAN_NM: "광주 공공분양", CNP_CD_NM: "전남광주통합" });
  assert.equal(applyhome.region, "광주특별시");
  assert.equal(lh.region, "광주특별시");
});

test("SH 게시판에서 모집공고만 추출하고 결과 공지는 제외한다", () => {
  const notices = parseShBoard(shHtml, SH_BOARDS[1]);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].id, "sh:9001");
  assert.equal(notices[0].region, "서울");
  assert.match(notices[0].officialUrl, /seq=9001/);
});

test("동일한 공고 ID는 마지막 값 하나만 유지한다", () => {
  const notices = dedupeNotices([{ id: "x", title: "이전", tags: [] }, { id: "x", title: "최신", tags: ["청년", "청년"] }]);
  assert.equal(notices.length, 1);
  assert.equal(notices[0].title, "최신");
  assert.deepEqual(notices[0].tags, ["청년"]);
});

test("판교대장지구를 부천대장 3기 신도시로 잘못 분류하지 않는다", () => {
  const [notice] = dedupeNotices([{ id: "pangyo", title: "판교대장지구 분양", region: "경기", district: "성남시", tags: [] }]);
  assert.equal(notice.program, undefined);
});

