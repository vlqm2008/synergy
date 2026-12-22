// Monthly screening. Source readings remain immutable. User bills stay in memory.
let active = "vku",
  scenarios = {},
  overrides = {},
  focusMonth = 0;
try {
  const old = JSON.parse(localStorage.getItem("syn-plans-2"));
  if (old && Object.hasOwn(network, old.active)) {
    active = old.active;
    scenarios = old.scenarios || {};
  }
} catch {}
const defaults = () => ({
  roof: 500,
  pr: 80,
  use: 70,
  shade: 0,
  cut: 5,
  goal: 15,
  ef: "",
  rate: "",
  cost: "",
  project: "",
  budget: "",
  area: "",
  hours: 50,
  hvac: "Unknown",
  lighting: "Unknown",
  poly: [],
  height: 14,
});
function state() {
  return (scenarios[active] ??= defaults());
}
function persist() {
  try {
    localStorage.setItem("syn-plans-2", JSON.stringify({ active, scenarios }));
  } catch {
    toast("Session only · Storage unavailable");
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
        scope:
          "User-confirmed readings for this session only. Check that all months refer to the same meter and period.",
      }
    : d;
}
const money = (n, k = active) =>
  n == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: { vku: "VND", jnu: "KRW", kmutnb: "THB" }[k],
        maximumFractionDigits: 0,
      }).format(n);
const totalField = (a, k) => sum(a.map((r) => r[k]));
function balance(d, s, panels = Math.floor(s.roof / 2), cut = s.cut) {
  const kw = panels * 0.4;
  let rows = d.load.map((base, i) => {
    const pv = ((kw * d.ghi[i] * d.days[i] * s.pr) / 100) * (1 - s.shade / 100),
      saved = (base * cut) / 100,
      used = Math.min(base - saved, (pv * s.use) / 100);
    return {
      base,
      pv,
      saved,
      used,
      grid: base - saved - used,
      excess: pv - used,
    };
  });
  let r = { rows, kw, panels, cut };
  for (let k of Object.keys(rows[0])) r[k] = totalField(rows, k);
  r.avoid = r.saved + r.used;
  r.pct = Math.min(100, cut + (r.used / r.base) * 100);
  r.co2 = s.ef === "" ? null : (r.avoid * s.ef) / 1000;
  r.value = s.rate === "" ? null : r.avoid * s.rate;
  r.capex =
    (kw && s.cost === "") || (cut && s.project === "")
      ? null
      : kw * s.cost + (cut ? +s.project : 0);
  r.payback =
    d.load.length === 12 && r.value > 0 && r.capex != null
      ? r.capex / r.value
      : null;
  return r;
}
// A monotone search in whole 400 W modules. Optional fixed efficiency bundle.
function solve(d, s) {
  const cap = Math.floor(s.roof / 2),
    fits = (n) => balance(d, s, n).pct + 1e-8 >= s.goal;
  let lo = 0,
    hi = 500000;
  if (!fits(hi)) lo = null;
  else
    while (lo < hi) {
      let mid = Math.floor((lo + hi) / 2);
      if (fits(mid)) hi = mid;
      else lo = mid + 1;
    }
  let best = null;
  if (s.budget !== "" && s.cost !== "" && (s.cut === 0 || s.project !== "")) {
    for (const c of new Set([0, s.cut])) {
      let fixed = c ? +s.project : 0;
      if (fixed > s.budget) continue;
      let limit = Math.min(
        cap,
        Math.floor((s.budget - fixed) / (0.4 * s.cost) + 1e-8),
      );
      let target = Math.min(s.goal, balance(d, s, limit, c).pct),
        a = 0,
        b = limit;
      while (a < b) {
        let mid = Math.floor((a + b) / 2);
        if (balance(d, s, mid, c).pct + 1e-8 >= target) b = mid;
        else a = mid + 1;
      }
      let r = balance(d, s, a, c);
      if (
        !best ||
        Math.min(s.goal, r.pct) > Math.min(s.goal, best.pct) + 1e-8 ||
        (Math.abs(Math.min(s.goal, r.pct) - Math.min(s.goal, best.pct)) <
          1e-8 &&
          r.capex < best.capex)
      )
        best = r;
    }
  }
  return { need: lo, best };
}
// Fit nonnegative heating and cooling responses to monthly mean temperatures.
// Every validation prediction excludes that month. Compare with a leave-one-out mean.
function auditFit(d) {
  const daily = d.load.map((x, i) => x / d.days[i]),
    n = daily.length,
    peak = daily.indexOf(Math.max(...daily)),
    mean = sum(daily) / n;
  if (!d.temp || n < 8) return { daily, peak, mean };
  let x = d.temp.map((t) => [Math.max(18 - t, 0), Math.max(t - 24, 0)]);
  function fit(skip) {
    let a = mean,
      b = 0,
      c = 0,
      ids = x.map((_, i) => i).filter((i) => i !== skip);
    for (let j = 0; j < 45; j++) {
      a = Math.max(
        0,
        sum(ids.map((i) => daily[i] - b * x[i][0] - c * x[i][1])) / ids.length,
      );
      b = Math.max(
        0,
        sum(ids.map((i) => x[i][0] * (daily[i] - a - c * x[i][1]))) /
          (sum(ids.map((i) => x[i][0] ** 2)) || 1),
      );
      c = Math.max(
        0,
        sum(ids.map((i) => x[i][1] * (daily[i] - a - b * x[i][0]))) /
          (sum(ids.map((i) => x[i][1] ** 2)) || 1),
      );
    }
    return a + b * x[skip][0] + c * x[skip][1];
  }
  const pred = x.map((_, i) => fit(i)),
    base = daily.map((v) => (mean * n - v) / (n - 1)),
    err = (p) =>
      (100 * sum(daily.map((v, i) => Math.abs(v - p[i])))) / sum(daily);
  let model = err(pred) < err(base) ? pred : base,
    delta = daily.map((v, i) => v - model[i]);
  return {
    daily,
    peak,
    mean,
    pred,
    base,
    delta,
    model,
    weather: err(pred),
    simple: err(base),
    flag: delta.indexOf(Math.max(...delta)),
  };
}
function nasa(d) {
  return `https://power.larc.nasa.gov/api/temporal/climatology/point?parameters=ALLSKY_SFC_SW_DWN&community=RE&latitude=${d.lat}&longitude=${d.lon}&format=JSON`;
}
function downloadRows(name, rows) {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        rows
          .map((r) =>
            r
              .map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"')
              .join(","),
          )
          .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function exportPlan() {
  const d = campusData(),
    s = state(),
    r = balance(d, s);
  downloadRows("Synergy-" + active + "-" + d.year, [
    [
      "campus",
      "source",
      "month",
      "kWh",
      "C",
      "GHI_kWh_m2_day",
      "usable_m2",
      "kWp",
      "PR_pct",
      "shade_loss_pct",
      "direct_pct",
      "efficiency_pct",
      "saved_kWh",
      "pv_kWh",
      "direct_kWh",
      "uncredited_kWh",
      "grid_kWh",
      "kg_CO2_per_kWh",
      "avoided_kg_CO2",
      "tariff",
      "avoided_cost",
      "target_pct",
      "capex",
      "currency",
    ],
    ...r.rows.map((x, i) => [
      d.title,
      d.kind,
      d.year + "-" + pad(i + 1),
      x.base,
      d.temp?.[i],
      d.ghi[i],
      s.roof,
      r.kw,
      s.pr,
      s.shade,
      s.use,
      s.cut,
      x.saved,
      x.pv,
      x.used,
      x.excess,
      x.grid,
      s.ef,
      s.ef === "" ? "" : (x.saved + x.used) * s.ef,
      s.rate,
      s.rate === "" ? "" : (x.saved + x.used) * s.rate,
      s.goal,
      r.capex,
      currency(),
    ]),
  ]);
}

