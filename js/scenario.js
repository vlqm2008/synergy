/* The saved scenario of each campus. The guided pages, the advanced planner, the solar map and the advisor all read it. */
const PLAN_KEY = "syn-plans-3";

/** The documented example: 100 lamps from 40 W to 24 W for 2,000 h, or 8 kW switched off for 200 h. */
const exampleAction = Object.freeze({
  lighting: Object.freeze({ count: 100, before: 40, after: 24, hours: 2000 }),
  schedule: Object.freeze({ kw: 8, hours: 200, confirmed: false })
});

/** Plans how many lamps are changed under a lighting option, and where the old ones go. */
function splitFixtures(option, total) {
  const changed = option === "partial" ? Math.round(total * 0.6) : total;
  const replaced = option === "repair" ? 0 : changed;
  const reused = Math.floor(replaced * (option === "partial" ? 0.25 : 0.15));
  const disposed = Math.floor(replaced * (option === "partial" ? 0.05 : 0.1));
  return {
    lightOption: option,
    origFixtures: total,
    retroFixtures: changed,
    keptCount: total - replaced,
    reusedCount: reused,
    recycleCount: replaced - reused - disposed,
    disposedCount: disposed,
    unknownCount: 0,
    newUnitsCount: replaced
  };
}

/** Lighting inputs the way the guided form shows them. */
function lightingInputs(s) {
  const repair = s.lightOption === "repair";
  return {
    count: s.lightOption === "partial" ? s.retroFixtures : s.origFixtures,
    before: s.wattsBefore,
    after: repair ? Math.max(0, s.wattsBefore - 4) : s.wattsAfter,
    hours: s.opHoursPeriod
  };
}

/** Saves lighting inputs from the guided form. Fields that did not change keep their planner details. */
function setLightingInputs(s, next) {
  const current = lightingInputs(s);
  const changed = (...keys) => keys.some((key) => next[key] !== current[key]);
  // The guided form describes a plain replacement, so a new count (or new watts on a repair) becomes one.
  if (changed("count") || (s.lightOption === "repair" && changed("before", "after"))) {
    if (Number.isInteger(next.count) && !s.reuseInReport) Object.assign(s, splitFixtures("replace", next.count));
    else Object.assign(s, { lightOption: "replace", origFixtures: next.count, retroFixtures: next.count, newUnitsCount: next.count });
  }
  if (changed("before", "after")) Object.assign(s, { wattsBefore: next.before, wattsAfter: next.after });
  s.opHoursPeriod = next.hours;
}

/* Versions before the shared scenario kept two stores, each filled with its own examples. */
const oldPlannerExamples = {
  vku: { origFixtures: 450, retroFixtures: 270, wattsBefore: 40, wattsAfter: 24, opHoursMonth: 220, schedKw: 35, schedHoursMonth: 60 },
  jnu: { origFixtures: 600, retroFixtures: 360, wattsBefore: 42, wattsAfter: 24, opHoursMonth: 240, schedKw: 55, schedHoursMonth: 65 },
  kmutnb: { origFixtures: 320, retroFixtures: 192, wattsBefore: 36, wattsAfter: 20, opHoursMonth: 210, schedKw: 28, schedHoursMonth: 55 }
};
const actionFields = [
  "actionMode", "lightOption", "origFixtures", "retroFixtures", "wattsBefore", "wattsAfter", "opHoursPeriod",
  "keptCount", "reusedCount", "recycleCount", "disposedCount", "unknownCount", "newUnitsCount"
];
const scheduleFields = ["schedKw", "schedHoursPeriod", "comfortChecked"];

/** Merges both old stores: guided inputs first, then edited planner inputs. Untouched examples are dropped. */
function migrateScenario(k, plan = {}, guided = {}) {
  const s = { ...plan };
  const example = oldPlannerExamples[k];
  const plannerEdited =
    plan.actionMode !== undefined &&
    (plan.actionMode !== "lighting" || plan.lightOption !== "partial" || Object.keys(example).some((key) => plan[key] !== example[key]));
  const usable = (kind) => {
    const values = guided[kind];
    return values && Object.keys(exampleAction[kind]).every((key) => (key === "confirmed" ? true : Number.isFinite(values[key]))) ? values : null;
  };
  const edited = (kind) => {
    const values = usable(kind);
    return values && Object.keys(exampleAction[kind]).some((key) => values[key] !== exampleAction[kind][key]) ? values : null;
  };
  const guidedEdited = edited("lighting") || edited("schedule") || guided.selected === "schedule";

  if (guidedEdited || !plannerEdited) for (const key of actionFields) delete s[key];
  if (guidedEdited || plan.actionMode !== "schedule") for (const key of scheduleFields) delete s[key];
  delete s.opHoursMonth;
  delete s.schedHoursMonth;
  if (guidedEdited) {
    const lighting = usable("lighting"), schedule = usable("schedule");
    s.actionMode = guided.selected === "schedule" ? "schedule" : "lighting";
    if (lighting) {
      Object.assign(s, splitFixtures("replace", Math.round(lighting.count)), {
        wattsBefore: lighting.before, wattsAfter: lighting.after, opHoursPeriod: lighting.hours
      });
    }
    if (schedule) Object.assign(s, { schedKw: schedule.kw, schedHoursPeriod: schedule.hours, comfortChecked: schedule.confirmed === true });
  }
  const { heat, reuse } = guided;
  if (heat?.enabled) s.reportHeat = { ...heat };
  if (reuse?.enabled && ["retained", "reused", "recycled", "disposed", "unknown"].every((key) => Number.isInteger(reuse[key]))) {
    Object.assign(s, {
      reuseInReport: true, keptCount: reuse.retained, reusedCount: reuse.reused,
      recycleCount: reuse.recycled, disposedCount: reuse.disposed, unknownCount: reuse.unknown
    });
  }
  if (s.roof === 500 && s.roofSource === "manual" && !s.poly?.length) delete s.roof;
  return s;
}

/** Reads the saved scenarios, or moves over what an earlier version stored. The old entries are left in place. */
function loadPlans() {
  const read = (key) => {
    try {
      return JSON.parse(localStorage.getItem(key)) || null;
    } catch {
      return null; // storage blocked or not readable: start from the examples
    }
  };
  const campus = (key) => (network[key]?.load?.length ? key : "vku");
  const saved = read(PLAN_KEY);
  if (saved) {
    const scenarios = saved.scenarios || {};
    // KMUTNB used to start without a factor. Drop that old empty default once, so the new one applies.
    const old = scenarios.kmutnb;
    if (old && !old.efVersion && old.ef === "") for (const key of ["ef", "efPreset", "efGas", "efDoc"]) delete old[key];
    return { active: campus(saved.active), scenarios };
  }
  const plans = read("syn-plans-2") || {};
  const guided = read("syn-decisions-1") || {};
  const migrated = {};
  for (const key of Object.keys(network).filter((key) => network[key].load.length)) {
    const plan = plans.scenarios?.[key];
    if (plan || guided[key]) migrated[key] = migrateScenario(key, plan || {}, guided[key] || {});
  }
  return { active: campus(plans.active), scenarios: migrated };
}
