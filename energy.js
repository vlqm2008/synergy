// Centralized audited energy, forecast, carbon, heat-stress and circular-equipment engine.
// Source readings remain strictly immutable. User bills stay in session memory only.
const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const _sum = (a) => a.reduce((v, b) => v + b, 0);

let active = "vku",
  scenarios = {},
  overrides = {},
  focusMonth = 0;

try {
  if (typeof localStorage !== "undefined") {
    const old = JSON.parse(localStorage.getItem("syn-plans-2"));
    if (old && Object.hasOwn(network, old.active)) {
      active = old.active;
      scenarios = old.scenarios || {};
    }
  }
} catch {}

function defaults(k) {
  const siteKey = k && Object.hasOwn(network, k) ? k : null;
  const d = siteKey ? network[siteKey] : null;
  const preset = siteKey && siteKey !== "kmutnb" ? d?.efPresets?.[0] : null;
  const sa = d?.sampleAction || {
    role: "Campus Facility Manager",
    fixtures: 400,
    wattsBefore: 40,
    wattsAfter: 24,
    opHoursMonth: 220,
    unitMassKg: 1.4,
    schedKw: 30,
    schedHoursMonth: 60,
  };
  const nMonths = d ? d.load.length : 12;
  const orig = sa.fixtures;
  const retro = Math.round(orig * 0.6); // default partial retrofit: 60% replaced, 40% retained
  const rem = orig - retro;
  return {
    roof: 500,
    pr: 80,
    use: 70,
    shade: 0,
    cut: 5,
    goal: 15,
    ef: preset ? preset.value : "",
    efPreset: preset ? preset.id : "unset",
    efGas: preset ? preset.gasBasis : "CO₂",
    efDoc: preset ? preset.source : "",
    rate: "",
    cost: "",
    project: "",
    budget: "",
    area: "",
    hours: 50,
    hvac: "Unknown",
    lighting: "Unknown",
    poly: [],
    rawPoly: [],
    roofSource: "manual",
    roofWay: null,
    roofGrossM2: null,
    blocked: 0,
    reserve: 30,
    height: 14,
    // Action mode: "percent" preserves legacy solver compatibility when called as defaults();
    // interactive UI can switch between "lighting", "schedule", and "percent" without double counting.
    actionMode: siteKey ? "lighting" : "percent",
    horizonMode: "period", // "period" (recorded window) or "next_month" (operational next month)
    // Theme 1 & 4: Lighting & Circular Economy equipment decision
    lightOption: "partial", // "repair" | "partial" | "replace"
    origFixtures: orig,
    retroFixtures: retro,
    wattsBefore: sa.wattsBefore,
    wattsAfter: sa.wattsAfter,
    opHoursPeriod: sa.opHoursMonth * nMonths,
    opHoursMonth: sa.opHoursMonth,
    unitMassKg: sa.unitMassKg,
    destBasis: "User assumption",
    keptCount: rem,
    reusedCount: Math.floor(retro * 0.25),
    recycleCount: retro - Math.floor(retro * 0.25) - Math.max(0, Math.floor(retro * 0.05)),
    disposedCount: Math.max(0, Math.floor(retro * 0.05)),
    unknownCount: 0,
    newUnitsCount: retro,
    // Theme 1: Reproducible schedule intervention (kW × hours avoided)
    schedKw: sa.schedKw,
    schedHoursPeriod: sa.schedHoursMonth * nMonths,
    schedHoursMonth: sa.schedHoursMonth,
    comfortChecked: true,
    // Theme 3: Environment — Hotter month sensitivity
    heatDeltaC: 0,
    coolingSens: "", // kWh/day/°C; empty uses fitted slope or isolated example when toggled
    coolingSensBasis: "fitted", // "fitted" | "assumed"
    heatSchedKw: sa.schedKw,
    heatSchedHoursMonth: 40,
    heatComfortChecked: true,
    // Optional user-supplied end-use share (%) when not measured/simulated
    userEndUseEnabled: false,
    userAcPct: 50,
    userLightPct: 20,
    userEquipPct: 30,
    // Post-action M&V later bill comparison
    laterBillLabel: "",
    laterBillKwh: "",
  };
}

function hydrateState(obj, k = active) {
  const base = defaults(k);
  if (!obj || typeof obj !== "object") return base;
  return { ...base, ...obj };
}

function state(k = active) {
  if (!scenarios[k]) scenarios[k] = defaults(k);
  else scenarios[k] = hydrateState(scenarios[k], k);
  return scenarios[k];
}

function persist() {
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("syn-plans-2", JSON.stringify({ active, scenarios }));
    }
  } catch {
    if (typeof toast === "function") toast("Session only · Storage unavailable");
  }
}

function campusData(k = active) {
  const d = network[k],
    o = overrides[k];
  return o
    ? {
        ...d,
        ...o,
        kind: "User inputs",
        badge: "User session bills",
        isUserOverride: true,
        endUse: null,
        scope:
          "User-confirmed readings for this session only. Check that all months refer to the same meter and period.",
      }
    : d;
}

const isMissingFactor = (ef) =>
  ef === "" || ef === null || ef === undefined || !Number.isFinite(Number(ef)) || Number(ef) < 0;

const money = (n, k = active) =>
  n == null || n === "" || !Number.isFinite(Number(n))
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: { vku: "VND", jnu: "KRW", kmutnb: "THB" }[k] || "USD",
        maximumFractionDigits: 0,
      }).format(Number(n));

const totalField = (a, k) => _sum(a.map((r) => r[k]));

// --- Theme 1: Reproducible Operational Energy Interventions ---
function computeLightingAction({
  fixtures,
  wattsBefore,
  wattsAfter,
  hours,
  maxHours = null,
  baselineKwh = null,
}) {
  const f = Number(fixtures),
    wb = Number(wattsBefore),
    wa = Number(wattsAfter),
    h = Number(hours);
  if (![f, wb, wa, h].every(Number.isFinite) || f < 0 || wb < 0 || wa < 0 || h < 0) {
    return { valid: false, savedKwh: 0, error: "Counts, wattages and hours must be nonnegative numbers." };
  }
  if (!Number.isInteger(f)) {
    return { valid: false, savedKwh: 0, error: "Fixture count must be a whole number." };
  }
  if (wa > wb) {
    return { valid: false, savedKwh: 0, error: "Post-action wattage cannot exceed existing fixture wattage." };
  }
  if (maxHours != null && h > maxHours) {
    return { valid: false, savedKwh: 0, error: `Operating hours (${h}) exceed maximum physical hours in period (${maxHours}).` };
  }
  const savedKwh = (f * (wb - wa) * h) / 1000;
  if (baselineKwh != null && savedKwh > baselineKwh + 1e-6) {
    return { valid: false, savedKwh: 0, error: "Estimated lighting savings exceed total baseline electricity." };
  }
  return {
    valid: true,
    savedKwh,
    deltaWatts: wb - wa,
    kwReduced: (f * (wb - wa)) / 1000,
    formula: `${f} fixtures × (${wb} − ${wa}) W × ${h} h ÷ 1,000`,
    error: "",
  };
}

function computeScheduleAction({
  powerKw,
  hoursAvoided,
  comfortChecked = true,
  maxHours = null,
  baselineKwh = null,
}) {
  const kw = Number(powerKw),
    h = Number(hoursAvoided);
  if (![kw, h].every(Number.isFinite) || kw < 0 || h < 0) {
    return { valid: false, savedKwh: 0, error: "Power (kW) and hours avoided must be nonnegative." };
  }
  if (maxHours != null && h > maxHours) {
    return { valid: false, savedKwh: 0, error: `Avoided hours (${h}) exceed total hours in period (${maxHours}).` };
  }
  if (h > 0 && !comfortChecked) {
    return {
      valid: false,
      savedKwh: 0,
      error: "Confirm occupancy and thermal comfort check before applying schedule curtailment.",
    };
  }
  const savedKwh = kw * h;
  if (baselineKwh != null && savedKwh > baselineKwh + 1e-6) {
    return { valid: false, savedKwh: 0, error: "Schedule savings exceed total baseline electricity." };
  }
  return {
    valid: true,
    savedKwh,
    formula: `${kw} kW × ${h} h avoided`,
    error: "",
  };
}

// --- Theme 4: Circular Economy Equipment Retention & End-of-Life Balance ---
function computeCircularInventory({
  originalCount,
  retainedInService,
  reusedElsewhere,
  sentForRecycling,
  disposed,
  unknown = 0,
  newUnits = 0,
  massKgPerUnit = "",
  destinationBasis = "User assumption",
}) {
  const counts = [
    originalCount,
    retainedInService,
    reusedElsewhere,
    sentForRecycling,
    disposed,
    unknown,
    newUnits,
  ].map(Number);
  if (counts.some((v) => !Number.isFinite(v) || v < 0 || !Number.isInteger(v))) {
    return {
      valid: false,
      error: "All fixture inventory counts must be nonnegative whole numbers.",
    };
  }
  const [orig, kept, reused, recycle, disp, unk, added] = counts;
  const accounted = kept + reused + recycle + disp + unk;
  if (accounted !== orig) {
    return {
      valid: false,
      originalCount: orig,
      accountedCount: accounted,
      deltaCount: accounted - orig,
      error: `Inventory balance mismatch: fates sum to ${accounted}, which does not match original fixture count (${orig}).`,
    };
  }
  const removed = orig - kept;
  const hasMass =
    massKgPerUnit !== "" &&
    massKgPerUnit !== null &&
    massKgPerUnit !== undefined &&
    Number.isFinite(Number(massKgPerUnit));
  if (hasMass && Number(massKgPerUnit) < 0) {
    return { valid: false, error: "Unit mass (kg) cannot be negative." };
  }
  const m = hasMass ? Number(massKgPerUnit) : null;
  const retainedSharePct = orig > 0 ? ((kept + reused) / orig) * 100 : 100;
  return {
    valid: true,
    error: "",
    destinationBasis: destinationBasis === "Documented record" ? "Documented record" : "User assumption",
    originalCount: orig,
    accountedCount: accounted,
    removedCount: removed,
    retainedInService: kept,
    reusedElsewhere: reused,
    sentForRecycling: recycle, // Never labelled "confirmed recycled"
    disposed: disp,
    unknown: unk,
    newUnitsProcured: added,
    retainedOrReusedPct: retainedSharePct,
    massAvailable: hasMass,
    unitMassKg: m,
    massesKg: hasMass
      ? {
          totalOriginalKg: orig * m,
          retainedInServiceKg: kept * m,
          reusedElsewhereKg: reused * m,
          sentForRecyclingShipmentKg: recycle * m,
          disposedKg: disp * m,
          unknownKg: unk * m,
          newUnitsProcuredKg: added * m,
        }
      : null,
  };
}

// --- Theme 2: Net-Zero Scope-2 Operational Emissions ---
function computeEmissions({
  baselineKwh,
  gridKwh,
  ef,
  targetPct = 15,
  gasBasis = "CO₂",
}) {
  if (isMissingFactor(ef)) {
    return {
      available: false,
      ef: null,
      gasBasis: gasBasis || "CO₂",
      boundary: "Purchased-electricity operational emissions (Scope 2)",
      baselineTonnes: null,
      projectedTonnes: null,
      avoidedTonnes: null,
      reductionPct: baselineKwh > 0 ? ((baselineKwh - gridKwh) / baselineKwh) * 100 : 0,
      targetPct,
      targetTonnes: null,
      gapToTargetTonnes: null,
    };
  }
  const factor = Number(ef); // Explicitly preserves 0!
  const baseT = (baselineKwh * factor) / 1000;
  const projT = (gridKwh * factor) / 1000;
  const avoidT = ((baselineKwh - gridKwh) * factor) / 1000;
  const targetT = baseT * (1 - Number(targetPct) / 100);
  return {
    available: true,
    ef: factor,
    gasBasis: gasBasis || "CO₂",
    boundary: "Purchased-electricity operational emissions (Scope 2)",
    baselineTonnes: baseT,
    projectedTonnes: projT,
    avoidedTonnes: avoidT,
    reductionPct: baselineKwh > 0 ? ((baselineKwh - gridKwh) / baselineKwh) * 100 : 0,
    targetPct: Number(targetPct),
    targetTonnes: targetT,
    gapToTargetTonnes: Math.max(0, projT - targetT),
  };
}

// --- Theme 3: Environment — Hotter-Month Cooling Sensitivity ---
function computeHeatStress({
  baselineKwh,
  days,
  deltaTempC = 0,
  coolingSensKwhPerDayC = null,
  ef = "",
  gasBasis = "CO₂",
  mitigationKw = 0,
  mitigationHours = 0,
  comfortChecked = true,
}) {
  const dt = Number(deltaTempC) || 0;
  const dCount = Number(days) || 0;
  const sensMissing =
    coolingSensKwhPerDayC === "" ||
    coolingSensKwhPerDayC === null ||
    coolingSensKwhPerDayC === undefined ||
    !Number.isFinite(Number(coolingSensKwhPerDayC)) ||
    Number(coolingSensKwhPerDayC) < 0;

  if (dt === 0) {
    // Strict requirement: zero temperature change MUST leave consumption unchanged
    return {
      active: false,
      valid: true,
      deltaTempC: 0,
      days: dCount,
      sensitivityAvailable: !sensMissing,
      coolingSensKwhPerDayC: sensMissing ? null : Number(coolingSensKwhPerDayC),
      addedKwh: 0,
      stressedBaselineKwh: baselineKwh,
      mitigationKwh: 0,
      netAfterMitigationKwh: baselineKwh,
      addedCarbonTonnes: isMissingFactor(ef) ? null : 0,
      netAddedCarbonTonnes: isMissingFactor(ef) ? null : 0,
      gasBasis,
      comfortChecked: Boolean(comfortChecked),
    };
  }
  if (dt < 0 || dCount < 0) {
    return {
      active: false,
      valid: false,
      error: "Hotter-month stress test requires a nonnegative temperature increase (°C) and positive days.",
      addedKwh: 0,
      stressedBaselineKwh: baselineKwh,
    };
  }
  if (sensMissing) {
    return {
      active: true,
      valid: false,
      deltaTempC: dt,
      days: dCount,
      sensitivityAvailable: false,
      coolingSensKwhPerDayC: null,
      addedKwh: null,
      stressedBaselineKwh: null,
      mitigationKwh: 0,
      netAfterMitigationKwh: null,
      addedCarbonTonnes: null,
      gasBasis,
      error: "Cooling sensitivity (kWh/day/°C) is unavailable. Enter an explicit assumption or use a fitted slope.",
    };
  }
  const sens = Number(coolingSensKwhPerDayC);
  const addedKwh = dt * sens * dCount;
  const stressedBaselineKwh = baselineKwh + addedKwh;
  const rawMit = comfortChecked ? Math.max(0, Number(mitigationKw) || 0) * Math.max(0, Number(mitigationHours) || 0) : 0;
  const mitigationKwh = Math.min(stressedBaselineKwh, rawMit);
  const netAfterMitigationKwh = stressedBaselineKwh - mitigationKwh;
  const netDeltaKwh = netAfterMitigationKwh - baselineKwh;
  return {
    active: true,
    valid: true,
    deltaTempC: dt,
    days: dCount,
    sensitivityAvailable: true,
    coolingSensKwhPerDayC: sens,
    addedKwh,
    stressedBaselineKwh,
    mitigationKwh,
    netAfterMitigationKwh,
    netDeltaKwh,
    addedCarbonTonnes: isMissingFactor(ef) ? null : (addedKwh * Number(ef)) / 1000,
    netAddedCarbonTonnes: isMissingFactor(ef) ? null : (netDeltaKwh * Number(ef)) / 1000,
    gasBasis,
    comfortChecked: Boolean(comfortChecked),
  };
}

// --- Pure Single-Window Scenario Combiner (Zero Double-Counting, Audited Fixture Ready) ---
function combineScenarioWindow({
  baselineKwh,
  operationalSavedKwh = 0,
  pvGeneratedKwh = 0,
  pvDirectUsePct = null,
  pvDirectCandidateKwh = null,
  ef = "",
  gasBasis = "CO₂",
  rate = "",
  targetPct = 15,
}) {
  const base = Number(baselineKwh);
  const opSaved = Math.min(base, Math.max(0, Number(operationalSavedKwh) || 0));
  const remainingAfterOp = Math.max(0, base - opSaved);
  const pvGen = Math.max(0, Number(pvGeneratedKwh) || 0);
  const pvAvailForDirect =
    pvDirectCandidateKwh != null
      ? Math.min(pvGen, Math.max(0, Number(pvDirectCandidateKwh)))
      : pvGen * (Math.min(100, Math.max(0, Number(pvDirectUsePct ?? 100))) / 100);
  // Apply self-consumed PV strictly to remaining demand after operational intervention
  const pvDirectUsed = Math.min(remainingAfterOp, pvAvailForDirect);
  const pvExportSurplus = Math.max(0, pvGen - pvDirectUsed);
  const gridImports = Math.max(0, remainingAfterOp - pvDirectUsed);
  const totalAvoidedGrid = opSaved + pvDirectUsed;
  const gridReductionPct = base > 0 ? (totalAvoidedGrid / base) * 100 : 0;
  const emissions = computeEmissions({
    baselineKwh: base,
    gridKwh: gridImports,
    ef,
    targetPct,
    gasBasis,
  });
  const hasRate = rate !== "" && rate !== null && rate !== undefined && Number.isFinite(Number(rate)) && Number(rate) >= 0;
  const tariffSavings = hasRate ? totalAvoidedGrid * Number(rate) : null;
  return {
    baselineKwh: base,
    operationalSavedKwh: opSaved,
    remainingAfterOpKwh: remainingAfterOp,
    pvGeneratedKwh: pvGen,
    pvDirectUsedKwh: pvDirectUsed,
    pvExportSurplusKwh: pvExportSurplus,
    gridImportsKwh: gridImports,
    totalAvoidedGridKwh: totalAvoidedGrid,
    gridReductionPct,
    emissions,
    tariffSavings,
  };
}

// Resolve active operational action kWh over the full recorded campus period (or next month) without double counting
function evaluateOperationalAction(d, s, modeOverride = null, forNextMonth = false) {
  const mode = modeOverride || s.actionMode || "percent";
  const totalDays = forNextMonth
    ? forecastNextMonth(d).nextMonthDays
    : _sum(d.days.slice(0, d.load.length));
  const baseTotal = forNextMonth
    ? forecastNextMonth(d).forecastKwh
    : _sum(d.load);
  const maxHours = totalDays * 24;

  if (mode === "lighting") {
    const hours = forNextMonth
      ? Number(s.opHoursMonth ?? Math.round((Number(s.opHoursPeriod) || 0) / Math.max(1, d.load.length)))
      : Number(s.opHoursPeriod);
    const activeFixtures =
      s.lightOption === "repair"
        ? Number(s.origFixtures)
        : s.lightOption === "replace"
          ? Number(s.origFixtures)
          : Number(s.retroFixtures);
    const wb = Number(s.wattsBefore);
    const wa = s.lightOption === "repair" ? Math.max(0, wb - 4) : Number(s.wattsAfter);
    const res = computeLightingAction({
      fixtures: activeFixtures,
      wattsBefore: wb,
      wattsAfter: wa,
      hours,
      maxHours,
      baselineKwh: baseTotal,
    });
    return { mode: "lighting", ...res, effectivePct: baseTotal > 0 ? (res.savedKwh / baseTotal) * 100 : 0 };
  }
  if (mode === "schedule") {
    const hours = forNextMonth
      ? Number(s.schedHoursMonth ?? Math.round((Number(s.schedHoursPeriod) || 0) / Math.max(1, d.load.length)))
      : Number(s.schedHoursPeriod);
    const res = computeScheduleAction({
      powerKw: s.schedKw,
      hoursAvoided: hours,
      comfortChecked: s.comfortChecked,
      maxHours,
      baselineKwh: baseTotal,
    });
    return { mode: "schedule", ...res, effectivePct: baseTotal > 0 ? (res.savedKwh / baseTotal) * 100 : 0 };
  }
  const pct = Math.min(100, Math.max(0, Number(s.cut) || 0));
  const savedKwh = (baseTotal * pct) / 100;
  return {
    mode: "percent",
    valid: true,
    savedKwh,
    effectivePct: pct,
    formula: `Assumed ${pct}% demand reduction across ${fmtNum(baseTotal, 0)} kWh`,
    error: "",
  };
}

function fmtNum(x, n = 1) {
  return Number(x || 0).toLocaleString("en-US", {
    minimumFractionDigits: n,
    maximumFractionDigits: n,
  });
}

// Core monthly balance over d.load. Preserves exact signature & behavior for work/solver.cjs!
function balance(d, s, panels = Math.floor(s.roof / 2), cut = undefined) {
  const kw = panels * 0.4;
  const totalBase = _sum(d.load);
  const totalDays = _sum(d.days.slice(0, d.load.length));

  // Determine per-month operational savings WITHOUT double-counting
  let monthlySaved;
  let effectiveCut;
  if (cut !== undefined) {
    // Explicit numeric cut passed (e.g., 0 for baseline/solar-only, or solver sweep)
    effectiveCut = Number(cut) || 0;
    monthlySaved = d.load.map((base) => (base * effectiveCut) / 100);
  } else if (s.actionMode && s.actionMode !== "percent") {
    const act = evaluateOperationalAction(d, s, s.actionMode, false);
    const totalSaved = act.valid ? act.savedKwh : 0;
    monthlySaved = d.load.map((base, i) =>
      Math.min(base, totalDays > 0 ? (totalSaved * d.days[i]) / totalDays : 0)
    );
    effectiveCut = totalBase > 0 ? (_sum(monthlySaved) / totalBase) * 100 : 0;
  } else {
    effectiveCut = Number(s.cut) || 0;
    monthlySaved = d.load.map((base) => (base * effectiveCut) / 100);
  }

  const rows = d.load.map((base, i) => {
    const pv = ((kw * d.ghi[i] * d.days[i] * s.pr) / 100) * (1 - s.shade / 100);
    const saved = Math.min(base, Math.max(0, monthlySaved[i]));
    const rem = Math.max(0, base - saved);
    const used = Math.min(rem, (pv * s.use) / 100);
    return {
      base,
      pv,
      saved,
      used,
      grid: rem - used,
      excess: Math.max(0, pv - used),
    };
  });

  const r = { rows, kw, panels, cut: effectiveCut };
  for (const k of Object.keys(rows[0])) r[k] = totalField(rows, k);
  r.avoid = r.saved + r.used;
  const isExactPctMode = cut !== undefined || !s.actionMode || s.actionMode === "percent";
  r.pct = r.base > 0
    ? Math.min(100, isExactPctMode ? effectiveCut + (r.used / r.base) * 100 : (r.avoid / r.base) * 100)
    : 0;
  r.co2 = isMissingFactor(s.ef) ? null : (r.avoid * Number(s.ef)) / 1000;
  r.baseCo2 = isMissingFactor(s.ef) ? null : (r.base * Number(s.ef)) / 1000;
  r.gridCo2 = isMissingFactor(s.ef) ? null : (r.grid * Number(s.ef)) / 1000;
  r.value = s.rate === "" || s.rate == null ? null : r.avoid * Number(s.rate);
  const hasAction = r.saved > 1e-9;
  r.capex =
    (kw && s.cost === "") || (hasAction && s.project === "")
      ? null
      : kw * Number(s.cost || 0) + (hasAction ? Number(s.project || 0) : 0);
  r.payback =
    d.load.length === 12 && r.value > 0 && r.capex != null
      ? r.capex / r.value
      : null;
  return r;
}

// Monotone whole-400W-module solver + budget optimizer (100% compatible with work/solver.cjs)
function solve(d, s) {
  const cap = Math.floor(s.roof / 2);
  const activeCut =
    s.actionMode && s.actionMode !== "percent"
      ? undefined
      : s.cut;
  const fits = (n) => balance(d, s, n, activeCut).pct + 1e-8 >= s.goal;
  let lo = 0,
    hi = 500000;
  if (!fits(hi)) lo = null;
  else {
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (fits(mid)) hi = mid;
      else lo = mid + 1;
    }
  }
  let best = null;
  const actionActive =
    s.actionMode && s.actionMode !== "percent"
      ? evaluateOperationalAction(d, s).savedKwh > 1e-9
      : s.cut > 0;
  if (s.budget !== "" && s.cost !== "" && (!actionActive || s.project !== "")) {
    const choices =
      s.actionMode && s.actionMode !== "percent"
        ? actionActive
          ? [0, undefined]
          : [0]
        : [...new Set([0, s.cut])];
    for (const c of choices) {
      const hasEff = c === undefined ? actionActive : c > 0;
      const fixed = hasEff ? +s.project : 0;
      if (fixed > s.budget) continue;
      const limit = Math.min(
        cap,
        Math.floor((s.budget - fixed) / (0.4 * s.cost) + 1e-8)
      );
      const target = Math.min(s.goal, balance(d, s, limit, c).pct);
      let a = 0,
        b = limit;
      while (a < b) {
        const mid = Math.floor((a + b) / 2);
        if (balance(d, s, mid, c).pct + 1e-8 >= target) b = mid;
        else a = mid + 1;
      }
      const r = balance(d, s, a, c);
      if (
        !best ||
        Math.min(s.goal, r.pct) > Math.min(s.goal, best.pct) + 1e-8 ||
        (Math.abs(Math.min(s.goal, r.pct) - Math.min(s.goal, best.pct)) < 1e-8 &&
          r.capex < best.capex)
      ) {
        best = r;
      }
    }
  }
  return { need: lo, best };
}

// Chronological expanding-window next-month operational forecast (past inputs ONLY; NEVER future weather!)
function forecastNextMonth(d) {
  const n = d.load.length;
  const daily = d.load.map((v, i) => v / d.days[i]);
  const nextMonthIdx = n >= 12 ? n % 12 : n;
  const nextYear = n >= 12 ? d.year + Math.floor(n / 12) : d.year;
  const isLeap = (nextYear % 4 === 0 && nextYear % 100 !== 0) || nextYear % 400 === 0;
  const stdDays = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const nextMonthDays = d.days?.[nextMonthIdx] || stdDays[nextMonthIdx];
  const nextMonthLabel = `${MONTH_NAMES[nextMonthIdx]} ${nextYear}`;
  const nextMonthIso = `${nextYear}-${String(nextMonthIdx + 1).padStart(2, "0")}`;
  const lastRecordedLabel = `${MONTH_NAMES[(n - 1) % 12]} ${d.year}`;
  const today = new Date();
  const isHistoricalReplay = nextYear * 12 + nextMonthIdx < today.getFullYear() * 12 + today.getMonth();

  if (n === 0) {
    return {
      available: false,
      scoresSuppressed: true,
      limitedEvidence: true,
      reason: "No monthly readings available.",
    };
  }

  const baselineNextKwh = d.load[n - 1];
  const candidateNextKwh = (_sum(d.load) / _sum(d.days.slice(0, n))) * nextMonthDays;

  // All methods use identical origins. The calendar-adjusted repeat is an audit-only benchmark.
  // t = 2 .. n-1; only the target month's calendar length is known at each origin.
  const backtestRows = [];
  for (let t = 2; t < n; t++) {
    const pastLoad = d.load.slice(0, t);
    const pastDays = d.days.slice(0, t);
    const candPred = (_sum(pastLoad) / _sum(pastDays)) * d.days[t];
    const basePred = d.load[t - 1];
    const calendarPred = daily[t - 1] * d.days[t];
    const actual = d.load[t];
    backtestRows.push({
      monthIndex: t,
      monthLabel: `${MONTH_NAMES[t]} ${d.year}`,
      days: d.days[t],
      historyMonthsUsed: t,
      actualKwh: actual,
      candidateKwh: candPred,
      baselineKwh: basePred,
      calendarKwh: calendarPred,
      calendarAbsErr: Math.abs(actual - calendarPred),
      candidateAbsErr: Math.abs(actual - candPred),
      baselineAbsErr: Math.abs(actual - basePred),
    });
  }

  const sampleCount = backtestRows.length;
  // Suppress error scores if < 2 chronological test comparisons exist (n < 4)
  if (sampleCount < 2) {
    return {
      available: true,
      scoresSuppressed: true,
      limitedEvidence: true,
      limitedReason:
        n < 2
          ? "Only 1 recorded month. Showing naive repeat estimate; backtest comparison requires at least 4 months."
          : `Only ${n} recorded months (${sampleCount} test step). Error scores suppressed until at least 2 chronological test months are available.`,
      sampleCount,
      nextMonthIdx,
      nextYear,
      nextMonthLabel,
      nextMonthIso,
      nextMonthDays,
      lastRecordedLabel,
      isHistoricalReplay,
      winner: "baseline",
      winnerLabel: "Naive last-month estimate (insufficient history)",
      baselineWon: true,
      forecastKwh: baselineNextKwh,
      candidateNextKwh,
      baselineNextKwh,
      candidateMaeKwh: null,
      baselineMaeKwh: null,
      candidateWapePct: null,
      baselineWapePct: null,
      backtestRows,
    };
  }

  const testActualSum = _sum(backtestRows.map((r) => r.actualKwh));
  const candidateMaeKwh = _sum(backtestRows.map((r) => r.candidateAbsErr)) / sampleCount;
  const baselineMaeKwh = _sum(backtestRows.map((r) => r.baselineAbsErr)) / sampleCount;
  const candidateWapePct = testActualSum > 0 ? (100 * _sum(backtestRows.map((r) => r.candidateAbsErr))) / testActualSum : null;
  const baselineWapePct = testActualSum > 0 ? (100 * _sum(backtestRows.map((r) => r.baselineAbsErr))) / testActualSum : null;

  const calendarError = _sum(backtestRows.map((row) => row.calendarAbsErr));
  const calendarMaeKwh = calendarError / sampleCount;
  const calendarWapePct = testActualSum > 0 ? (100 * calendarError) / testActualSum : null;
  const candidateWins = candidateMaeKwh < baselineMaeKwh - 1e-6;
  const winner = candidateWins ? "candidate" : "baseline";
  const forecastKwh = candidateWins ? candidateNextKwh : baselineNextKwh;
  const limitedEvidence = n < 12;

  return {
    available: true,
    scoresSuppressed: false,
    limitedEvidence,
    limitedReason: limitedEvidence
      ? `Limited evidence: only ${n} recorded months (${sampleCount} expanding-window test months; full 12-month seasonal cycle not yet observed).`
      : `Single-year series (${n} months, ${sampleCount} chronological test months; year-over-year seasonality unverified).`,
    sampleCount,
    nextMonthIdx,
    nextYear,
    nextMonthLabel,
    nextMonthIso,
    nextMonthDays,
    lastRecordedLabel,
    isHistoricalReplay,
    winner,
    winnerLabel: candidateWins
      ? "Expanding daily-mean × calendar days"
      : "Last-month total (Baseline win)",
    baselineWon: !candidateWins,
    forecastKwh,
    candidateNextKwh,
    baselineNextKwh,
    candidateMaeKwh,
    baselineMaeKwh,
    candidateWapePct,
    baselineWapePct,
    calendarMaeKwh,
    calendarWapePct,
    selectedWapePct: candidateWins ? candidateWapePct : baselineWapePct,
    daily,
    backtestRows,
  };
}

// Separate next-month scenario totals (keeps operational scenario available even if PV GHI is missing)
function evaluateNextMonthScenario(d, s) {
  const fc = forecastNextMonth(d);
  if (!fc.available) return null;
  const baseKwh = fc.forecastKwh;
  const act = evaluateOperationalAction(d, s, null, true);
  const opSaved = act.valid ? Math.min(baseKwh, act.savedKwh) : 0;
  const ghiVal = d.ghi?.[fc.nextMonthIdx];
  const pvResourceAvailable = Number.isFinite(ghiVal) && ghiVal >= 0;
  const panels = Math.floor((Number(s.roof) || 0) / 2);
  const kw = panels * 0.4;
  const pvGen = pvResourceAvailable
    ? ((kw * ghiVal * fc.nextMonthDays * s.pr) / 100) * (1 - s.shade / 100)
    : 0;
  const pathways = {
    baseline: combineScenarioWindow({
      baselineKwh: baseKwh,
      operationalSavedKwh: 0,
      pvGeneratedKwh: 0,
      pvDirectUsePct: s.use,
      ef: s.ef,
      gasBasis: s.efGas,
      rate: s.rate,
      targetPct: s.goal,
    }),
    efficiency: combineScenarioWindow({
      baselineKwh: baseKwh,
      operationalSavedKwh: opSaved,
      pvGeneratedKwh: 0,
      pvDirectUsePct: s.use,
      ef: s.ef,
      gasBasis: s.efGas,
      rate: s.rate,
      targetPct: s.goal,
    }),
    solar: pvResourceAvailable
      ? combineScenarioWindow({
          baselineKwh: baseKwh,
          operationalSavedKwh: 0,
          pvGeneratedKwh: pvGen,
          pvDirectUsePct: s.use,
          ef: s.ef,
          gasBasis: s.efGas,
          rate: s.rate,
          targetPct: s.goal,
        })
      : null,
    combined: combineScenarioWindow({
      baselineKwh: baseKwh,
      operationalSavedKwh: opSaved,
      pvGeneratedKwh: pvGen,
      pvDirectUsePct: s.use,
      ef: s.ef,
      gasBasis: s.efGas,
      rate: s.rate,
      targetPct: s.goal,
    }),
  };
  return {
    forecast: fc,
    action: act,
    pvResourceAvailable,
    ghiKwhM2Day: pvResourceAvailable ? ghiVal : null,
    panels,
    kw,
    pathways,
  };
}

// Retrospective leave-one-month-out weather diagnostic (NOT an operational forecast or causal climate model)
function auditFit(d) {
  const daily = d.load.map((x, i) => x / d.days[i]),
    n = daily.length,
    peak = daily.indexOf(Math.max(...daily)),
    minIdx = daily.indexOf(Math.min(...daily)),
    mean = _sum(daily) / n;
  // Find largest month-to-month daily average shift
  let biggestJumpIdx = 0,
    biggestJumpDelta = 0;
  for (let i = 1; i < n; i++) {
    const diff = daily[i] - daily[i - 1];
    if (Math.abs(diff) > Math.abs(biggestJumpDelta)) {
      biggestJumpDelta = diff;
      biggestJumpIdx = i;
    }
  }
  if (!d.temp || d.temp.length < n || n < 8) {
    return { daily, peak, minIdx, mean, biggestJumpIdx, biggestJumpDelta };
  }
  const x = d.temp.slice(0, n).map((t) => [Math.max(18 - t, 0), Math.max(t - 24, 0)]);
  function fitParams(ids) {
    let a = mean,
      b = 0,
      c = 0;
    for (let j = 0; j < 45; j++) {
      a = Math.max(
        0,
        _sum(ids.map((i) => daily[i] - b * x[i][0] - c * x[i][1])) / ids.length
      );
      b = Math.max(
        0,
        _sum(ids.map((i) => x[i][0] * (daily[i] - a - c * x[i][1]))) /
          (_sum(ids.map((i) => x[i][0] ** 2)) || 1)
      );
      c = Math.max(
        0,
        _sum(ids.map((i) => x[i][1] * (daily[i] - a - b * x[i][0]))) /
          (_sum(ids.map((i) => x[i][1] ** 2)) || 1)
      );
    }
    return { a, b, c };
  }
  const fullParams = fitParams(x.map((_, i) => i));
  const coolingMonths = d.temp.slice(0, n).filter((t) => t > 24).length;
  const pred = x.map((_, skip) => {
    const { a, b, c } = fitParams(x.map((_, i) => i).filter((i) => i !== skip));
    return a + b * x[skip][0] + c * x[skip][1];
  });
  const base = daily.map((v) => (mean * n - v) / (n - 1));
  const err = (p) =>
    (100 * _sum(daily.map((v, i) => Math.abs(v - p[i])))) / _sum(daily);
  const model = err(pred) < err(base) ? pred : base;
  const delta = daily.map((v, i) => v - model[i]);
  return {
    daily,
    peak,
    minIdx,
    mean,
    biggestJumpIdx,
    biggestJumpDelta,
    pred,
    base,
    delta,
    model,
    weather: err(pred),
    simple: err(base),
    flag: delta.indexOf(Math.max(...delta)),
    coolingSlopeKwhDayC: fullParams.c,
    heatingSlopeKwhDayC: fullParams.b,
    baseLoadKwhDay: fullParams.a,
    coolingMonthsCount: coolingMonths,
  };
}

// Compare a subsequent actual bill against expected scenario kWh WITHOUT claiming causal savings
function compareLaterBill({ baselineKwh, expectedGridKwh, actualBillKwh, label = "" }) {
  if (
    actualBillKwh === "" ||
    actualBillKwh === null ||
    actualBillKwh === undefined ||
    !Number.isFinite(Number(actualBillKwh)) ||
    Number(actualBillKwh) < 0
  ) {
    return { available: false };
  }
  const actual = Number(actualBillKwh);
  const diffFromExpected = actual - expectedGridKwh;
  const diffFromBaseline = actual - baselineKwh;
  return {
    available: true,
    label: label || "Subsequent billing period",
    actualBillKwh: actual,
    expectedGridKwh,
    baselineKwh,
    diffFromExpectedKwh: diffFromExpected,
    diffFromExpectedPct: expectedGridKwh > 0 ? (diffFromExpected / expectedGridKwh) * 100 : null,
    diffFromBaselineKwh: diffFromBaseline,
    caveat:
      "Billing comparison only — does not establish causal savings without weather, occupancy and meter-boundary normalization.",
  };
}

function nasa(d) {
  return `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&latitude=${d.lat}&longitude=${d.lon}&format=JSON`;
}

function downloadRows(name, rows) {
  if (typeof document === "undefined") return;
  const a = document.createElement("a");
  const csv = rows
    .map((r) =>
      r
        .map((v) =>
          '"' +
          String(v ?? "")
            .replace(/^([=+@-])/, "'$1")
            .replaceAll('"', '""') +
          '"'
        )
        .join(",")
    )
    .join("\r\n");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2500);
}

function exportPlan() {
  const d = campusData(),
    s = state(),
    r = balance(d, s),
    fc = forecastNextMonth(d),
    act = evaluateOperationalAction(d, s),
    circ = computeCircularInventory({
      originalCount: s.origFixtures,
      retainedInService: s.keptCount,
      reusedElsewhere: s.reusedCount,
      sentForRecycling: s.recycleCount,
      disposed: s.disposedCount,
      unknown: s.unknownCount,
      newUnits: s.newUnitsCount,
      massKgPerUnit: s.unitMassKg,
      destinationBasis: s.destBasis,
    });
  const cur = { vku: "VND", jnu: "KRW", kmutnb: "THB" }[active];
  const pad2 = (n) => String(n).padStart(2, "0");
  downloadRows("Synergy-" + active + "-" + d.year + "-decision-ledger", [
    [
      "campus",
      "data_status",
      "month",
      "baseline_kWh",
      "mean_temp_C",
      "GHI_kWh_m2_day",
      "action_mode",
      "action_formula",
      "saved_operational_kWh",
      "usable_roof_m2",
      "pv_capacity_kWp",
      "PR_pct",
      "shade_loss_pct",
      "direct_use_cap_pct",
      "pv_generated_kWh",
      "pv_direct_used_kWh",
      "pv_surplus_uncredited_kWh",
      "remaining_grid_kWh",
      "ef_kg_per_kWh",
      "ef_gas_basis",
      "avoided_emissions_kg",
      "remaining_emissions_kg",
      "tariff_per_kWh",
      "avoided_tariff_cost",
      "target_reduction_pct",
      "circular_balance_valid",
      "next_month_forecast_label",
      "next_month_forecast_kWh",
      "currency",
    ],
    ...r.rows.map((x, i) => [
      d.title,
      d.kind,
      d.year + "-" + pad2(i + 1),
      x.base,
      d.temp?.[i] ?? "",
      d.ghi[i],
      act.mode,
      act.formula || "",
      Number(x.saved.toFixed(2)),
      s.roof,
      r.kw,
      s.pr,
      s.shade,
      s.use,
      Number(x.pv.toFixed(2)),
      Number(x.used.toFixed(2)),
      Number(x.excess.toFixed(2)),
      Number(x.grid.toFixed(2)),
      isMissingFactor(s.ef) ? "" : s.ef,
      isMissingFactor(s.ef) ? "" : s.efGas || "CO₂",
      isMissingFactor(s.ef) ? "" : Number(((x.saved + x.used) * Number(s.ef)).toFixed(2)),
      isMissingFactor(s.ef) ? "" : Number((x.grid * Number(s.ef)).toFixed(2)),
      s.rate,
      s.rate === "" ? "" : Number(((x.saved + x.used) * Number(s.rate)).toFixed(2)),
      s.goal,
      circ.valid ? "balanced" : "invalid",
      fc.nextMonthLabel || "",
      fc.forecastKwh != null ? Number(fc.forecastKwh.toFixed(1)) : "",
      cur,
    ]),
  ]);
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    MONTH_NAMES,
    defaults,
    hydrateState,
    state,
    campusData,
    isMissingFactor,
    money,
    computeLightingAction,
    computeScheduleAction,
    computeCircularInventory,
    computeEmissions,
    computeHeatStress,
    combineScenarioWindow,
    evaluateOperationalAction,
    balance,
    solve,
    forecastNextMonth,
    evaluateNextMonthScenario,
    auditFit,
    compareLaterBill,
  };
}
