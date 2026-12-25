const catalogGroups = ["All tools", "Analyze", "Plan", "Explore"];
const campusTools = [
  ["Analyze", "Overview", "Check campus reporting window, observed kWh, daily intensity, and forecast snapshot.", "home", "layout-dashboard"],
  ["Analyze", "Energy audit", "Inspect monthly electricity chart, chronological WAPE backtest, and CSV readings.", "audit", "chart-no-axes-combined"],
  ["Plan", "Compare actions", "Model reproducible lighting retrofits or schedule trims with live formula feedback.", "plan", "sliders-horizontal"],
  ["Plan", "Decision report", "Print a one-page A4 executive summary with M&V protocol or export audited CSV.", "report", "clipboard-check"],
  ["Explore", "Solar & roof validation", "Search 107 verified OSM roof outlines, refine corners directly on the satellite map, and calculate solar potential.", "solar", "sun"],
  ["Explore", "Energy advisor (Local + Gemini)", "Run offline deterministic energy tools or opt in to Gemini with payload disclosure.", "agent", "zap"],
  ["Plan", "Advanced solar & budget solver", "Combine operational savings with whole-module PV sizing and circular hardware balance.", "plan?view=detail", "calculator"],
  ["Analyze", "Data sources & provenance", "Verify meter boundaries, grid emission factors, NASA POWER GHI, and ODbL credits.", "sources", "database"],
];

function catalogHref(route, campus) {
  return "#" + route + (route.includes("?") ? "&" : "?") + "campus=" + campus;
}

function catalogMarkup() {
  return `<section class="suite-section">
  <div class="suite-intro suite-tool-intro">
    <p class="sp-label">Unified Tool Library</p>
    <h1>Find the right campus energy tool.</h1>
    <p class="sp-intro">Filter by keyword or workflow stage, and lock in your target campus dataset before launching a module.</p>
  </div>
  <form role="search" id="catalog-filters" class="suite-discovery" aria-label="Filter Synergy tools">
    <div class="suite-discovery-fields">
      <div>
        <label for="catalog-search">Search tools by name or capability</label>
        <div class="suite-query">
          <input id="catalog-search" type="search" placeholder="e.g. audit, WAPE, lighting, roof, A4 PDF, Gemini…" aria-controls="catalog-results" />
          <button type="submit">Filter</button>
        </div>
      </div>
      <div>
        <label for="catalog-campus">Target campus dataset</label>
        <select id="catalog-campus" aria-describedby="catalog-campus-status">
          ${campusCards
            .map(([id, country, name]) => `<option value="${id}" ${active === id ? "selected" : ""}>${name} · ${country}</option>`)
            .join("")}
        </select>
        <p id="catalog-campus-status" class="tabular"></p>
      </div>
    </div>
    <div class="suite-discovery-row">
      <fieldset>
        <legend>Workflow stage</legend>
        <div class="suite-filters">
          ${catalogGroups
            .map((group, i) => `<button type="button" data-category="${group}" aria-controls="catalog-results" aria-pressed="${i === 0}">${group}</button>`)
            .join("")}
        </div>
      </fieldset>
      <div style="display:flex;align-items:center;gap:12px">
        <span role="status" id="catalog-count" class="catalog-count tabular" style="margin:0;font-weight:800"></span>
        <button type="button" id="catalog-reset">Reset filters</button>
      </div>
    </div>
  </form>

  <div class="sp-grid catalog-grid suite-tool-grid" id="catalog-results" style="margin-top:18px">
    ${campusTools
      .map(
        ([group, label, description, route, icon]) => `
      <article data-group="${group}">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="catalog-icon" aria-hidden="true">${I(icon) || I("database")}</span>
          <span class="sp-label">${group}</span>
        </div>
        <h2>${label}</h2>
        <p>${description}</p>
        <a data-tool-route="${route}" href="${catalogHref(route, active)}">Open ${label} →</a>
      </article>`
      )
      .join("")}
  </div>

  <section class="suite-reference-links" aria-labelledby="reference-links-title">
    <h2 id="reference-links-title" style="font-size:1.05rem;margin-bottom:10px">Reference Benchmark Lab &amp; Utilities (Isolated from campus totals)</h2>
    <div>
      <a href="#overview">Hourly benchmark lab</a>
      <a href="#forecasts">Hourly forecasts</a>
      <a href="#actions">Action center</a>
      <a href="#simulator">EIU lighting lab</a>
      <a href="#import">Import meter CSV</a>
      <a href="#case">VKU 3,200 kWh case study</a>
    </div>
  </section>
</section>`;
}

function bindCatalog(shell) {
  let group = catalogGroups[0];
  const form = shell.querySelector("#catalog-filters");
  const search = shell.querySelector("#catalog-search");
  const chooser = shell.querySelector("#catalog-campus");
  const buttons = [...shell.querySelectorAll("[data-category]")];
  const cards = [...shell.querySelectorAll(".catalog-grid article")];

  function filter() {
    const query = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const card of cards) {
      const matchesCategory = group === catalogGroups[0] || card.dataset.group === group;
      const text = card.textContent.toLowerCase();
      card.hidden = !matchesCategory || !query.every((term) => text.includes(term));
      if (!card.hidden) visible++;
    }
    shell.querySelector("#catalog-count").textContent = visible
      ? `Showing ${visible} of ${cards.length} tools`
      : "0 matching tools — reset filters to view all 8 modules";
  }

  function category(next) {
    group = next;
    buttons.forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.category === group)));
    filter();
  }

  function updateCampus() {
    const entry = campusCards.find(([id]) => id === chooser.value) || campusCards[0];
    active = entry[0];
    persist();
    shell.querySelector("#catalog-campus-status").textContent = `${entry[4]} · ${entry[5]} · ${entry[6]}`;
    shell.querySelectorAll("[data-tool-route]").forEach((link) => {
      link.href = catalogHref(link.dataset.toolRoute, chooser.value);
    });
  }

  buttons.forEach((button) => button.addEventListener("click", () => category(button.dataset.category)));
  chooser.addEventListener("change", updateCampus);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    filter();
  });
  search.addEventListener("input", filter);
  shell.querySelector("#catalog-reset").addEventListener("click", () => {
    search.value = "";
    chooser.value = "vku";
    updateCampus();
    category(catalogGroups[0]);
    search.focus();
  });

  updateCampus();
  filter();
}
