import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startBrowser } from "./helpers/browser.mjs";
import { startServer } from "./helpers/server.mjs";

const CAMPUSES = ["vku", "jnu", "kmutnb"];
let server;
let browser;
before(async () => { [server, browser] = await Promise.all([startServer(), startBrowser()]); });
after(async () => { await browser?.close(); await server?.close(); });

async function onWorkspace(hash, check) {
  const page = await browser.open(`${server.url}/workspace.html#${hash}`);
  try {
    await check(page);
    assert.deepEqual(page.errors, []);
  } finally {
    await page.close();
  }
}

/** Opens a workspace route and returns the text of one element once it is there. */
async function textAt(page, hash, selector) {
  await page.run((next) => { location.hash = next; }, hash);
  return page.until((next, target) => location.hash === `#${next}` && document.querySelector(target)?.innerText, hash, selector);
}
const REPORT = ".dc-report .nz-card-green strong";
const KPI = ".kpi-item.accent-green";
const type = (selector, value) => {
  const input = document.querySelector(selector);
  input.value = value;
  input.dispatchEvent(new Event("input", { bubbles: true }));
  input.dispatchEvent(new Event("change", { bubbles: true }));
};

test("every page starts from the same saving", () => onWorkspace("home?campus=vku", async (page) => {
  for (const campus of CAMPUSES) {
    assert.match(await textAt(page, `report?campus=${campus}`, REPORT), /−3,200\.0 kWh/);
    for (const route of ["solar", "agent", "home?view=detail", "plan?view=detail", "report?view=detail"]) {
      const kpi = await textAt(page, `${route}${route.includes("?") ? "&" : "?"}campus=${campus}`, KPI);
      assert.match(kpi, /−3,200 kWh/, `${campus} ${route}`);
    }
  }
}));

test("an edit on one planning page reaches the others", () => onWorkspace("plan?campus=vku&view=lighting", async (page) => {
  await page.until(() => document.querySelector('[data-decision="lighting"]'));
  await page.run(type, '[data-decision="lighting"] [name="count"]', "250");
  assert.match(await textAt(page, "plan?view=detail", KPI), /−8,000 kWh/);
  assert.equal(await page.run(() => document.querySelector("#c-orig").value), "250");

  await page.run(type, "#c-wa", "20");
  assert.match(await textAt(page, "report", REPORT), /−10,000\.0 kWh/);
  assert.match(await textAt(page, "agent", KPI), /−10,000 kWh/);
}));

test("solar is shown apart from the action in the report", () => onWorkspace("plan?view=detail&campus=vku", async (page) => {
  await page.until(() => document.querySelector("#p-roof"));
  await page.run(type, "#p-roof", "500");
  const grid = await page.run(() => document.querySelector(".kpi-item.accent-green strong").innerText);
  assert.match(await textAt(page, "report", REPORT), /−3,200\.0 kWh/);
  const report = await page.run(() => document.querySelector(".dc-report").innerText);
  assert.ok(report.includes(grid), `the report does not mention ${grid}`);
}));

test("an unconfirmed schedule and an assumed cut read the same everywhere", () => onWorkspace("plan?view=detail&campus=vku", async (page) => {
  await page.until(() => document.querySelector(".seg-tabs"));
  await page.run(() => [...document.querySelectorAll(".seg-tabs button")].at(-1).click());
  const kpi = await textAt(page, "plan?view=detail", KPI);
  assert.match(kpi, /−69,553 kWh/);
  assert.match(await textAt(page, "report", REPORT), /−69,552\.8 kWh/);

  await page.run(() => { state().actionMode = "schedule"; persist(); });
  assert.match(await textAt(page, "solar", KPI), /−0 kWh/);
  await page.run(() => { location.hash = "report"; });
  await page.until(() => document.querySelector("#page")?.innerText.includes("Confirm action inputs"));
}));

/** Stores data like an earlier version did, reloads and returns the scenario of one campus. */
async function upgraded(page, plans, decisions) {
  await page.run((a, b) => {
    localStorage.clear();
    localStorage.setItem("syn-plans-2", JSON.stringify(a));
    if (b) localStorage.setItem("syn-decisions-1", JSON.stringify(b));
    window.oldPage = true;
    location.reload();
  }, plans, decisions);
  await page.until(() => !window.oldPage && document.readyState === "complete" && typeof state === "function");
  return page.run(() => {
    const s = state("vku");
    const r = balance(campusData("vku"), s);
    return { saved: Math.round(r.saved), solar: Math.round(r.used), rate: s.rate, roof: s.roof };
  });
}

test("saved data from earlier versions moves to the shared scenario", () => onWorkspace("home?campus=vku", async (page) => {
  const sample = {
    actionMode: "lighting", lightOption: "partial", origFixtures: 450, retroFixtures: 270, wattsBefore: 40, wattsAfter: 24,
    opHoursMonth: 220, opHoursPeriod: 2640, schedKw: 35, schedHoursMonth: 60, schedHoursPeriod: 720, comfortChecked: true,
    roof: 500, roofSource: "manual", poly: [], keptCount: 180, reusedCount: 67, recycleCount: 190, disposedCount: 13, unknownCount: 0, newUnitsCount: 270,
  };
  const guided = { lighting: { count: 200, before: 40, after: 24, hours: 2000 }, schedule: { kw: 8, hours: 200, confirmed: false }, selected: "lighting" };
  const store = (changes) => ({ active: "vku", scenarios: { vku: { ...sample, ...changes } } });

  assert.deepEqual(await upgraded(page, store({ rate: 2000 })), { saved: 3200, solar: 0, rate: 2000, roof: 0 }, "untouched samples are dropped");
  assert.deepEqual(await upgraded(page, store({}), { vku: guided }), { saved: 6400, solar: 0, rate: "", roof: 0 }, "guided inputs are kept");
  assert.equal((await upgraded(page, store({ retroFixtures: 300 }))).saved, 12672, "edited planner inputs are kept");
  assert.equal((await upgraded(page, store({ roof: 800 }))).roof, 800, "an edited roof area is kept");
}));
