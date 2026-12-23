/* Guided decisions share the audited calculations and preserve advanced scenarios. */
const decisionDefaults = Object.freeze({
 lighting: { count: 100, before: 40, after: 24, hours: 2000 },
 schedule: { kw: 8, hours: 200, confirmed: false }
});
let decisionStore = {};
try { decisionStore = JSON.parse(localStorage.getItem("syn-decisions-1")) || {}; } catch {}
function decisionData() {
 return decisionStore[active] ??= { lighting: {...decisionDefaults.lighting}, schedule: {...decisionDefaults.schedule}, selected: null };
}
function saveDecision() {
 try { localStorage.setItem("syn-decisions-1", JSON.stringify(decisionStore)); } catch {}
}
const decisionNames = { lighting: "Lighting retrofit", schedule: "Schedule adjustment" };
const decisionEnergy = value => fmt(value, 1) + " kWh";
function decisionEstimate(kind, d, s, r, compareOnly = false) {
 const config = decisionData()[kind];
 const numeric = kind === "lighting" ? [config.count,config.before,config.after,config.hours] : [config.kw,config.hours];
 if (!numeric.every(Number.isFinite)) return {valid:false,error:"Enter all required numeric inputs."};
 const limits = { maxHours: _sum(d.days.slice(0, d.load.length)) * 24, baselineKwh: r.base };
 const estimate = kind === "lighting"
  ? computeLightingAction({fixtures:config.count, wattsBefore:config.before, wattsAfter:config.after, hours:config.hours, ...limits})
  : computeScheduleAction({powerKw:config.kw, hoursAvoided:config.hours, comfortChecked:compareOnly || config.confirmed, ...limits});
 if (!estimate.valid) return estimate;
 const grid = r.base - estimate.savedKwh;
 const ef = activeEfMeta(d,s);
 const emissions = computeEmissions({baselineKwh:r.base, gridKwh:grid, ef:s.ef, gasBasis:ef.gas, targetPct:s.goal});
 return {...estimate, grid, emissions, ef, savingsPct:r.base > 0 ? estimate.savedKwh/r.base*100 : 0};
}
function decisionCarbon(est) {
 return est.emissions.available ? fmt(est.emissions.avoidedTonnes, 3) + " t " + est.ef.gas : "Factor required";
}
function decisionContext(d, title, intro, step) {
 return `<header class="dc-header">
  <div class="ws-context">${statusBadgeHtml(d)} <span>${d.title} · ${period(d)}</span></div>
  <nav class="dc-steps" aria-label="Decision workflow">
   ${[["audit","Energy Audit"],["plan","Compare Actions"],["report","Decision Report"]].map(([route,label])=>`<a href="#${route}" ${route===step?'aria-current="step"':""}>${label}</a>`).join("")}
  </nav><h1>${title}</h1><p>${intro}</p>
 </header>`;
}
function forecastEvidence(d, fc) {
 const pct = value => value == null ? "unavailable" : fmt(value,1) + "%";
 const source = d.isSynthetic ? " Simulated readings only." : "";
 if (fc.scoresSuppressed) return `${escapeHtml(fc.limitedReason)}${source}`;
 return `<strong>${pct(fc.selectedWapePct)} WAPE</strong> across ${fc.sampleCount} chronological test months.${source}
   ${escapeHtml(fc.limitedReason)} Model selection used the same backtest months, so the score is indicative.`;
}
function decisionAudit(d, s, r, fit, fc) {
 const chart = renderConsumptionForecastChart(d,s,fc,fit,{active:false});
 const peakMonth = months[fit.peak];
 return `${decisionContext(d,"Understand electricity use","Inspect monthly readings and forecast error, then choose an efficiency action to test.","audit")}
 <div class="dc-main-grid">
  <section class="ws-card">
   <h2>Electricity by month</h2>${chart}<p class="dc-forecast-evidence">${forecastEvidence(d,fc)}</p>
   <details class="ws-more"><summary>View monthly readings</summary>
    <table class="dc-table"><thead><tr><th scope="col">Month</th><th scope="col">Electricity (kWh)</th></tr></thead><tbody>
    ${d.load.map((amount,i)=>`<tr><th scope="row">${months[i]} ${d.year}</th><td>${fmt(amount,0)}</td></tr>`).join("")}
    </tbody></table></details>
  </section>
  <section class="ws-card ws-next">
   <h2>Peak month to investigate</h2>
   <p><b>${peakMonth}</b> had the highest daily average, ${fmt(fit.daily[fit.peak],0)} kWh/day. Review lighting and equipment schedules with facilities staff.</p>
   <p>${escapeHtml(d.scope)}</p>
   <a class="btn solid" href="#plan">Compare actions ${I("arrow-right")}</a>
  </section>
 </div>
 <details class="dc-detail"><summary>Forecast and backtest</summary>
  <p>${fmt(fc.forecastKwh,0)} kWh for ${fc.nextMonthLabel} · ${fc.isHistoricalReplay?"Historical replay":"Next period estimate"}</p>
  <p>${escapeHtml(fc.winnerLabel)}. ${fc.scoresSuppressed?escapeHtml(fc.limitedReason):`WAPE = total absolute error ÷ total observed kWh. Last-month baseline: ${fc.baselineWapePct==null?"unavailable":fmt(fc.baselineWapePct,1)+"%"}. Expanding daily mean: ${fc.candidateWapePct==null?"unavailable":fmt(fc.candidateWapePct,1)+"%"}. Calendar-adjusted repeat, tested for comparison: ${fc.calendarWapePct==null?"unavailable":fmt(fc.calendarWapePct,1)+"%"}.`}</p>
 </details>
 ${decisionCampusTable()}
 <p class="dc-secondary"><a href="#audit?view=detail">Advanced audit and data settings</a></p>`;
}
function decisionField(name, label, value, step = "any") {
 return `<label>${label}<input name="${name}" type="number" required min="0" step="${step}" value="${Number.isFinite(value)?value:""}"></label>`;
}
function decisionPlan(d,s,r) {
 const config = decisionData();
 const options = [
  ["lighting", "Replace a group of fixtures with lower-wattage lamps.",
   decisionField("count","Fixture count",config.lighting.count,1)+decisionField("before","Existing watts per fixture",config.lighting.before)+decisionField("after","New watts per fixture",config.lighting.after)+decisionField("hours","Operating hours in this period",config.lighting.hours)],
  ["schedule","Trim unnecessary operation during unoccupied hours.",
   decisionField("kw","Avoided load (kW)",config.schedule.kw)+decisionField("hours","Hours avoided in this period",config.schedule.hours)+`<label class="dc-check"><input type="checkbox" name="confirmed" ${config.schedule.confirmed?"checked":""}> Confirm occupancy and thermal comfort to use this action.</label>`]
 ];
 return `${decisionContext(d,"Compare energy-saving actions","Compare two options over the same reporting period. Inputs are editable planning assumptions.","plan")}
 <p class="dc-base">Baseline <strong>${decisionEnergy(r.base)}</strong> purchased electricity</p>
 <div class="dc-compare">${options.map(([id,description,fields])=>`
  <form class="ws-card dc-option" data-decision="${id}">
   <h2>${decisionNames[id]}</h2><p>${description}</p>
   <div class="dc-fields">${fields}</div>
   <output aria-live="polite" class="dc-result"></output>
   <button class="solid" type="submit">Use this action</button>
  </form>`).join("")}</div>
 ${decisionExtraForms(d)}
 <p class="dc-secondary"><a href="#audit">← Back to audit</a><a href="#plan?view=detail">Advanced planner · solar and budget</a></p>`;
}
function decisionExtraError(kind,d,s) {
 const heat = decisionHeat(d,s), reuse = kind === "lighting" ? decisionReuse() : null;
 return [heat,reuse].find(result=>result && !result.valid)?.error;
}
function bindDecisionPlan(d,s,r) {
 const updates = [];
 let refreshExtras;

 document.querySelectorAll("[data-decision]").forEach(form=>{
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
   const est = form.checkValidity() ? decisionEstimate(id,d,s,r,true) : {valid:false,error:"Enter all inputs as valid, nonnegative numbers."};
   output.innerHTML = est.valid
    ? `<strong>${decisionEnergy(est.savedKwh)} saved</strong><span>${decisionCarbon(est)} avoided · ${fmt(est.savingsPct,2)}% of baseline</span><small>${est.formula}</small>`
    : `<span>${est.error}</span>`;
   const extraError = decisionExtraError(id,d,s);
   if (extraError) {
    const warning = document.createElement("small");
    warning.textContent = "Review included scenarios before continuing.";
    output.append(warning);
   }
   const canApply = est.valid && !extraError && (id !== "schedule" || values.confirmed);
   form.querySelector('button[type="submit"]').disabled = !canApply;
   return canApply;
  };
  updates.push(sync);
  form.addEventListener("input", () => refreshExtras());
  form.addEventListener("submit", event => {
   event.preventDefault();
   if (!sync()) return;
   decisionData().selected = id;
   saveDecision();
   location.hash = "report";
  });
 });
 refreshExtras = bindDecisionExtras(d,s,()=>updates.forEach(update=>update()));
}
function decisionReport(d,s,r) {
 const choice = decisionData().selected;
 const est = Object.hasOwn(decisionNames,choice) ? decisionEstimate(choice,d,s,r) : null;
 const intro = decisionContext(d,"Decision report","Review the selected action, its estimated impact and a plan to verify it.","report");
 if (!est?.valid || decisionExtraError(choice,d,s)) return intro + '<section class="ws-card"><h2>Select an action to build a report</h2><a class="btn solid" href="#plan">Compare actions</a></section><p class="dc-secondary"><a href="#report?view=detail">Advanced scenario report</a></p>';
 const method = choice === "lighting" ? "Confirm fixture count and wattage, then compare the pilot circuit over matched occupied days before and after the retrofit." : "Confirm occupancy and comfort, then compare meter readings across matched operating days before and after the schedule change.";
 const factor = est.emissions.available ? est.ef.label : "No grid factor configured.";
 return `${intro}<article class="ws-card dc-report">
  <p class="sp-label">Modeled operational action</p><h2>${decisionNames[choice]}</h2>
  <div class="dc-metrics">
   <div><span>Electricity saved</span><strong>${decisionEnergy(est.savedKwh)}</strong></div>
   <div><span>Grid use after action</span><strong>${decisionEnergy(est.grid)}</strong></div>
   <div><span>Scope 2 emissions avoided</span><strong>${decisionCarbon(est)}</strong></div>
  </div>
  <dl><dt>Baseline</dt><dd>${decisionEnergy(r.base)} · ${period(d)}</dd>
   <dt>Calculation</dt><dd>${est.formula}</dd><dt>Grid factor</dt><dd>${escapeHtml(factor)}</dd>
   <dt>Bill savings</dt><dd>${s.rate === "" || s.rate == null ? "Set a tariff in the advanced planner to estimate cost savings." : `${fmt(est.savedKwh * Number(s.rate),0)} ${currency()} at ${fmt(Number(s.rate),2)} ${currency()}/kWh`}</dd>
   <dt>Verification</dt><dd>${method}</dd>
   ${decisionExtraSummary(choice,d,s).map(([label,value])=>`<dt>${label}</dt><dd>${escapeHtml(value)}</dd>`).join("")}
  </dl><div class="controls dc-export"><button class="solid" type="button" onclick="window.print()">Print or save PDF</button><button type="button" onclick="exportDecision()">Export CSV</button></div>
 </article><p class="dc-secondary"><a href="#plan">← Edit actions</a><a href="#report?view=detail">Advanced scenario report</a></p>`;
}
function exportDecision() {
 const d = campusData(), s = state(), r = balance(d,s), choice = decisionData().selected;
 if (!Object.hasOwn(decisionNames,choice)) return;
 const est = decisionEstimate(choice,d,s,r);
 if (!est.valid || decisionExtraError(choice,d,s)) return;
 downloadRows(`synergy-${active}-decision`, [
  ["Field","Value"], ["Campus",d.title],["Period",period(d)],["Scope",d.scope],
  ["Action",decisionNames[choice]],["Calculation",est.formula],
  ["Baseline kWh",r.base],["Estimated savings kWh",est.savedKwh],["Estimated bill savings",s.rate === "" || s.rate == null ? "Tariff required" : est.savedKwh * Number(s.rate)],["Currency",currency()],["Grid use after action kWh",est.grid],
  ["Scope 2 gas basis",est.ef.gas],["Emissions factor kg/kWh",est.emissions.ef ?? "Unavailable"],["Factor label",est.ef.label],
  ["Estimated avoided emissions t",est.emissions.avoidedTonnes ?? "Unavailable"],
  ...decisionExtraSummary(choice,d,s)
 ]);
}
