const catalogGroups = ["All tools","Analyze","Plan","Explore"];
const campusTools = [
 ["Analyze","Energy audit","Review electricity use, peak months and the forecast baseline.","audit","chart-no-axes-combined"],
 ["Plan","Compare actions","Estimate savings from lighting or a change in equipment schedules.","plan","sliders-horizontal"],
 ["Plan","Decision report","Export the selected action, assumptions and verification plan.","report","clipboard-check"],
 ["Explore","Solar & roof validation","Inspect 114 reference outlines and estimate usable PV area.","solar","sun"],
 ["Explore","Energy advisor","Ask about your scenario or run a guided calculation.","agent","zap"],
 ["Plan","Budget & solar scenarios","Estimate capacity and explore cost and savings assumptions.","plan?view=detail","calculator"],
 ["Analyze","Hourly benchmark lab","Explore reference meter histories separate from campus totals.","overview","history"],
 ["Analyze","Data sources","Check reporting periods, provenance and limits.","sources","database"],
];
function catalogHref(route,campus) {
 return "#"+route+(route.includes("?")?"&":"?")+"campus="+campus;
}
function catalogMarkup() {
 return `<section class="suite-section">
 <div class="suite-catalog-hero">
  <div class="suite-intro"><p class="sp-label">Tool library</p><h1>Find the right energy tool.</h1><p class="sp-intro">Analyze the data, compare an intervention, or inspect the evidence behind a result.</p></div>
  <div class="suite-library-context">
   <label for="catalog-campus">Choose a campus for tools</label>
   <select id="catalog-campus">${campusCards.map(([id,country,name])=>`<option value="${id}" ${active===id?"selected":""}>${name} · ${country}</option>`).join("")}</select>
   <p id="catalog-campus-status"></p>
  </div>
 </div>
 <div class="suite-catalog-controls">
  <div class="suite-search-line"><label for="catalog-search">Search tools</label>
   <div><input id="catalog-search" type="search" placeholder="Try solar, audit, or forecast"><button type="button" id="catalog-reset">Reset filters</button></div>
  </div>
  <div role="group" aria-label="Tool category" class="suite-filters">${catalogGroups.map((group,i)=>`<button type="button" data-category="${group}" aria-pressed="${i===0}">${group}</button>`).join("")}</div>
 </div>
 <p role="status" id="catalog-count" class="catalog-count"></p>
 <div class="sp-grid catalog-grid suite-tool-grid">${campusTools.map(([group,label,description,route,icon])=>`
   <article data-group="${group}"><span class="catalog-icon" aria-hidden="true">${I(icon) || I("database")}</span><p class="sp-label">${group}</p><h2>${label}</h2><p>${description}</p><a data-tool-route="${route}" href="${catalogHref(route,active)}">Open ${label.toLowerCase()}</a></article>
  `).join("")}</div>
 <section class="suite-reference-links" aria-labelledby="reference-links-title"><h2 id="reference-links-title">Reference lab shortcuts</h2><div><a href="#forecasts">Hourly forecasts</a><a href="#actions">Action center</a><a href="#simulator">Lighting lab</a><a href="#import">Import meter CSV</a></div></section>
 </section>`;
}
function bindCatalog(shell) {
 let group = catalogGroups[0];
 const search = shell.querySelector("#catalog-search");
 const chooser = shell.querySelector("#catalog-campus");
 const buttons = [...shell.querySelectorAll("[data-category]")];
 const cards = [...shell.querySelectorAll(".catalog-grid article")];
 function filter() {
  const query = search.value.trim().toLowerCase();
  let visible = 0;
  for (const card of cards) {
   card.hidden = !(group === catalogGroups[0] || card.dataset.group === group) || !card.textContent.toLowerCase().includes(query);
   if (!card.hidden) visible++;
  }
  shell.querySelector("#catalog-count").textContent = visible ? `${visible} ${visible===1?"tool":"tools"}` : "No tools match. Try another search or category.";
 }
 function category(next) {
  group = next;
  buttons.forEach(button=>button.setAttribute("aria-pressed",String(button.dataset.category === group)));
  filter();
 }
 function updateCampus() {
  const entry = campusCards.find(([id])=>id===chooser.value);
  shell.querySelector("#catalog-campus-status").textContent = `${entry[4]} · ${entry[5]}`;
  shell.querySelectorAll("[data-tool-route]").forEach(link=>link.href=catalogHref(link.dataset.toolRoute,chooser.value));
 }
 buttons.forEach(button=>button.addEventListener("click",()=>category(button.dataset.category)));
 chooser.addEventListener("change",updateCampus);
 search.addEventListener("input", filter);
 shell.querySelector("#catalog-reset").addEventListener("click",()=>{
  search.value="";
  category(catalogGroups[0]);
  search.focus();
 });
 updateCampus();
 filter();
}
