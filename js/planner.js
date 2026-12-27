// Synergy 2.0 Primary Decision Flow: Overview -> Energy Audit -> Scenario Planner -> Decision Report (+ Solar Map)
const escapeHtml = (v) =>
  String(v ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");

const isPlanner = () =>
  ["home", "audit", "solar", "plan", "report", "agent"].includes(page);

const currency = (k = active) => ({ vku: "VND", jnu: "KRW", kmutnb: "THB" })[k] || "USD";

const period = (d) =>
  months[0] +
  (d.load.length > 1 ? " – " + months[d.load.length - 1] : "") +
  " " +
  d.year;

const mwh = (x) => fmt(x / 1000, 2);
const go = (route, text, icon = "arrow-right", solid = false) =>
  `<a class="btn ${solid ? "solid" : ""}" href="#${route}">${text} ${I(icon)}</a>`;

function statusBadgeHtml(d) {
  if (d.isUserOverride) return `<span class="tag tag-assumption">User session bills</span>`;
  if (d.isSynthetic) return `<span class="tag tag-simulated">Simulated</span>`;
  if (d.isPartial) return `<span class="tag tag-partial">Reported · Partial (${d.load.length} mo)</span>`;
  return `<span class="tag tag-reported">Reported</span>`;
}

function activeEfMeta(d, s) {
  if (isMissingFactor(s.ef)) {
    return {
      available: false,
      label: "Factor unset (Unavailable)",
      short: "Unset",
      gas: s.efGas || "CO₂",
      provenance: "Missing",
    };
  }
  const preset = (d.efPresets || []).find(
    (p) => p.id === s.efPreset && Math.abs(p.value - Number(s.ef)) < 1e-6
  );
  if (preset) {
    return {
      available: true,
      value: preset.value,
      gas: preset.gasBasis,
      label: `${preset.value} ${preset.units} (${preset.country} ${preset.year})`,
      short: `${preset.value} ${preset.units}`,
      source: preset.source,
      url: preset.url,
      note: preset.note,
      provenance: d.isSynthetic ? "Sourced EF × Simulated load" : "Sourced national factor",
    };
  }
  return {
    available: true,
    value: Number(s.ef),
    gas: s.efGas || "CO₂",
    label: `${s.ef} kg ${s.efGas || "CO₂"}/kWh (User manual factor)`,
    short: `${s.ef} kg ${s.efGas || "CO₂"}/kWh`,
    source: s.efDoc || "User-supplied manual grid factor",
    url: "",
    note: "Verify gas basis, grid boundary and reporting year.",
    provenance: "User assumption",
  };
}

function effectiveCoolingSensitivity(s, fit) {
  if (s.coolingSens !== "" && s.coolingSens !== null && Number.isFinite(Number(s.coolingSens)) && Number(s.coolingSens) >= 0) {
    return {
      value: Number(s.coolingSens),
      basis: "User assumption",
      note: "Manager-supplied cooling sensitivity isolated from measured series.",
    };
  }
  if (s.coolingSensBasis === "fitted" && fit?.coolingSlopeKwhDayC > 0) {
    return {
      value: Number(fit.coolingSlopeKwhDayC.toFixed(1)),
      basis: "Retrospective monthly fit",
      note: `Fitted on ${fit.coolingMonthsCount} months >24 °C (diagnostic correlation, not a causal climate forecast).`,
    };
  }
  return {
    value: 45,
    basis: "Illustrative assumption",
    note: "Assumption-based example isolated from measured readings (edit kWh/day/°C anytime).",
  };
}

function switchCampus(k) {
  if (!Object.hasOwn(network, k)) return;
  active = k;
  document.body.dataset.campus = k;
  persist();
  render();
}

function applyEfPreset(presetId, k = active) {
  const d = campusData(k),
    s = state(k);
  if (presetId === "unset") {
    s.ef = "";
    s.efPreset = "unset";
  } else if (presetId === "manual") {
    s.efPreset = "manual";
    if (s.ef === "") s.ef = 0.5;
  } else {
    const p = (d.efPresets || []).find((x) => x.id === presetId);
    if (p) {
      s.ef = p.value;
      s.efPreset = p.id;
      s.efGas = p.gasBasis;
      s.efDoc = p.source;
    }
  }
  persist();
  render();
}

function openEvidenceDrawer() {
  const d = campusData(),
    s = state(),
    r = balance(d, s),
    fc = forecastNextMonth(d),
    fit = auditFit(d),
    act = evaluateOperationalAction(d, s),
    efMeta = activeEfMeta(d, s),
    drawer = $("#drawer");

  drawer.innerHTML = `
    <div class="line">
      <h2>${I("clipboard-check")} Evidence &amp; assumptions · ${d.title}</h2>
      <button type="button" aria-label="Close drawer" onclick="$('#drawer').close()">${I("x")}</button>
    </div>
    <p>Every number in the GUI, AI advisor and exported report comes from the same deterministic formulas below. Source records remain immutable.</p>
    <div class="controls" style="margin:10px 0">
      <span class="tag tag-reported">Reported</span>
      <span class="tag tag-simulated">Simulated</span>
      <span class="tag tag-assumption">User assumption</span>
      <span class="tag tag-forecast">Forecast</span>
      <span class="tag tag-map">Map estimate</span>
    </div>

    <div class="form-section">
      <h3>1. Campus evidence boundary</h3>
      <dl class="meta-list" style="margin-top:6px">
        <div><dt>Institution</dt><dd>${escapeHtml(d.name)} (${escapeHtml(d.area)})</dd></div>
        <div><dt>Coverage</dt><dd>${period(d)} (${d.load.length} months · ${_sum(d.days.slice(0, d.load.length))} days)</dd></div>
        <div><dt>Data status</dt><dd>${statusBadgeHtml(d)} — ${escapeHtml(d.kind)}</dd></div>
        <div><dt>Meter scope</dt><dd>${escapeHtml(d.scope)}</dd></div>
        <div><dt>Spatial boundary</dt><dd>107 OpenStreetMap building footprints (12 VKU, 56 JNU, 39 KMUTNB; ODbL 1.0) are screening proxies, not surveyed roof plans or building sub-meters.</dd></div>
      </dl>
    </div>

    <div class="form-section">
      <h3>2. Transparent calculation formulas</h3>
      <ul style="padding-left:18px;margin:6px 0;font-size:12.5px;color:var(--ink-secondary);line-height:1.55">
        <li><b>Lighting action:</b> <code>fixtures × (W_before − W_after) × hours ÷ 1,000</code> (active: ${escapeHtml(act.formula || "percent mode")}).</li>
        <li><b>Schedule action:</b> <code>power_kW × hours_avoided</code> (requires occupancy &amp; thermal comfort check).</li>
        <li><b>No double counting:</b> Only one operational intervention mode is subtracted from baseline load; self-consumed PV (<code>min(remaining_load, PV × direct_use%)</code>) applies strictly to remaining demand.</li>
        <li><b>Operational carbon (Scope 2):</b> <code>grid_kWh × EF_kg_per_kWh ÷ 1,000 = tonnes</code> (${escapeHtml(efMeta.label)}). Explicit <code>0</code> is preserved; missing factors stay unavailable.</li>
        <li><b>Next-month forecast:</b> Expanding-window daily mean × next-month days vs. last-month total on identical chronological test months (${fc.sampleCount} test steps; past inputs only, zero future weather).</li>
        <li><b>Hotter-month stress:</b> <code>Δ°C × cooling_kWh_per_day_C × days</code> (<code>0 °C</code> = zero change; non-causal stress test).</li>
        <li><b>Circular inventory:</b> <code>retained + reused + sent_for_recycling + disposed + unknown = original_fixtures</code>. New units tracked separately; no embodied carbon inferred without LCA data.</li>
      </ul>
    </div>

    <div class="form-section">
      <h3>3. Provenance &amp; reset controls</h3>
      <div class="controls" style="margin-top:8px">
        ${overrides[active] ? `<button type="button" class="solid" onclick="delete overrides[active];$('#drawer').close();render()">Restore immutable ${network[active].title} source</button>` : ""}
        <button type="button" onclick="$('#drawer').close();resetScenario()">Reset ${d.title} scenario assumptions</button>
      </div>
    </div>
  `;
  drawer.showModal();
}

function renderContextHeader(d, s, r, fc, fit) {
  const totalDays = _sum(d.days.slice(0, d.load.length));
  const avgDaily = r.base / (totalDays || 1);
  const efMeta = activeEfMeta(d, s);
  const em = computeEmissions({
    baselineKwh: r.base,
    gridKwh: r.grid,
    ef: s.ef,
    targetPct: s.goal,
    gasBasis: efMeta.gas,
  });

  return `
    <div class="ctx-bar">
      <div class="ctx-top">
        <div class="ctx-title">
          <div class="pills" role="group" aria-label="Select campus">
            ${Object.entries(network)
              .map(
                ([k, x]) =>
                  `<button type="button" aria-pressed="${active === k}" onclick="switchCampus('${k}')">${x.title}</button>`
              )
              .join("")}
          </div>
          ${statusBadgeHtml(d)}
          <div class="ctx-meta">
            <b>${escapeHtml(d.name)}</b> · <span>${period(d)}</span> · <span>Currency: ${currency()}</span>
          </div>
        </div>
        <div class="controls no-print">
          <button type="button" onclick="openEvidenceDrawer()">${I("circle-help")} Evidence &amp; assumptions</button>
          <button type="button" onclick="resetScenario()">Reset ${d.title}</button>
        </div>
      </div>
      ${
        overrides[active]
          ? `<div class="session line" style="margin:0">
              <span><b>Session bills active</b> (${d.load.length} months in memory; source ${network[active].title} data unchanged).</span>
              <button type="button" onclick="delete overrides[active];render()">Restore source readings</button>
            </div>`
          : ""
      }
      <div class="kpi-strip">
        <div class="kpi-item accent-red">
          <small>Observed &amp; peak demand (${period(d)})</small>
          <strong>${fmt(r.base, 0)} kWh</strong>
          <span>${fmt(avgDaily, 1)} kWh/day avg · <b class="nz-inline-red">Peak: ${months[fit.peak]} (${fmt(fit.daily[fit.peak], 0)} kWh/day)</b></span>
        </div>
        <div class="kpi-item accent-amber">
          <small>Next-month forecast (${fc.nextMonthLabel})</small>
          <strong>${fmt(fc.forecastKwh, 0)} kWh</strong>
          <span>${fc.isHistoricalReplay ? "Historical replay" : "Live forecast"} · ${fc.baselineWon ? "Baseline won" : "Daily-mean won"}${fc.scoresSuppressed ? " (naive)" : ` (MAE ${fmt(Math.min(fc.candidateMaeKwh, fc.baselineMaeKwh), 0)} kWh)`}</span>
        </div>
        <div class="kpi-item accent-green">
          <small>Scenario grid imports (${period(d)})</small>
          <strong>${fmt(r.grid, 0)} kWh</strong>
          <span class="nz-inline-green">−${fmt(r.avoid, 0)} kWh (−${fmt(r.pct, 1)}% vs ${s.goal}% target)</span>
        </div>
        <div class="kpi-item accent-campus">
          <small>Operational emissions (Scope 2)</small>
          <strong>${em.available ? `${fmt(em.projectedTonnes, 2)} t ${efMeta.gas}` : "Factor unset"}</strong>
          <span class="nz-inline-green">${em.available ? `Avoids −${fmt(em.avoidedTonnes, 2)} t ${efMeta.gas} · ${efMeta.short}` : `Select ${d.country} grid factor or enter manual EF`}</span>
        </div>
      </div>
    </div>
  `;
}

function showPlanner() {
  const d = campusData(),
    s = state(),
    r = balance(d, s),
    fit = auditFit(d),
    fc = forecastNextMonth(d);

  $("#page").classList.add("v2");
  const actionSlot = $("#bar .bar-actions-slot") || $("#bar .right");
  if (page === "home" && !workspaceDetail) {
    actionSlot.innerHTML = `<button type="button" onclick="openEvidenceDrawer()">${I("circle-help")} Evidence &amp; formulas</button><button type="button" onclick="billDialog()">${I("upload")} Session CSV</button>`;
    $("#page").innerHTML = renderWorkspaceStart(d, s, r, fit, fc);
    return;
  }
  const guidedView = { audit: decisionAudit, plan: decisionPlan, report: decisionReport }[page];
  if (guidedView && !decisionDetail) {
    actionSlot.innerHTML =
      page === "report"
        ? `<button type="button" onclick="openEvidenceDrawer()">${I("circle-help")} Evidence &amp; formulas</button><button type="button" class="solid" onclick="window.print()">Print / Save A4 PDF</button>`
        : `<button type="button" onclick="openEvidenceDrawer()">${I("circle-help")} Evidence &amp; formulas</button><button type="button" onclick="billDialog()">${I("upload")} Session CSV</button>`;
    $("#page").innerHTML = guidedView(d, s, r, fit, fc);
    if (page === "plan") bindDecisionPlan(d, s, r);
    return;
  }
  actionSlot.innerHTML = `
    <button type="button" onclick="openEvidenceDrawer()">${I("circle-help")} Evidence &amp; formulas</button>
    <button type="button" onclick="resetScenario()">Reset ${d.title}</button>
    <button type="button" onclick="exportPlan()">${I("download")} Export CSV</button>
    ${
      page === "report"
        ? `<button type="button" class="solid" onclick="window.print()">Print / Save A4 PDF</button>`
        : `<button type="button" class="solid" onclick="billDialog()">${I("upload")} Add bills</button>`
    }
  `;

  const nextByPage = {
    home: ["#audit", "Energy Audit"],
    audit: ["#plan", "Compare Actions"],
    plan: ["#report", "Decision Report"],
    report: ["#solar", "Solar Map (107)"],
    solar: ["#plan", "Compare Actions"],
    agent: ["#report", "Decision Report"]
  }[page] || ["", ""];

  const viewHtml = {
    home: homeUI,
    audit: auditUI,
    solar: solarUI,
    plan: planUI,
    report: reportUI,
    agent: agentUI,
  }[page](d, s, r, fit, fc);

  const unifiedTop = typeof renderUnifiedShellHeader === "function"
    ? renderUnifiedShellHeader(d, fc, page, nextByPage[0], nextByPage[1])
    : "";

  $("#page").innerHTML = `
    ${unifiedTop}
    ${renderContextHeader(d, s, r, fc, fit)}
    ${viewHtml}
    <details class="appendix no-print" style="margin-top:16px">
      <summary>${d.title} · Scope boundary, NASA POWER solar climatology &amp; data provenance</summary>
      ${notes(d)}
    </details>
  `;

  if (page === "solar") {
    (roofMode === "map" ? mountMap() : mountScene()).catch(() => {
      if ($("#world")) {
        $("#world").textContent = "Viewer unavailable. Enter the usable roof area below.";
      }
    });
  }
}

function renderMissingEfPrompt(d) {
  const presets = d.efPresets || [];
  const whyNote = d.isSynthetic
    ? "Left unset by default so synthetic B001–B003 building loads are not automatically counted as official Thailand campus Scope-2 inventory until you confirm a grid factor."
    : "Select an official national grid factor matching the country and billing reference year, or enter a documented manual factor.";
  return `<div class="callout warn-box no-print" style="margin:10px 0 0">
    <strong>Grid emission factor unset (Scope-2 purchased electricity):</strong>
    <p style="margin:4px 0 8px;font-size:0.8rem">${whyNote}</p>
    <div class="controls">
      ${presets
        .map(
          (p) =>
            `<button type="button" title="${escapeHtml(whyNote + " Official source: " + p.source)}" onclick="applyEfPreset('${p.id}')">Apply ${escapeHtml(p.country)} ${p.year} (${p.value} ${escapeHtml(p.units)})</button>`
        )
        .join("")}
      <a class="btn" href="#audit?view=detail">Enter manual EF</a>
    </div>
  </div>`;
}

function mvpBuildingScopeText(d) {
  if (d.title === "KMUTNB") {
    return "Covers all 3 MVP building categories (Simulated): B001 Academic (12,000 m²), B002 Laboratory (8,500 m²), and B003 Office (6,500 m²) — 27,000 m² total synthetic floor area; 39 OSM roof outlines are separate spatial references.";
  }
  if (d.title === "JNU") {
    return "Shared site utility meter (Ara Lot 1, Jan–Aug 2026 across two campus addresses). Academic, Laboratory, and Office buildings are not sub-metered separately; 56 OSM roof outlines are spatial references only.";
  }
  return "Whole-campus utility meter covering VKU Academic, Laboratory, and Administrative Office buildings as one institutional monthly total (no per-building sub-meters; 12 OSM roof outlines are spatial references only).";
}

function renderMvpBuildingScope(d) {
  return `<details class="ws-more" style="margin-top:10px">
    <summary>Building category scope (Academic · Laboratory · Office) &amp; meter boundary</summary>
    <p style="margin-top:6px">${escapeHtml(mvpBuildingScopeText(d))}</p>
  </details>`;
}

function renderForecastHorizonBridge(d, fc) {
  const winMae =
    !fc || fc.scoresSuppressed
      ? null
      : fc.baselineWon
        ? fc.baselineMaeKwh
        : fc.candidateMaeKwh;
  const accuracySummary =
    !fc || fc.scoresSuppressed
      ? "Short series — naive repeat shown."
      : `Method: <b>${escapeHtml(fc.winnerLabel)}</b> · <b>${fmt(fc.selectedWapePct, 1)}% WAPE</b> (MAE <b>${fmt(winMae, 0)} kWh</b>, ${fc.sampleCount} held-out mo)${fc.baselineWon ? " — simpler baseline won" : ""}.`;
  return `
    <div class="callout forecast-bridge no-print" role="region" aria-label="Forecasting resolution and 24-hour ML benchmark bridge" style="margin-top:16px">
      <div class="line" style="gap:8px;align-items:flex-start;flex-wrap:wrap">
        <div style="flex:1;min-width:240px">
          <strong>Forecast scope (Monthly campus meter vs. 24h Day-Ahead ML):</strong>
          ${escapeHtml(d.title)} provides monthly utility totals, forecasting <b>${fmt(fc.forecastKwh, 0)} kWh/month</b> (${fmt(fc.forecastKwh / Math.max(1, fc.nextMonthDays), 0)} kWh/day for ${fc.nextMonthLabel}). ${accuracySummary}
        </div>
        <div class="controls">
          <a class="btn" href="#forecasts">${I("chart-no-axes-combined")} 24h ML vs. Baseline</a>
          <a class="btn" href="#import">${I("cloud-upload")} Test your 24h CSV</a>
        </div>
      </div>
      <details style="margin-top:8px">
        <summary>Why day-ahead (24h) ML forecasting runs on separate reference meters</summary>
        <p style="margin-top:5px">One-day-ahead machine-learning forecasting requires sub-hourly or hourly interval meters. Rather than fabricating daily readings from monthly campus bills, Synergy benchmarks 24-hour Gradient Boosting &amp; Ridge regression on reported interval datasets — reporting honestly where ML wins (SeoulTech: 15.84% vs. 18.53% WAPE) and where a historical profile baseline beats ML (CU-BEMS: 39.05% vs. 44.95% WAPE).</p>
      </details>
    </div>
  `;
}

function renderWorkspaceStart(d, s, r, fit, fc) {
  const totalDays = _sum(d.days.slice(0, d.load.length)) || 1;
  const dailyAvg = r.base / totalDays;
  const efMeta = activeEfMeta(d, s);
  const emBase = computeEmissions({ baselineKwh: r.base, gridKwh: r.base, ef: s.ef, gasBasis: efMeta.gas });
  const pot5Kwh = r.base * 0.05;
  const pot10Kwh = r.base * 0.1;
  const shellBar = typeof renderUnifiedShellHeader === "function"
    ? renderUnifiedShellHeader(d, fc, "home", "#audit", "Energy Audit")
    : "";
  const brand = typeof campusBrands !== "undefined" ? campusBrands[active] : null;
  const wapeShort = fc.scoresSuppressed || fc.selectedWapePct == null
    ? "Naive baseline"
    : `~${fmt(fc.selectedWapePct, 1)}% WAPE · ${escapeHtml(fc.winnerLabel)}`;
  return `
    ${shellBar}
    <header class="ws-heading suite-ws-head campus-personalized-hero" data-campus-hero="${active}">
      <div>
        <div class="ws-context">
          ${brand ? `<img src="${brand.logo}" alt="${d.title} logo" class="ws-hero-crest">` : ""}
          ${typeof renderCampusSwatches === "function" ? renderCampusSwatches(active) : ""}
          ${statusBadgeHtml(d)}
          <span class="tabular ws-period-label">${period(d)}</span>
        </div>
        <h1>${d.title} · Campus Energy &amp; Scope-2 Overview</h1>
        <p>${escapeHtml(d.name)} · ${escapeHtml(d.scope)}</p>
      </div>
      ${campusMedia(active)}
    </header>

    <div class="ws-exec-kpis tabular" aria-label="Key campus energy indicators">
      <article class="ws-kpi-tile tile-campus">
        <span class="sp-label">${d.isSynthetic ? "Simulated Electricity Load" : "Reported Electricity"}</span>
        <strong>${fmt(r.base, 0)} <small>kWh</small></strong>
        <span class="tile-sub">${d.load.length} ${d.load.length === 1 ? "month" : "months"} · ${fmt(dailyAvg, 0)} kWh/day avg</span>
      </article>
      <article class="ws-kpi-tile tile-red">
        <span class="sp-label">Peak Demand Month</span>
        <strong>${months[fit.peak]} ${d.year}</strong>
        <span class="tile-sub">${fmt(d.load[fit.peak], 0)} kWh · ${fmt(fit.daily[fit.peak], 0)} kWh/day</span>
      </article>
      <article class="ws-kpi-tile tile-amber">
        <span class="sp-label">Next-Month Forecast (${fc.nextMonthLabel})</span>
        <strong>${fmt(fc.forecastKwh, 0)} <small>kWh</small></strong>
        <span class="tile-sub">${fmt(fc.forecastKwh / Math.max(1, fc.nextMonthDays), 0)} kWh/day · ${wapeShort}</span>
      </article>
      <article class="ws-kpi-tile tile-green">
        <span class="sp-label">Scope-2 Carbon Baseline</span>
        <strong>${emBase.available ? `${fmt(emBase.baselineTonnes, 1)} <small>t ${efMeta.gas}</small>` : "Factor Unset"}</strong>
        <span class="tile-sub">${emBase.available ? escapeHtml(efMeta.label) : `Select ${d.country} preset in Audit`}</span>
      </article>
    </div>

    <div class="ws-grid">
      <section class="ws-card tabular" aria-labelledby="ws-targets-title">
        <div class="line" style="margin-bottom:8px">
          <h2 id="ws-targets-title" style="margin:0">What-If Screening Targets (Potential, Not Verified)</h2>
          <span class="lc-pill lc-pill-light-reported">Scope-2 Purchased Electricity</span>
        </div>
        <p style="margin:0 0 12px;font-size:0.86rem;color:var(--muted)">Reference 5% and 10% reduction benchmarks across ${d.title}’s ${period(d)} baseline (${fmt(r.base, 0)} kWh) before on-site Measurement &amp; Verification (M&amp;V):</p>
        <div class="ws-target-pair">
          <div class="ws-target-box">
            <span class="sp-label">5% What-If Scenario</span>
            <strong class="nz-inline-green">Est. −${fmt(pot5Kwh, 0)} kWh</strong>
            <span>${emBase.available ? `Est. −${fmt((pot5Kwh * efMeta.value) / 1000, 2)} t ${efMeta.gas} (potential)` : "Configure grid EF in Audit"}</span>
          </div>
          <div class="ws-target-box">
            <span class="sp-label">10% What-If Scenario</span>
            <strong class="nz-inline-green">Est. −${fmt(pot10Kwh, 0)} kWh</strong>
            <span>${emBase.available ? `Est. −${fmt((pot10Kwh * efMeta.value) / 1000, 2)} t ${efMeta.gas} (potential)` : "Configure grid EF in Audit"}</span>
          </div>
        </div>
      </section>

      <section class="ws-card ws-next" aria-labelledby="ws-next">
        <p class="sp-label" style="margin-bottom:4px">Step 2 of 4 · Recommended Next Action</p>
        <h2 id="ws-next">Inspect trend, peak &amp; forecast error</h2>
        <p>Review monthly consumption shifts, peak demand periods, Scope-2 factor sources, and WAPE/MAE backtest scores before selecting interventions.</p>
        <a class="btn solid" href="#audit?campus=${active}">Open Energy Audit ${I("arrow-right")}</a>
      </section>
    </div>

    ${renderForecastHorizonBridge(d, fc)}

    <div class="lc-home-shortcuts">
      <a class="ws-card lc-shortcut-card" href="#plan?campus=${active}">
        <span class="sp-label">Step 3 · Interventions</span>
        <strong>Compare Lighting &amp; Schedule Actions →</strong>
        <span>Test 100 × (40 − 24) W × 2,000 h = 3,200 kWh or custom facility schedules.</span>
      </a>
      <a class="ws-card lc-shortcut-card" href="#solar?campus=${active}">
        <span class="sp-label">Spatial Lab · 107 OSM Roofs</span>
        <strong>Solar Map &amp; Roof Validation →</strong>
        <span>Inspect 107 building outlines, run CV detection, or edit corners manually.</span>
      </a>
      <a class="ws-card lc-shortcut-card" href="#agent?campus=${active}">
        <span class="sp-label">Offline-First · Payload Disclosure</span>
        <strong>Deterministic &amp; Gemini Advisor →</strong>
        <span>Run allowlisted calculations locally or opt in with full outbound JSON preview.</span>
      </a>
    </div>

    <details class="ws-more" style="margin-top:16px">
      <summary>Session data, CSV import &amp; advanced dashboard</summary>
      <div class="controls" style="margin-top:8px">
        <button type="button" onclick="billDialog()">${I("upload")} Import / edit session bills</button>
        <button type="button" onclick="openEvidenceDrawer()">${I("circle-help")} Evidence &amp; formulas</button>
        <a class="btn" href="#home?view=detail">Open full KPI &amp; climate stress view</a>
      </div>
    </details>
  `;
}

function resetScenario() {
  const m = $("#modal");
  m.innerHTML = `
    <div class="line">
      <h2>Restore default assumptions for ${campusData().title}?</h2>
      <button type="button" aria-label="Close" onclick="$('#modal').close()">${I("x")}</button>
    </div>
    <p>This resets action parameters, circular fixture counts, climate stress settings, roof outline and costs for ${campusData().title}. Immutable source data is preserved.</p>
    <div class="controls" style="margin-top:14px;justify-content:flex-end">
      <button type="button" onclick="$('#modal').close()">Cancel</button>
      <button type="button" class="solid" onclick="delete scenarios[active];delete roofLabStore[currentLabKey()];draft=[];persist();$('#modal').close();render()">Restore defaults</button>
    </div>
  `;
  m.showModal();
}

function notes(d) {
  return `
    <p><b>${escapeHtml(d.name)}</b> · ${escapeHtml(d.scope)} ${
      d.title === "VKU"
        ? '<a href="https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045" target="_blank" rel="noreferrer">University of Danang Decision 5495</a> · Team 06 ERA5 Da Nang meteorology.'
        : d.title === "JNU"
          ? "Team 06 · JNU Ara Lot 1 monthly electricity (Jan–Aug 2026) and KMA Jeju temperature. Sep–Dec 2026 are unrecorded and never annualized."
          : "Team 06 · Synthetic three-building scenario (B001–B003, 27,000 m²). Spatial OSM buildings at KMUTNB are independent geographic references."
    }</p>
    <p><a href="${nasa(d)}" target="_blank" rel="noreferrer">NASA POWER · SYN1deg</a> 2001–2025 monthly mean daily horizontal irradiance near ${d.lat}°, ${d.lon}°. Every 2 m² of usable roof allows one 400 W module (<code>kWp × GHI × days × PR × (1 − shade)</code>). Operational efficiency reduces demand first; on-site PV direct use is capped by remaining monthly demand; surplus exports receive zero credit in baseline screening.</p>
  `;
}

// --- Screen 1: Overview (#home) — Zero-Scroll 1440×900 Decision Workspace ---
function renderConsumptionForecastChart(d, s, fc, fit, heat) {
  const n = d.load.length;
  // Build 13-slot timeline: 12 calendar months of d.year (showing missing months as explicit gaps!) + next-month slot if n===12
  // Wait: if n < 12 (like JNU Jan–Aug 2026), slot n is Sep 2026 (the immediate next month forecast!), and slots n+1..11 (Oct–Dec 2026) are explicit unrecorded gaps!
  const totalSlots = n === 12 ? 13 : 12;
  const labels = Array.from({ length: totalSlots }, (_, i) =>
    i < 12 ? `${months[i]} '${String(d.year).slice(-2)}` : `Jan '${String(d.year + 1).slice(-2)}`
  );
  const fcSlot = n; // Immediately after last record (index 8 for JNU = Sep '26; index 12 for VKU/KMUTNB = Jan '25)
  const baseSeries = Array.from({ length: totalSlots }, (_, i) => (i >= 1 && i < n ? d.load[i - 1] : i === fcSlot ? fc.baselineNextKwh : null));

  const vals = [
    ...d.load,
    fc.forecastKwh,
    fc.baselineNextKwh,
    fc.candidateNextKwh,
    ...(heat.active && heat.valid ? [d.load[n - 1] + (heat.addedKwh / Math.max(1, heat.days)) * d.days[n - 1], fc.forecastKwh + (heat.addedKwh / Math.max(1, heat.days)) * fc.nextMonthDays] : []),
  ].filter((v) => Number.isFinite(v) && v >= 0);

  const maxVal = Math.max(...vals, 1000);
  const niceTop = Math.ceil(maxVal / 25000) * 25000;
  const W = 720, H = 242, padL = 56, padR = 18, padT = 16, padB = 30;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const x = (i) => padL + (i * plotW) / (totalSlots - 1);
  const y = (v) => padT + plotH - (v * plotH) / niceTop;

  // Observed solid line (0 .. n-1)
  const obsPath = d.load.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  // Baseline dotted line (1 .. fcSlot)
  const basePts = [];
  for (let i = 1; i <= fcSlot; i++) {
    if (baseSeries[i] != null) basePts.push(`${basePts.length === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(baseSeries[i]).toFixed(1)}`);
  }
  // Dashed forecast extension from last observed (n-1) to immediate next month (fcSlot)
  const fcExtension = `M${x(n - 1).toFixed(1)} ${y(d.load[n - 1]).toFixed(1)} L${x(fcSlot).toFixed(1)} ${y(fc.forecastKwh).toFixed(1)}`;

  // Optional Hotter-Month stressed curve (Net-Zero Red Alert)
  let heatPath = "";
  if (heat.active && heat.valid && heat.coolingSensKwhPerDayC != null) {
    const hPts = d.load.map((v, i) => {
      const addM = s.heatDeltaC * heat.coolingSensKwhPerDayC * d.days[i];
      return `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(Math.min(niceTop, v + addM)).toFixed(1)}`;
    });
    const nextAdd = s.heatDeltaC * heat.coolingSensKwhPerDayC * fc.nextMonthDays;
    hPts.push(`L${x(fcSlot).toFixed(1)} ${y(Math.min(niceTop, fc.forecastKwh + nextAdd)).toFixed(1)}`);
    heatPath = `<path d="${hPts.join(" ")}" fill="none" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5 4"/>`;
  }

  // Shaded unrecorded gap region when n < 12 (e.g. JNU Oct–Dec 2026)
  let gapRect = "";
  if (n < 12 && fcSlot < 11) {
    const gx = (x(fcSlot) + x(fcSlot + 1)) / 2;
    gapRect = `
      <rect x="${gx.toFixed(1)}" y="${padT}" width="${(W - padR - gx).toFixed(1)}" height="${plotH}" fill="rgba(243, 248, 244, 0.75)" stroke="#94a3b8" stroke-dasharray="3 3"/>
      <text x="${((gx + W - padR) / 2).toFixed(1)}" y="${(padT + plotH / 2).toFixed(1)}" text-anchor="middle" fill="#475569" style="font-size:10.5px;font-weight:600">Unrecorded gap</text>
      <text x="${((gx + W - padR) / 2).toFixed(1)}" y="${(padT + plotH / 2 + 14).toFixed(1)}" text-anchor="middle" fill="#475569" style="font-size:10px">(not annualized)</text>
    `;
  }

  const maxLoad = Math.max(...d.load);
  const obsArea = `${obsPath} L${x(n - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L${x(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

  return `
    <div class="ts-chart nz-ts-chart">
      <div class="legend" style="margin:4px 0 8px">
        <span class="nz-leg-green">Low-carbon load</span>
        <span class="nz-leg-amber">Moderate / Forecast (${fc.nextMonthLabel})</span>
        <span class="nz-leg-red">Peak / High demand</span>
        ${heat.active && heat.valid ? `<span class="heat-line">Heat stress (+${s.heatDeltaC} °C)</span>` : ""}
        <small style="margin-left:auto">Unit: kWh / month</small>
      </div>
      <svg role="img" aria-label="Monthly electricity consumption, Net-Zero intensity tiers and next-month forecast in kWh" viewBox="0 0 ${W} ${H}">
        <defs>
          <linearGradient id="nzAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#16a34a" stop-opacity="0.22"/>
            <stop offset="100%" stop-color="#16a34a" stop-opacity="0.01"/>
          </linearGradient>
        </defs>
        ${Array.from({ length: 5 }, (_, k) => {
          const val = (k * niceTop) / 4;
          const py = y(val);
          return `<line x1="${padL}" y1="${py.toFixed(1)}" x2="${W - padR}" y2="${py.toFixed(1)}" stroke="#dce6de" stroke-dasharray="3 3"/>
                  <text class="suite-axis-value" x="${padL - 6}" y="${(py + 4).toFixed(1)}" text-anchor="end">${val >= 1000 ? fmt(val / 1000, 0) + "k" : val}</text>`;
        }).join("")}
        ${gapRect}
        <path d="${obsArea}" fill="url(#nzAreaGrad)"/>
        <path d="${basePts.join(" ")}" fill="none" stroke="#64748b" stroke-width="1.6" stroke-dasharray="2 4"/>
        ${heatPath}
        <path d="${obsPath}" fill="none" stroke="#16a34a" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="${fcExtension}" fill="none" stroke="#f59e0b" stroke-width="2.8" stroke-dasharray="6 4"/>
        ${d.load
          .map((v, i) => {
            const isPeak = i === fit.peak;
            const isHigh = isPeak || v >= maxLoad * 0.86;
            const isLow = v <= maxLoad * 0.7;
            const dotColor = isHigh ? "#dc2626" : isLow ? "#16a34a" : "#f59e0b";
            return `
          ${isPeak ? `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="8.5" fill="rgba(220, 38, 38, 0.18)"/>` : ""}
          <circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="${isPeak ? 5.2 : 4}" fill="${dotColor}" stroke="#ffffff" stroke-width="1.8">
            <title>${labels[i]}: ${fmt(v, 0)} kWh (${fmt(v / d.days[i], 1)} kWh/day)${isPeak ? " · Peak Alert" : ""}</title>
          </circle>`;
          })
          .join("")}
        <circle cx="${x(fcSlot).toFixed(1)}" cy="${y(fc.forecastKwh).toFixed(1)}" r="5.5" fill="#fa9628" stroke="#ffffff" stroke-width="2">
          <title>Forecast ${fc.nextMonthLabel}: ${fmt(fc.forecastKwh, 0)} kWh (${fc.winnerLabel})</title>
        </circle>
        ${labels
          .map(
            (lb, i) =>
              `<text class="suite-axis-month ${i===fcSlot || (i%3===0 && Math.abs(i-fcSlot)>1) ? "" : "suite-axis-skip"}" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" style="${i === fcSlot ? "fill:#d97706;font-weight:700" : i === fit.peak ? "fill:#dc2626;font-weight:700" : ""}">${lb}</text>`
          )
          .join("")}
      </svg>
    </div>
  `;
}

function setOverviewHeat(deltaVal, sensVal) {
  const s = state();
  if (deltaVal !== null) s.heatDeltaC = Math.max(0, Math.min(8, Number(deltaVal) || 0));
  if (sensVal !== null) s.coolingSens = sensVal === "" ? "" : Math.max(0, Number(sensVal));
  persist();
  render();
}

function homeUI(d, s, r, fit, fc) {
  const sensInfo = effectiveCoolingSensitivity(s, fit);
  const totalDays = _sum(d.days.slice(0, d.load.length));
  const heat = computeHeatStress({
    baselineKwh: r.base,
    days: totalDays,
    deltaTempC: s.heatDeltaC,
    coolingSensKwhPerDayC: sensInfo.value,
    ef: s.ef,
    gasBasis: s.efGas,
    mitigationKw: s.heatSchedKw,
    mitigationHours: s.heatSchedHoursMonth * d.load.length,
    comfortChecked: s.heatComfortChecked,
  });
  const act = evaluateOperationalAction(d, s);
  const efMeta = activeEfMeta(d, s);
  const em = computeEmissions({
    baselineKwh: r.base,
    gridKwh: r.grid,
    ef: s.ef,
    targetPct: s.goal,
    gasBasis: efMeta.gas,
  });

  const jumpDir = fit.biggestJumpDelta >= 0 ? "rose" : "dropped";
  const jumpText =
    d.load.length >= 2
      ? `<b>What changed:</b> Daily-average use ${jumpDir} by <b>${fit.biggestJumpDelta >= 0 ? "+" : ""}${fmt(fit.biggestJumpDelta, 0)} kWh/day</b> in <b>${months[fit.biggestJumpIdx]} ${d.year}</b> vs ${months[fit.biggestJumpIdx - 1]}; highest intensity occurred in <b>${months[fit.peak]}</b> (${fmt(fit.daily[fit.peak], 0)} kWh/day · ${fmt(d.load[fit.peak], 0)} kWh total).`
      : `<b>Single month recorded:</b> ${fmt(d.load[0], 0)} kWh (${fmt(fit.daily[0], 0)} kWh/day).`;

  const actionTitle =
    s.actionMode === "lighting"
      ? s.lightOption === "repair"
        ? "Maintain & trim existing lighting circuits"
        : s.lightOption === "replace"
          ? "Full high-efficiency LED lighting replacement"
          : "Targeted partial LED retrofit & fixture retention"
      : s.actionMode === "schedule"
        ? "Occupancy-verified HVAC & lab schedule trim"
        : `Operational efficiency package (${s.cut}% reduction)`;

  return `
    <div class="overview-grid">
      <article class="panel">
        <div class="line" style="flex-wrap:wrap;gap:10px">
          <div>
            <h1>Electricity trajectory &amp; next-month forecast</h1>
            <small>${escapeHtml(d.boundaryNote)}</small>
          </div>
          <div class="heat-inline" aria-label="Hotter month climate stress test">
            <label>Hotter month
              <select id="ov-heat-dt" onchange="setOverviewHeat(this.value, null)">
                ${[0, 1, 2, 3, 4].map((v) => `<option value="${v}" ${Number(s.heatDeltaC) === v ? "selected" : ""}>+${v} °C${v === 0 ? " (Off)" : ""}</option>`).join("")}
              </select>
            </label>
            <label>Sensitivity
              <input id="ov-heat-sens" type="number" min="0" max="10000" step="0.5" value="${s.coolingSens !== "" ? s.coolingSens : sensInfo.value}" aria-label="Cooling sensitivity in kWh per day per degree Celsius" onchange="setOverviewHeat(null, this.value)" />
              <span>kWh/d/°C</span>
            </label>
          </div>
        </div>

        ${renderConsumptionForecastChart(d, s, fc, fit, heat)}

        ${
          heat.active && heat.valid
            ? `<div class="callout warn-box">
                <strong>+${s.heatDeltaC} °C hotter-period stress (${escapeHtml(sensInfo.basis)}):</strong> Adds <b>+${fmt(heat.addedKwh, 0)} kWh</b> over ${totalDays} days (${heat.addedCarbonTonnes != null ? `+${fmt(heat.addedCarbonTonnes, 2)} t ${efMeta.gas}` : "EF unset"}). ${s.heatComfortChecked ? `Occupancy-checked cooling schedule trim offsets ${fmt(heat.mitigationKwh, 0)} kWh.` : "Verify comfort & occupancy before curtailing cooling hours."}
              </div>`
            : `<div class="callout">${jumpText}</div>`
        }

        ${renderForecastHorizonBridge(d, fc)}

        <details style="margin-top:8px">
          <summary>Inspect accessible monthly readings &amp; forecast table (kWh)</summary>
          ${grid(
            ["Period", "Data status", "Days", "Electricity (kWh)", "Avg (kWh/day)", "Last-month baseline (kWh)"],
            [
              ...d.load.map((v, i) => [
                `${months[i]} ${d.year}`,
                d.isUserOverride ? "User input" : d.isSynthetic ? "Simulated" : "Reported",
                d.days[i],
                fmt(v, 0),
                fmt(v / d.days[i], 1),
                i > 0 ? fmt(d.load[i - 1], 0) : "—",
              ]),
              ...(d.load.length < 12
                ? [
                    [
                      `${fc.nextMonthLabel}`,
                      `Forecast (${fc.isHistoricalReplay ? "Replay" : "Live"})`,
                      fc.nextMonthDays,
                      fmt(fc.forecastKwh, 0),
                      fmt(fc.forecastKwh / fc.nextMonthDays, 1),
                      fmt(fc.baselineNextKwh, 0),
                    ],
                    ...Array.from({ length: 11 - d.load.length }, (_, k) => [
                      `${months[d.load.length + 1 + k]} ${d.year}`,
                      "Missing (unrecorded gap)",
                      d.days[d.load.length + 1 + k],
                      "—",
                      "—",
                      "—",
                    ]),
                  ]
                : [
                    [
                      `${fc.nextMonthLabel}`,
                      `Forecast (${fc.isHistoricalReplay ? "Replay" : "Live"})`,
                      fc.nextMonthDays,
                      fmt(fc.forecastKwh, 0),
                      fmt(fc.forecastKwh / fc.nextMonthDays, 1),
                      fmt(fc.baselineNextKwh, 0),
                    ],
                  ]),
            ]
          )}
        </details>
      </article>

      <article class="panel decision-card">
        <div class="line">
          <span class="tag tag-reported">Rank #1 Recommendation</span>
          <span class="tag tag-assumption">User assumption</span>
        </div>
        <h2>${escapeHtml(actionTitle)}</h2>
        <p>${
          act.valid
            ? `Reproducible operational saving: <b>${escapeHtml(act.formula)} = ${fmt(act.savedKwh, 0)} kWh</b> (${fmt(act.effectivePct, 1)}% of baseline). Combined with ${fmt(s.roof, 0)} m² rooftop PV (${r.panels} modules, capped by remaining demand).`
            : `<span class="err-text">${escapeHtml(act.error)}</span>`
        }</p>

        <div class="decision-ledger">
          <div class="ledger-row"><span>Baseline grid use (${period(d)})</span><strong>${fmt(r.base, 0)} kWh</strong></div>
          <div class="ledger-row"><span>Potential operational reduction (modeled)</span><strong>Est. −${fmt(r.saved, 0)} kWh</strong></div>
          <div class="ledger-row"><span>Potential on-site PV direct use</span><strong>Est. −${fmt(r.used, 0)} kWh</strong></div>
          <div class="ledger-row highlight"><span>Projected grid imports (scenario)</span><strong>${fmt(r.grid, 0)} kWh (−${fmt(r.pct, 1)}%)</strong></div>
          <div class="ledger-row highlight">
            <span>Potential Scope-2 reduction (${period(d)})</span>
            <strong>${em.available ? `Est. −${fmt(em.avoidedTonnes, 2)} t ${efMeta.gas}` : "Unavailable (EF unset)"}</strong>
          </div>
          <div class="ledger-row">
            <span>Projected Scope-2 emissions</span>
            <strong>${em.available ? `${fmt(em.projectedTonnes, 2)} t ${efMeta.gas}` : "—"}</strong>
          </div>
        </div>

        ${!em.available ? renderMissingEfPrompt(d) : ""}

        <dl class="meta-list">
          <div><dt>Assumption source</dt><dd>Editable ${d.title} facility baseline (${s.roofSource === "manual" ? "manual 500 m² PV area" : escapeHtml(s.roofSource)})</dd></div>
          <div><dt>Responsible role</dt><dd>${escapeHtml(d.sampleAction?.role || "Campus Facility Manager")}</dd></div>
          <div><dt>Verification step</dt><dd>Sub-meter one pilot circuit for 14 matched occupied teaching days before &amp; after rollout.</dd></div>
        </dl>

        <a class="btn primary" href="#plan">Compare actions ${I("arrow-right")}</a>
        <div class="line" style="font-size:12.5px">
          <a href="#audit">Inspect forecast &amp; carbon audit →</a>
          <a href="#solar">Assess rooftop solar →</a>
        </div>
      </article>
    </div>
  `;
}

// --- Screen 2: Energy Audit (#audit) — Analysis · Forecast · Carbon ---
const limits = {
  roof: ["Usable PV area · m²", 0, 100000, 1],
  height: ["Building height · m", 1, 200, 1],
  area: ["Matched floor area · m²", 1, 100000000, 0.01],
  hours: ["Operating hours / week", 0, 168, 1],
  cost: ["Solar cost / kWp", 0.01, 1e12, 0.01],
  rate: ["Electricity tariff / kWh", 0, 1e7, 0.0001],
  ef: ["Manual grid factor · kg/kWh", 0, 10, 0.00001],
  project: ["Operational action cost", 0, 1e15, 0.01],
  budget: ["Available capital budget", 0, 1e15, 0.01],
};

function field(k) {
  const [l, min, max, step] = limits[k];
  return `<label>${l}<input id="p-${k}" type="number" step="${step}" min="${min}" max="${max}" value="${state()[k]}" placeholder="Unset" onchange="numeric(this,'${k}')"></label>`;
}

function numeric(el, k) {
  if (!el.validity.valid) {
    el.value = state()[k];
    toast("Check the allowed range and step");
    return;
  }
  const s = state();
  if (el.value === "") {
    if (["area", "cost", "rate", "ef", "project", "budget"].includes(k)) {
      s[k] = "";
      if (k === "ef") s.efPreset = "unset";
    } else {
      el.value = s[k];
      return;
    }
  } else {
    s[k] = +el.value;
    if (k === "ef") s.efPreset = "manual";
  }
  if (k === "roof") {
    s.poly = [];
    s.roofSource = "manual";
    s.roofWay = null;
  }
  persist();
  if (page === "plan") updatePlan();
  else if (page === "audit" && k === "area") updateEui();
  else if (k === "roof" && page === "solar") {
    if (roofMode === "map") {
      draft = [];
      if (shapeLayer && mapInstance) outline();
      if ($("#areaNote")) $("#areaNote").textContent = "Manual area · verify on site";
      updatePlan();
    } else render();
  } else render();
}

function updateEui() {
  const s = state(),
    d = campusData();
  if ($("#eui")) {
    $("#eui").innerHTML = s.area
      ? `<b>${fmt(_sum(d.load) / s.area, 1)} kWh/m²</b> over ${period(d)} ${d.isPartial ? "(8-month partial window — not annual EUI)" : ""} · Confirm floor area matches exact meter scope.`
      : "Unavailable — enter gross floor area served by this exact meter to compute kWh/m².";
  }
}

function renderEndUseSection(d, s) {
  if (d.endUse && d.endUse.status === "Simulated") {
    const acSum = _sum(d.endUse.ac);
    const ltSum = _sum(d.endUse.lighting);
    const eqSum = _sum(d.endUse.equipment);
    const tot = acSum + ltSum + eqSum || 1;
    return `
      <div class="form-section">
        <div class="line">
          <h3>End-use electricity breakdown</h3>
          <span class="tag tag-simulated">Explicitly simulated</span>
        </div>
        <p>${escapeHtml(d.endUse.provenance)}.</p>
        <div class="enduse-bars">
          ${[
            ["AC & cooling", acSum, "bar-fill-blue"],
            ["Lighting", ltSum, "bar-fill-amber"],
            ["Plug & lab equip.", eqSum, "bar-fill-teal"],
          ]
            .map(
              ([name, val, cls]) => `
            <div class="enduse-row">
              <span>${name}</span>
              <div class="bar-track"><div class="${cls}" style="width:${((100 * val) / tot).toFixed(1)}%"></div></div>
              <strong class="num">${fmt(val / 1000, 1)} MWh (${fmt((100 * val) / tot, 1)}%)</strong>
            </div>`
            )
            .join("")}
        </div>
      </div>
    `;
  }

  // Measured totals without sub-meters: offer isolated user-supplied split only if explicitly toggled
  const total = _sum(d.load);
  const sumPct = Number(s.userAcPct) + Number(s.userLightPct) + Number(s.userEquipPct);
  return `
    <div class="form-section">
      <div class="line">
        <h3>End-use breakdown</h3>
        <span class="tag ${s.userEndUseEnabled ? "tag-assumption" : "tag-reported"}">${s.userEndUseEnabled ? "User assumption (isolated)" : "Unmeasured in billing totals"}</span>
      </div>
      <p>Monthly utility totals do not measure cooling vs. lighting sub-circuits, nor instantaneous peak kW demand.</p>
      <label class="check-row">
        <input type="checkbox" ${s.userEndUseEnabled ? "checked" : ""} onchange="state().userEndUseEnabled=this.checked;persist();render()" />
        <span>Supply an illustrative user-assumed end-use split (kept separate from reported meter data)</span>
      </label>
      ${
        s.userEndUseEnabled
          ? `
          <div class="grid-3" style="margin-top:8px">
            <label>Cooling (%)<input type="number" min="0" max="100" value="${s.userAcPct}" onchange="state().userAcPct=+this.value;persist();render()"/></label>
            <label>Lighting (%)<input type="number" min="0" max="100" value="${s.userLightPct}" onchange="state().userLightPct=+this.value;persist();render()"/></label>
            <label>Equipment (%)<input type="number" min="0" max="100" value="${s.userEquipPct}" onchange="state().userEquipPct=+this.value;persist();render()"/></label>
          </div>
          ${
            Math.abs(sumPct - 100) > 0.01
              ? `<div class="callout err-box">Shares sum to ${sumPct}%. Adjust percentages to equal 100%.</div>`
              : `<div class="enduse-bars">
                  ${[
                    ["Cooling (assumed)", (total * s.userAcPct) / 100, s.userAcPct, "bar-fill-blue"],
                    ["Lighting (assumed)", (total * s.userLightPct) / 100, s.userLightPct, "bar-fill-amber"],
                    ["Equipment (assumed)", (total * s.userEquipPct) / 100, s.userEquipPct, "bar-fill-teal"],
                  ]
                    .map(
                      ([lb, v, pct, cls]) => `
                    <div class="enduse-row">
                      <span>${lb}</span>
                      <div class="bar-track"><div class="${cls}" style="width:${pct}%"></div></div>
                      <strong class="num">${fmt(v / 1000, 1)} MWh (${pct}%)</strong>
                    </div>`
                    )
                    .join("")}
                </div>`
          }`
          : ""
      }
    </div>
  `;
}

function auditUI(d, s, r, fit, fc) {
  const totalDays = _sum(d.days.slice(0, d.load.length));
  const efMeta = activeEfMeta(d, s);
  const em = computeEmissions({
    baselineKwh: r.base,
    gridKwh: r.grid,
    ef: s.ef,
    targetPct: s.goal,
    gasBasis: efMeta.gas,
  });

  return `
    <div class="split">
      <article class="panel">
        <div class="line">
          <h2>1. Electricity consumption analysis</h2>
          ${statusBadgeHtml(d)}
        </div>
        <p>${escapeHtml(d.scope)}</p>
        <div class="row3">
          <div><small>Total period energy</small><b>${fmt(r.base, 0)} kWh</b></div>
          <div><small>Daily average (${totalDays} d)</small><b>${fmt(r.base / totalDays, 1)} kWh/d</b></div>
          <div><small>Highest daily-avg month</small><b>${months[fit.peak]} · ${fmt(fit.daily[fit.peak], 0)} kWh/d</b></div>
        </div>
        <div class="callout">
          <strong>Monthly energy (kWh) vs. instantaneous peak power (kW):</strong> ${months[fit.peak]} had the highest daily-average electrical energy consumption (${fmt(d.load[fit.peak], 0)} kWh ÷ ${d.days[fit.peak]} days). True 15-minute peak power (kW) requires interval meter logs (see Reference Lab).
        </div>
        ${renderMvpBuildingScope(d)}
        ${renderEndUseSection(d, s)}
        <div class="line" style="margin-top:12px;padding-top:10px;border-top:1px solid var(--edge-quiet)">
          <span>Import or edit session monthly bills (CSV, PDF, image OCR)</span>
          <button type="button" onclick="billDialog()">${I("upload")} Review / Add bills</button>
        </div>
      </article>

      <article class="panel">
        <div class="line">
          <h2>2. Next-month operational forecast</h2>
          <span class="tag tag-forecast">${fc.isHistoricalReplay ? "Historical replay" : "Live forecast"} · ${fc.nextMonthLabel}</span>
        </div>
        <p>Chronological expanding-window backtest using <b>past inputs only</b> (zero observed future weather) on identical held-out months.</p>

        ${
          fc.scoresSuppressed
            ? `<div class="callout warn-box">
                <strong>Error scores suppressed:</strong> ${escapeHtml(fc.limitedReason)}
                <br/>Naive next-month estimate (${fc.nextMonthLabel}): <b>${fmt(fc.forecastKwh, 0)} kWh</b>.
              </div>`
            : `
              <div class="row3">
                <div><small>Selected ${fc.nextMonthLabel} forecast</small><b>${fmt(fc.forecastKwh, 0)} kWh</b></div>
                <div><small>Expanding daily-mean MAE</small><b>${fmt(fc.candidateMaeKwh, 0)} kWh</b></div>
                <div><small>Last-month baseline MAE</small><b>${fmt(fc.baselineMaeKwh, 0)} kWh</b></div>
              </div>
              <div class="callout ${fc.limitedEvidence ? "warn-box" : ""}">
                <strong>Winning method (${fc.sampleCount} identical test months): ${escapeHtml(fc.winnerLabel)}.</strong>
                ${
                  fc.baselineWon
                    ? `Last month's total beat the expanding daily-mean by ${fmt(fc.candidateMaeKwh - fc.baselineMaeKwh, 0)} kWh MAE (${fmt(fc.baselineWapePct, 1)}% vs ${fmt(fc.candidateWapePct, 1)}% WAPE), so Synergy uses the baseline (${fmt(fc.baselineNextKwh, 0)} kWh) rather than forcing a higher-error model.`
                    : `Expanding daily-mean × calendar days beat last-month repeat by ${fmt(fc.baselineMaeKwh - fc.candidateMaeKwh, 0)} kWh MAE (${fmt(fc.candidateWapePct, 1)}% vs ${fmt(fc.baselineWapePct, 1)}% WAPE).`
                }
                <br/><small>${forecastEvidence(d,fc)}</small>
                <p>Calendar-adjusted repeat (audit benchmark): ${fmt(fc.calendarMaeKwh, 0)} kWh MAE · ${fc.calendarWapePct == null ? "WAPE unavailable" : fmt(fc.calendarWapePct, 1) + "% WAPE"}.</p>
              </div>
              <details style="margin-top:8px">
                <summary>Inspect ${fc.sampleCount} chronological backtest steps (kWh)</summary>
                ${grid(
                  ["Test month", "History used", "Actual kWh", "Daily-mean cand.", "Last-month base", "Calendar repeat", "Cand. |err|", "Base |err|"],
                  fc.backtestRows.map((row) => [
                    row.monthLabel,
                    `1..${row.historyMonthsUsed} mo`,
                    fmt(row.actualKwh, 0),
                    fmt(row.candidateKwh, 0),
                    fmt(row.baselineKwh, 0),
                    fmt(row.calendarKwh, 0),
                    fmt(row.candidateAbsErr, 0),
                    fmt(row.baselineAbsErr, 0),
                  ])
                )}
              </details>
            `
        }
        ${renderForecastHorizonBridge(d, fc)}

        <details class="form-section" style="margin-top:12px">
          <summary>Retrospective diagnostic · Leave-one-month-out temperature fit (non-forecast)</summary>
          ${
            fit.pred
              ? `<p style="margin-top:6px">Retrospective screening holding out one month at a time against observed monthly °C (&lt;18 °C heating, &gt;24 °C cooling). <b>Weather WAPE: ${fmt(fit.weather, 1)}%</b> vs <b>Leave-one-out mean WAPE: ${fmt(fit.simple, 1)}%</b>. Fitted cooling slope: <b>${fmt(fit.coolingSlopeKwhDayC, 1)} kWh/day/°C</b> (${fit.coolingMonthsCount} months &gt;24 °C). Largest positive residual: <b>${months[fit.flag]} (+${fmt(fit.delta[fit.flag], 0)} kWh/day)</b>. Never used for future forecasting or causal climate claims.</p>`
              : `<p style="margin-top:6px">Unavailable — requires at least 8 months with matched monthly mean temperature.</p>`
          }
        </details>
      </article>
    </div>

    <div class="split">
      <article class="panel">
        <div class="line">
          <h2>3. Net-Zero carbon boundary &amp; factor disclosure</h2>
          <span class="tag tag-reported">Scope 2 · Operational electricity</span>
        </div>
        <p>Emissions cover purchased grid electricity only (<code>grid_kWh × factor ÷ 1,000</code>). Modeled scenarios do not establish campus-wide carbon neutrality, offsets or verified reductions.</p>

        <div class="fields">
          <label>Grid emission factor source
            <select aria-label="Grid emission factor preset" onchange="applyEfPreset(this.value)">
              ${(d.efPresets || [])
                .map(
                  (p) =>
                    `<option value="${p.id}" ${s.efPreset === p.id && !isMissingFactor(s.ef) ? "selected" : ""}>${escapeHtml(p.label)}</option>`
                )
                .join("")}
              <option value="manual" ${s.efPreset === "manual" && !isMissingFactor(s.ef) ? "selected" : ""}>Documented manual factor</option>
              <option value="unset" ${isMissingFactor(s.ef) ? "selected" : ""}>Unset / unavailable</option>
            </select>
          </label>
          ${field("ef")}
        </div>
        <div class="fields">
          <label>Gas basis
            <select onchange="state().efGas=this.value;persist();render()">
              ${["CO₂", "CO₂e"].map((g) => `<option value="${g}" ${(efMeta.gas || s.efGas) === g ? "selected" : ""}>${g} (do not mix bases)</option>`).join("")}
            </select>
          </label>
          <label>Manual factor source / citation
            <input type="text" value="${escapeHtml(s.efDoc || "")}" placeholder="e.g., Utility disclosure 2025" onchange="state().efDoc=this.value;persist()" />
          </label>
        </div>

        ${
          em.available
            ? `<div class="row3" style="margin-top:14px">
                <div><small>Baseline emissions</small><b>${fmt(em.baselineTonnes, 2)} t ${efMeta.gas}</b></div>
                <div><small>After-action emissions</small><b>${fmt(em.projectedTonnes, 2)} t ${efMeta.gas}</b></div>
                <div><small>Avoided / Gap to ${s.goal}% goal</small><b>−${fmt(em.avoidedTonnes, 2)} t · ${em.gapToTargetTonnes > 0 ? `Gap ${fmt(em.gapToTargetTonnes, 2)} t` : "Target met"}</b></div>
              </div>
              <small>Factor provenance: <b>${escapeHtml(efMeta.provenance)}</b> — ${escapeHtml(efMeta.source || "")} ${efMeta.note ? `(${escapeHtml(efMeta.note)})` : ""}</small>`
            : renderMissingEfPrompt(d)
        }
      </article>

      <article class="panel">
        <h2>Building profile &amp; matched-scope EUI</h2>
        <p>Use <code>kWh/m²</code> only when gross floor area matches the exact meter boundary.</p>
        <div class="fields">
          ${field("area")}
          ${field("hours")}
          <label>HVAC system<select onchange="state().hvac=this.value;persist()">${list(["Unknown", "Split AC", "Central plant", "Heat pump", "Natural ventilation"], s.hvac)}</select></label>
          <label>Lighting type<select onchange="state().lighting=this.value;persist()">${list(["Unknown", "LED", "Fluorescent", "Mixed"], s.lighting)}</select></label>
        </div>
        <div id="eui" class="callout" style="margin-top:12px">
          ${
            s.area
              ? `<b>${fmt(r.base / s.area, 1)} kWh/m²</b> over ${period(d)} ${d.isPartial ? "(8-month partial window — not annual EUI)" : ""} · Verify floor area matches meter scope.`
              : d.endUse?.matchedFloorAreaM2
                ? `Simulated B001–B003 matched floor area (27,000 m²): <b>${fmt(r.base / d.endUse.matchedFloorAreaM2, 1)} kWh/m²</b> (Simulated). Enter custom m² above to override.`
                : "Unavailable — enter gross floor area served by this exact meter to compute kWh/m²."
          }
        </div>
        <div class="controls" style="margin-top:12px">
          ${go("plan", "Configure actions in Scenario Planner", "arrow-right", true)}
          ${go("solar", "Inspect 107 campus roofs")}
        </div>
      </article>
    </div>

    ${table(
      `Monthly electricity & temperature ledger · ${d.title} (${period(d)})`,
      ["Month", "Status", "Days", "Energy (kWh)", "Daily avg (kWh/d)", "Mean °C", "MoM Δ (kWh/d)", "Retrospective ref (kWh/d)"],
      d.load.map((v, i) => [
        `${months[i]} ${d.year}`,
        d.isUserOverride ? "User input" : d.isSynthetic ? "Simulated" : "Reported",
        d.days[i],
        fmt(v, 0),
        fmt(fit.daily[i], 1),
        d.temp?.[i] != null ? fmt(d.temp[i], 1) : "—",
        i > 0 ? `${fit.daily[i] - fit.daily[i - 1] >= 0 ? "+" : ""}${fmt(fit.daily[i] - fit.daily[i - 1], 1)}` : "—",
        fit.pred ? fmt(fit.model[i], 1) : "—",
      ])
    )}
  `;
}

// --- Screen 3: Scenario Planner (#plan) — 4 Themes + Sticky Delta + Cross-Campus Matrix ---
function slide(k, l, max, min = 0) {
  return `<label>${l} <output id="out-${k}" style="float:right;color:var(--teal);font-weight:700">${state()[k]}%</output><input type="range" min="${min}" max="${max}" value="${state()[k]}" oninput="state().${k}=+this.value;$('#out-${k}').textContent=this.value+'%';persist();updatePlan()"></label>`;
}

function setLightOption(opt) {
  const s = state(),
    d = campusData();
  s.actionMode = "lighting";
  s.lightOption = opt;
  const orig = Math.max(1, Math.round(Number(s.origFixtures) || 100));
  s.origFixtures = orig;
  if (opt === "repair") {
    s.retroFixtures = orig;
    s.keptCount = orig;
    s.reusedCount = 0;
    s.recycleCount = 0;
    s.disposedCount = 0;
    s.unknownCount = 0;
    s.newUnitsCount = 0;
  } else if (opt === "partial") {
    const retro = Math.round(orig * 0.6);
    const kept = orig - retro;
    const reused = Math.floor(retro * 0.25);
    const disp = Math.floor(retro * 0.05);
    s.retroFixtures = retro;
    s.keptCount = kept;
    s.reusedCount = reused;
    s.recycleCount = retro - reused - disp;
    s.disposedCount = disp;
    s.unknownCount = 0;
    s.newUnitsCount = retro;
  } else {
    const reused = Math.floor(orig * 0.15);
    const disp = Math.floor(orig * 0.1);
    s.retroFixtures = orig;
    s.keptCount = 0;
    s.reusedCount = reused;
    s.recycleCount = orig - reused - disp;
    s.disposedCount = disp;
    s.unknownCount = 0;
    s.newUnitsCount = orig;
  }
  s.opHoursPeriod = (Number(s.opHoursMonth) || 220) * d.load.length;
  persist();
  render();
}

function updateActionField(fieldKey, rawVal, isInt = false) {
  const s = state(),
    d = campusData();
  if (rawVal === "" && fieldKey === "unitMassKg") {
    s.unitMassKg = "";
  } else {
    const num = Number(rawVal);
    if (!Number.isFinite(num) || num < 0) {
      toast("Enter a nonnegative value");
      render();
      return;
    }
    s[fieldKey] = isInt ? Math.round(num) : num;
  }
  if (fieldKey === "opHoursMonth") {
    s.opHoursPeriod = s.opHoursMonth * d.load.length;
  } else if (fieldKey === "schedHoursMonth") {
    s.schedHoursPeriod = s.schedHoursMonth * d.load.length;
  }
  persist();
  render();
}

function renderStickyDelta(d, s, r, fc) {
  const isNext = s.horizonMode === "next_month";
  const nm = evaluateNextMonthScenario(d, s);
  const efMeta = activeEfMeta(d, s);
  const circ = computeCircularInventory({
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

  const baseKwh = isNext ? nm.pathways.baseline.baselineKwh : r.base;
  const projKwh = isNext ? nm.pathways.combined.gridImportsKwh : r.grid;
  const redPct = isNext ? nm.pathways.combined.gridReductionPct : r.pct;
  const avoidCo2 = isNext ? nm.pathways.combined.emissions.avoidedTonnes : r.co2;

  return `
    <div class="sticky-delta" aria-live="polite">
      <div class="pills" role="group" aria-label="Scenario time window">
        <button type="button" aria-pressed="${!isNext}" onclick="state().horizonMode='period';persist();render()">Recorded window (${period(d)})</button>
        <button type="button" aria-pressed="${isNext}" onclick="state().horizonMode='next_month';persist();render()">Next month (${fc.nextMonthLabel})</button>
      </div>
      <div class="delta-metrics">
        <div><small>Baseline grid</small><b>${fmt(baseKwh, 0)} kWh</b></div>
        <div><small>Active plan grid</small><b class="good">${fmt(projKwh, 0)} kWh (−${fmt(redPct, 1)}%)</b></div>
        <div><small>Avoided emissions</small><b class="good">${avoidCo2 != null ? `−${fmt(avoidCo2, 2)} t ${efMeta.gas}` : "EF unset"}</b></div>
        <div><small>Circular balance</small><b class="${circ.valid ? "good" : "err-text"}">${circ.valid ? `${circ.retainedInService + circ.reusedElsewhere}/${circ.originalCount} kept/reused` : "Mismatch!"}</b></div>
      </div>
    </div>
  `;
}

function renderCircularTradeoffTable(d, s, isNext) {
  const hrs = isNext ? Number(s.opHoursMonth) || 220 : Number(s.opHoursPeriod) || 220 * d.load.length;
  const orig = Math.max(1, Number(s.origFixtures) || 100);
  const wb = Number(s.wattsBefore) || 40;
  const wa = Number(s.wattsAfter) || 24;
  const mass = s.unitMassKg !== "" && Number.isFinite(Number(s.unitMassKg)) ? Number(s.unitMassKg) : null;

  const opts = [
    ["Keep / Repair existing", orig, Math.max(0, wb - 4), orig, 0, 0],
    ["Partial LED retrofit (60%)", Math.round(orig * 0.6), wa, orig - Math.round(orig * 0.6) + Math.floor(Math.round(orig * 0.6) * 0.25), Math.round(orig * 0.6), Math.round(orig * 0.6) - Math.floor(Math.round(orig * 0.6) * 0.25)],
    ["Full LED replacement (100%)", orig, wa, Math.floor(orig * 0.15), orig, orig - Math.floor(orig * 0.15)],
  ];
  return grid(
    ["Equipment strategy", "Electricity saved", "Retained / reused", "New units bought", "Recycling / disposal stream"],
    opts.map(([name, nChanged, wNew, keptReused, newBought, toEol]) => {
      const kwh = (nChanged * Math.max(0, wb - wNew) * hrs) / 1000;
      return [
        name,
        `${fmt(kwh, 0)} kWh`,
        `${keptReused} / ${orig} units`,
        `${newBought} units${mass != null ? ` (${fmt(newBought * mass, 1)} kg)` : ""}`,
        `${toEol} units${mass != null ? ` (${fmt(toEol * mass, 1)} kg)` : " (mass unset)"}`,
      ];
    })
  );
}

function planResults(d, s, r) {
  const isNext = s.horizonMode === "next_month";
  const fc = forecastNextMonth(d);
  const nm = evaluateNextMonthScenario(d, s);
  const efMeta = activeEfMeta(d, s);
  const act = evaluateOperationalAction(d, s, null, isNext);
  const { need, best } = solve(d, s);

  const totalDays = isNext ? fc.nextMonthDays : _sum(d.days.slice(0, d.load.length));
  const sensInfo = effectiveCoolingSensitivity(s, auditFit(d));
  const baseForHeat = isNext ? nm.pathways.baseline.baselineKwh : r.base;
  const heat = computeHeatStress({
    baselineKwh: baseForHeat,
    days: totalDays,
    deltaTempC: s.heatDeltaC,
    coolingSensKwhPerDayC: sensInfo.value,
    ef: s.ef,
    gasBasis: efMeta.gas,
    mitigationKw: s.heatSchedKw,
    mitigationHours: isNext ? s.heatSchedHoursMonth : s.heatSchedHoursMonth * d.load.length,
    comfortChecked: s.heatComfortChecked,
  });

  // Build 4 pathways on identical selected time window (never mixing next-month and historical totals!)
  let pathwayRows = [];
  if (isNext) {
    const P = nm.pathways;
    pathwayRows = [
      ["Baseline (Forecast)", P.baseline],
      ["Operational action only", P.efficiency],
      ["Rooftop solar PV only", P.solar],
      ["Combined (Action → PV)", P.combined],
    ].map(([label, pw]) =>
      pw
        ? [
            `<b>${label}</b>`,
            fmt(pw.operationalSavedKwh, 0),
            fmt(pw.pvGeneratedKwh, 0),
            fmt(pw.pvDirectUsedKwh, 0),
            fmt(pw.pvExportSurplusKwh, 0),
            `<b>${fmt(pw.gridImportsKwh, 0)}</b>`,
            `${fmt(pw.gridReductionPct, 1)}%`,
            pw.emissions.available ? `${fmt(pw.emissions.projectedTonnes, 2)} t` : "—",
            money(pw.tariffSavings),
          ]
        : [label, "—", "GHI missing", "—", "—", "Unavailable", "—", "—", "—"]
    );
  } else {
    const pBase = balance(d, s, 0, 0);
    const pEff = balance(d, s, 0);
    const pSol = balance(d, s, Math.floor(s.roof / 2), 0);
    const pComb = r;
    pathwayRows = [
      ["Baseline", pBase],
      ["Operational action only", pEff],
      ["Rooftop solar PV only", pSol],
      ["Combined (Action → PV)", pComb],
    ].map(([label, x]) => [
      `<b>${label}</b>`,
      fmt(x.saved, 0),
      fmt(x.pv, 0),
      fmt(x.used, 0),
      fmt(x.excess, 0),
      `<b>${fmt(x.grid, 0)}</b>`,
      `${fmt(x.pct, 1)}%`,
      x.gridCo2 == null ? "—" : `${fmt(x.gridCo2, 2)} t`,
      money(x.value),
    ]);
  }

  // Cross-campus evidence-bounded comparison matrix (no rankings!)
  const stdInterventionKwhDay = ((100 * (40 - 24) * 8) / 1000); // Common 100-fixture × 16 W × 8 h/day = 12.8 kWh/day reference
  const crossRows = Object.keys(network).map((k) => {
    const cd = campusData(k);
    const cs = state(k);
    const cr = balance(cd, cs);
    const cDays = _sum(cd.days.slice(0, cd.load.length));
    const cEf = activeEfMeta(cd, cs);
    const matchedArea = cs.area ? Number(cs.area) : cd.endUse?.matchedFloorAreaM2 || null;
    const euiCell = matchedArea
      ? `${fmt(cr.base / matchedArea, 1)} kWh/m²${cd.isPartial ? " (8 mo)" : ""}`
      : "— (Unmatched scope)";
    return [
      `<button type="button" class="plain" onclick="switchCampus('${k}')">${cd.title} ${I("arrow-up-right")}</button>`,
      `${period(cd)} (${cDays} d)`,
      statusBadgeHtml(cd),
      `${fmt(cr.base / cDays, 1)} kWh/d`,
      euiCell,
      `−${fmt(stdInterventionKwhDay * cDays, 0)} kWh (${fmt(stdInterventionKwhDay, 1)} kWh/d)`,
      `−${fmt(cr.pct, 1)}% (${fmt(cr.grid / 1000, 1)} MWh left)`,
      cEf.available ? `${fmt(cr.co2 ?? 0, 2)} t ${cEf.gas}` : "Factor unset",
    ];
  });

  return `
    <article class="panel">
      <div class="line">
        <h2>Four-pathway comparison · ${isNext ? `${fc.nextMonthLabel} (${fc.isHistoricalReplay ? "Historical replay" : "Live forecast"})` : period(d)}</h2>
        <span class="tag ${isNext ? "tag-forecast" : "tag-reported"}">${isNext ? "Next-month window (isolated)" : "Recorded period window"}</span>
      </div>
      <p>Operational intervention reduces demand first (${escapeHtml(act.formula || "active mode")}). Self-consumed PV applies strictly to remaining demand; uncredited PV exports are separated.</p>
      ${grid(
        ["Pathway", "Op. kWh", "PV gen.", "PV used", "Surplus", "Grid kWh", "Δ %", `${efMeta.gas}`, `Cost (${currency()})`],
        pathwayRows
      )}

      ${
        heat.active && heat.valid
          ? `<div class="callout warn-box">
              <strong>Climate stress overlay (+${s.heatDeltaC} °C · ${escapeHtml(sensInfo.basis)}):</strong> Baseline load increases by <b>+${fmt(heat.addedKwh, 0)} kWh</b> (${heat.addedCarbonTonnes != null ? `+${fmt(heat.addedCarbonTonnes, 2)} t ${efMeta.gas}` : "EF unset"}). ${s.heatComfortChecked ? `Cooling schedule action offsets <b>−${fmt(heat.mitigationKwh, 0)} kWh</b>, leaving net delta ${heat.netDeltaKwh >= 0 ? "+" : ""}${fmt(heat.netDeltaKwh, 0)} kWh.` : "Occupancy & thermal comfort check unchecked — cooling schedule curtailment withheld."}
            </div>`
          : ""
      }

      <div class="mint">
        <b>${s.goal}% reduction target (${period(d)}) · ${r.pct + 1e-8 >= s.goal ? "Target achieved" : "Gap remains"}</b>
        <p>${
          need === null
            ? "Target unreachable within 500,000-module search limit under current self-use and shading assumptions."
            : need === 0
              ? "The active operational intervention meets the target without rooftop solar."
              : `${fmt(need, 0)} whole 400 W modules (${fmt(need * 0.4, 1)} kWp · ${fmt(need * 2, 0)} m² usable roof) required alongside active operational settings. ${need > r.panels ? `${fmt(need * 2 - s.roof, 0)} m² more usable roof area needed (or deepen operational savings).` : "Fits within available usable roof area."}`
        }</p>
      </div>
    </article>

    <article class="panel" style="margin-top:16px">
      <div class="line">
        <h2>Capital &amp; budget optimization · ${currency()}</h2>
        <a class="btn" href="#solar">${I("sun")} Assess rooftop solar</a>
      </div>
      <p>Full-roof combined investment: <b>${money(r.capex)}</b> · Simple payback: <b>${r.payback === null ? "Unavailable (requires 12-month window, tariff & capex)" : fmt(r.payback, 1) + " years"}</b>.</p>
      <div class="callout">
        <strong>${best ? (best.pct + 1e-8 >= s.goal ? "Lowest cost meeting target" : "Best reduction within budget") : "Whole-module budget solver"}:</strong>
        ${
          best
            ? ` ${fmt(best.cut, 1)}% operational reduction + <b>${best.panels} modules</b> (${fmt(best.kw, 1)} kWp) · Investment <b>${money(best.capex)}</b> · Achieves <b>${fmt(best.pct, 1)}%</b> grid reduction.`
            : " Enter available budget, solar cost/kWp and operational package cost to solve for the optimal whole-panel + efficiency combination."
        }
      </div>
    </article>

    <article class="panel" style="margin-top:16px">
      <div class="line">
        <h2>Cross-campus comparison (evidence-bounded)</h2>
        <small>Normalized per day · No institution ranking</small>
      </div>
      <p>Each site is shown alongside its actual evidence window and measured/simulated status. Common lighting benchmark applies 100 fixtures (40 W → 24 W, 8 h/day = 12.8 kWh/day) across each site's recorded days.</p>
      ${grid(
        ["Campus", "Evidence window", "Data status", "Normalized load", "Matched EUI", "Common 100-fixture test", "Active plan Δ", "Avoided emissions"],
        crossRows
      )}
      <div class="controls" style="margin-top:12px;justify-content:flex-end">
        ${page === "plan" ? go("report", "Generate Decision Report", "arrow-right", true) : ""}
      </div>
    </article>
  `;
}

function planUI(d, s, r, fit, fc) {
  const isNext = s.horizonMode === "next_month";
  const act = evaluateOperationalAction(d, s, null, isNext);
  const sensInfo = effectiveCoolingSensitivity(s, fit);
  const circ = computeCircularInventory({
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

  return `
    ${renderStickyDelta(d, s, r, fc)}
    <div class="planner-split">
      <article class="panel">
        <h2>1. Operational intervention (Energy &amp; Circularity)</h2>
        <p>Select one reproducible operational method. Synergy never stacks a blanket % on top of a physical action.</p>
        <div class="seg-tabs" role="group" aria-label="Operational intervention mode">
          <button type="button" aria-pressed="${s.actionMode === "lighting"}" onclick="state().actionMode='lighting';persist();render()">Lighting &amp; Circularity</button>
          <button type="button" aria-pressed="${s.actionMode === "schedule"}" onclick="state().actionMode='schedule';persist();render()">HVAC / Schedule</button>
          <button type="button" aria-pressed="${s.actionMode === "percent"}" onclick="state().actionMode='percent';persist();render()">Assumed %</button>
        </div>

        ${
          s.actionMode === "lighting"
            ? `
            <div class="controls" style="margin-bottom:8px">
              <button type="button" aria-pressed="${s.lightOption === "repair"}" class="${s.lightOption === "repair" ? "solid" : ""}" onclick="setLightOption('repair')">Keep / Repair</button>
              <button type="button" aria-pressed="${s.lightOption === "partial"}" class="${s.lightOption === "partial" ? "solid" : ""}" onclick="setLightOption('partial')">Partial Retrofit</button>
              <button type="button" aria-pressed="${s.lightOption === "replace"}" class="${s.lightOption === "replace" ? "solid" : ""}" onclick="setLightOption('replace')">Full Replace</button>
            </div>
            <div class="fields">
              <label>Original fixtures (count)<input id="c-orig" type="number" min="0" step="1" value="${s.origFixtures}" onchange="updateActionField('origFixtures',this.value,true)"/></label>
              <label>Active changed fixtures<input id="c-retro" type="number" min="0" step="1" value="${s.lightOption === "partial" ? s.retroFixtures : s.origFixtures}" ${s.lightOption !== "partial" ? "disabled" : ""} onchange="updateActionField('retroFixtures',this.value,true)"/></label>
              <label>Existing wattage (W)<input id="c-wb" type="number" min="0" step="0.1" value="${s.wattsBefore}" onchange="updateActionField('wattsBefore',this.value)"/></label>
              <label>Post-action wattage (W)<input id="c-wa" type="number" min="0" step="0.1" value="${s.lightOption === "repair" ? Math.max(0, s.wattsBefore - 4) : s.wattsAfter}" ${s.lightOption === "repair" ? "disabled" : ""} onchange="updateActionField('wattsAfter',this.value)"/></label>
              <label>Operating hours / month<input id="c-hm" type="number" min="0" max="744" step="1" value="${s.opHoursMonth}" onchange="updateActionField('opHoursMonth',this.value)"/></label>
              <label>Mass per fixture (kg · opt.)<input id="c-mass" type="number" min="0" step="0.01" value="${s.unitMassKg}" placeholder="Counts only" onchange="updateActionField('unitMassKg',this.value)"/></label>
            </div>
            <div class="callout ${act.valid ? "" : "err-box"}">
              ${act.valid ? `<strong>Formula:</strong> ${escapeHtml(act.formula)} = <b>${fmt(act.savedKwh, 0)} kWh</b> saved in selected window.` : `<strong>Invalid lighting scenario:</strong> ${escapeHtml(act.error)}`}
            </div>

            <div class="form-section">
              <div class="line">
                <h3>Circular equipment disposition ledger</h3>
                <span class="tag tag-assumption">${escapeHtml(s.destBasis)}</span>
              </div>
              <p>Sample editable inputs (no verified campus waste inventory exists). Sent for recycling denotes shipment destination only, never confirmed material recovery. No mass-to-CO₂ conversion is claimed.</p>
              <div class="fields">
                <label>Retained in service<input id="c-kept" type="number" min="0" step="1" value="${s.keptCount}" onchange="updateActionField('keptCount',this.value,true)"/></label>
                <label>Reused elsewhere<input id="c-reused" type="number" min="0" step="1" value="${s.reusedCount}" onchange="updateActionField('reusedCount',this.value,true)"/></label>
                <label>Sent for recycling<input id="c-rec" type="number" min="0" step="1" value="${s.recycleCount}" onchange="updateActionField('recycleCount',this.value,true)"/></label>
                <label>Disposed (landfill/incin.)<input id="c-disp" type="number" min="0" step="1" value="${s.disposedCount}" onchange="updateActionField('disposedCount',this.value,true)"/></label>
                <label>Unknown destination<input id="c-unk" type="number" min="0" step="1" value="${s.unknownCount}" onchange="updateActionField('unknownCount',this.value,true)"/></label>
                <label>New units procured (sep.)<input id="c-new" type="number" min="0" step="1" value="${s.newUnitsCount}" onchange="updateActionField('newUnitsCount',this.value,true)"/></label>
              </div>
              <label style="margin-top:8px">Destination evidence status
                <select onchange="state().destBasis=this.value;persist();render()">
                  ${["User assumption", "Documented record"].map((b) => `<option value="${b}" ${s.destBasis === b ? "selected" : ""}>${b}</option>`).join("")}
                </select>
              </label>
              <div class="callout ${circ.valid ? "" : "err-box"}">
                ${
                  circ.valid
                    ? `<strong>Inventory balanced (${circ.accountedCount} / ${circ.originalCount} original units):</strong> ${circ.retainedInService} kept + ${circ.reusedElsewhere} reused (${fmt(circ.retainedOrReusedPct, 0)}% circular retention) · ${circ.sentForRecycling} sent for recycling${circ.massAvailable ? ` (${fmt(circ.massesKg.sentForRecyclingShipmentKg, 1)} kg shipment)` : ""} · ${circ.disposed} disposed · ${circ.unknown} unknown. Separate procurement: <b>${circ.newUnitsProcured} new units</b>${circ.massAvailable ? ` (${fmt(circ.massesKg.newUnitsProcuredKg, 1)} kg)` : ""}.`
                    : `<strong>${escapeHtml(circ.error)}</strong> Adjust fate counts to sum to ${s.origFixtures}.`
                }
              </div>
              <details style="margin-top:6px">
                <summary>Compare energy vs. material resource trade-offs</summary>
                ${renderCircularTradeoffTable(d, s, isNext)}
              </details>
            </div>
            `
            : s.actionMode === "schedule"
              ? `
              <div class="fields">
                <label>Curtailable power (kW)<input type="number" min="0" step="0.5" value="${s.schedKw}" onchange="updateActionField('schedKw',this.value)"/></label>
                <label>Hours avoided / month<input type="number" min="0" max="744" step="1" value="${s.schedHoursMonth}" onchange="updateActionField('schedHoursMonth',this.value)"/></label>
              </div>
              <label class="check-row">
                <input type="checkbox" ${s.comfortChecked ? "checked" : ""} onchange="state().comfortChecked=this.checked;persist();render()"/>
                <span>Room occupancy, class timetable and indoor thermal comfort bounds verified before schedule curtailment</span>
              </label>
              <div class="callout ${act.valid ? "" : "err-box"}">
                ${act.valid ? `<strong>Schedule saving:</strong> ${escapeHtml(act.formula)} = <b>${fmt(act.savedKwh, 0)} kWh</b>.` : `<strong>Blocked:</strong> ${escapeHtml(act.error)}`}
              </div>
              `
              : `
              ${slide("cut", "Assumed demand reduction (what-if)", 60)}
              <small>Potential what-if screening estimate (e.g., 5% or 10% demand reduction) — not verified actual savings until measures are implemented and sub-metered.</small>
              `
        }

        <div class="form-section">
          <h3>2. Environment · Hotter-month stress &amp; cooling check</h3>
          <div class="fields">
            <label>Temperature shift (+°C)
              <input type="number" min="0" max="8" step="0.5" value="${s.heatDeltaC}" onchange="setOverviewHeat(this.value, null)" />
            </label>
            <label>Cooling sensitivity (kWh/d/°C)
              <input type="number" min="0" max="10000" step="0.5" value="${s.coolingSens !== "" ? s.coolingSens : sensInfo.value}" onchange="setOverviewHeat(null, this.value)" />
            </label>
            <label>Cooling trim power (kW)
              <input type="number" min="0" step="0.5" value="${s.heatSchedKw}" onchange="updateActionField('heatSchedKw',this.value)" />
            </label>
            <label>Trim hours / month
              <input type="number" min="0" max="744" step="1" value="${s.heatSchedHoursMonth}" onchange="updateActionField('heatSchedHoursMonth',this.value)" />
            </label>
          </div>
          <label class="check-row">
            <input type="checkbox" ${s.heatComfortChecked ? "checked" : ""} onchange="state().heatComfortChecked=this.checked;persist();render()"/>
            <span>Comfort &amp; occupancy check passed for unoccupied pre-cooling / evening setback</span>
          </label>
        </div>

        <div class="form-section">
          <div class="line">
            <h3>3. Solar PV, carbon factor &amp; budget</h3>
            <a href="#solar">Assess rooftop solar →</a>
          </div>
          <div class="fields">
            ${field("roof")}
            ${field("ef")}
          </div>
          ${slide("use", "Direct on-site PV self-use cap", 100)}
          ${slide("goal", "Grid reduction target", 100, 1)}
          <div class="fields">
            ${field("rate")}
            ${field("cost")}
            ${field("project")}
            ${field("budget")}
          </div>
        </div>
      </article>

      <div id="results" aria-live="polite">
        ${planResults(d, s, r)}
      </div>
    </div>
  `;
}

function updatePlan() {
  const d = campusData(),
    s = state(),
    r = balance(d, s);
  if (page === "solar") {
    if ($("#solarTotals")) $("#solarTotals").innerHTML = solarTotals(r);
    const tb = $("#solarResourceTable tbody");
    if (tb) {
      tb.innerHTML = r.rows
        .map(
          (x, i) =>
            "<tr>" +
            [months[i], fmt(d.ghi[i], 3), fmt(x.pv, 1), fmt(x.used, 1), fmt(x.excess, 1)]
              .map((v, idx) => `<td class="${idx ? "num" : ""}">${v}</td>`)
              .join("") +
            "</tr>"
        )
        .join("");
    }
  } else {
    if ($("#results")) $("#results").innerHTML = planResults(d, s, r);
    const sticky = $(".sticky-delta");
    if (sticky) {
      const tmp = document.createElement("div");
      tmp.innerHTML = renderStickyDelta(d, s, r, forecastNextMonth(d));
      sticky.replaceWith(tmp.firstElementChild);
    }
  }
}

// --- Screen 5: Solar Map (#solar) — 2/3 Map + 1/3 Inspector + 107 OSM Roofs ---
let bldgActiveIdx = -1;

function onBuildingSearchInput(val) {
  const box = $("#bldgResults");
  const input = $("#bldgSearch");
  if (!box) return;
  bldgActiveIdx = -1;
  if (!roofRefPack) {
    box.hidden = false;
    input?.setAttribute("aria-expanded", "true");
    box.innerHTML = `<div class="bldg-empty" role="status">Loading or offline: 107 OSM reference buildings are unavailable right now. You can still trace roof corners manually.</div>`;
    return;
  }
  const matches = searchCampusBuildings(val, active);
  box.hidden = false;
  input?.setAttribute("aria-expanded", "true");
  if (!matches.length) {
    box.innerHTML = `<div class="bldg-empty" role="status">No matching building found in the 107-roof reference list. Try another campus or building name.</div>`;
    return;
  }
  box.innerHTML = matches
    .map((f, idx) => {
      const p = f.properties;
      return `<button type="button" role="option" id="bldg-opt-${idx}" aria-selected="false" class="bldg-opt" data-way="${p.osm_way}" onclick="selectReferenceBuilding(${p.osm_way}, true)">
        <span><b>${p.site}</b> · ${escapeHtml(buildingDisplayName(p))}</span>
        <small>${fmt(p.area_m2, 0)} m²</small>
      </button>`;
    })
    .join("");
}

function onBuildingSearchKeydown(event) {
  const box = $("#bldgResults");
  const input = $("#bldgSearch");
  if (!box || box.hidden) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      onBuildingSearchInput(input?.value || "");
    }
    return;
  }
  const opts = Array.from(box.querySelectorAll(".bldg-opt"));
  if (event.key === "Escape") {
    box.hidden = true;
    input?.setAttribute("aria-expanded", "false");
    bldgActiveIdx = -1;
    return;
  }
  if (!opts.length) return;
  if (event.key === "ArrowDown") {
    event.preventDefault();
    bldgActiveIdx = (bldgActiveIdx + 1) % opts.length;
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    bldgActiveIdx = (bldgActiveIdx - 1 + opts.length) % opts.length;
  } else if (event.key === "Enter" && bldgActiveIdx >= 0) {
    event.preventDefault();
    const way = Number(opts[bldgActiveIdx].dataset.way);
    if (way) selectReferenceBuilding(way, true);
    input?.setAttribute("aria-expanded", "false");
    return;
  } else {
    return;
  }
  opts.forEach((o, i) => {
    const activeOpt = i === bldgActiveIdx;
    o.classList.toggle("is-active", activeOpt);
    o.setAttribute("aria-selected", String(activeOpt));
    if (activeOpt) {
      o.scrollIntoView({ block: "nearest" });
      input?.setAttribute("aria-activedescendant", o.id);
    }
  });
}

function solarUI(d, s, r) {
  const isMap = roofMode === "map";
  const countTxt = roofRefPack
    ? `${roofRefPack.counts[active.toUpperCase()]} ${d.title} roofs (107 total OSM references)`
    : "107 OSM references (12 VKU · 56 JNU · 39 KMUTNB)";

  return `
    <div class="solar-toolbar">
      <div class="bldg-search-wrap">
        <span class="search-ico">${I("scan-line")}</span>
        <input id="bldgSearch" type="search" role="combobox" autocomplete="off" spellcheck="false" aria-autocomplete="list" aria-expanded="false" aria-controls="bldgResults" aria-label="Search 107 OSM campus buildings by name" placeholder="Search 107 OSM roofs by name…" onfocus="onBuildingSearchInput(this.value)" oninput="onBuildingSearchInput(this.value)" onkeydown="onBuildingSearchKeydown(event)" />
        <div id="bldgResults" class="bldg-results" role="listbox" aria-label="Matching campus buildings" hidden></div>
      </div>
      <div class="controls">
        ${
          isMap
            ? `
            <button type="button" class="solid" onclick="adoptOsmFootprintAsDraft()">Edit OSM outline</button>
            <button type="button" aria-pressed="${showEdgeLabels}" onclick="showEdgeLabels=!showEdgeLabels;this.setAttribute('aria-pressed',showEdgeLabels);outline()">Edge lengths</button>
            <button type="button" onclick="fitSelectedBuilding()">Fit selection</button>
            `
            : ""
        }
        <div class="pills" role="group" aria-label="Map view mode">
          <button type="button" aria-pressed="${isMap}" onclick="roofMode='map';render()">Satellite</button>
          <button type="button" aria-pressed="${!isMap}" onclick="roofMode='3d';render()">3D preview</button>
        </div>
      </div>
    </div>

    <div class="lc-roof-states" id="roofStateBar" role="status" aria-label="Roof mapping workflow state">
      <span class="lc-roof-step is-on" data-rstate="ref">1 · Select OSM building</span>
      <span class="lc-roof-step" data-rstate="edit">2 · Adjust roof corners</span>
      <span class="lc-roof-step" data-rstate="applied">3 · Apply usable area</span>
    </div>
    <div class="solar-workspace" onclick="if(!event.target.closest('.bldg-search-wrap')&&$('#bldgResults'))$('#bldgResults').hidden=true">
      <article class="panel map-card">
        <div class="line" style="margin-bottom:6px">
          <small id="scaninfo" role="status">${
            isMap
              ? "Choose any named building (107 OpenStreetMap outlines). Click Edit OSM outline or click roof corners directly to trace the exact roof area."
              : "Illustrative 3D extrusion & 400 W panel array (drag or use arrow keys to rotate)."
          }</small>
        </div>

        <div id="world" class="${isMap ? "geo" : "model"}" tabindex="0" ${isMap ? 'aria-describedby="roof-map-keys"' : ""} aria-label="${isMap ? "Satellite roof map and polygon editor" : "3D roof preview"}"><div class="world-loading" aria-hidden="true"><span>${isMap ? "Loading satellite tiles &amp; 107 OSM roof outlines…" : "Preparing 3D roof preview…"}</span></div></div>

        ${
          isMap
            ? `
            <div class="map-legend">
              <div class="controls">
                <span class="layer-key"><i class="swatch swatch-osm"></i> OSM building outline</span>
                <span class="layer-key"><i class="swatch swatch-edit"></i> Editable roof outline</span>
                <span class="layer-key"><i class="swatch swatch-split"></i> Split / survey</span>
              </div>
              <small id="trace">0 corners · Select a building or trace corners</small>
            </div>
            <p class="small" style="margin:6px 0 0;color:var(--ink-secondary)">Tip: Satellite photos are taken at an angle, so tall buildings’ visible roof tops may sit slightly shifted from the blue OSM ground outline. Click <strong>Edit OSM outline</strong> and drag green corners to match the roof.</p>
            <div class="controls map-actions-mobile" style="margin-top:10px">
              <button type="button" onclick="editRoofAtCenter()" id="appendRoofCorner" disabled>Add corner at cross</button>
              <button type="button" onclick="draft.pop();draftProvenance='Manual corner undo';getLabRecord().editedPoints=draft.slice();getLabRecord().draftProvenance=draftProvenance;outline()">Undo corner</button>
              <button type="button" onclick="draft=[];draftProvenance='Cleared';getLabRecord().editedPoints=[];outline()">Clear / Manual trace</button>
              <button type="button" class="solid" id="applyRoof" disabled onclick="applyRoof()">Confirm and apply usable area</button>
            </div>
            <p id="roof-map-keys" class="roof-map-keys">Focus the map and use the arrow keys to pan, or + and − to zoom. The center cross marks the target for detection and manual corners.</p>
            <details class="roof-corner-tools">
              <summary>Move a corner without dragging</summary>
              <div class="controls">
                <label for="roofCornerIndex">Corner</label>
                <select id="roofCornerIndex" disabled></select>
                <button type="button" id="replaceRoofCorner" onclick="editRoofAtCenter(true)" disabled>Move to cross</button>
              </div>
              <p>Place the cross at the new position, then choose which corner to move.</p>
            </details>
            <small id="mapwarn" style="display:block;margin-top:6px">Outlines © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> (<a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>). Reference inventory does not provide 107 independent energy meters.</small>
            `
            : `<div style="margin-top:10px">${field("height")}</div>`
        }
      </article>

      <div class="inspector-stack">
        <article class="panel">
          <h2>Selected reference building</h2>
          <div id="bldgMetaBox" style="margin-top:8px"><p>Loading 107 OSM reference outlines…</p></div>
        </article>

        ${
          isMap
            ? `
            <article class="panel">
              <details id="roofLabDetails" ${roofLabOpen ? "open" : ""} ontoggle="roofLabOpen=this.open">
                <summary style="padding:0;font-size:14px">Compare outlines · Roof Validation Lab</summary>
                <p style="margin-top:6px">Independent WGS84 metric evaluation on unshifted polygons. Reference assistance never counts as a CV detection.</p>
                <div class="layer-toggles">
                  <label><input type="checkbox" ${layerVis.osm ? "checked" : ""} onchange="toggleRoofLayer('osm',this.checked)"/> OSM footprint</label>
                  <label><input type="checkbox" ${layerVis.raw ? "checked" : ""} onchange="toggleRoofLayer('raw',this.checked)"/> Raw CV prediction</label>
                  <label><input type="checkbox" ${layerVis.edited ? "checked" : ""} onchange="toggleRoofLayer('edited',this.checked)"/> Edited outline</label>
                  <label><input type="checkbox" ${layerVis.alt ? "checked" : ""} onchange="toggleRoofLayer('alt',this.checked)"/> Split / verified survey</label>
                </div>
                <label style="margin-top:6px">Reference comparison type
                  <select onchange="setRefMode(this.value)">
                    <option value="osm" ${refModeByCampus[active] === "osm" ? "selected" : ""}>OSM comparison (proxy only)</option>
                    ${active === "vku" ? `<option value="north_wing" ${refModeByCampus[active] === "north_wing" ? "selected" : ""}>Analyst-defined split (VKU North Wing · 1,971.3 m²)</option>` : ""}
                    <option value="scalar" ${refModeByCampus[active] === "scalar" ? "selected" : ""}>User-provided reference (scalar m² only — no IoU)</option>
                  </select>
                </label>
                <div id="roofLabBody" style="margin-top:8px"></div>
              </details>
            </article>
            `
            : ""
        }

        <article class="panel">
          <div class="line">
            <h2>Gross → Usable PV area</h2>
            <span class="tag ${s.poly.length ? "tag-map" : "tag-assumption"}">${s.poly.length ? "Map estimate" : "Manual area"}</span>
          </div>
          <p id="areaNote">${
            s.poly.length
              ? `${escapeHtml(s.roofSource || "Traced footprint")}${s.roofWay ? ` (Way #${s.roofWay})` : ""} · ${fmt(s.roofGrossM2 || footprint(s.poly), 1)} m² gross − ${Number(s.blocked) || 0} m² obstacles − ${Number(s.reserve ?? 30)}% access reserve.`
              : "Manual usable area assumption · verify roof structure and setbacks on site."
          }</p>
          ${
            isMap
              ? `<div class="allowances">
                  <label>Obstacles (m²)<input id="blocked" type="number" required min="0" step="any" value="${Number(s.blocked) || 0}" oninput="outline()"/></label>
                  <label>Access reserve (%)<input id="reserve" type="number" required min="0" max="99" step="any" value="${Number(s.reserve ?? 30)}" oninput="outline()"/></label>
                </div>
                <label>Known gross plan m² (scalar check · no IoU)<input id="reference" type="number" min="0.01" step="any" placeholder="Optional architectural drawing m²" oninput="outline()"/></label>
                <small id="quality" style="display:block;margin-top:6px"></small>`
              : ""
          }
          <div style="margin-top:8px">${field("roof")}</div>
          ${slide("pr", "PV performance ratio", 95, 50)}
          ${slide("shade", "Shading loss", 100, 0)}
          <div id="solarTotals">${solarTotals(r)}</div>
          ${go("plan", "Compare energy scenarios", "arrow-right", true)}
        </article>
      </div>
    </div>

    <details class="appendix">
      <summary>NASA POWER monthly irradiance &amp; cross-campus equal-kWp solar yield</summary>
      <div style="margin-top:10px">${resourceCompare()}</div>
      <div id="solarResourceTable" style="margin-top:12px">
        ${grid(
          ["Month", "Mean daily GHI (kWh/m²)", "PV generated (kWh)", "Direct on-site use (kWh)", "Uncredited surplus (kWh)"],
          r.rows.map((x, i) => [months[i], fmt(d.ghi[i], 3), fmt(x.pv, 1), fmt(x.used, 1), fmt(x.excess, 1)])
        )}
      </div>
    </details>
  `;
}

function resourceCompare() {
  const seq = Object.values(network).map((x) => ({
    name: x.title,
    yield:
      _sum(
        x.ghi.map(
          (v, i) => v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i]
        )
      ) * 0.8,
  }));
  return `
    <div>
      <h3>Standardized 1 kWp annual solar yield (365 days · 80% PR · 0% shade)</h3>
      <div class="enduse-bars">
        ${seq
          .map(
            (x) => `
          <div class="enduse-row">
            <strong>${x.name}</strong>
            <div class="bar-track"><div class="bar-fill-teal" style="width:${Math.min(100, x.yield / 18).toFixed(1)}%"></div></div>
            <span class="num">${fmt(x.yield, 0)} kWh/kWp</span>
          </div>`
          )
          .join("")}
      </div>
    </div>
  `;
}

function solarTotals(r) {
  return `<div class="mint"><b>${fmt(r.kw, 1)} kWp · ${fmt(r.panels, 0)} × 400 W modules</b><p>${mwh(r.pv)} MWh generated over ${r.rows.length} months · ${mwh(r.used)} MWh self-consumed on site (capped at ${state().use}% and remaining demand) · ${mwh(r.excess)} MWh uncredited surplus.</p></div>`;
}

// --- Screen 4: Decision Report (#report) — Printable 1-Page Executive Summary + M&V Later-Bill Check ---
function exportDecisionSummaryCsv() {
  const d = campusData(),
    s = state(),
    r = balance(d, s),
    fc = forecastNextMonth(d),
    act = evaluateOperationalAction(d, s),
    efMeta = activeEfMeta(d, s),
    em = computeEmissions({ baselineKwh: r.base, gridKwh: r.grid, ef: s.ef, targetPct: s.goal, gasBasis: efMeta.gas }),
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
  downloadRows(`Synergy-${active}-executive-decision-summary`, [
    ["field", "value", "units_or_status", "provenance_or_note"],
    ["campus", d.name, d.title, d.area],
    ["evidence_period", period(d), `${d.load.length} months`, d.kind],
    ["baseline_electricity", r.base.toFixed(1), "kWh", d.scope],
    ["next_month_forecast", fc.forecastKwh.toFixed(1), `kWh (${fc.nextMonthLabel})`, `${fc.winnerLabel} (${fc.isHistoricalReplay ? "Historical replay" : "Live"})`],
    ["operational_action", act.savedKwh.toFixed(1), "kWh saved", act.formula],
    ["rooftop_pv_direct_used", r.used.toFixed(1), `kWh (${r.panels} modules · ${s.roof} m²)`, s.roofSource || "manual"],
    ["rooftop_pv_uncredited_surplus", r.excess.toFixed(1), "kWh", "Excluded from grid savings"],
    ["projected_grid_imports", r.grid.toFixed(1), `kWh (-${r.pct.toFixed(2)}%)`, `Target ${s.goal}%`],
    ["grid_emission_factor", isMissingFactor(s.ef) ? "unavailable" : s.ef, efMeta.gas + " kg/kWh", efMeta.label],
    ["baseline_emissions", em.available ? em.baselineTonnes.toFixed(3) : "unavailable", `tonnes ${efMeta.gas}`, "Scope 2 operational electricity"],
    ["avoided_emissions", em.available ? em.avoidedTonnes.toFixed(3) : "unavailable", `tonnes ${efMeta.gas}`, "Modeled scenario, not verified offset"],
    ["remaining_emissions", em.available ? em.projectedTonnes.toFixed(3) : "unavailable", `tonnes ${efMeta.gas}`, em.available ? `Gap to target: ${em.gapToTargetTonnes.toFixed(3)} t` : ""],
    ["circular_fixture_balance", circ.valid ? `${circ.retainedInService} kept / ${circ.reusedElsewhere} reused / ${circ.sentForRecycling} sent for recycling / ${circ.disposed} disposed` : "invalid", `${s.origFixtures} original / ${s.newUnitsCount} new`, s.destBasis],
    ["hotter_month_delta_C", s.heatDeltaC, "°C", s.heatDeltaC > 0 ? "Stress test active" : "0 °C baseline"],
    ["verification_plan", "Sub-meter pilot circuit 14 matched occupied days pre/post action; enter subsequent monthly bill for observational comparison", "M&V protocol", d.sampleAction?.role || "Facility Manager"],
  ]);
}

function reportUI(d, s, r, fit, fc) {
  const act = evaluateOperationalAction(d, s);
  const efMeta = activeEfMeta(d, s);
  const em = computeEmissions({ baselineKwh: r.base, gridKwh: r.grid, ef: s.ef, targetPct: s.goal, gasBasis: efMeta.gas });
  const sensInfo = effectiveCoolingSensitivity(s, fit);
  const totalDays = _sum(d.days.slice(0, d.load.length));
  const heat = computeHeatStress({
    baselineKwh: r.base,
    days: totalDays,
    deltaTempC: s.heatDeltaC,
    coolingSensKwhPerDayC: sensInfo.value,
    ef: s.ef,
    gasBasis: efMeta.gas,
    mitigationKw: s.heatSchedKw,
    mitigationHours: s.heatSchedHoursMonth * d.load.length,
    comfortChecked: s.heatComfortChecked,
  });
  const circ = computeCircularInventory({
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

  // Expected monthly grid kWh for next month to compare against a later entered bill
  const nm = evaluateNextMonthScenario(d, s);
  const expectedNextGrid = nm.pathways.combined.gridImportsKwh;
  const laterCmp = compareLaterBill({
    baselineKwh: fc.forecastKwh,
    expectedGridKwh: expectedNextGrid,
    actualBillKwh: s.laterBillKwh,
    label: s.laterBillLabel || fc.nextMonthLabel,
  });

  const pBase = balance(d, s, 0, 0),
    pEff = balance(d, s, 0),
    pSol = balance(d, s, Math.floor(s.roof / 2), 0);

  const brand = typeof campusBrands !== "undefined" ? campusBrands[active] : null;
  return `
    <article class="panel exec-report campus-personalized-report" data-report-campus="${active}">
      <div class="campus-report-ribbon" aria-hidden="true"></div>
      <div class="line">
        <div class="report-brand-block">
          ${brand ? `<img src="${brand.logo}" alt="${d.title} crest" class="report-campus-crest">` : ""}
          <div>
            <h1>Executive Decision Summary · ${escapeHtml(d.title)} (${escapeHtml(d.name)})</h1>
            <p>${escapeHtml(d.area)} · Evidence window: <b>${period(d)}</b> · Status: <b>${escapeHtml(d.kind)}</b> · Boundary: Scope-2 purchased electricity</p>
            <div class="report-palette-meta">${typeof renderCampusSwatches === "function" ? renderCampusSwatches(active) : ""}<span>${brand ? brand.paletteName : ""}</span></div>
          </div>
        </div>
        <div class="controls no-print">
          <button type="button" onclick="exportDecisionSummaryCsv()">${I("download")} Decision CSV</button>
          <button type="button" class="solid" onclick="window.print()">Print / Save PDF</button>
        </div>
      </div>

      <div class="report-grid">
        <div class="decision-ledger">
          <h3>Recommended action &amp; expected impact (${period(d)})</h3>
          <div class="ledger-row"><span>Primary action</span><strong>${escapeHtml(act.mode === "lighting" ? `Lighting (${s.lightOption})` : act.mode === "schedule" ? "HVAC/Schedule trim" : `${s.cut}% efficiency`)}</strong></div>
          <div class="ledger-row"><span>Reproducible formula</span><strong>${escapeHtml(act.formula)}</strong></div>
          <div class="ledger-row"><span>Baseline grid imports</span><strong>${fmt(r.base, 0)} kWh</strong></div>
          <div class="ledger-row"><span>Operational savings</span><strong>−${fmt(r.saved, 0)} kWh</strong></div>
          <div class="ledger-row"><span>Direct PV self-consumption (${r.panels} panels)</span><strong>−${fmt(r.used, 0)} kWh (${fmt(r.excess, 0)} kWh surplus)</strong></div>
          <div class="ledger-row highlight"><span>Projected grid imports</span><strong>${fmt(r.grid, 0)} kWh (−${fmt(r.pct, 1)}%)</strong></div>
          <div class="ledger-row highlight"><span>Avoided / Remaining emissions</span><strong>${em.available ? `−${fmt(em.avoidedTonnes, 2)} t / ${fmt(em.projectedTonnes, 2)} t ${efMeta.gas}` : "Unavailable (EF unset)"}</strong></div>
          <div class="ledger-row"><span>Tariff cost avoided (separate)</span><strong>${money(r.value)}</strong></div>
        </div>

        <div class="decision-ledger">
          <h3>Forecast, climate stress, circularity &amp; governance</h3>
          <div class="ledger-row"><span>Next-month forecast (${fc.nextMonthLabel})</span><strong>${fmt(fc.forecastKwh, 0)} kWh (${fc.baselineWon ? "Baseline won" : "Daily-mean won"})</strong></div>
          <div class="ledger-row"><span>Climate stress (+${s.heatDeltaC} °C)</span><strong>${s.heatDeltaC > 0 && heat.valid ? `+${fmt(heat.addedKwh, 0)} kWh (${fmt(sensInfo.value, 1)} kWh/d/°C)` : "0 °C (Unchanged)"}</strong></div>
          <div class="ledger-row"><span>Equipment retention / reuse</span><strong>${circ.valid ? `${circ.retainedInService} kept + ${circ.reusedElsewhere} reused / ${circ.originalCount}` : "Unbalanced inventory!"}</strong></div>
          <div class="ledger-row"><span>Sent for recycling / New units</span><strong>${circ.valid ? `${circ.sentForRecycling} recycling${circ.massAvailable ? ` (${fmt(circ.massesKg.sentForRecyclingShipmentKg, 1)} kg)` : ""} · ${circ.newUnitsProcured} new` : "Check counts"}</strong></div>
          <div class="ledger-row"><span>Rooftop provenance</span><strong>${s.poly.length ? `${escapeHtml(s.roofSource)}${s.roofWay ? ` (#${s.roofWay})` : ""} · ${fmt(s.roof, 0)} m²` : `${fmt(s.roof, 0)} m² manual assumption`}</strong></div>
          <div class="ledger-row"><span>Responsible role</span><strong>${escapeHtml(d.sampleAction?.role || "Campus Facility Manager")}</strong></div>
          <div class="ledger-row"><span>Key trade-off</span><strong>${s.lightOption === "replace" ? "Max kWh savings vs higher new fixture procurement" : s.lightOption === "repair" ? "Zero new hardware vs modest kWh savings" : "Balanced kWh cut with 40%+ hardware retention"}</strong></div>
        </div>
      </div>

      ${grid(
        ["Pathway (" + period(d) + ")", "Grid imports (kWh)", "Grid reduction", `Avoided (${efMeta.gas})`, `Remaining (${efMeta.gas})`, `Avoided cost (${currency()})`],
        [
          ["Baseline", pBase],
          ["Efficiency / operations only", pEff],
          ["Rooftop solar only", pSol],
          ["Combined plan", r],
        ].map(([name, x]) => [
          `<b>${name}</b>`,
          fmt(x.grid, 0),
          `${fmt(x.pct, 1)}%`,
          x.co2 == null ? "—" : `${fmt(x.co2, 2)} t`,
          x.gridCo2 == null ? "—" : `${fmt(x.gridCo2, 2)} t`,
          money(x.value),
        ])
      )}

      <div class="callout" style="margin-top:10px">
        <strong>MVP building scope &amp; Measurement/Verification (M&amp;V) protocol:</strong>
        1) Building scope: ${escapeHtml(mvpBuildingScopeText(d))}
        2) Log 14 matched occupied teaching days on a pilot circuit before and after scheduling/lighting changes.
        3) Record PV inverter generation and grid import registers separately. Modeled figures represent potential Scope-2 savings, not verified actual savings or whole-campus carbon footprints.
      </div>
    </article>

    <article class="panel no-print" style="margin-top:16px">
      <div class="line">
        <h2>Post-action later-bill comparison (non-causal check)</h2>
        <span class="tag tag-assumption">Observational M&amp;V</span>
      </div>
      <p>Enter a subsequent monthly electricity bill to compare actual billed kWh against the expected next-month combined scenario (<b>${fmt(expectedNextGrid, 0)} kWh</b> for ${fc.nextMonthLabel}, baseline forecast ${fmt(fc.forecastKwh, 0)} kWh).</p>
      <div class="grid-2" style="margin-top:8px">
        <label>Later billing month label
          <input id="later-label" type="text" value="${escapeHtml(s.laterBillLabel || fc.nextMonthLabel)}" onchange="state().laterBillLabel=this.value;persist();render()" />
        </label>
        <label>Actual billed electricity (kWh)
          <input id="later-kwh" type="number" min="0" step="1" value="${s.laterBillKwh}" placeholder="Enter actual bill kWh" onchange="state().laterBillKwh=this.value===''?'':+this.value;persist();render()" />
        </label>
      </div>
      ${
        laterCmp.available
          ? `<div class="callout ${laterCmp.diffFromExpectedKwh <= 0 ? "" : "warn-box"}">
              <strong>${escapeHtml(laterCmp.label)} actual bill: ${fmt(laterCmp.actualBillKwh, 0)} kWh</strong> · Difference vs expected plan (${fmt(laterCmp.expectedGridKwh, 0)} kWh): <b>${laterCmp.diffFromExpectedKwh >= 0 ? "+" : ""}${fmt(laterCmp.diffFromExpectedKwh, 0)} kWh (${laterCmp.diffFromExpectedPct >= 0 ? "+" : ""}${fmt(laterCmp.diffFromExpectedPct, 1)}%)</b> · Difference vs unmitigated forecast (${fmt(laterCmp.baselineKwh, 0)} kWh): <b>${laterCmp.diffFromBaselineKwh >= 0 ? "+" : ""}${fmt(laterCmp.diffFromBaselineKwh, 0)} kWh</b>.
              <br/><small>${escapeHtml(laterCmp.caveat)}</small>
            </div>`
          : ""
      }
    </article>

    <details class="appendix">
      <summary>Technical Appendix A · Monthly energy &amp; solar balance ledger (kWh)</summary>
      <div style="margin-top:8px">
        ${grid(
          ["Month", "Baseline (kWh)", "Op. saved (kWh)", "PV generated (kWh)", "PV direct used (kWh)", "PV surplus (kWh)", "Remaining grid (kWh)"],
          r.rows.map((x, i) => [
            `${months[i]} ${d.year}`,
            ...[x.base, x.saved, x.pv, x.used, x.excess, x.grid].map((v) => fmt(v, 1)),
          ])
        )}
      </div>
    </details>

    <article class="panel copilot no-print" style="margin-top:16px">
      <div class="line">
        <h2>Ask deterministic scenario copilot</h2>
        <a href="#agent">Open full Gemini advisor →</a>
      </div>
      <p>Instant audited answers from local scenario calculations. Zero bills or documents are transmitted.</p>
      <div class="controls">
        ${["How much solar?", "Why this month?", "What is the payback?", "Can we meet the target?"].map((t) => `<button type="button" onclick="ask(this.textContent)">${t}</button>`).join("")}
      </div>
      <form class="controls" style="margin-top:8px" onsubmit="event.preventDefault();ask($('#query').value)">
        <input id="query" aria-label="Question" placeholder="Ask about grid imports, solar modules, carbon, heat stress, circular fixtures or payback" style="flex:1;min-width:200px" />
        <button class="solid" type="submit">Ask</button>
        <button type="button" onclick="speakAnswer()">Read aloud</button>
      </form>
      <p id="answer" aria-live="polite" style="margin-top:8px;color:var(--ink);font-weight:550"></p>
    </article>
  `;
}

function ask(q) {
  const d = campusData(),
    s = state(),
    r = balance(d, s),
    f = auditFit(d),
    fc = forecastNextMonth(d),
    efMeta = activeEfMeta(d, s);
  const { need } = solve(d, s);
  $("#answer").textContent = /payback|cost|money|invest|budget/i.test(q)
    ? `Full scenario investment: ${money(r.capex)} · Simple payback: ${r.payback == null ? "unavailable (requires 12 months, positive tariff & costs)" : fmt(r.payback, 1) + " years"} · Tariff cost avoided: ${money(r.value)}.`
    : /target|meet|how many/i.test(q)
      ? need === null
        ? `Current self-use (${s.use}%) and shading (${s.shade}%) cannot reach the ${s.goal}% target within limit.`
        : need === 0
          ? `Active operational intervention reaches the ${s.goal}% target with 0 solar modules.`
          : `${fmt(need, 0)} modules (${fmt(need * 2, 0)} m² usable roof) are needed to reach the ${s.goal}% target (${r.panels} modules currently configured).`
      : /month|why|peak|forecast/i.test(q)
        ? `${months[f.peak]} ${d.year} had the highest daily consumption (${fmt(f.daily[f.peak], 0)} kWh/day). Next-month forecast for ${fc.nextMonthLabel} is ${fmt(fc.forecastKwh, 0)} kWh (${fc.winnerLabel}).`
        : /circular|fixture|recycl|reuse/i.test(q)
          ? `${s.keptCount} fixtures retained + ${s.reusedCount} reused + ${s.recycleCount} sent for recycling + ${s.disposedCount} disposed (${s.origFixtures} original; ${s.newUnitsCount} new procured).`
          : /hot|heat|temp|climate/i.test(q)
            ? `Hotter-month setting is +${s.heatDeltaC} °C (${s.heatDeltaC === 0 ? "0 kWh added" : "active stress test"}). Adjust +°C in Overview or Scenario Planner.`
            : /carbon|co2|emission/i.test(q)
              ? r.co2 === null
                ? `Grid emission factor is unset for ${d.title}. Select a sourced national factor or enter a manual factor.`
                : `${fmt(r.co2, 2)} tonnes ${efMeta.gas} avoided (${fmt(r.gridCo2, 2)} tonnes remaining) over ${period(d)} using ${efMeta.short}.`
              : /solar|roof|pv|panel|module/i.test(q)
                ? `${r.panels} modules (${fmt(r.kw, 1)} kWp on ${fmt(s.roof, 0)} m²) generate ${mwh(r.pv)} MWh; ${mwh(r.used)} MWh is self-consumed on site.`
                : `Grid imports change from ${mwh(r.base)} to ${mwh(r.grid)} MWh (−${fmt(r.pct, 1)}%) over ${period(d)} using ${r.panels} solar modules and active operational measures.`;
}

function speakAnswer() {
  if (!window.speechSynthesis) return toast("Speech synthesis unavailable in this browser");
  if (!$("#answer")?.textContent) return toast("Ask a question first");
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance($("#answer").textContent);
  u.lang = "en-US";
  speechSynthesis.speak(u);
}
