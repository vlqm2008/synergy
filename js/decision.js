/* Guided pages: energy audit, compare actions and decision report. */
let syncedFromLabBanner = false;

/** The guided form's view of the shared campus scenario. Assigning a section saves it in the scenario. */
function decisionData() {
  const s = state();
  return {
    get selected() { return s.actionMode; },
    set selected(kind) { s.actionMode = kind; },
    get lighting() { return lightingInputs(s); },
    set lighting(values) { setLightingInputs(s, values); },
    get schedule() { return { kw: s.schedKw, hours: s.schedHoursPeriod, confirmed: s.comfortChecked }; },
    set schedule(values) { Object.assign(s, { schedKw: values.kw, schedHoursPeriod: values.hours, comfortChecked: values.confirmed }); },
    get heat() { return s.reportHeat; },
    set heat(values) { s.reportHeat = values; },
    get reuse() {
      return {
        enabled: s.reuseInReport, retained: s.keptCount, reused: s.reusedCount,
        recycled: s.recycleCount, disposed: s.disposedCount, unknown: s.unknownCount
      };
    },
    set reuse(values) {
      Object.assign(s, {
        reuseInReport: values.enabled, keptCount: values.retained, reusedCount: values.reused,
        recycleCount: values.recycled, disposedCount: values.disposed, unknownCount: values.unknown
      });
    }
  };
}

function syncDecisionFromUrlParams(params) {
  if (!params) return;
  const hasLabSync = ["count", "before", "after", "hours", "heatDelta", "keep"].some((k) => params.has(k));
  if (!hasLabSync) return;
  const data = decisionData();
  const numOr = (key, fallback) => {
    const raw = params.get(key);
    if (raw === null || raw === "") return fallback;
    const v = Number(raw);
    return Number.isFinite(v) && v >= 0 ? v : fallback;
  };
  const now = data.lighting;
  const before = numOr("before", now.before);
  data.lighting = {
    count: Math.round(numOr("count", now.count)),
    before,
    after: Math.min(before, numOr("after", now.after)),
    hours: numOr("hours", now.hours)
  };
  data.selected = "lighting";

  if (params.has("heatDelta")) {
    data.heat = {
      enabled: true,
      month: Math.min(campusData().load.length - 1, Math.max(0, Math.round(numOr("heatMonth", 0)))),
      delta: Math.min(8, numOr("heatDelta", 2)),
      sensitivity: numOr("heatSens", 45)
    };
  }
  if (params.has("keep")) {
    const keep = Math.round(numOr("keep", 60));
    const elsewhere = Math.round(numOr("elsewhere", 20));
    const total = data.lighting.count || 100;
    const scaledKeep = Math.min(total, Math.round((keep / 100) * total));
    const scaledReused = Math.min(total - scaledKeep, Math.round((elsewhere / 100) * total));
    data.reuse = {
      enabled: true,
      retained: scaledKeep,
      reused: scaledReused,
      recycled: Math.max(0, total - scaledKeep - scaledReused),
      disposed: 0,
      unknown: 0
    };
  }
  syncedFromLabBanner = true;
  persist();
}

const decisionNames = { lighting: "Lighting retrofit", schedule: "Schedule adjustment", percent: "Assumed reduction" };
const decisionEnergy = (value) => fmt(value, 1) + " kWh";

function decisionEstimate(kind, d, s, r, compareOnly = false) {
  if (!Object.hasOwn(decisionNames, kind)) return { valid: false, error: "Select an action." };
  const estimate = evaluateOperationalAction(d, compareOnly ? { ...s, comfortChecked: true } : s, kind);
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

function renderUnifiedShellHeader(d, step, nextHref = "", nextLabel = "") {
  const steps = [
    ["home", "1 · Overview"],
    ["audit", "2 · Energy Audit"],
    ["plan", "3 · Compare Actions"],
    ["report", "4 · Decision Report"],
    ["solar", "Solar Map (107)"],
    ["agent", "AI Advisor"]
  ];
  return `<div class="lc-shell-strip no-print" data-campus-strip="${active}" role="region" aria-label="Workspace context bar">
    <div class="lc-shell-top">
      <div class="lc-shell-campus">
        <div class="pills" role="group" aria-label="Switch active campus">
          ${Object.entries(network)
            .map(
              ([k, x]) =>
                `<button type="button" data-pill-campus="${k}" aria-pressed="${active === k}" onclick="switchCampus('${k}')">${typeof campusBrands !== "undefined" && campusBrands[k] ? `<img src="${campusBrands[k].logo}" alt="" class="pill-campus-logo">` : ""}${x.title}</button>`
            )
            .join("")}
        </div>
        ${statusBadgeHtml(d)}
        <span class="lc-shell-period tabular">${period(d)}</span>
      </div>
      ${nextHref ? `<div class="lc-shell-next"><a class="btn solid" href="${nextHref}">${nextLabel} ${I("arrow-right")}</a></div>` : ""}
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

function auditTopics(d, s, r, fit, fc) {
  const ef = activeEfMeta(d, s);
  return [
    {
      id: "usage",
      label: "Monthly electricity",
      value: `${fmt(r.base, 0)} <small>kWh</small>`,
      note: period(d)
    },
    {
      id: "peak",
      label: "Peak month",
      value: `${months[fit.peak]} ${d.year}`,
      note: `${fmt(fit.daily[fit.peak], 0)} kWh/day`,
      tone: "red"
    },
    {
      id: "forecast",
      label: "Next-month forecast",
      value: `${fmt(fc.forecastKwh, 0)} <small>kWh</small>`,
      note: `${fc.nextMonthLabel} · ${fc.selectedWapePct == null ? "last month repeated" : `${fmt(fc.selectedWapePct, 1)}% typical error`}`,
      tone: "amber"
    },
    {
      id: "carbon",
      label: "Carbon from electricity",
      value: ef.available ? `${fmt((r.base * ef.value) / 1000, 1)} <small>t ${ef.gas}</small>` : "Factor needed",
      note: ef.available ? "Scope 2" : "Choose a grid factor",
      tone: ef.available ? "green" : "plain"
    },
    {
      id: "data",
      label: "Data source",
      value: escapeHtml(d.badge || d.kind),
      note: `${d.load.length} ${d.load.length === 1 ? "month" : "months"} · whole campus`
    }
  ];
}

function auditUsage(d, s, r, fit, fc) {
  const maxLoad = Math.max(...d.load);
  return `${renderConsumptionForecastChart(d, s, fc, fit, { active: false })}
  <div class="controls">
    <button type="button" onclick="exportAuditMonthlyCsv()">${I("download")} Export CSV</button>
    <button type="button" onclick="billDialog()">${I("upload")} Import bills</button>
  </div>
  <div class="dc-table-wrap">
    <table class="dc-table tabular">
      <thead>
        <tr><th scope="col">Month</th><th scope="col" class="num">Electricity (kWh)</th><th scope="col" class="num">Per day (kWh)</th></tr>
      </thead>
      <tbody>
        ${d.load
          .map((amount, i) => {
            const tier = i === fit.peak || amount >= maxLoad * 0.86 ? "high" : amount <= maxLoad * 0.7 ? "low" : "mid";
            return `<tr data-nz-row="${tier}"><th scope="row">${months[i]} ${d.year}${i === fit.peak ? ' <span class="lc-pill lc-pill-nz-red">Peak</span>' : ""}</th><td class="num nz-cell-${tier}">${fmt(amount, 0)}</td><td class="num">${fmt(amount / d.days[i], 0)}</td></tr>`;
          })
          .join("")}
        <tr data-nz-row="mid">
          <th scope="row">${fc.nextMonthLabel} <span class="lc-pill lc-pill-light-warn">Forecast</span></th>
          <td class="num nz-cell-mid">${fmt(fc.forecastKwh, 0)}</td>
          <td class="num">${fmt(fc.forecastKwh / fc.nextMonthDays, 0)}</td>
        </tr>
      </tbody>
    </table>
  </div>`;
}

function auditPeak(d, s, r, fit) {
  const average = r.base / (_sum(d.days.slice(0, d.load.length)) || 1);
  const highest = fit.daily[fit.peak];
  const lowest = fit.daily.indexOf(Math.min(...fit.daily));
  return `${topicStats([
    [`Peak · ${months[fit.peak]}`, `${fmt(highest, 0)} kWh/day`, `${fmt((highest / average - 1) * 100, 0)}% above average`],
    ["Average", `${fmt(average, 0)} kWh/day`],
    [`Lowest · ${months[lowest]}`, `${fmt(fit.daily[lowest], 0)} kWh/day`]
  ])}
  <figure class="tp-bars" aria-label="Electricity per day in each month">
    ${fit.daily
      .map((value, i) => `<div class="${i === fit.peak ? "is-peak" : ""}"><b class="tabular">${fmt(value, 0)}</b><i style="--share:${(value / highest).toFixed(3)}"></i><span>${months[i]}</span></div>`)
      .join("")}
  </figure>
  <p class="tp-note">kWh per day, so long and short months compare fairly.</p>`;
}

function auditForecast(d, s, r, fit, fc) {
  const percent = (value) => (value == null ? "—" : `${fmt(value, 1)}%`);
  const row = (name, wape, mae, wins) =>
    `<tr class="${wins ? "is-win-row" : ""}"><th scope="row">${name}${wins ? ' <span class="lc-pill lc-pill-light-reported">Used</span>' : ""}</th><td class="num">${percent(wape)}</td><td class="num">${mae == null ? "—" : `${fmt(mae, 0)} kWh`}</td></tr>`;
  return `${topicStats([
    [fc.nextMonthLabel, `${fmt(fc.forecastKwh, 0)} kWh`, `${fmt(fc.forecastKwh / Math.max(1, fc.nextMonthDays), 0)} kWh/day`],
    ["Typical error (WAPE)", percent(fc.selectedWapePct), fc.scoresSuppressed ? "Too few months to test" : `${fc.sampleCount} test months`]
  ])}
  ${
    fc.scoresSuppressed
      ? ""
      : `<div class="dc-table-wrap"><table class="dc-table tabular">
    <thead><tr><th scope="col">Method</th><th scope="col" class="num">WAPE</th><th scope="col" class="num">Mean error</th></tr></thead>
    <tbody>
      ${row("Repeat last month", fc.baselineWapePct, fc.baselineMaeKwh, fc.baselineWon)}
      ${row("Average day so far", fc.candidateWapePct, fc.candidateMaeKwh, !fc.baselineWon)}
      ${row("Calendar-adjusted (reference)", fc.calendarWapePct, null, false)}
    </tbody>
  </table></div>`
  }
  <p class="tp-note">${forecastEvidence(d, fc)}</p>
  <p class="tp-note">24-hour forecasts need hourly meters, so they run on separate reference data.</p>
  ${topicLinks([["#forecasts", "24-hour forecasts"], ["#import", "Test your own 24-hour CSV"]])}`;
}

function auditCarbon(d, s, r) {
  const ef = activeEfMeta(d, s);
  if (!ef.available) return renderMissingEfPrompt(d);
  return `${topicStats([
    ["Electricity", `${fmt(r.base, 0)} kWh`, period(d)],
    ["Grid factor", escapeHtml(ef.short)],
    ["Emissions", `${fmt((r.base * ef.value) / 1000, 1)} t ${ef.gas}`, "Scope 2, purchased electricity"]
  ])}
  <p class="tp-formula tabular">${fmt(r.base, 0)} kWh × ${ef.value} ÷ 1,000 = <strong>${fmt((r.base * ef.value) / 1000, 1)} t ${ef.gas}</strong></p>
  <p class="tp-note">Source: ${ef.url ? `<a href="${escapeHtml(ef.url)}" target="_blank" rel="noopener">${escapeHtml(ef.source)}</a>` : escapeHtml(ef.source)}</p>
  ${topicLinks([["#audit?view=detail", "Change the grid factor"]])}`;
}

function auditData(d) {
  return `<p>${escapeHtml(d.scope)}</p>
  <p class="tp-note">${escapeHtml(mvpBuildingScopeText(d))}</p>
  <h2>All three campuses</h2>
  ${decisionCampusTable()}`;
}

function decisionAudit(d, s, r, fit, fc) {
  const topics = auditTopics(d, s, r, fit, fc);
  const details = { usage: auditUsage, peak: auditPeak, forecast: auditForecast, carbon: auditCarbon, data: auditData };
  if (Object.hasOwn(details, openTopic)) {
    return topicPage(d, "audit", "Energy audit", topics, openTopic, details[openTopic](d, s, r, fit, fc));
  }
  const [usage, ...others] = topics;
  return `${pageHead(d, "audit", "Energy audit", topicHref("plan"), "Compare actions")}
  <section class="tp-lead">
    ${topicCard("audit", usage, "tp-card-plain")}
    ${renderConsumptionForecastChart(d, s, fc, fit, { active: false })}
  </section>
  ${topicCards("audit", others)}
  ${topicLinks([["#audit?view=detail", "Advanced audit"]])}`;
}

function decisionField(name, label, value, step = "any", max = "") {
  return `<label>${label}<input name="${name}" type="number" required min="0" ${max ? `max="${max}"` : ""} step="${step}" value="${Number.isFinite(value) ? value : ""}" class="tabular"></label>`;
}

function planTopics(d, s, r) {
  const { selected, schedule, heat, reuse } = decisionData();
  const action = (id, note) => {
    const est = decisionEstimate(id, d, s, r, true);
    return {
      id,
      label: decisionNames[id],
      value: est.valid ? `−${fmt(est.savedKwh, 0)} <small>kWh</small>` : "Check inputs",
      note: selected === id ? `<span class="lc-pill lc-pill-light-reported">In the report</span>` : note,
      tone: "green"
    };
  };
  const heatResult = decisionHeat(d, s);
  const reuseResult = decisionReuse();
  return [
    action("lighting", "Swap lamps for LED"),
    action("schedule", schedule.confirmed ? "Switch off unused loads" : "Needs a comfort check"),
    {
      id: "targets",
      label: "5% and 10% targets",
      value: `−${fmt(r.base * 0.05, 0)} <small>kWh</small>`,
      note: "What a 5% cut would mean"
    },
    {
      id: "heat",
      label: "Hotter month",
      value: !heat.enabled ? "Not included" : heatResult.valid ? `+${fmt(heatResult.addedKwh, 0)} <small>kWh</small>` : "Check inputs",
      note: "Extra cooling if it gets warmer",
      tone: heat.enabled ? "amber" : "plain"
    },
    {
      id: "reuse",
      label: "Old lamps",
      value: !reuse.enabled ? "Not included" : reuseResult.valid ? `${reuseResult.accountedCount} <small>of ${reuseResult.originalCount} planned</small>` : "Check inputs",
      note: "Keep, reuse or recycle"
    }
  ];
}

function planAction(kind) {
  const { lighting, schedule } = decisionData();
  const fields = {
    lighting: () =>
      decisionField("count", "Number of lamps", lighting.count, 1) +
      decisionField("hours", "Hours used in the period", lighting.hours) +
      decisionField("before", "Watts per lamp now", lighting.before) +
      decisionField("after", "Watts per lamp after", lighting.after),
    schedule: () =>
      decisionField("kw", "Load switched off (kW)", schedule.kw) +
      decisionField("hours", "Hours switched off", schedule.hours) +
      `<label class="dc-check"><input type="checkbox" name="confirmed" ${schedule.confirmed ? "checked" : ""}> Building users agreed, and comfort is safe</label>`
  }[kind]();
  return `<form class="tp-action" data-decision="${kind}">
    <div class="dc-fields">${fields}</div>
    <output class="tp-result tabular" aria-live="polite"></output>
    <button class="solid" type="submit">Use in the report ${I("arrow-right")}</button>
  </form>
  <p class="tp-note">Modeled estimate. Real savings need a meter check before and after.</p>`;
}

function planTargets(d, s, r) {
  const ef = activeEfMeta(d, s);
  return `${topicStats(
    [5, 10].map((percent) => {
      const kwh = (r.base * percent) / 100;
      return [`${percent}% less electricity`, `−${fmt(kwh, 0)} kWh`, ef.available ? `−${fmt((kwh * ef.value) / 1000, 2)} t ${ef.gas}` : "Grid factor needed"];
    })
  )}
  <p class="tp-note">Shares of the ${fmt(r.base, 0)} kWh used in ${period(d)}. They show scale and are not a plan.</p>`;
}

function decisionPlan(d, s, r) {
  const topics = planTopics(d, s, r);
  const details = {
    lighting: () => planAction("lighting"),
    schedule: () => planAction("schedule"),
    targets: () => planTargets(d, s, r),
    heat: () => decisionHeatForm(d),
    reuse: () => decisionReuseForm()
  };
  if (Object.hasOwn(details, openTopic)) {
    return topicPage(d, "plan", "Compare actions", topics, openTopic, details[openTopic]());
  }
  const { selected } = decisionData();
  const est = decisionEstimate(selected, d, s, r);
  const synced = syncedFromLabBanner ? `<p class="tp-note" role="status">The numbers you brought are filled in.</p>` : "";
  // The advanced planner can choose an assumed percentage, which has no card here.
  const assumed = selected === "percent" && est.valid
    ? `<p class="tp-note">In the report now: ${decisionNames.percent}, −${decisionEnergy(est.savedKwh)}, set in the advanced planner.</p>`
    : "";
  return `${pageHead(d, "plan", "Compare actions", topicHref("report"), "Decision report")}
  ${synced}${assumed}
  ${topicCards("plan", topics.slice(0, 2))}
  ${topicCards("plan", topics.slice(2))}
  ${topicLinks([["#plan?view=detail", "Advanced planner"], [topicHref("solar"), "Solar roofs"]])}`;
}

function decisionExtraError(kind, d, s) {
  const heat = decisionHeat(d, s),
    reuse = kind === "lighting" ? decisionReuse() : null;
  return [heat, reuse].find((result) => result && !result.valid)?.error;
}

function bindDecisionPlan(d, s, r) {
  const updates = [];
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
      persist();
      const est = form.checkValidity()
        ? decisionEstimate(id, d, s, r, true)
        : { valid: false, error: "Enter all inputs as valid, nonnegative numbers." };
      const extraError = decisionExtraError(id, d, s);
      output.innerHTML = est.valid
        ? `<span>Potential saving</span><strong>−${decisionEnergy(est.savedKwh)}</strong><span>${est.emissions.available ? `−${decisionCarbon(est)}` : "Grid factor needed for carbon"} · ${fmt(est.savingsPct, 2)}% of all electricity</span><code>${est.formula}</code>${extraError ? '<span class="err-text">Check the hotter month and old lamps pages first.</span>' : ""}`
        : `<span class="err-text">${est.error}</span>`;
      const canApply = est.valid && !extraError && (id !== "schedule" || values.confirmed);
      form.querySelector('button[type="submit"]').disabled = !canApply;
      return canApply;
    };
    updates.push(sync);
    form.addEventListener("input", sync);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!sync()) return;
      decisionData().selected = id;
      persist();
      location.hash = topicHref("report");
    });
  });
  bindDecisionExtras(d, s, () => updates.forEach((update) => update()));
}

const decisionMvSteps = {
  lighting: [
    "Verify physical fixture count, nameplate wattage, and operating hours.",
    "Sub-meter the pilot lighting circuit across 14 matched occupied teaching days before and after lamp replacement."
  ],
  schedule: [
    "Confirm occupancy schedule and thermal comfort thresholds with building users.",
    "Compare interval meter readings across 14 matched operating days before and after schedule curtailment."
  ],
  percent: [
    "Replace the assumed percentage with a physical action before spending money.",
    "Sub-meter the chosen circuit across 14 matched occupied teaching days before and after the change."
  ]
};

function decisionTariff(est, s) {
  return s.rate === "" || s.rate == null
    ? "Tariff unset — enter local tariff in Advanced Planner to compute financial payback."
    : `${fmt(est.savedKwh * Number(s.rate), 0)} ${currency()} avoided at ${fmt(Number(s.rate), 2)} ${currency()}/kWh`;
}

function reportTopics(choice, est, d, s, r) {
  const extras = decisionExtraSummary(choice, d, s);
  return [
    {
      id: "saving",
      label: "Potential saving",
      value: `−${decisionEnergy(est.savedKwh)}`,
      note: `${decisionNames[choice]} · ${fmt(est.savingsPct, 2)}% of all electricity`,
      tone: "green"
    },
    {
      id: "grid",
      label: "Electricity after",
      value: `${fmt(est.grid, 0)} <small>kWh</small>`,
      note: `Now ${fmt(r.base, 0)} kWh`
    },
    {
      id: "carbon",
      label: "Carbon avoided",
      value: est.emissions.available ? `−${decisionCarbon(est)}` : "Factor needed",
      note: est.emissions.available ? "Scope 2, not verified" : "Choose a grid factor",
      tone: est.emissions.available ? "green" : "plain"
    },
    {
      id: "check",
      label: "Check on site",
      value: `${decisionMvSteps[choice].length} <small>steps</small>`,
      note: "Before and after the change",
      tone: "amber"
    },
    ...(extras.length ? [{ id: "extras", label: "Added scenarios", value: String(extras.length), note: "Heat, old lamps and solar" }] : [])
  ];
}

function reportDetail(id, choice, est, d, s, r, fc) {
  if (id === "saving") {
    return `${topicStats([
      ["Action", decisionNames[choice]],
      ["Potential saving", `−${decisionEnergy(est.savedKwh)}`, `${fmt(est.savingsPct, 2)}% of all electricity`],
      ["Money", s.rate === "" || s.rate == null ? "Price needed" : `${fmt(est.savedKwh * Number(s.rate), 0)} ${currency()}`]
    ])}
    <p class="tp-formula tabular">${est.formula}</p>
    ${topicLinks([[topicHref("plan", Object.hasOwn({ lighting: 1, schedule: 1 }, choice) ? choice : ""), "Change the inputs"], ["#plan?view=detail", "Set the electricity price"]])}`;
  }
  if (id === "grid") {
    return `${topicStats([
      ["Now", `${decisionEnergy(r.base)}`, period(d)],
      ["Saving", `−${decisionEnergy(est.savedKwh)}`],
      ["After", `${decisionEnergy(est.grid)}`]
    ])}
    <div class="tp-share" role="img" aria-label="${fmt(est.savingsPct, 2)}% saved"><i style="width:${Math.min(100, Math.max(0.5, est.savingsPct)).toFixed(2)}%"></i></div>
    <p class="tp-note">Next month without the change: ${fmt(fc.forecastKwh, 0)} kWh (${fc.nextMonthLabel}).</p>
    ${topicLinks([[topicHref("audit", "usage"), "Monthly electricity"], [topicHref("audit", "data"), "Data source"]])}`;
  }
  if (id === "carbon") {
    if (!est.emissions.available) return renderMissingEfPrompt(d);
    return `${topicStats([
      ["Saving", decisionEnergy(est.savedKwh)],
      ["Grid factor", escapeHtml(est.ef.short)],
      ["Carbon avoided", `−${decisionCarbon(est)}`, "Potential, not verified"]
    ])}
    <p class="tp-formula tabular">${decisionEnergy(est.savedKwh)} × ${est.ef.value} ÷ 1,000 = <strong>${decisionCarbon(est)}</strong></p>
    ${topicLinks([[topicHref("audit", "carbon"), "Where the factor comes from"]])}`;
  }
  if (id === "check") {
    return `<ol class="tp-list">${decisionMvSteps[choice].map((step) => `<li>${step}</li>`).join("")}</ol>`;
  }
  return topicStats(decisionExtraSummary(choice, d, s).map(([label, value]) => [escapeHtml(label), escapeHtml(value)]));
}

function decisionReport(d, s, r, fit, fc) {
  const choice = decisionData().selected;
  const est = decisionEstimate(choice, d, s, r);
  if (!est.valid || decisionExtraError(choice, d, s)) {
    return `${pageHead(d, "report", "Decision report")}
    <section class="tp-detail"><h2>Confirm action inputs first</h2><p>One or more inputs need a check before the report is ready.</p><a class="btn solid" href="${topicHref("plan")}">Compare actions</a></section>`;
  }
  const topics = reportTopics(choice, est, d, s, r);
  const sheet = reportSheet(choice, est, d, s, r, fit, fc);
  if (openTopic === "a4") {
    return `${renderUnifiedShellHeader(d, "report")}
    <nav class="tp-nav no-print" aria-label="A4 report"><a class="tp-back" href="${topicHref("report")}">${I("chevron-left")} Decision report</a></nav>
    ${sheet}`;
  }
  // Printing any report page gives the full A4 sheet, which stays hidden on screen.
  const printed = `<div class="tp-print-only">${sheet}</div>`;
  if (topics.some((topic) => topic.id === openTopic)) {
    return topicPage(d, "report", "Decision report", topics, openTopic, reportDetail(openTopic, choice, est, d, s, r, fc)) + printed;
  }
  const [saving, ...others] = topics;
  return `${pageHead(d, "report", "Decision report")}
  <section class="tp-lead no-print">
    ${topicCard("report", saving, "tp-card-plain tp-card-hero")}
  </section>
  ${topicCards("report", others)}
  <div class="controls dc-export no-print">
    <a class="btn" href="${topicHref("report", "a4")}">${I("file-chart-column")} View full A4 report</a>
    <a class="btn" href="#report?view=compile">${I("clipboard-check")} Compile 1–3 campuses</a>
    <button type="button" onclick="exportDecision()">${I("download")} Export CSV</button>
  </div>
  ${topicLinks([["#report?view=detail", "Technical report"]])}
  ${printed}`;
}

/** The full report on one A4 page, for printing or saving as PDF. */
function reportSheet(choice, est, d, s, r, fit, fc) {
  const mvSteps = decisionMvSteps[choice];
  const factor = est.emissions.available ? est.ef.label : "No national grid factor configured (emissions omitted rather than guessed).";
  const tariffSummary = decisionTariff(est, s);
  const brand = campusBrands[active];
  const savedShare = Math.min(100, Math.max(1.5, est.savingsPct));
  const extraRows = decisionExtraSummary(choice, d, s);
  return `
  <article class="ws-card dc-report lc-a4-sheet campus-personalized-report" data-report-campus="${active}">
    <div class="campus-report-ribbon" aria-hidden="true"></div>
    <div class="lc-print-letterhead">
      <div class="report-brand-block">
        ${brand ? `<img src="${brand.logo}" alt="${d.title} official crest" class="report-campus-crest">` : ""}
        <div>
          <p class="sp-label" style="margin:0">SYNERGY · TEAM 06 EXECUTIVE DECISION BRIEF</p>
          <h2 style="margin:3px 0 5px">${decisionNames[choice]} · ${escapeHtml(d.name)} (${d.title})</h2>
          <div class="report-palette-meta">
            ${typeof renderCampusSwatches === "function" ? renderCampusSwatches(active) : ""}
            <span>${brand ? brand.paletteName : escapeHtml(d.area)}</span>
          </div>
        </div>
      </div>
      <div class="tabular report-meta-right">
        <div>Status: <strong>${escapeHtml(d.badge || d.kind)}</strong></div>
        <div>Window: <strong>${period(d)}</strong></div>
        <div class="nz-val-red">Peak: <strong>${months[fit.peak]} (${fmt(fit.daily[fit.peak], 0)} kWh/d)</strong></div>
      </div>
    </div>

    <div class="nz-balance-meter tabular" aria-label="Net-Zero electricity reduction proportion">
      <div class="nz-balance-head">
        <span class="nz-tag-green">● Saved: −${decisionEnergy(est.savedKwh)} (−${fmt(est.savingsPct, 2)}%)</span>
        <span class="nz-tag-yellow">● Forecast (${fc.nextMonthLabel}): ${fmt(fc.forecastKwh, 0)} kWh</span>
        <span class="nz-tag-red">● Peak Month (${months[fit.peak]}): ${fmt(d.load[fit.peak], 0)} kWh</span>
      </div>
      <div class="nz-balance-track">
        <span class="nz-seg-green" style="width:${Math.max(4, savedShare * 2.5).toFixed(1)}%"></span>
        <span class="nz-seg-campus" style="width:${Math.max(10, 100 - Math.max(4, savedShare * 2.5)).toFixed(1)}%"></span>
      </div>
    </div>

    <div class="dc-metrics tabular" style="margin-top:14px">
      <div class="nz-metric-card nz-card-green"><span>Potential electricity reduction (modeled)</span><strong>Est. −${decisionEnergy(est.savedKwh)} <small>(−${fmt(est.savingsPct, 2)}%)</small></strong></div>
      <div class="nz-metric-card nz-card-yellow"><span>Projected remaining grid electricity</span><strong>${decisionEnergy(est.grid)}</strong></div>
      <div class="nz-metric-card nz-card-campus"><span>Potential Scope-2 reduction (not verified)</span><strong>${est.emissions.available ? `Est. −${decisionCarbon(est)}` : "Factor required"}</strong></div>
    </div>

    <div class="exec-spec-grid tabular">
      <div class="exec-spec-item">
        <span class="sp-label">Baseline &amp; boundary</span>
        <strong>${decisionEnergy(r.base)} over ${period(d)}</strong>
        <small>${escapeHtml(d.scope)}</small>
      </div>
      <div class="exec-spec-item">
        <span class="sp-label">MVP building categories</span>
        <strong>Academic · Laboratory · Office</strong>
        <small>${typeof mvpBuildingScopeText === "function" ? escapeHtml(mvpBuildingScopeText(d)) : escapeHtml(d.boundaryNote)}</small>
      </div>
      <div class="exec-spec-item">
        <span class="sp-label">Forecast benchmark</span>
        <strong>${fc.nextMonthLabel}: ${fmt(fc.forecastKwh, 0)} kWh</strong>
        <small>${fc.selectedWapePct == null ? "Naive repeat" : `${fmt(fc.selectedWapePct, 1)}% WAPE across ${fc.sampleCount} chronological test months`}</small>
      </div>
      <div class="exec-spec-item">
        <span class="sp-label">Grid emission factor &amp; Tariff</span>
        <strong>${escapeHtml(factor)}</strong>
        <small>${escapeHtml(tariffSummary)}</small>
      </div>
      ${extraRows
        .map(
          ([label, value]) => `
      <div class="exec-spec-item">
        <span class="sp-label">${escapeHtml(label)}</span>
        <strong>${escapeHtml(value)}</strong>
      </div>`
        )
        .join("")}
    </div>

    <div class="exec-mv-box tabular">
      <div class="exec-formula-row">
        <span class="sp-label">Transparent formula</span>
        <code>${est.formula}</code>
      </div>
      <div class="exec-mv-steps">
        <span class="sp-label">On-site M&amp;V protocol</span>
        <ol>
          <li>${mvSteps[0]}</li>
          <li>${mvSteps[1]}</li>
        </ol>
      </div>
    </div>

    <div class="lc-print-signoff">
      <span>Prepared via Synergy Living Campus (client-side deterministic engine · source records immutable).</span>
      <span> Potential Scope-2 planning estimate — not verified actual savings or whole-building carbon footprint.</span>
    </div>
  </article>`;
}

function exportDecision() {
  const d = campusData(),
    s = state(),
    r = balance(d, s);
  const choice = decisionData().selected;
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
