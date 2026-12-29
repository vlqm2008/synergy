/* Compiled decision report: one to three campuses on a single A4 page, saved as PDF through the print dialog. */
let compileChoice = null; // null means every campus that has a valid report

/** Runs a calculation as if campus `key` were open. The shared helpers read the global `active` campus. */
function withCampus(key, run) {
  const previous = active;
  active = key;
  try {
    return run();
  } finally {
    active = previous;
  }
}

/** Collects the same figures as the single-campus Decision Report. */
function compileCampus(key) {
  return withCampus(key, () => {
    const d = campusData(),
      s = state(),
      r = balance(d, s);
    const choice = decisionData().selected;
    const est = decisionEstimate(choice, d, s, r);
    const error = est.valid ? decisionExtraError(choice, d, s) : est.error;
    if (error) return { key, d, error };
    return {
      key, d, r, choice, est,
      fit: auditFit(d),
      fc: forecastNextMonth(d),
      tariff: s.rate === "" || s.rate == null ? "Not set" : decisionTariff(est, s),
      extras: decisionExtraSummary(choice, d, s)
    };
  });
}

function compileChart({ d, fit }) {
  const compact = d.load.length > 12;
  const top = Math.max(...fit.daily);
  return `<div class="cr-chart">
    <span class="cr-label">Average daily use by month (kWh/day)</span>
    <div class="cr-bars${compact ? " cr-bars-long" : ""}" style="--cr-months:${d.load.length}" role="img" aria-label="Average daily electricity use for ${d.title}, highest in ${monthLabel(d, fit.peak)}">
      ${fit.daily
        .map(
          (value, i) => `<div class="cr-bar${i === fit.peak ? " is-peak" : ""}" title="${monthLabel(d, i)} · ${fmt(value, 0)} kWh/day">
        <span>${compact ? "" : fmt(value, 0)}</span><i style="flex-grow:${(value / top).toFixed(4)}"></i><b>${compact ? "" : monthName(d, i)}</b>
      </div>`
        )
        .join("")}
    </div>
    ${compact ? `<small>${monthLabel(d, 0)} – ${monthLabel(d, d.load.length - 1)}</small>` : ""}
  </div>`;
}

function compileSection(report) {
  const { key, d, r, choice, est, fit, fc, tariff, extras } = report;
  const brand = campusBrands[key];
  const accuracy = fc.scoresSuppressed ? "naive repeat" : `${fc.sampleCount} test months`;
  const details = [
    ["Next month", `${fc.nextMonthLabel}: ${fmt(fc.forecastKwh, 0)} kWh (${accuracy})`],
    ["Grid factor", est.emissions.available ? est.ef.label : "Not set, so emissions are left out"],
    ["Tariff", tariff],
    ["Formula", est.formula]
  ];
  // Optional scenarios run together in one paragraph, so three full campuses still fit the page.
  const scenarios = extras.length ? [["Scenarios", extras.map(([label, value]) => `${label}: ${value}`).join("; ")]] : [];
  const wideDetails = [...scenarios, ["On-site check", decisionMvSteps[choice].join(" ")]];
  const list = (rows) => rows.map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  return `<section class="cr-campus" data-compiled-campus="${key}" style="--cr-accent:${brand.swatches[0][0]}">
    <div class="cr-head">
      <img src="${brand.logo}" alt="">
      <div>
        <h3>${d.title} · ${decisionNames[choice]}</h3>
        <span>${escapeHtml(d.name)}</span>
      </div>
      <div class="cr-meta"><strong>${escapeHtml(d.badge || d.kind)}</strong><span>${period(d)}</span></div>
    </div>
    <div class="cr-metrics">
      <div><span>Baseline</span><strong>${decisionEnergy(r.base)}</strong></div>
      <div class="is-saving"><span>Modeled saving</span><strong>−${decisionEnergy(est.savedKwh)} <small>(−${fmt(est.savingsPct, 2)}%)</small></strong></div>
      <div><span>Remaining grid use</span><strong>${decisionEnergy(est.grid)}</strong></div>
      <div><span>Modeled Scope 2 cut</span><strong>${est.emissions.available ? `−${decisionCarbon(est)}` : "Factor required"}</strong></div>
    </div>
    <div class="cr-body">
      ${compileChart(report)}
      <dl class="cr-details">${list(details)}</dl>
    </div>
    <dl class="cr-details cr-wide">${list(wideDetails)}</dl>
  </section>`;
}

function compileSheet(reports) {
  return `<article class="cr-sheet tabular" data-count="${reports.length}" aria-label="Compiled decision report">
    <div class="cr-title">
      <img src="assets/synergy-logo.png" alt="">
      <div>
        <span class="cr-label">Synergy · Team 06</span>
        <h2>${reports.length > 1 ? "Compiled Decision Report" : "Decision Report"}</h2>
      </div>
      <div class="cr-meta"><strong>${reports.map(({ d }) => d.title).join(" · ")}</strong><span>${new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></div>
    </div>
    ${reports.map(compileSection).join("")}
    <p class="cr-note">${reports.length > 1 ? "Individual reports show each site’s own period. For a comparison, use the shared period in the planner. " : ""}Savings and Scope 2 values are planning estimates, not verified results.</p>
  </article>`;
}

function compileReport(d, s, r, fit, fc) {
  const all = Object.keys(network).filter((key) => network[key].load.length).map(compileCampus);
  const valid = all.filter((report) => !report.error);
  const picked = valid.filter(({ key }) => !compileChoice || compileChoice.includes(key));
  document.title = picked.length
    ? `Synergy-Decision-Report-${picked.map((report) => report.d.title).join("-")}`
    : "Compile Report · Synergy";
  return `${renderUnifiedShellHeader(d, "report")}
  <section class="ws-card cr-picker no-print">
    <h1>Compile Decision Report</h1>
    <p>Choose one or both campuses with reported data. They share one A4 page that you can save as PDF.</p>
    <fieldset>
      <legend class="sr-only">Campuses in the report</legend>
      ${all
        .map(
          ({ key, d: campus, choice, error }) => `<label class="cr-option">
        <input type="checkbox" name="compile-campus" value="${key}" ${picked.some((report) => report.key === key) ? "checked" : ""} ${error ? "disabled" : ""} onchange="setCompileChoice(this.value)">
        <img src="${campusBrands[key].logo}" alt="">
        <span><strong>${campus.title}</strong><small>${error ? escapeHtml(error) : decisionNames[choice]}</small></span>
      </label>`
        )
        .join("")}
    </fieldset>
    <div class="controls">
      <button class="solid" type="button" onclick="window.print()" ${picked.length ? "" : "disabled"}>${I("download")} Save as PDF (1 page)</button>
      <a class="btn" href="#report?campus=${active}">← Back to ${d.title} report</a>
    </div>
  </section>
  ${picked.length ? compileSheet(picked) : '<p class="ws-card no-print" role="status">Choose at least one campus to see the report.</p>'}`;
}

function setCompileChoice(changed) {
  compileChoice = [...document.querySelectorAll('[name="compile-campus"]:checked')].map((input) => input.value);
  render();
  document.querySelector(`[name="compile-campus"][value="${changed}"]`)?.focus({ preventScroll: true });
}
