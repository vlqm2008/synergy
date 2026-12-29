const reuseLabels = {
 retained: "Keep in service", reused: "Reuse elsewhere", recycled: "Send for recycling", disposed: "Dispose", unknown: "Destination unknown"
};
function decisionHeat(d,s) {
 const {heat} = decisionData();
 if (!heat.enabled) return null;
 const {month,delta,sensitivity} = heat;
 if (![month,delta].every(Number.isFinite) || !Number.isInteger(month) || month < 0 || month >= d.load.length || delta < 0 || delta > 8) return {valid:false,error:"Choose a recorded month and enter warming between 0 and 8 °C."};
 const ef = activeEfMeta(d,s);
 const result = computeHeatStress({
  baselineKwh:d.load[month], days:d.days[month], deltaTempC:delta,
  coolingSensKwhPerDayC:sensitivity, ef:s.ef, gasBasis:ef.gas
 });
 return {...result, title:monthLabel(d, month), baseline:d.load[month]};
}
function decisionReuse() {
 const {reuse} = decisionData();
 const total = state().origFixtures;
 if (!reuse.enabled) return null;
 if (!Number.isInteger(total)) return {valid:false,error:"Enter a valid fixture count in the lighting option."};
 if (Object.keys(reuseLabels).some(key=>reuse[key]===null)) return {valid:false,error:"Enter a count for every destination. Enter zero where applicable."};
 return computeCircularInventory({
  originalCount:total, retainedInService:reuse.retained, reusedElsewhere:reuse.reused,
  sentForRecycling:reuse.recycled, disposed:reuse.disposed, unknown:reuse.unknown
 });
}
function decisionCampusTable() {
 const shared = sharedElectricityWindow(campusData("vku"), campusData("jnu"));
 if (!shared) return '<p class="tp-note">VKU and JNU have no overlapping reported months.</p>';
 return `<div class="dc-table-wrap"><table class="dc-table tabular"><thead><tr><th>Campus</th><th>Shared period</th><th class="num">Total kWh</th><th class="num">kWh/day</th></tr></thead><tbody>
 ${["vku", "jnu"].map((key) =>
   `<tr><th scope="row">${network[key].title}</th><td>${shared.start} to ${shared.end} · ${shared.count} months</td><td class="num">${fmt(shared[key], 0)}</td><td class="num">${fmt(shared[key] / shared.days, 0)}</td></tr>`
 ).join("")}${illustrativeRows().map((row) =>
   `<tr><th scope="row">${row.title}</th><td>${row.period} · Illustrative</td><td class="num">${fmt(row.kwh, 0)}</td><td class="num">${fmt(row.kwh / row.days, 0)}</td></tr>`
 ).join("")}
 </tbody></table></div><p class="tp-note">VKU covers the whole institution. JNU covers Ara Lot 1. Illustrative rows are not measurements.</p>`;
}
function decisionHeatForm(d) {
 const {heat}=decisionData();
 const form=`<form class="tp-action" data-context="heat">
   <label class="dc-check"><input type="checkbox" name="enabled" ${heat.enabled?"checked":""}> Include in the report</label>
   <div class="dc-fields"><label>Month <select name="month">${d.load.map((_,i)=>`<option value="${i}" ${heat.month===i?"selected":""}>${monthLabel(d, i)}</option>`).join("")}</select></label>
   ${decisionField("delta","Warmer by (°C)",heat.delta)}
   ${decisionField("sensitivity","Cooling per °C (kWh/day)",heat.sensitivity)}</div>
   <output aria-live="polite" class="tp-result tabular"></output>
  </form>`;
 return topicFolds([
  ["Your numbers",form],
  ["Calculation",`<p>Warmer by (°C) × cooling per °C (kWh/day) × days in the month.</p><p class="tp-note">The cooling figure is an assumption. This stays separate from the savings.</p>`]
 ]);
}
function decisionReuseForm() {
 const {reuse}=decisionData();
 const form=`<form class="tp-action" data-context="reuse">
   <label class="dc-check"><input type="checkbox" name="enabled" ${reuse.enabled?"checked":""}> Include in the report with lighting</label>
   <div class="dc-fields">${Object.entries(reuseLabels).map(([key,label])=>decisionField(key,label,reuse[key],1)).join("")}</div>
   <output aria-live="polite" class="tp-result tabular"></output>
  </form>`;
 return topicFolds([
  ["Your numbers",form],
  ["Counting rule",`<p>The counts must add up to every lamp in the lighting action, so no lamp goes missing.</p>`]
 ]);
}
function decisionExtraSummary(choice,d,s) {
 const heat=decisionHeat(d,s);
 const reuse=choice==="lighting"?decisionReuse():null;
 const heatRows=heat?.valid?[
 ["Hotter month",`${heat.title} · +${heat.deltaTempC} °C · assumed sensitivity ${heat.coolingSensKwhPerDayC ?? "unset"} kWh/day/°C`],
 ["Additional cooling",decisionEnergy(heat.addedKwh)],
 ["Stressed month consumption",decisionEnergy(heat.stressedBaselineKwh)],
 ["Additional modeled emissions",heat.addedCarbonTonnes===null?"Factor required":fmt(heat.addedCarbonTonnes,3)+" t "+heat.gasBasis]
 ]:[];
 const reuseRows=reuse?.valid?[
 ["Fixture destinations",`${reuse.retainedInService} kept · ${reuse.reusedElsewhere} reused elsewhere · ${reuse.sentForRecycling} sent for recycling · ${reuse.disposed} disposed · ${reuse.unknown} unknown`],
 ["Fixture inventory",`${reuse.accountedCount}/${reuse.originalCount} accounted for · user assumptions`]
 ]:[];
 // The action above stands alone, so solar from the advanced planner gets its own line.
 const plan=balance(d,s);
 const solarRows=plan.panels?[["Rooftop solar",`${fmt(plan.kw,1)} kWp could cover ${fmt(plan.used,0)} kWh more on site. Grid use with both: ${fmt(plan.grid,0)} kWh`]]:[];
 return [...heatRows,...reuseRows,...solarRows];
}
function bindDecisionExtras(d,s,syncActions) {
 const forms=[...document.querySelectorAll("[data-context]")];
 function renderResults() {
  syncActions();
  const data=decisionData();
  for(const form of forms) {
   const key=form.dataset.context;
   const output=form.querySelector("output");
   const active=data[key].enabled;
   // A new lamp count plans new destinations; show them until the visitor takes over.
   if(key==="reuse"&&!active) for(const name of Object.keys(reuseLabels)) form.elements[name].value=data.reuse[name]??"";
   const result=key==="heat"?decisionHeat(d,s):decisionReuse();
   output.textContent=!active?"Enable to include this scenario.":!result.valid?result.error:key==="heat"
    ? `${decisionEnergy(result.addedKwh)} additional cooling · ${decisionEnergy(result.stressedBaselineKwh)} total for ${result.title}`
    : `${result.accountedCount}/${result.originalCount} fixtures accounted for · ${result.reusedElsewhere} available for reuse elsewhere.`;
  }
 }
 for(const form of forms) {
  const key=form.dataset.context;
  form.addEventListener("submit",event=>event.preventDefault());
  form.addEventListener("input",()=>{
   const stored={...decisionData()[key]};
   for(const field of form.elements) {
    if(!field.name) continue;
    stored[field.name]=field.type==="checkbox"?field.checked:field.value===""?null:Number(field.value);
   }
   decisionData()[key]=stored;
   persist();
   renderResults();
  });
 }
 renderResults();
 return renderResults;
}
