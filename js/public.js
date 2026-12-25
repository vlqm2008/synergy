const publicPages = {
  tools: "Explore tools",
  case: "VKU case study",
  choose: "Choose a campus",
};

const campusCards = [
  ["vku", "Vietnam", "VKU", "Da Nang", "Reported", "Jan–Dec 2024", "1,391,056 kWh · ~15.2% WAPE (10 test mo)", "University-wide monthly electricity totals (12 mo)."],
  ["jnu", "South Korea", "JNU Ara", "Jeju", "Reported · Partial (8 mo)", "Jan–Aug 2026", "1,897,838 kWh · ~8.7% WAPE (6 test mo)", "Ara Lot 1 meter records; Sep–Dec 2026 unrecorded gaps."],
  ["kmutnb", "Thailand", "KMUTNB", "Bangkok", "Simulated", "Jan–Dec 2024", "900,331 kWh · ~19.3% WAPE (10 test mo)", "Synthetic three-building scenario (B001–B003 · 27,000 m²)."],
];

function openAuthModal() {
  const dlg = document.getElementById("auth-dialog");
  if (!dlg || typeof dlg.showModal !== "function") return;
  const syncBtns = (expanded) =>
    document.querySelectorAll(".lc-auth-btn").forEach((b) => b.setAttribute("aria-expanded", String(expanded)));
  if (!dlg.dataset.bound) {
    dlg.dataset.bound = "true";
    dlg.addEventListener("close", () => syncBtns(false));
    dlg.addEventListener("click", (e) => {
      if (e.target === dlg) dlg.close();
    });
  }
  dlg.showModal();
  syncBtns(true);
}

function campusMedia(id, extraClass = "") {
  const image = campusVisuals[id];
  return `<span class="suite-campus-picture ${extraClass}">
    <img src="${image.asset}" alt="${image.alt}" loading="lazy" width="1080" height="720">
  </span>`;
}

function campusPicker() {
  return `<section class="suite-section">
  <div class="suite-intro">
    <p class="sp-label">Campus Decision Workspace</p>
    <h1>Choose a campus dataset.</h1>
    <p class="sp-intro">Inspect data provenance, reporting window, and chronological forecast WAPE before opening the workspace.</p>
  </div>
  <form id="sp-campus">
    <fieldset class="sp-grid suite-campus-grid">
      <legend class="sp-sr">Campus</legend>
      ${campusCards
        .map(
          ([id, country, name, city, status, periodTxt, wapeTxt, scope]) => `
        <label class="suite-campus-option">
          <input type="radio" name="campus" value="${id}" ${active === id ? "checked" : ""} required>
          ${campusMedia(id)}
          <span class="suite-campus-copy">
            <span class="sp-label">${country} · ${city}</span>
            <strong>${name}</strong>
            <span class="suite-pill ${id === "vku" ? "suite-pill-ok" : "suite-pill-warn"}">${status}</span>
            <span class="tabular" style="font-weight:750;color:var(--ink)">${periodTxt} · ${wapeTxt}</span>
            <span>${scope}</span>
          </span>
        </label>`
        )
        .join("")}
    </fieldset>
    <div class="suite-form-end">
      <button class="sp-primary" type="submit">Open campus workspace →</button>
      <a href="#case">Read VKU 3,200 kWh case study</a>
      <a href="index.html#evidence">Compare evidence on Landing</a>
    </div>
  </form>
</section>`;
}

function campusCaseStudy() {
  return `<article class="suite-section">
  <div class="suite-case-intro">
    <div class="suite-intro">
      <p class="sp-label">VKU · Da Nang, Vietnam · Reported 2024</p>
      <h1>Testing a 3,200 kWh lighting retrofit at VKU.</h1>
      <p class="sp-intro">Compare a reproducible 100-fixture LED retrofit against VKU’s reported 2024 institutional baseline, then define the exact pilot-circuit verification protocol.</p>
      <div class="suite-form-end">
        <a class="sp-primary" href="#plan?campus=vku&from=case&mode=lighting&count=100&before=40&after=24&hours=2000">Test this retrofit in #plan →</a>
        <a href="#audit?campus=vku">Inspect VKU monthly audit</a>
      </div>
    </div>
    ${campusMedia("vku", "suite-case-media")}
  </div>
  <div class="suite-case-evidence tabular">
    <div>
      <p class="sp-label">Reported 2024 baseline</p>
      <strong>${fmt(_sum(network.vku.load), 0)} kWh</strong>
      <p>University-wide · Jan–Dec 2024 · 15.2% forecast WAPE (10 test mo)</p>
    </div>
    <div>
      <p class="sp-label">Modeled pilot retrofit</p>
      <strong>3,200 kWh avoided</strong>
      <p><code>100 fixtures × (40 − 24) W × 2,000 h ÷ 1,000</code> · 2.109 t CO₂ avoided</p>
    </div>
  </div>
  <div class="suite-case-verify">
    <div>
      <h2>On-site Measurement &amp; Verification (M&amp;V)</h2>
      <p>Because VKU’s 2024 dataset is metered at the whole-institution boundary, confirm physical fixture count, nameplate wattage, and operating schedule first — then sub-meter the pilot lighting circuit across 14 matched occupied teaching days before and after lamp replacement.</p>
    </div>
    <div class="suite-form-end">
      <a class="sp-primary" href="#report?campus=vku">Preview A4 Decision Report</a>
      <a href="index.html#projects">See UD-DUT solar reference</a>
    </div>
  </div>
</article>`;
}

function renderPublic(view, invalidCampus = false) {
  const content = { tools: catalogMarkup, case: campusCaseStudy, choose: campusPicker }[view]();
  const shell = document.getElementById("public-site");
  shell.innerHTML = `<header class="suite-top"><div class="suite-top-inner">
    <a class="suite-brand" href="./index.html" aria-label="Synergy Living Campus home"><img src="assets/logo.svg" alt="" width="28" height="28"><strong>Synergy</strong><span class="suite-brand-sub">Workspace</span></a>
    <nav class="suite-top-nav" aria-label="Public workspace navigation">
      <a href="index.html#story">Living 3D</a>
      <a href="#tools" ${view === "tools" ? 'aria-current="page"' : ""}>Explore tools</a>
      <a href="#case" ${view === "case" ? 'aria-current="page"' : ""}>VKU case</a>
      <a href="#choose" class="suite-open" ${view === "choose" ? 'aria-current="page"' : ""}>Choose campus</a>
      <button type="button" class="lc-auth-btn" onclick="openAuthModal()" aria-haspopup="dialog" aria-controls="auth-dialog">
        <span class="lc-auth-dot" aria-hidden="true"></span><span>Guest · Local</span>
      </button>
    </nav>
    <details class="suite-public-menu">
      <summary>Menu</summary>
      <nav aria-label="Mobile site menu">
        <a href="index.html#story">Living 3D Story</a>
        <a href="#tools">Explore tools</a>
        <a href="#case">VKU case study</a>
        <a href="#choose">Choose campus</a>
        <a href="#home?campus=${active}">Open ${active.toUpperCase()} overview</a>
        <button type="button" class="mobile-auth-link" onclick="this.closest('details').open=false;openAuthModal()">Account: Guest · Local</button>
      </nav>
    </details>
  </div></header>
  <div class="suite-content" role="main" tabindex="-1">${
    invalidCampus
      ? '<p role="status" class="callout warn-box" style="margin-top:20px">This link specifies an invalid campus. Choose VKU, JNU Ara, or KMUTNB below to open its verified workspace.</p>'
      : ""
  }${content}</div>
  <footer class="suite-footer"><div><strong>Synergy · Team 06</strong><a href="#sources">Data sources</a><a href="field/credits.html">Image credits</a><span>Global Net-Zero AI Co-Lab &amp; Hackathon 2026</span></div></footer>`;

  if (view === "tools") bindCatalog(shell);
  document.title = publicPages[view] + " · Synergy";
  document.getElementById("sp-campus")?.addEventListener("submit", (event) => {
    event.preventDefault();
    location.hash = "home?campus=" + new FormData(event.currentTarget).get("campus");
  });
  shell.querySelector(".suite-content").focus({ preventScroll: true });
}
