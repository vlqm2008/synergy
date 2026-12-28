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
 return {...result, title:months[month]+" "+d.year, baseline:d.load[month]};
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
 return `<details class="dc-detail"><summary>Compare data coverage across campuses (VKU · JNU · KMUTNB)</summary>
 <div class="dc-table-wrap"><table class="dc-table tabular"><thead><tr><th>Campus</th><th>Coverage and source</th><th class="num">Total kWh</th><th class="num">kWh/day</th></tr></thead><tbody>
 ${Object.keys(network).map(key=>{
 const d=campusData(key), days=_sum(d.days.slice(0,d.load.length)), tot=_sum(d.load);
 return `<tr><th scope="row">${d.title}</th><td>${period(d)} · ${statusBadgeHtml(d)}</td><td class="num">${fmt(tot,0)} kWh</td><td class="num">${days?fmt(tot/days,0):"—"}</td></tr>`;
 }).join("")}
 </tbody></table></div><p>Daily averages describe different sites and reporting periods. Use them to check coverage and scale.</p></details>`;
}
function decisionExtraForms(d) {
 const {heat,reuse}=decisionData();
 return `<div class="dc-extras">
 <details class="dc-detail" ${heat.enabled?"open":""}><summary>Hotter month scenario (+°C)</summary>
  <form data-context="heat">
   <label class="dc-check"><input type="checkbox" name="enabled" ${heat.enabled?"checked":""}> Include in report</label>
   <p>Apply an assumed cooling sensitivity to one recorded month. This scenario is displayed separately from reporting-period savings.</p>
   <div class="dc-fields"><label>Recorded month <select name="month">${d.load.map((_,i)=>`<option value="${i}" ${heat.month===i?"selected":""}>${months[i]} ${d.year}</option>`).join("")}</select></label>
   ${decisionField("delta","Temperature increase (°C)",heat.delta)}
   ${decisionField("sensitivity","Cooling sensitivity (kWh/day/°C)",heat.sensitivity)}</div>
   <output aria-live="polite" class="dc-result tabular"></output>
  </form>
 </details>
 <details class="dc-detail" ${reuse.enabled?"open":""}><summary>Equipment reuse and destinations</summary>
  <form data-context="reuse">
   <label class="dc-check"><input type="checkbox" name="enabled" ${reuse.enabled?"checked":""}> Include in report with lighting</label>
   <p>Account for all original fixtures in the lighting option. Counts are planning assumptions. Reuse is tracked separately from electricity and carbon.</p>
   <div class="dc-fields">${Object.entries(reuseLabels).map(([key,label])=>decisionField(key,label,reuse[key],1)).join("")}</div>
   <output aria-live="polite" class="dc-result tabular"></output>
  </form>
 </details></div>`;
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
