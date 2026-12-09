// Live-cam list checks. Run: npm run test:cams
import assert from "node:assert/strict";
import { CAMS, CAM_AREAS, OPERATORS, camsNear, camKm } from "../src/data/cams";
import { ALL_LAND } from "../src/where";

let n = 0; const ok = (name: string, f: () => void) => { f(); n++; console.log("✓", name); };

ok("every camera has a unique id, https link, known operator and area", () => {
  const ids = new Set<string>();
  for (const c of CAMS) {
    assert.ok(!ids.has(c.id), `duplicate id ${c.id}`); ids.add(c.id);
    assert.match(c.url, /^https:\/\//, `${c.id} must be https`);
    assert.ok(c.op in OPERATORS, `${c.id} operator`); assert.ok(c.area in CAM_AREAS, `${c.id} area`);
    assert.ok(c.name.length > 3 && c.view.length > 3);
  }
});
ok("cameras sit around Port Phillip and Western Port (not a typo'd coordinate)", () => {
  for (const c of CAMS) assert.ok(c.lat < -37.7 && c.lat > -38.5 && c.lon > 144.3 && c.lon < 145.3, `${c.id} ${c.lat},${c.lon}`);
});
ok("Boating Vic links are ramp pages on boating.vic.gov.au", () => {
  for (const c of CAMS.filter((x) => x.op === "bv")) assert.match(c.url, /^https:\/\/www\.boating\.vic\.gov\.au\/ramps\/a15[0-9A-Za-z]{15}$/, c.id);
});
ok("nearest camera is sensible and respects the distance limit", () => {
  const rye = ALL_LAND.find((s) => s.id === "rye-pier")!; const r = camsNear(rye, 5, 2);
  assert.equal(r[0].cam.id, "bv-6rrqak"); assert.ok(r[0].km < 3);
  const mp = ALL_LAND.find((s) => s.id === "mornington-pier")!; assert.ok(camsNear(mp, 5, 3).some((x) => x.cam.id === "myc-harbour"));
  assert.equal(camsNear({ lat: -36.5, lon: 146 }, 5, 2).length, 0);
  assert.ok(camsNear(rye, 5, 2).every((x) => x.km <= 5));
});
ok("distance wording", () => { assert.equal(camKm(0.4), "less than 1 km away"); assert.equal(camKm(2.34), "about 2.3 km away"); assert.equal(camKm(14.6), "about 15 km away"); });
console.log(`${n} live-cam checks passed`);
