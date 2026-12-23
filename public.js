const publicPages = {
 tools: "Explore tools",
 case: "VKU case study",
 choose: "Choose a campus",
};
const campusCards = [
 ["vku","Vietnam","VKU","Da Nang","Reported","Jan–Dec 2024","University-wide electricity totals."],
 ["jnu","South Korea","JNU","Jeju","Reported · partial","Jan–Aug 2026","Ara Lot 1 meter records."],
 ["kmutnb","Thailand","KMUTNB","Bangkok","Simulated","Jan–Dec 2024","A three-building energy scenario."],
];
function campusMedia(id, extraClass = "") {
 const image = campusVisuals[id];
 return `<span class="suite-campus-picture ${extraClass}">
   <img src="${image.asset}" alt="${image.alt}" loading="lazy" width="1080" height="720">
   <span class="suite-photo-label">${image.kind === "photo" ? image.credit : "Sentinel-2"} · <time datetime="${image.date}">${image.date}</time></span>
 </span>`;
}
function campusPicker() {
 return `<section class="suite-section">
 <div class="suite-intro"><p class="sp-label">Campus workspace</p>
 <h1>Choose a campus.</h1><p class="sp-intro">Check how each dataset was collected, then open your workspace.</p></div>
 <form id="sp-campus"><fieldset class="sp-grid suite-campus-grid"><legend class="sp-sr">Campus</legend>
 ${campusCards.map(([id,country,name,city,status,period,scope]) => `
 <label class="suite-campus-option"><input type="radio" name="campus" value="${id}" ${active===id?"checked":""} required>
 ${campusMedia(id)}
 <span class="suite-campus-copy">
 <span class="sp-label">${country} · ${city}</span><strong>${name}</strong><span class="suite-pill">${status}</span><span>${period}</span><span>${scope}</span>
 </span></label>`).join("")}
 </fieldset><div class="suite-form-end"><button class="sp-primary" type="submit">Open workspace</button><a href="index.html#evidence">Compare data coverage</a></div></form></section>`;
}
function campusCaseStudy() {
 return `<article class="suite-section">
 <div class="suite-case-intro">
 <div class="suite-intro"><p class="sp-label">VKU · Da Nang, Vietnam</p>
 <h1>Testing a lighting retrofit at VKU.</h1>
 <p class="sp-intro">Compare a modeled retrofit with the campus electricity baseline. Use the result to decide what to verify on a pilot circuit.</p>
 <a class="sp-primary" href="#home?campus=vku">Open VKU workspace</a></div>
 ${campusMedia("vku","suite-case-media")}
 </div>
 <div class="suite-case-evidence">
 <div><p class="sp-label">Reported electricity</p><strong>${fmt(_sum(network.vku.load),0)} kWh</strong><p>University-wide · January–December 2024</p></div>
 <div><p class="sp-label">Modeled retrofit</p><strong>3,200 kWh</strong><p>100 fixtures × (40 − 24) W × 2,000 h ÷ 1,000.</p></div>
 </div>
 <div class="suite-case-verify">
 <div><h2>What to verify on site</h2><p>Confirm the lamp count, wattage and operating hours. Measure the same pilot circuit before and after changing the lamps on comparable occupied days.</p></div>
 <div class="suite-form-end"><a class="sp-primary" href="#plan?campus=vku">Compare actions at VKU</a><a href="index.html#projects">See documented projects</a></div>
 </div></article>`;
}
function renderPublic(view, invalidCampus = false) {
 const content = {tools:catalogMarkup,case:campusCaseStudy,choose:campusPicker}[view]();
 const shell = document.getElementById("public-site");
 shell.innerHTML = `<header class="suite-top"><div class="suite-top-inner">
 <a class="suite-brand" href="./index.html" aria-label="Synergy home"><img src="logo.svg" alt="" width="28" height="28"><strong>Synergy</strong></a>
 <nav class="suite-top-nav" aria-label="Public site">
  <a href="index.html#lab">Field Lab</a><a href="#tools" ${view==="tools"?'aria-current="page"':""}>Explore</a>
  <a href="index.html#projects">Projects</a><a href="#choose" class="suite-open" ${view==="choose"?'aria-current="page"':""}>Workspace</a>
 </nav><details class="suite-public-menu"><summary>Menu</summary><nav aria-label="Mobile site menu">
  <a href="index.html#lab">Field Lab</a><a href="#tools">Explore tools</a><a href="index.html#projects">Campus projects</a><a href="#choose">Open workspace</a>
 </nav></details></div></header>
 <div class="suite-content" role="main" tabindex="-1">${invalidCampus ? '<p role="status" class="callout warn-box">This link has an invalid campus. Select a campus to open its workspace.</p>' : ''}${content}</div>
 <footer class="suite-footer"><div><strong>Synergy · Team 06</strong><a href="#sources">Data sources</a><a href="field/credits.html">Image credits</a><span>Global Net-Zero AI Co-Lab &amp; Hackathon 2026</span></div></footer>`;
 if (view === "tools") bindCatalog(shell);
 document.title = publicPages[view] + " · Synergy";
 document.getElementById("sp-campus")?.addEventListener("submit", (event) => {
  event.preventDefault();
  location.hash = "home?campus=" + new FormData(event.currentTarget).get("campus");
 });
 shell.querySelector(".suite-content").focus({ preventScroll: true });
}
