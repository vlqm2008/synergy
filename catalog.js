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
function catalogMarkup() {
 return `<section class="catalog">
  <div class="catalog-intro"><p class="sp-label">Tool library</p><h1>Find the right energy tool.</h1><p class="sp-intro">Open a campus analysis, compare an intervention or explore the evidence behind it.</p></div>
  <div class="catalog-bar"><div role="group" aria-label="Tool category">${catalogGroups.map((group,i)=>`<button type="button" data-category="${group}" aria-pressed="${i===0}">${group}</button>`).join("")}</div><label>Search tools <input id="catalog-search" type="search" placeholder="e.g. Solar" /></label></div>
  <div role="status" id="catalog-count" class="catalog-count"></div>
  <div class="sp-grid catalog-grid">${campusTools.map(([group,label,description,route,icon])=>`
   <article data-group="${group}"><div class="catalog-icon" aria-hidden="true">${I(icon) || I("database")}</div><p class="sp-label">${group}</p><h2>${label}</h2><p>${description}</p><a href="#${route}">Open ${label.toLowerCase()} <span aria-hidden="true">↗</span></a></article>
  `).join("")}</div>
 </section>`;
}
function bindCatalog(shell) {
 let group = catalogGroups[0];
 const search = shell.querySelector("#catalog-search");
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
 buttons.forEach(button=>button.addEventListener("click",()=>{
  group = button.dataset.category;
  buttons.forEach(item=>item.setAttribute("aria-pressed",String(item===button)));
  filter();
 }));
 search.addEventListener("input", filter);
 filter();
}
