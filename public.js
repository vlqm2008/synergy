const publicPages = {
 landing: "Campus energy decisions",
 tools: "Explore tools",
 case: "VKU case study",
 choose: "Choose a campus",
};
const campusCards = [
 ["vku","Vietnam","VKU","Da Nang","Reported","Jan–Dec 2024","University-wide electricity totals."],
 ["jnu","South Korea","JNU","Jeju","Reported · partial","Jan–Aug 2026","Ara Lot 1 meter records."],
 ["kmutnb","Thailand","KMUTNB","Bangkok","Simulated","Jan–Dec 2024","A three-building scenario."],
];
function renderPublic(view) {
 const titles = publicPages[view];
 const action = '<a class="sp-primary" href="#choose">Launch workspace <span aria-hidden="true">↗</span></a>';
 const caseLink = '<a class="sp-secondary" href="#case">Read the VKU case study <span aria-hidden="true">→</span></a>';
 let content;
 if (view === "landing") content = `
 <section class="sp-hero sp-portal-hero">
  <div><p class="sp-label">Campus energy · Team 06</p><h1>Choose your next energy-saving action.</h1>
   <p class="sp-intro">Understand campus electricity use, compare practical interventions, and show what each decision could save.</p>
   <div class="sp-actions">${action}<a class="sp-secondary" href="#tools">Explore tools <span aria-hidden="true">→</span></a></div>
  </div>
  <figure><img src="campus-illustration.webp" width="1536" height="1024" alt="Illustration of a university building at dusk"><figcaption>Illustrative campus scene</figcaption></figure>
 </section>
 <section class="sp-quick" aria-label="Featured tools">
 ${campusTools.slice(0,3).map(([group,label,description,route,icon])=>`<a href="#${route}"><span class="catalog-icon" aria-hidden="true">${I(icon) || I("database")}</span><strong>${label}</strong><span>${description}</span></a>`).join("")}
 </section>
 <section class="sp-steps" aria-labelledby="sp-campuses"><h2 id="sp-campuses">Explore the three campuses</h2><div class="sp-grid sp-campus-links">
  ${campusCards.map(([id,country,name,city,status,period,scope])=>`<a href="#home?campus=${id}"><p class="sp-label">${country} · ${city}</p><h3>${name} <span aria-hidden="true">↗</span></h3><p>${status} · ${period}</p><p>${scope}</p></a>`).join("")}
 </div></section>
 <section class="sp-callout"><div><p class="sp-label">Case study · Vietnam</p><h2>Could a lighting retrofit help VKU?</h2></div>${caseLink}</section>`;
 if (view === "tools") content = catalogMarkup();
 if (view === "case") content = `
 <div class="sp-case">
 <div><a class="sp-back" href="#landing">← Home</a><p class="sp-label">VKU · Da Nang, Vietnam</p>
 <h1>Testing a lighting retrofit at VKU.</h1>
 <p class="sp-intro">Compare an assumed retrofit with the campus electricity baseline before deciding which circuit to verify.</p>
 <a class="sp-primary" href="#home?campus=vku">Open VKU workspace <span aria-hidden="true">↗</span></a></div>
 <div class="sp-case-facts"><p class="sp-label">Evidence and scope</p><h2>1,391,056 <small>kWh</small></h2><p>Reported institutional electricity · January–December 2024</p><hr><p>Individual classroom use requires separate measurements.</p></div>
 <section class="sp-steps"><h2>What the scenario tests</h2><div class="sp-grid">
 <article><h3>Inputs</h3><p>Illustrative retrofit of 100 fixtures from 40 W to 24 W over 2,000 operating hours.</p></article>
 <article><h3>Estimated effect</h3><p>3,200 kWh per year before any adjustment for actual operating hours. Example only.</p></article>
 <article><h3>Verification</h3><p>Confirm count, wattage and operating hours, then meter a pilot circuit before and after.</p></article>
 </div></section></div>`;
 if (view === "choose") content = `
 <section class="sp-picker"><a class="sp-back" href="#landing">← Home</a><p class="sp-label">Campus workspace</p>
 <h1>Choose a campus.</h1><p class="sp-intro">Each dataset has a different reporting period and scope.</p>
 <form id="sp-campus"><fieldset class="sp-grid"><legend class="sp-sr">Campus</legend>
 ${campusCards.map(([id,country,name,city,status,period,scope]) => `
 <label class="sp-option"><input type="radio" name="campus" value="${id}" ${active===id?"checked":""} required>
 <span class="sp-label">${country}</span><strong>${name}</strong><span>${city} · ${period}</span><span class="sp-status">${status}</span><span>${scope}</span></label>`).join("")}
 </fieldset><button class="sp-primary" type="submit">Open workspace <span aria-hidden="true">↗</span></button></form></section>`;
 const shell = document.getElementById("public-site");
 shell.innerHTML = `<header class="sp-top"><a class="sp-brand" href="#landing"><img src="logo.svg" alt="">Synergy</a>
 <nav aria-label="Public site"><a href="#tools" ${view==="tools"?'aria-current="page"':""}>Explore</a><a href="#case" ${view==="case"?'aria-current="page"':""}>Case study</a><a href="#choose" ${view==="choose"?'aria-current="page"':""}>Workspace</a></nav></header>
 <div class="sp-content" role="main" tabindex="-1">${content}</div>
 <footer class="sp-footer"><span>Synergy · Team 06</span><a href="#sources">Data sources</a><span>Global Net-Zero AI Co-Lab &amp; Hackathon 2026</span></footer>`;
 if (view === "tools") bindCatalog(shell);
 document.title = titles + " · Synergy";
 document.getElementById("sp-campus")?.addEventListener("submit", (event) => {
   event.preventDefault();
   location.hash = "home?campus=" + new FormData(event.currentTarget).get("campus");
 });
 shell.querySelector(".sp-content").focus({ preventScroll: true });
}
