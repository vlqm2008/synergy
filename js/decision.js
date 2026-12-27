/* Guided decisions share the audited calculations and preserve advanced scenarios. */
const decisionDefaults = Object.freeze({
  lighting: { count: 100, before: 40, after: 24, hours: 2000 },
  schedule: { kw: 8, hours: 200, confirmed: false }
});

let decisionStore = {};
let syncedFromLabBanner = false;
try {
  decisionStore = JSON.parse(localStorage.getItem("syn-decisions-1")) || {};
} catch {}

function decisionData() {
  return (decisionStore[active] ??= {
    lighting: { ...decisionDefaults.lighting },
    schedule: { ...decisionDefaults.schedule },
    selected: "lighting"
  });
}

function saveDecision() {
  try {
    localStorage.setItem("syn-decisions-1", JSON.stringify(decisionStore));
  } catch {}
}

function syncDecisionFromUrlParams(params) {
  if (!params) return;
  const hasLabSync = ["count", "before", "after", "hours", "heatDelta", "keep"].some((k) => params.has(k));
  if (!hasLabSync) return;
  const data = decisionContextData();
  const numOr = (key, fallback) => {
    const raw = params.get(key);
    if (raw === null || raw === "") return fallback;
    const v = Number(raw);
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  data.lighting.count = Math.round(numOr("count", data.lighting.count));
  data.lighting.before = numOr("before", data.lighting.before);
  data.lighting.after = Math.min(data.lighting.before, numOr("after", data.lighting.after));
  data.lighting.hours = numOr("hours", data.lighting.hours);
  data.selected = "lighting";

  if (params.has("heatDelta")) {
    data.heat.enabled = true;
    data.heat.month = Math.min(campusData().load.length - 1, Math.max(0, Math.round(numOr("heatMonth", 0))));
    data.heat.delta = Math.min(8, numOr("heatDelta", 2));
    data.heat.sensitivity = numOr("heatSens", 45);
  }
  if (params.has("keep")) {
    const keep = Math.round(numOr("keep", 60));
    const elsewhere = Math.round(numOr("elsewhere", 20));
    const total = data.lighting.count || 100;
    const scaledKeep = Math.min(total, Math.round((keep / 100) * total));
    const scaledReused = Math.min(total - scaledKeep, Math.round((elsewhere / 100) * total));
    data.reuse.enabled = true;
    data.reuse.retained = scaledKeep;
    data.reuse.reused = scaledReused;
    data.reuse.recycled = Math.max(0, total - scaledKeep - scaledReused);
    data.reuse.disposed = 0;
    data.reuse.unknown = 0;
  }
  syncedFromLabBanner = true;
  saveDecision();
}

const decisionNames = { lighting: "Lighting retrofit", schedule: "Schedule adjustment" };
const decisionEnergy = (value) => fmt(value, 1) + " kWh";

function decisionEstimate(kind, d, s, r, compareOnly = false) {
  const config = decisionData()[kind];
  if (!config) return { valid: false, error: "Select an action." };
  const numeric =
    kind === "lighting"
      ? [config.count, config.before, config.after, config.hours]
      : [config.kw, config.hours];
  if (!numeric.every(Number.isFinite)) return { valid: false, error: "Enter all required numeric inputs." };
  const limits = { maxHours: _sum(d.days.slice(0, d.load.length)) * 24, baselineKwh: r.base };
  const estimate =
    kind === "lighting"
      ? computeLightingAction({
          fixtures: config.count,
          wattsBefore: config.before,
          wattsAfter: config.after,
          hours: config.hours,
          ...limits
        })
      : computeScheduleAction({
          powerKw: config.kw,
          hoursAvoided: config.hours,
          comfortChecked: compareOnly || config.confirmed,
          ...limits
        });
  if (!estimate.valid) return estimate;
  const grid = r.base - estimate.savedKwh;
  const ef = activeEfMeta(d, s);
  const emissions = computeEmissions({
    baselineKwh: r.base,
    gridKwh: grid,
    ef: s.ef,
    gasBasis: ef.gas,
    targetPct: s.goal
  });
  return {
    ...estimate,
    grid,
    emissions,
    ef,
    savingsPct: r.base > 0 ? (estimate.savedKwh / r.base) * 100 : 0
  };
}

function decisionCarbon(est) {
  return est.emissions.available ? fmt(est.emissions.avoidedTonnes, 3) + " t " + est.ef.gas : "Factor required";
}

function wapePillHtml(fc) {
  if (!fc || fc.scoresSuppressed || fc.selectedWapePct == null) {
    return `<span class="lc-pill lc-pill-light-cyan">Short series · naive forecast</span>`;
  }
  return `<span class="lc-pill lc-pill-light-cyan tabular">~${fmt(fc.selectedWapePct, 1)}% WAPE (${fc.sampleCount} test mo)</span>`;
}

function renderUnifiedShellHeader(d, fc, step, nextHref, nextLabel) {
  const steps = [
    ["home", "1 · Overview"],
    ["audit", "2 · Energy Audit"],
    ["plan", "3 · Compare Actions"],
    ["report", "4 · Decision Report"],
    ["solar", "Solar Map (107)"],
    ["agent", "AI Advisor"]
  ];
  return `<div class="lc-shell-strip no-print" role="region" aria-label="Workspace context bar">
    <div class="lc-shell-top">
      <div class="lc-shell-campus">
        <span class="lc-shell-kicker">Campus</span>
        <div class="pills" role="group" aria-label="Switch active campus">
          ${Object.entries(network)
            .map(
              ([k, x]) =>
                `<button type="button" aria-pressed="${active === k}" onclick="switchCampus('${k}')">${x.title}</button>`
            )
            .join("")}
        </div>
        ${statusBadgeHtml(d)}
        ${wapePillHtml(fc)}
        <span class="lc-shell-period tabular">${period(d)}</span>
      </div>
      ${
        nextHref
          ? `<div class="lc-shell-next">
              <span class="lc-shell-kicker">Next action</span>
              <a class="btn solid" href="${nextHref}">${nextLabel} ${I("arrow-right")}</a>
            </div>`
          : ""
      }
    </div>
    <nav class="lc-step-rail" aria-label="Decision workflow steps">
      ${steps
        .map(
          ([route, label]) =>
            `<a href="#${route}?campus=${active}" ${route === step ? 'aria-current="step"' : ""}>${label}</a>`
        )
        .join("")}
    </nav>
  </div>`;
}

function decisionContext(d, fc, title, intro, step, nextHref = "", nextLabel = "") {
  return `${renderUnifiedShellHeader(d, fc, step, nextHref, nextLabel)}
  <header class="dc-header">
    <h1>${title}</h1>
    <p>${intro}</p>
  </header>`;
}

function forecastEvidence(d, fc) {
  const pct = (value) => (value == null ? "unavailable" : fmt(value, 1) + "%");
  const source = d.isSynthetic ? " Simulated readings only." : "";
  if (fc.scoresSuppressed) return `${escapeHtml(fc.limitedReason)}${source}`;
  return `<strong class="tabular">${pct(fc.selectedWapePct)} WAPE</strong> across <strong class="tabular">${fc.sampleCount}</strong> chronological test months.${source} ${escapeHtml(fc.limitedReason)}`;
}

function exportAuditMonthlyCsv() {
  const d = campusData();
  const fc = forecastNextMonth(d);
  const rows = [
    ["Month", "Status", "Days", "Electricity_kWh", "Daily_Avg_kWh"],
    ...d.load.map((v, i) => [
      `${months[i]} ${d.year}`,
      d.isSynthetic ? "Simulated" : "Reported",
      d.days[i],
      v,
      Number((v / d.days[i]).toFixed(2))
    ]),
    [
      fc.nextMonthLabel,
      `Forecast (${fc.selectedWapePct == null ? "naive" : fmt(fc.selectedWapePct, 2) + "% WAPE / " + fc.sampleCount + " test mo"})`,
      fc.nextMonthDays,
      Number(fc.forecastKwh.toFixed(1)),
      Number((fc.forecastKwh / fc.nextMonthDays).toFixed(2))
    ]
  ];
  downloadRows(`synergy-${active}-audit-monthly`, rows);
}

function decisionAudit(d, s, r, fit, fc) {
  const chart = renderConsumptionForecastChart(d, s, fc, fit, { active: false });
  const peakMonth = months[fit.peak];
  return `${decisionContext(
    d,
    fc,
    `${d.title} Energy Audit & Forecast Backtest`,
    "Inspect monthly consumption shifts, peak daily intensity, and chronological next-month forecast error before testing interventions.",
    "audit",
    "#plan",
    "Compare actions"
  )}
  <div class="dc-main-grid">
    <section class="ws-card">
      <div class="line" style="margin-bottom:8px;flex-wrap:wrap;gap:8px">
        <h2 style="margin:0">Electricity by month &amp; next-month forecast</h2>
        <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap">
          <span class="lc-pill lc-pill-light-cyan tabular">Forecast ${fc.nextMonthLabel}: ${fmt(fc.forecastKwh, 0)} kWh</span>
          ${wapePillHtml(fc)}
        </div>
      </div>
      ${chart}
      <p class="dc-forecast-evidence" style="margin-top:10px">${forecastEvidence(d, fc)}</p>
      <div class="controls" style="margin:12px 0">
        <button type="button" onclick="exportAuditMonthlyCsv()">${I("download")} Export monthly CSV</button>
        <button type="button" onclick="billDialog()">${I("upload")} Import / edit session CSV</button>
      </div>
      <details class="ws-more" open>
        <summary>Monthly electricity table (${d.load.length} recorded months + forecast)</summary>
        <div class="dc-table-wrap">
          <table class="dc-table tabular">
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col" class="num">Days</th>
                <th scope="col" class="num">Electricity (kWh)</th>
                <th scope="col" class="num">Daily avg (kWh/day)</th>
              </tr>
            </thead>
            <tbody>
              ${d.load
                .map(
                  (amount, i) =>
                    `<tr><th scope="row">${months[i]} ${d.year}${i === fit.peak ? ' <span class="lc-pill lc-pill-light-reported">Peak</span>' : ""}</th><td class="num">${d.days[i]}</td><td class="num">${fmt(amount, 0)}</td><td class="num">${fmt(amount / d.days[i], 0)}</td></tr>`
                )
                .join("")}
              <tr style="background:var(--lc-cyan-bg)">
                <th scope="row">${fc.nextMonthLabel} (Forecast)</th>
                <td class="num">${fc.nextMonthDays}</td>
                <td class="num"><strong>${fmt(fc.forecastKwh, 0)}</strong></td>
                <td class="num">${fmt(fc.forecastKwh / fc.nextMonthDays, 0)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </details>
    </section>

    <section class="ws-card ws-next">
      <p class="sp-label" style="margin-bottom:6px">Diagnostic takeaway</p>
      <h2>Peak month: ${peakMonth} ${d.year}</h2>
      <p><b class="tabular">${peakMonth}</b> recorded the highest daily demand at <b class="tabular">${fmt(fit.daily[fit.peak], 0)} kWh/day</b> (${fmt(d.load[fit.peak], 0)} kWh total).</p>
      <p>${escapeHtml(d.scope)}</p>
      ${typeof renderMvpBuildingScope === "function" ? renderMvpBuildingScope(d) : ""}
      ${typeof isMissingFactor === "function" && isMissingFactor(s.ef) && typeof renderMissingEfPrompt === "function" ? renderMissingEfPrompt(d) : ""}
      <div class="callout" style="margin:12px 0;font-size:0.84rem">
        <strong>Forecast backtest method:</strong> ${escapeHtml(fc.winnerLabel)}. ${
    fc.scoresSuppressed
      ? escapeHtml(fc.limitedReason)
      : `Selected MAE: ${fmt(fc.baselineWon ? fc.baselineMaeKwh : fc.candidateMaeKwh, 0)} kWh (${fmt(fc.forecastKwh / Math.max(1, fc.nextMonthDays), 0)} kWh/day projected for ${fc.nextMonthLabel}). Last-month repeat: ${fc.baselineWapePct == null ? "—" : fmt(fc.baselineWapePct, 1) + "% WAPE (" + fmt(fc.baselineMaeKwh, 0) + " kWh MAE)"} · Expanding daily mean: ${fc.candidateWapePct == null ? "—" : fmt(fc.candidateWapePct, 1) + "% WAPE (" + fmt(fc.candidateMaeKwh, 0) + " kWh MAE)"} · Calendar-adjusted benchmark: ${fc.calendarWapePct == null ? "—" : fmt(fc.calendarWapePct, 1) + "% WAPE"}.`
  }
      </div>
      <a class="btn solid" href="#plan" style="width:100%;justify-content:center">Compare saving actions ${I("arrow-right")}</a>
    </section>
  </div>
  ${typeof renderForecastHorizonBridge === "function" ? renderForecastHorizonBridge(d, fc) : ""}
  ${decisionCampusTable()}
  <p class="dc-secondary"><a href="#audit?view=detail">Open advanced audit, EUI &amp; weather diagnostics →</a></p>`;
}

function decisionField(name, label, value, step = "any", max = "") {
  return `<label>${label}<input name="${name}" type="number" required min="0" ${max ? `max="${max}"` : ""} step="${step}" value="${Number.isFinite(value) ? value : ""}" class="tabular"></label>`;
}

function decisionPlan(d, s, r, fit, fc) {
  const config = decisionData();
  const activeChoice = Object.hasOwn(decisionNames, config.selected) ? config.selected : "lighting";
  const options = [
    [
      "lighting",
      "Replace higher-wattage lamps with lower-wattage LEDs on a reported runtime schedule.",
      decisionField("count", "Fixture count", config.lighting.count, 1) +
        decisionField("before", "Existing watts / fixture (W)", config.lighting.before) +
        decisionField("after", "Retrofit watts / fixture (W)", config.lighting.after) +
        decisionField("hours", "Operating hours in period (h)", config.lighting.hours)
    ],
    [
      "schedule",
      "Curtail non-essential HVAC or equipment loads during reported unoccupied hours.",
      decisionField("kw", "Avoided load (kW)", config.schedule.kw) +
        decisionField("hours", "Hours avoided in period (h)", config.schedule.hours) +
        `<label class="dc-check"><input type="checkbox" name="confirmed" ${config.schedule.confirmed ? "checked" : ""}> Confirm occupancy &amp; thermal comfort before applying schedule action.</label>`
    ]
  ];

  const syncNotice = syncedFromLabBanner
    ? `<div class="callout" role="status" style="margin-bottom:14px;border-color:#06b6d4;background:var(--lc-cyan-bg)">
        <strong>Synced from The Living Campus Energy Shift:</strong> Your live lighting and scenario assumptions were carried directly into <code>#plan</code> for ${d.title}.
      </div>`
    : "";

  const efMeta = activeEfMeta(d, s);
  const whatIf5Kwh = r.base * 0.05;
  const whatIf10Kwh = r.base * 0.1;
  const whatIf5Co2 = efMeta.available ? ` (−${fmt((whatIf5Kwh * efMeta.value) / 1000, 2)} t ${efMeta.gas})` : "";
  const whatIf10Co2 = efMeta.available ? ` (−${fmt((whatIf10Kwh * efMeta.value) / 1000, 2)} t ${efMeta.gas})` : "";

  return `${decisionContext(
    d,
    fc,
    "Compare Scenarios & What-If Reductions",
    "Tune operational assumptions on the left and compare potential electricity and Scope-2 emission reductions against 5% and 10% what-if benchmarks.",
    "plan",
    "#report",
    "Decision report"
  )}
  ${syncNotice}

  <!-- Mobile Sticky Live Result Bar -->
  <div class="lc-mobile-sticky-result tabular no-print" id="plan-mobile-sticky" aria-live="polite">
    <div>
      <span id="mobile-live-name">${decisionNames[activeChoice]}</span>
      <strong id="mobile-live-kwh">Est. — kWh (potential)</strong>
    </div>
    <a class="btn solid" href="#report">Open Report →</a>
  </div>

  <div class="lc-plan-split">
    <div class="lc-plan-inputs">
      <div class="dc-compare">
        ${options
          .map(
            ([id, description, fields]) => `
          <form class="ws-card dc-option ${activeChoice === id ? "is-selected-action" : ""}" data-decision="${id}">
            <div class="line" style="margin-bottom:4px">
              <h2 style="margin:0">${decisionNames[id]}</h2>
              <span class="lc-pill ${activeChoice === id ? "lc-pill-light-reported" : "lc-pill-light-cyan"}" data-selected-pill="${id}">${activeChoice === id ? "Active scenario" : "Scenario option"}</span>
            </div>
            <p>${description}</p>
            <div class="dc-fields">${fields}</div>
            <output aria-live="polite" class="dc-result tabular"></output>
            <button class="solid" type="submit">Select scenario &amp; build A4 report →</button>
          </form>`
          )
          .join("")}
      </div>
      <div class="ws-card tabular" style="margin-top:14px">
        <div class="line" style="margin-bottom:6px">
          <h3 style="margin:0">Campus What-If Benchmarks (5% &amp; 10% Potential Reduction)</h3>
          <span class="tag tag-assumption">Potential · Not verified</span>
        </div>
        <p style="margin:0 0 8px">Reference screening scenarios across ${d.title} baseline (${decisionEnergy(r.base)} · Scope-2 purchased electricity${efMeta.available ? ` · ${escapeHtml(efMeta.label)}` : ""}):</p>
        <div class="grid-2">
          <div class="callout" style="margin:0"><strong>5% What-If Scenario:</strong> Est. −${fmt(whatIf5Kwh, 0)} kWh${whatIf5Co2} <small>(potential, requires M&amp;V)</small></div>
          <div class="callout" style="margin:0"><strong>10% What-If Scenario:</strong> Est. −${fmt(whatIf10Kwh, 0)} kWh${whatIf10Co2} <small>(potential, requires M&amp;V)</small></div>
        </div>
      </div>
      ${decisionExtraForms(d)}
    </div>

    <aside class="ws-card lc-plan-live-aside tabular" aria-label="Live scenario estimate summary">
      <p class="sp-label" style="margin-bottom:6px">Scenario Estimate · ${d.title}</p>
      <h2 id="live-aside-title" style="margin-bottom:6px">${decisionNames[activeChoice]}</h2>
      <div class="lc-live-big" id="live-aside-kwh">Est. 3,200.0 kWh</div>
      <p id="live-aside-carbon" style="font-weight:750;color:var(--lc-energy-ink);margin-bottom:12px">Est. −2.109 t CO₂ (Scope 2 · potential)</p>
      <dl class="lc-live-dl">
        <div><dt>Baseline (${period(d)})</dt><dd>${decisionEnergy(r.base)}</dd></div>
        <div><dt>Projected grid use (scenario)</dt><dd id="live-aside-grid">—</dd></div>
        <div><dt>Potential reduction share</dt><dd id="live-aside-pct">—</dd></div>
        <div><dt>Scope-2 grid factor</dt><dd>${efMeta.available ? escapeHtml(efMeta.label) : "Unset"}</dd></div>
        <div><dt>Transparent formula</dt><dd><code id="live-aside-formula">—</code></dd></div>
      </dl>
      ${typeof isMissingFactor === "function" && isMissingFactor(s.ef) && typeof renderMissingEfPrompt === "function" ? renderMissingEfPrompt(d) : ""}
      <p style="font-size:0.78rem;color:var(--muted);margin:10px 0 0;line-height:1.45">Potential modeled savings (Scope-2 purchased electricity only) — actual savings require implementation and pre/post sub-metering.</p>
      <a class="btn solid" href="#report" style="width:100%;justify-content:center;margin-top:12px">Open A4 Decision Report ${I("arrow-right")}</a>
      <a class="btn" href="#solar" style="width:100%;justify-content:center;margin-top:8px">${I("sun")} Check 107 OSM roofs</a>
    </aside>
  </div>

  <p class="dc-secondary">
    <a href="#audit">← Back to Energy Audit</a>
    <a href="#plan?view=detail">Advanced planner · whole-module solar &amp; budget solver →</a>
    <a href="./index.html#lab">Back to 3D Energy Shift Lab</a>
  </p>`;
}

function decisionExtraError(kind, d, s) {
  const heat = decisionHeat(d, s),
    reuse = kind === "lighting" ? decisionReuse() : null;
  return [heat, reuse].find((result) => result && !result.valid)?.error;
}

function bindDecisionPlan(d, s, r) {
  const updates = [];
  let refreshExtras;

  function updateStickyAside() {
    const preferred = Object.hasOwn(decisionNames, decisionData().selected) ? decisionData().selected : "lighting";
    const est = decisionEstimate(preferred, d, s, r, true);
    if ($("#live-aside-title")) $("#live-aside-title").textContent = decisionNames[preferred];
    if ($("#mobile-live-name")) $("#mobile-live-name").textContent = decisionNames[preferred];
    if (est.valid) {
      const kwhTxt = `Est. −${decisionEnergy(est.savedKwh)} (potential)`;
      const carbonTxt = est.emissions.available
        ? `Est. −${decisionCarbon(est)} (Scope 2 · not verified)`
        : "Grid factor required";
      if ($("#live-aside-kwh")) $("#live-aside-kwh").textContent = kwhTxt;
      if ($("#mobile-live-kwh")) $("#mobile-live-kwh").textContent = `${kwhTxt} · ${est.emissions.available ? "−" + decisionCarbon(est) : "EF unset"}`;
      if ($("#live-aside-carbon")) $("#live-aside-carbon").textContent = carbonTxt;
      if ($("#live-aside-grid")) $("#live-aside-grid").textContent = decisionEnergy(est.grid);
      if ($("#live-aside-pct")) $("#live-aside-pct").textContent = `−${fmt(est.savingsPct, 2)}% (potential)`;
      if ($("#live-aside-formula")) $("#live-aside-formula").textContent = est.formula;
    } else {
      if ($("#live-aside-kwh")) $("#live-aside-kwh").textContent = "Check inputs";
      if ($("#mobile-live-kwh")) $("#mobile-live-kwh").textContent = est.error || "Check inputs";
      if ($("#live-aside-formula")) $("#live-aside-formula").textContent = est.error || "Invalid input";
    }
  }

  document.querySelectorAll("[data-decision]").forEach((form) => {
    const id = form.dataset.decision;
    const output = form.querySelector("output");
    const sync = () => {
      const data = new FormData(form);
      const values = {};
      for (const input of form.querySelectorAll('input[type="number"]')) {
        values[input.name] = input.value === "" ? null : Number(input.value);
      }
      if (id === "schedule") values.confirmed = data.has("confirmed");
      decisionData()[id] = values;
      saveDecision();
      const est = form.checkValidity()
        ? decisionEstimate(id, d, s, r, true)
        : { valid: false, error: "Enter all inputs as valid, nonnegative numbers." };
      output.innerHTML = est.valid
        ? `<strong>Est. −${decisionEnergy(est.savedKwh)} (potential scenario)</strong><span>${est.emissions.available ? `Est. −${decisionCarbon(est)} (Scope 2 · not verified)` : "Grid factor required"} · ${fmt(est.savingsPct, 2)}% of baseline</span><small>${est.formula}</small>`
        : `<span class="err-text">${est.error}</span>`;
      const extraError = decisionExtraError(id, d, s);
      if (extraError) {
        const warning = document.createElement("small");
        warning.textContent = "Review included scenarios below before continuing.";
        output.append(warning);
      }
      const canApply = est.valid && !extraError && (id !== "schedule" || values.confirmed);
      form.querySelector('button[type="submit"]').disabled = !canApply;
      updateStickyAside();
      return canApply;
    };
    updates.push(sync);
    form.addEventListener("focusin", () => {
      if (decisionData().selected !== id) {
        decisionData().selected = id;
        saveDecision();
        document.querySelectorAll("[data-decision]").forEach((f) => {
          const match = f.dataset.decision === id;
          f.classList.toggle("is-selected-action", match);
          const pill = f.querySelector("[data-selected-pill]");
          if (pill) {
            pill.textContent = match ? "Active scenario" : "Scenario option";
            pill.className = `lc-pill ${match ? "lc-pill-light-reported" : "lc-pill-light-cyan"}`;
          }
        });
        updateStickyAside();
      }
    });
    form.addEventListener("input", () => refreshExtras());
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!sync()) return;
      decisionData().selected = id;
      saveDecision();
      location.hash = "report?campus=" + active;
    });
  });

  refreshExtras = bindDecisionExtras(d, s, () => updates.forEach((update) => update()));
  updateStickyAside();
}

function decisionReport(d, s, r, fit, fc) {
  if (!Object.hasOwn(decisionNames, decisionData().selected)) {
    decisionData().selected = "lighting";
    saveDecision();
  }
  const choice = decisionData().selected;
  const est = Object.hasOwn(decisionNames, choice) ? decisionEstimate(choice, d, s, r) : null;
  const intro = decisionContext(
    d,
    fc,
    "Executive Decision Report (A4 Ready)",
    "Verify the selected operational action, reproducible calculation, dataset boundary, and field M&V plan before printing or exporting.",
    "report"
  );
  if (!est?.valid || decisionExtraError(choice, d, s)) {
    return (
      intro +
      '<section class="ws-card"><h2>Confirm action inputs to generate the report</h2><p>One or more inputs need review before printing.</p><a class="btn solid" href="#plan">Return to Compare Actions</a></section><p class="dc-secondary"><a href="#report?view=detail">Advanced scenario report</a></p>'
    );
  }
  const method =
    choice === "lighting"
      ? "1) Verify physical fixture count, nameplate wattage, and operating hours. 2) Sub-meter the pilot lighting circuit across 14 matched occupied teaching days before and after lamp replacement."
      : "1) Confirm occupancy schedule and thermal comfort thresholds with building users. 2) Compare interval meter readings across 14 matched operating days before and after schedule curtailment.";
  const factor = est.emissions.available ? est.ef.label : "No national grid factor configured (emissions omitted rather than guessed).";

  return `${intro}
  <article class="ws-card dc-report lc-a4-sheet">
    <div class="lc-print-letterhead">
      <div>
        <p class="sp-label" style="margin:0">SYNERGY 2.0 · TEAM 06 EXECUTIVE DECISION BRIEF</p>
        <h2 style="margin:4px 0 0">${decisionNames[choice]} · ${escapeHtml(d.name)} (${d.title})</h2>
      </div>
      <div class="tabular" style="text-align:right;font-size:0.82rem;color:var(--muted)">
        <div>Status: <strong>${escapeHtml(d.badge || d.kind)}</strong></div>
        <div>Window: <strong>${period(d)}</strong></div>
      </div>
    </div>

    <div class="dc-metrics tabular" style="margin-top:14px">
      <div><span>Potential electricity reduction (modeled)</span><strong>Est. −${decisionEnergy(est.savedKwh)} (−${fmt(est.savingsPct, 2)}%)</strong></div>
      <div><span>Projected remaining grid electricity</span><strong>${decisionEnergy(est.grid)}</strong></div>
      <div><span>Potential Scope-2 reduction (not verified)</span><strong>${est.emissions.available ? `Est. −${decisionCarbon(est)}` : "Factor required"}</strong></div>
    </div>

    <dl class="tabular">
      <dt>Baseline &amp; boundary</dt>
      <dd>${decisionEnergy(r.base)} over ${period(d)} · ${escapeHtml(d.scope)}</dd>
      <dt>MVP building categories</dt>
      <dd>${typeof mvpBuildingScopeText === "function" ? escapeHtml(mvpBuildingScopeText(d)) : escapeHtml(d.boundaryNote)}</dd>
      <dt>Forecast benchmark</dt>
      <dd>${fc.nextMonthLabel}: ${fmt(fc.forecastKwh, 0)} kWh (${fc.selectedWapePct == null ? "naive" : `${fmt(fc.selectedWapePct, 1)}% WAPE across ${fc.sampleCount} test months`})</dd>
      <dt>Transparent formula</dt>
      <dd><code>${est.formula}</code></dd>
      <dt>Grid emission factor</dt>
      <dd>${escapeHtml(factor)}</dd>
      <dt>Tariff cost impact</dt>
      <dd>${
        s.rate === "" || s.rate == null
          ? "Tariff unset — enter local tariff in Advanced Planner to compute financial payback."
          : `${fmt(est.savedKwh * Number(s.rate), 0)} ${currency()} avoided at ${fmt(Number(s.rate), 2)} ${currency()}/kWh`
      }</dd>
      <dt>On-site M&amp;V protocol</dt>
      <dd>${method}</dd>
      ${decisionExtraSummary(choice, d, s)
        .map(([label, value]) => `<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`)
        .join("")}
    </dl>

    <div class="lc-print-signoff">
      <span>Prepared via Synergy Living Campus (client-side deterministic engine · source records immutable).</span>
      <span> Potential Scope-2 planning estimate — not verified actual savings or whole-building carbon footprint.</span>
    </div>

    <div class="controls dc-export no-print" style="margin-top:14px">
      <button class="solid" type="button" onclick="window.print()">Print / Save A4 PDF</button>
      <button type="button" onclick="exportDecision()">${I("download")} Export Decision CSV</button>
      <a class="btn" href="#solar">${I("sun")} Validate 107 Roofs</a>
      <a class="btn" href="#agent">${I("zap")} Ask AI Advisor</a>
    </div>
  </article>
  <p class="dc-secondary no-print">
    <a href="#plan">← Edit action assumptions</a>
    <a href="#report?view=detail">Open full 4-pathway &amp; circularity technical report →</a>
  </p>`;
}

function exportDecision() {
  const d = campusData(),
    s = state(),
    r = balance(d, s);
  const choice = Object.hasOwn(decisionNames, decisionData().selected) ? decisionData().selected : "lighting";
  const est = decisionEstimate(choice, d, s, r);
  if (!est.valid || decisionExtraError(choice, d, s)) return;
  downloadRows(`synergy-${active}-decision`, [
    ["Field", "Value"],
    ["Campus", d.title],
    ["Period", period(d)],
    ["Data Status", d.badge || d.kind],
    ["Scope", d.scope],
    ["Action", decisionNames[choice]],
    ["Calculation", est.formula],
    ["Baseline kWh", r.base],
    ["Estimated savings kWh", est.savedKwh],
    ["Estimated bill savings", s.rate === "" || s.rate == null ? "Tariff required" : est.savedKwh * Number(s.rate)],
    ["Currency", currency()],
    ["Grid use after action kWh", est.grid],
    ["Scope 2 gas basis", est.ef.gas],
    ["Emissions factor kg/kWh", est.emissions.ef ?? "Unavailable"],
    ["Factor label", est.ef.label],
    ["Estimated avoided emissions t", est.emissions.avoidedTonnes ?? "Unavailable"],
    ...decisionExtraSummary(choice, d, s)
  ]);
}
