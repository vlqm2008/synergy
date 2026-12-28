import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import vm from "node:vm";
import { ROOT } from "./helpers/server.mjs";

// The site loads plain scripts that share globals, so the tests load the same files in the same order.
const context = vm.createContext({});
for (const file of ["campuses", "scenario", "energy"]) vm.runInContext(readFileSync(join(ROOT, `js/${file}.js`), "utf8"), context, { filename: `js/${file}.js` });
const app = vm.runInContext(`({
  network, defaults, splitFixtures, lightingInputs, setLightingInputs, computeLightingAction, computeScheduleAction, computeCircularInventory,
  computeEmissions, computeHeatStress, combineScenarioWindow, evaluateOperationalAction, balance, solve, forecastNextMonth, evaluateNextMonthScenario
})`, context);

const near = (actual, expected, tolerance = 1e-6) => assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);
/** Two easy months: 3,000 kWh in 30 days, then 6,200 kWh in 31 days, with 5 sun hours a day. */
const site = (load = [3000, 6200], days = [30, 31]) => ({ year: 2023, load, days, ghi: load.map(() => 5) });
const plan = (changes) => ({ ...app.defaults(), actionMode: "percent", cut: 0, ...changes });

test("lighting: lamps × saved watts × hours", () => {
  const result = app.computeLightingAction({ fixtures: 100, wattsBefore: 40, wattsAfter: 24, hours: 2000 });
  assert.equal(result.valid, true);
  near(result.savedKwh, 3200);
  near(result.kwReduced, 1.6);
});

test("lighting: impossible or missing inputs save nothing", () => {
  const input = { fixtures: 100, wattsBefore: 40, wattsAfter: 24, hours: 2000 };
  for (const [name, bad] of Object.entries({
    "negative lamps": { fixtures: -1 }, "half a lamp": { fixtures: 1.5 }, "more watts than before": { wattsAfter: 41 },
    "more hours than the period": { maxHours: 1999 }, "more than the whole bill": { baselineKwh: 3199 },
    "empty lamps": { fixtures: null }, "empty hours": { hours: "" }, "missing watts": { wattsAfter: undefined }, "not a number": { hours: "abc" }
  })) {
    const result = app.computeLightingAction({ ...input, ...bad });
    assert.equal(result.valid, false, name);
    assert.equal(result.savedKwh, 0, name);
    assert.ok(result.error, name);
  }
  assert.equal(app.computeLightingAction({ ...input, fixtures: 0 }).valid, true, "zero lamps is a valid answer");
});

test("schedule: kW × hours, only after the comfort check", () => {
  near(app.computeScheduleAction({ powerKw: 8, hoursAvoided: 200 }).savedKwh, 1600);
  assert.equal(app.computeScheduleAction({ powerKw: 8, hoursAvoided: 200, comfortChecked: false }).savedKwh, 0);
  assert.equal(app.computeScheduleAction({ powerKw: null, hoursAvoided: 200 }).valid, false);
});

test("emissions: grid factor, target gap, and no guess without a factor", () => {
  const result = app.computeEmissions({ baselineKwh: 10000, gridKwh: 9000, ef: 0.5, targetPct: 15 });
  near(result.baselineTonnes, 5);
  near(result.avoidedTonnes, 0.5);
  near(result.gapToTargetTonnes, 0.25);
  assert.equal(app.computeEmissions({ baselineKwh: 10000, gridKwh: 9000, ef: "" }).avoidedTonnes, null);
  assert.equal(app.computeEmissions({ baselineKwh: 10000, gridKwh: 9000, ef: 0 }).avoidedTonnes, 0, "a factor of zero is not a missing one");
});

test("hotter month: degrees × sensitivity × days", () => {
  near(app.computeHeatStress({ baselineKwh: 1000, days: 30, deltaTempC: 2, coolingSensKwhPerDayC: 10 }).addedKwh, 600);
  assert.equal(app.computeHeatStress({ baselineKwh: 1000, days: 30, deltaTempC: 0, coolingSensKwhPerDayC: 10 }).stressedBaselineKwh, 1000);
  assert.equal(app.computeHeatStress({ baselineKwh: 1000, days: 30, deltaTempC: 2 }).valid, false);
});

test("lamp destinations always add up to the original count", () => {
  for (const option of ["repair", "partial", "replace"]) {
    for (const total of [1, 7, 100, 333]) {
      const s = app.splitFixtures(option, total);
      const ledger = app.computeCircularInventory({
        originalCount: s.origFixtures, retainedInService: s.keptCount, reusedElsewhere: s.reusedCount, sentForRecycling: s.recycleCount, disposed: s.disposedCount
      });
      assert.equal(ledger.valid, true, `${option} ${total}`);
    }
  }
  assert.equal(app.computeCircularInventory({ originalCount: 10, retainedInService: 5, reusedElsewhere: 4, sentForRecycling: 0, disposed: 0 }).valid, false);
});

test("solar covers what is left after the action, and extra solar earns nothing", () => {
  // 10 panels = 4 kWp; × 5 sun hours × 80 % = 16 kWh a day.
  const r = app.balance(site(), plan({ roof: 20, use: 50, cut: 10 }));
  near(r.pv, 16 * 61);
  near(r.saved, 920);
  near(r.used, 488);
  near(r.excess, 488);
  near(r.grid, 9200 - 920 - 488);
  near(r.grid + r.saved + r.used, r.base);

  const flooded = app.balance(site(), plan({ roof: 200000, use: 100, cut: 10 }));
  near(flooded.grid, 0);
  near(flooded.used, 9200 - 920);
});

test("the solver finds the smallest number of panels that meets the target", () => {
  const d = site();
  const s = plan({ roof: 2000, use: 100, goal: 15 });
  const { need } = app.solve(d, s);
  assert.ok(need > 0);
  assert.ok(app.balance(d, s, need).pct + 1e-8 >= 15);
  assert.ok(app.balance(d, s, need - 1).pct < 15);
  const { best } = app.solve(d, { ...s, cost: 100, project: 0, budget: 1000 });
  assert.ok(best.capex <= 1000);
});

test("the forecast is tested only on past months", () => {
  // Same use every day: the daily mean is exact, repeating last month's total is not.
  const steady = app.forecastNextMonth(site([3100, 2800, 3100, 3000, 3100], [31, 28, 31, 30, 31, 30]));
  assert.equal(steady.sampleCount, 3);
  assert.equal(steady.winner, "candidate");
  near(steady.selectedWapePct, 0);
  near(steady.forecastKwh, 3000);
  // A wild last month must not change the earlier test predictions.
  const spike = app.forecastNextMonth(site([3100, 2800, 3100, 3000, 99999], [31, 28, 31, 30, 31, 30]));
  for (const row of [0, 1]) assert.equal(spike.backtestRows[row].candidateKwh, steady.backtestRows[row].candidateKwh);
  assert.equal(app.forecastNextMonth(site([3100, 2800, 3100], [31, 28, 31, 30])).scoresSuppressed, true, "one test month is not enough for a score");
});

test("campus totals and forecasts match the published figures", () => {
  const expected = { vku: [1391056, 104934, 15.23], jnu: [2821834, 252421, 8.84], kmutnb: [900331, 79645, 19.32] };
  for (const [key, [total, next, wape]] of Object.entries(expected)) {
    const d = app.network[key];
    const forecast = app.forecastNextMonth(d);
    near(d.load.reduce((sum, value) => sum + value, 0), total, 0.5);
    near(forecast.forecastKwh, next, 0.5);
    near(forecast.selectedWapePct, wape, 0.005);
  }
});

test("each campus starts with the documented example and no solar", () => {
  for (const key of Object.keys(app.network)) {
    const r = app.balance(app.network[key], app.defaults(key));
    near(r.saved, 3200);
    assert.equal(r.used, 0, key);
  }
  near(app.balance(app.network.vku, app.defaults("vku")).co2, 2.10944);
  assert.equal(app.balance(app.network.kmutnb, app.defaults("kmutnb")).co2, null, "KMUTNB has no factor until one is chosen");
});

test("next month gets an equal share of the hours", () => {
  const d = app.network.vku;
  const next = app.evaluateNextMonthScenario(d, app.defaults("vku"));
  near(next.action.savedKwh, 3200 / 12, 0.01);
  near(next.pathways.combined.gridImportsKwh, next.forecast.forecastKwh - next.action.savedKwh);
});

test("guided edits keep the planner details they do not touch", () => {
  const s = { ...app.defaults("vku"), ...app.splitFixtures("partial", 100) };
  app.setLightingInputs(s, { ...app.lightingInputs(s) });
  assert.equal(s.lightOption, "partial", "saving the same values changes nothing");
  app.setLightingInputs(s, { ...app.lightingInputs(s), hours: 1000 });
  assert.equal(s.lightOption, "partial");
  near(app.evaluateOperationalAction(app.network.vku, s).savedKwh, 960);
  app.setLightingInputs(s, { ...app.lightingInputs(s), count: 80 });
  assert.deepEqual([s.lightOption, s.origFixtures, s.retroFixtures], ["replace", 80, 80]);
  app.setLightingInputs(s, { ...app.lightingInputs(s), count: null });
  assert.equal(app.evaluateOperationalAction(app.network.vku, s).valid, false, "an empty field is not zero lamps");
});
