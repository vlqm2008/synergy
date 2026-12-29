import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { ROOT } from "./helpers/server.mjs";

// The same files, in the same order, as the workspace loads them.
const context = vm.createContext({});
for (const file of ["campuses", "scenario", "energy"]) vm.runInContext(readFileSync(join(ROOT, `js/${file}.js`), "utf8"), context, { filename: `js/${file}.js` });
const app = vm.runInContext(`({ network, manifest, defaults, balance, forecastNextMonth, monthLabel, periodLabel, toKwh, validateDataset, dataIssues, sessionDataset })`, context);

const read = (file) => readFileSync(join(ROOT, file), "utf8");
const total = (d) => d.load.reduce((sum, value) => sum + value, 0);
const codes = (issues) => Array.from(issues, (issue) => issue.code);
const copy = (value) => JSON.parse(JSON.stringify(value));

test("every dataset has a complete manifest and no mismatch", () => {
  for (const [key, d] of Object.entries(app.network)) {
    const errors = app.dataIssues(d, app.manifest[key]).filter((issue) => issue.level === "error");
    assert.deepEqual(codes(errors), [], key);
  }
  assert.deepEqual(codes(app.dataIssues(app.network.kmutnb, app.manifest.kmutnb)), ["scope-mismatch"], "Rayong pictures, Bangkok figures");
});

test("JNU shows all 44 reported months", () => {
  const d = app.network.jnu;
  assert.equal(d.history.load.length, 44);
  assert.equal(d.load.length, 44);
  assert.equal(app.periodLabel(d), "Jan 2023 – Aug 2026");
  assert.equal(total(d), 9393973);
  const year = (from) => d.history.load.slice(from, from + 12).reduce((sum, value) => sum + value, 0);
  assert.deepEqual([year(0), year(24)], [2217043, 2783653], "2023 and 2025 as in the team's reports");
  const forecast = app.forecastNextMonth(d);
  assert.deepEqual([forecast.nextMonthLabel, forecast.sampleCount, forecast.forecastKwh], ["Sep 2026", 42, 252421]);
  assert.ok(Math.abs(forecast.selectedMapePct - 8.99) < 0.01, `MAPE ${forecast.selectedMapePct}`);
});

test("missing or conflicting metadata is flagged, not merged", () => {
  const { jnu } = app.network;
  const check = (d, changes) => codes(app.validateDataset(d, { ...copy(app.manifest.jnu), ...changes }));
  assert.deepEqual(codes(app.validateDataset(jnu)), ["manifest-missing"]);
  assert.ok(check(jnu, { source: "" }).includes("metadata-missing"));
  assert.ok(check(jnu, { unit: "BTU" }).includes("unit-unknown"));
  assert.ok(check(jnu, { coverage: { start: "2026-01", end: "2026-08" } }).includes("coverage-mismatch"));
  assert.ok(check({ ...jnu, country: "Vietnam" }, {}).includes("country-mismatch"));
  assert.ok(check({ ...jnu, days: jnu.days.map(() => 30) }, {}).includes("days-mismatch"));
  assert.ok(check({ ...jnu, load: [-1, ...jnu.load.slice(1)] }, {}).includes("reading-invalid"));
});

test("units convert to kWh and unknown units are refused", () => {
  assert.equal(app.toKwh(1.5, "MWh"), 1500);
  assert.equal(app.toKwh(2, "GWh"), 2000000);
  assert.equal(app.toKwh(7), 7);
  assert.throws(() => app.toKwh(1, "BTU"), /Unknown energy unit/);
});

test("typed bills are matched by calendar month and keep no source history", () => {
  const base = app.network.jnu;
  const bills = app.sessionDataset(base, [100, 200], 2026);
  assert.equal(app.periodLabel(bills), "Jan 2026 – Feb 2026");
  assert.equal(bills.history, null);
  assert.deepEqual(Array.from(bills.temp), [5.9, 7.9], "January and February temperatures");
  assert.deepEqual([bills.ghi[0], bills.ghi[8]], [2.0654, 4.1244], "January and September sun");
  assert.equal(app.sessionDataset(base, [100, 200], 2030).temp, null);
  assert.deepEqual(codes(app.dataIssues(base, app.manifest.jnu, app.sessionDataset(base, [100], 2030))), ["session-bills", "temperature-missing"]);
});

test("the landing page and the campus chooser print the figures the engine computes", () => {
  const pages = { "index.html": read("index.html"), "js/public.js": read("js/public.js") };
  for (const text of Object.values(pages)) {
    assert.match(text, /1,391,056 kWh/);
    assert.match(text, /44 months/);
    assert.doesNotMatch(text, /900,331|2,821,834/);
  }
});

test("Compare Actions saves the same energy at every campus and carbon with each national factor", () => {
  const expected = { vku: 2.10944, jnu: 1.33536, kmutnb: 1.77984 };
  for (const [key, co2] of Object.entries(expected)) {
    const r = app.balance(app.network[key], app.defaults(key));
    assert.ok(Math.abs(r.saved - 3200) < 1e-6);
    assert.ok(Math.abs(r.co2 - co2) < 1e-6, `${key} ${r.co2}`);
    assert.ok(Math.abs(r.base - total(app.network[key])) < 1e-6, "same baseline as the dataset");
  }
});

test("JNU annual coverage and comparisons use only observed matching months", () => {
  const result = vm.runInContext(`({
    years: annualElectricity(network.jnu),
    overlap: sharedElectricityWindow(network.vku, network.jnu),
    noOverlap: sharedElectricityWindow(network.vku, {
      ...network.jnu, start: "2026-01", load: network.jnu.load.slice(-8)
    })
  })`, context);
  assert.deepEqual(copy(result.years.map(({ year, months }) => [year, months])),
    [[2023, 12], [2024, 12], [2025, 12], [2026, 8]]);
  assert.equal(result.overlap.start, "2024-01");
  assert.equal(result.overlap.end, "2024-12");
  assert.equal(result.overlap.count, 12);
  assert.equal(result.overlap.vku, 1391056);
  assert.equal(result.overlap.jnu, total({ load: app.network.jnu.load.slice(12, 24) }));
  assert.equal(result.noOverlap, null);
});
