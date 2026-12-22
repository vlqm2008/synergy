const isPlanner = () =>
  ["home", "audit", "solar", "plan", "report","agent"].includes(page);
const currency = () => ({ vku: "VND", jnu: "KRW", kmutnb: "THB" })[active];
const period = (d) =>
  months[0] +
  (d.load.length > 1 ? " – " + months[d.load.length - 1] : "") +
  " " +
  d.year;
const mwh = (x) => fmt(x / 1000, 2);
const go = (route, text, icon = "arrow-right") =>
  `<a class="btn" href="#${route}">${text} ${I(icon)}</a>`;
function switchCampus(k) {
  active = k;
  persist();
  render();
}
function showPlanner() {
  const d = campusData(),
    s = state(),
    r = balance(d, s),
    fit = auditFit(d);
  $("#page").classList.add("v2");
  $("#bar .right").innerHTML =
    `<button onclick="exportPlan()">${I("download")} Export CSV</button>${page === "report" ? '<button class="solid" onclick="window.print()">Print / PDF</button>' : '<button class="solid" onclick="billDialog()">' + I("upload") + " Add bills</button>"}`;
  let title = nav.find((n) => n[0] === page)[1];
  $("#page").innerHTML =
    `<div class="heading"><div><h1>${title}</h1><p>${d.area}  ·  ${period(d)}  ·  ${d.kind}</p></div><div class="pills">${Object.entries(
      network,
    )
      .map(
        ([k, x]) =>
          `<button aria-pressed="${active === k}" onclick="switchCampus('${k}')">${x.title}</button>`,
      )
      .join("")}</div></div>
${overrides[active] ? '<div class="session line">Session readings · Refreshing clears your inputs.<button onclick="delete overrides[active];render()">Restore source</button></div>' : ""}
${{ home: homeUI, audit: auditUI, solar: solarUI, plan: planUI, report: reportUI,agent: agentUI }[page](d, s, r, fit)}
<div class="line under clear"><small>Planning scenario · Inputs saved on this device</small><button onclick="resetScenario()">Reset ${d.title} assumptions</button></div>
<details class="method" ${page === "report" ? "open" : ""}><summary>${d.title} · Data sources & calculation notes</summary>${notes(d)}</details>`;
  if (page === "solar")
    (roofMode === "map" ? mountMap() : mountScene()).catch(() => {
      if ($("#world"))
        $("#world").textContent =
          "Viewer unavailable. Enter the usable roof area below.";
    });
}
function resetScenario() {
  const m = $("#modal");
  m.innerHTML = `<h2>Restore example settings?</h2><p>This resets the roof outline, costs and scenario assumptions for ${campusData().title}. Session readings will stay.</p><div class="controls"><button onclick="$('#modal').close()">Cancel</button><button class="solid" onclick="delete scenarios[active];persist();$('#modal').close();render()">Restore defaults</button></div>`;
  m.showModal();
}
function notes(d) {
  return `<p>${d.name} · ${d.scope} ${d.title === "VKU" ? '<a href="https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045">University of Danang</a> · Team 06 Da Nang weather.' : d.title === "JNU" ? "Team 06 · JNU monthly electricity and temperature." : "Team 06 · Synthetic energy and weather."}</p><p><a href="${nasa(d)}">NASA POWER · SYN1deg</a> 2001–2025 monthly mean daily horizontal irradiance near ${d.lat}°, ${d.lon}°. Regional climate values, not a roof survey. The map is centered near the campus. Verify the site and choose a roof served by the same meter as the load.</p>
<p>Every 2 m² of usable area allows one 400 W module. Monthly output uses kWp × equivalent sun hours × calendar days × performance ratio × remaining fraction after shade. A horizontal reference plane is assumed. Check orientation, structural capacity, access, shading and inverter limits on site.</p><p>Efficiency reduces the baseline first. On-site solar use is capped by remaining monthly demand. Excess has no export credit. No battery, tax, degradation, maintenance or time-of-use adjustments. Use local tariffs and grid factors. Results are scenarios, not verified savings. Assumptions and traced points persist on this browser. Bills and imported readings stay in memory.</p>`;
}
function bars(d, r) {
  let peak = Math.max(...d.load);
  return `<div class="keys"><span>Grid imports</span><span>Solar used</span><span>Efficiency</span></div><div class="bars">${r.rows.map((x, i) => `<div class="column"><div class="stack" style="height:${(100 * x.base) / peak}%">${["saved", "used", "grid"].map((k) => `<i style="height:${(100 * x[k]) / (x.base || 1)}%"></i>`).join("")}</div><small>${months[i]}</small><div class="hovertext">${months[i]} · kWh<br>Load ${fmt(x.base, 0)}<br>Grid ${fmt(x.grid, 0)}<br>PV used ${fmt(x.used, 0)}<br>Saved ${fmt(x.saved, 0)}</div></div>`).join("")}</div>`;
}
function monthly(d, r) {
  return grid(
    ["Month", "Load", "Saved", "PV output", "PV used", "Surplus", "Grid"],
    r.rows.map((x, i) => [
      months[i],
      ...[x.base, x.saved, x.pv, x.used, x.excess, x.grid].map((v) =>
        fmt(v, 1),
      ),
    ]),
  );
}
function impact(r) {
  return `<div class="row3">${[
    ["Grid reduction", fmt(r.pct, 1) + "%"],
    ["Avoided cost", money(r.value)],
    ["Avoided CO₂", r.co2 === null ? "—" : fmt(r.co2) + " t"],
  ]
    .map(([n, x]) => `<div><small>${n}</small><b>${x}</b></div>`)
    .join("")}</div>`;
}
function advice(d, s, r, f) {
  let { need } = solve(d, s);
  return [
    [
      f.flag != null && f.delta[f.flag] > 0.01
        ? "Review " + months[f.flag] + " usage"
        : "Review " + months[f.peak] + " usage",
      f.flag != null && f.delta[f.flag] > 0.01
        ? `${fmt(f.delta[f.flag], 0)} kWh/day above the selected reference. Check schedules and meter coverage before assigning a cause.`
        : "Check the peak daily average against occupancy and the billing period.",
    ],
    [
      "Test a shorter operating schedule",
      `A ${s.cut}% reduction represents ${mwh(r.saved)} MWh. Pilot one circuit and compare matched occupied days before scaling.`,
    ],
    [
      "Check the roof constraint",
      need === null
        ? "The current direct-use and loss assumptions cannot meet the target within the search limit."
        : !need
          ? "The efficiency assumption meets the target without solar."
          : `${fmt(need * 2, 0)} m² usable area required for a ${s.goal}% grid reduction. ${need > r.panels ? "Find another " + fmt(need * 2 - s.roof, 0) + " m² or improve efficiency." : "Verify daytime demand and shading before procurement."}`,
    ],
  ];
}
function recommendations(d, s, r, f) {
  return advice(d, s, r, f)
    .map(
      ([title, p], i) =>
        `<div class="rec"><span>0${i + 1}</span><div><h3>${title}</h3><p>${p}</p></div></div>`,
    )
    .join("");
}
function homeUI(d, s, r, f) {
  let solar = r.rows.map((v) => v.pv);
  return `<div class="stats">${card("zap", "green", "Electricity use", fmt(r.base / 1000, 1), "MWh", d.load.length + " months", d.load)}
${card("sun", "orange", "Solar potential", fmt(r.pv / 1000, 1), "MWh", fmt(r.kw, 1) + " kWp", solar)}
${card(
  "activity",
  "blue",
  "Grid remaining",
  fmt(r.grid / 1000, 1),
  "MWh",
  "Modeled",
  r.rows.map((v) => v.grid),
)}
${card(
  "leaf",
  "purple",
  "Grid reduction",
  fmt(r.pct, 1),
  "%",
  "Target " + s.goal + "%",
  r.rows.map((v) => (v.base ? (100 * (v.saved + v.used)) / v.base : 0)),
)}</div>
<div class="split"><article class="panel"><div class="line"><h2>Monthly energy balance</h2><small>kWh · Scenario</small></div>${bars(d, r)}
<div class="line under"><small>Peak demand month · ${months[d.load.indexOf(Math.max(...d.load))]} · ${fmt(Math.max(...d.load), 0)} kWh</small><a href="#audit">Audit usage ${I("arrow-right")}</a></div><details><summary>View monthly values</summary>${monthly(d, r)}</details></article>
<article class="roofHero"><div class="line"><h2>${I("sun")} Rooftop solar</h2><span>${s.poly.length ? "Traced" : "Illustration"}</span></div>${campus()}<h3>${fmt(s.roof, 0)} m² usable · ${fmt(r.panels, 0)} panels</h3><p>${fmt(sum(d.ghi) / 12)} kWh/m²/day · Mean of 12 NASA monthly values</p><a href="#solar" class="btn">Explore solar map ${I("arrow-right")}</a></article></div>
<div class="split"><article class="panel"><div class="line"><h2>Suggested next steps</h2><a href="#report">Full report ${I("arrow-right")}</a></div>${recommendations(d, s, r, f)}</article>
<article class="panel"><h2>${I("sliders-horizontal")} Scenario inputs</h2><p>${d.scope}</p>${[
    ["Efficiency", s.cut + "%"],
    ["Solar used on site", s.use + "%"],
    ["System performance", s.pr + "%"],
  ]
    .map(([l, v]) => `<div class="line under">${l}<b>${v}</b></div>`)
    .join("")}${go("plan", "Compare scenarios")}</article></div>
${table(
  "Three-campus portfolio",
  [
    "Campus",
    "Coverage",
    "Source",
    "Load (MWh)",
    "Modeled PV (MWh)",
    "Grid reduction",
  ],
  Object.keys(network).map((k) => {
    let a = campusData(k),
      b = balance(a, scenarios[k] || defaults());
    return [
      `<button class="plain" onclick="switchCampus('${k}');window.scrollTo(0,0)">${a.title} ${I("arrow-up-right")}</button>`,
      period(a),
      a.kind,
      mwh(b.base),
      mwh(b.pv),
      fmt(b.pct, 1) + "%",
    ];
  }),
)}<p>Each campus has its own assumptions and reporting period. These figures are not a performance ranking.</p>`;
}
const limits = {
  roof: ["Usable area · m²", 0, 100000, 1],
  height: ["Building height · m", 1, 200, 1],
  area: ["Floor area · m²", 1, 100000000, 0.01],
  hours: ["Operating hours / week", 0, 168, 1],
  cost: ["Solar cost / kWp", 0.01, 1e12, 0.01],
  rate: ["Electricity tariff / kWh", 0, 1e7, 0.0001],
  ef: ["Grid factor · kg CO₂/kWh", 0, 10, 0.00001],
  project: ["Efficiency package cost", 0, 1e15, 0.01],
  budget: ["Available budget", 0, 1e15, 0.01],
};
function field(k) {
  let [l, min, max, step] = limits[k];
  return `<label>${l}<input id="p-${k}" type="number" step="${step}" min="${min}" max="${max}" value="${state()[k]}" placeholder="Enter value" onchange="numeric(this,'${k}')"></label>`;
}
function numeric(el, k) {
  if (!el.validity.valid || (el.value === "" && defaults()[k] !== "")) {
    el.value = state()[k];
    toast("Check the allowed range and step");
    return;
  }
  const s = state();
  s[k] = el.value === "" ? "" : +el.value;
  if (k === "roof") s.poly = [];
  persist();
  if (page === "plan") updatePlan();
  else if (page === "audit") updateEui();
  else if (k === "roof") {
    if (roofMode === "map") {
      draft = [];
      if (shapeLayer && mapInstance) outline();
      $("#areaNote").textContent = "Manual area · verify on site";
      updatePlan();
    } else render();
  } else render();
}
function updateEui() {
  let s = state(),
    d = campusData();
  $("#eui").textContent = s.area
    ? fmt(sum(d.load) / s.area) + " kWh/m² · " + period(d)
    : "Add floor area for energy use per m².";
}
function auditUI(d, s, r, f) {
  return `<div class="split"><article class="panel"><div class="line"><h2>Daily load diagnostics</h2><span class="pill done">${d.load.length} months</span></div>
<p>${d.scope}</p>
${
  f.pred
    ? `<div class="row3"><div><small>Weather WAPE</small><b>${fmt(f.weather, 1)}%</b></div><div><small>Mean WAPE</small><b>${fmt(f.simple, 1)}%</b></div><div><small>Selected model</small><b>${f.model === f.pred ? "Weather" : "Mean"}</b></div></div>
<div class="mint"><b>Review ${months[f.flag]} · +${fmt(f.delta[f.flag], 0)} kWh/day</b><p>Largest positive deviation from the reference. Verify the calendar, holidays and meter boundary. This does not establish waste.</p></div>
<p>Each month is held out in turn. A nonnegative regression fits daily load to monthly temperature below 18°C and above 24°C. The alternative uses the other months’ mean. The smaller weighted absolute percentage error wins. This is retrospective screening, not a future forecast.</p>`
    : "<p>Model unavailable. At least eight matching months of weather and electricity are needed. See the descriptive comparison below.</p>"
}
<div class="line under"><b>Monthly bills</b><button onclick="billDialog()">${I("upload")} Review inputs</button></div></article>
<article class="panel"><h2>Building profile</h2><p>Use the same boundary for energy and floor area. Profile settings are planning inputs.</p>
<div class="fields">${field("area")}${field("hours")}${[
    [
      "hvac",
      "HVAC",
      [
        "Unknown",
        "Split AC",
        "Central plant",
        "Heat pump",
        "Natural ventilation",
      ],
    ],
    ["lighting", "Lighting", ["Unknown", "LED", "Fluorescent", "Mixed"]],
  ]
    .map(
      ([k, l, a]) =>
        `<label>${l}<select onchange="state().${k}=this.value;persist()">${list(a, s[k])}</select></label>`,
    )
    .join(
      "",
    )}</div><div id="eui" class="mint">${s.area ? fmt(r.base / s.area) + " kWh/m² · " + period(d) : "Add floor area for energy use per m²."}</div>${go("solar", "Assess the roof")}</article></div>
${table(
  "Monthly audit",
  [
    "Month",
    "Energy (kWh)",
    "kWh/day",
    "Mean °C",
    "Reference / day",
    "Gap / day",
  ],
  d.load.map((v, i) => [
    months[i],
    fmt(v, 0),
    fmt(f.daily[i], 1),
    d.temp ? fmt(d.temp[i], 1) : "—",
    f.pred ? fmt(f.model[i], 1) : "—",
    f.pred ? fmt(f.delta[i], 1) : "—",
  ]),
)}
<p>For hourly AI forecasts, validation and alert review, use the reference lab with its separate meter datasets.</p>`;
}

function slide(k, l, max, min = 0) {
  return `<label>${l}<output id="out-${k}">${state()[k]}%</output><input type="range" min="${min}" max="${max}" value="${state()[k]}" oninput="state().${k}=+this.value;$('#out-${k}').textContent=this.value+'%';persist();updatePlan()"></label>`;
}
function solarUI(d, s, r) {
  const map = roofMode === "map";
  return `<div class="split"><article class="panel"><div class="line"><h2>Roof explorer</h2><div class="pills">${["map", "3d"].map((m, i) => `<button aria-pressed="${m === roofMode}" onclick="roofMode='${m}';render()">${i ? "3D preview" : "Satellite"}</button>`).join("")}</div></div>
<p>${map ? "Pan to a building, then detect or click corners in order. Drag points to refine. Example locations are unverified. Measure horizontal area only." : "Drag or use arrow keys to rotate. Illustrative panel layout, not a construction design. " + (s.poly.length ? "Based on the traced outline." : "Example footprint scaled to the input area.")}</p>
${map?visionBar():""}<div id="world" class="${map ? "geo" : "model"}" tabindex="0" aria-label="${map ? "Trace roof on map" : "Rotate 3D roof"}"></div>
${map ? `<div id="trace"></div><div class="allowances"><label>Obstacles (m²)<input id="blocked" type="number" required min="0" step="any" value="${Number(s.blocked)||0}" oninput="outline()"></label><label>Access reserve (%)<input id="reserve" required type="number" min="0" max="99" step="any" value="${Number(s.reserve??30)}" oninput="outline()"></label><label>Known gross m² (optional)<input id="reference" type="number" min="0.01" step="any" placeholder="Check against plans" oninput="outline()"></label></div><small id="quality"></small><div class="controls"><button onclick="draft.pop();outline()">Undo</button><button onclick="draft=[];outline()">Clear draft</button><button onclick="targetRoof(mapInstance)">Center</button><button class="solid" id="applyRoof" disabled onclick="applyRoof()">Apply outline</button></div><small id="mapwarn">Usable area = (gross − obstacles) × remaining share. Reserve is an assumption. Verify dimensions on site. Your draft is discarded on navigation. Use manual area if the roof is unclear.</small>` : field("height")}
</article><article class="panel"><h2>Solar potential</h2><p id="areaNote">${s.poly.length ? "Traced footprint · " + fmt(footprint(s.poly), 0) + " m² gross · " + (Number(s.blocked)||0)+" m² excluded · "+Number(s.reserve??30)+"% reserve" : "Manual area · verify on site"} · Editing area replaces a traced roof.</p>
${field("roof")}${slide("pr", "Performance ratio", 95, 50)}${slide("shade", "Extra shading loss", 100)}
<div id="solarTotals">${solarTotals(r)}</div>${go("plan", "Model grid savings")}</article></div>
${resourceCompare()}${table(
    "Solar resource · NASA POWER",
    [
      "Month",
      "Mean daily GHI (kWh/m²)",
      "PV generation (kWh)",
      "Direct use (kWh)",
      "Uncredited (kWh)",
    ],
    r.rows.map((x, i) => [
      months[i],
      fmt(d.ghi[i], 3),
      fmt(x.pv),
      fmt(x.used),
      fmt(x.excess),
    ]),
  )}`;
}
function resourceCompare() {
  const seq = Object.values(network).map((x) => ({
    name: x.title,
    yield:
      sum(
        x.ghi.map(
          (v, i) => v * [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][i],
        ),
      ) * 0.8,
  }));
  return `<article class="panel compare"><h2>Solar yield under equal conditions</h2><p>One kWp at each campus · 365 days · 80% performance · no extra shading. Independent of the selected roof and reporting period.</p>${seq.map((x) => `<div class="yield"><b>${x.name}</b><div><i style="width:${x.yield / 20}%"></i></div><span>${fmt(x.yield, 0)} kWh</span></div>`).join("")}</article>`;
}
function solarTotals(r) {
  return `<div class="mint"><b>${fmt(r.kw, 1)} kWp · ${fmt(r.panels, 0)} modules</b><p>${mwh(r.pv)} MWh modeled over ${r.rows.length} months. ${mwh(r.used)} MWh used on site at ${state().use}% assumed direct use, capped by demand.</p></div>`;
}
function pathways(d, s) {
  return grid(
    ["Pathway", "Grid MWh", "Reduction", "Cost avoided", "t CO₂"],
    [
      ["Baseline", 0, 0],
      ["Efficiency", 0, s.cut],
      ["Solar only", Math.floor(s.roof / 2), 0],
      ["Combined", Math.floor(s.roof / 2), s.cut],
    ].map(([l, p, c]) => {
      let x = balance(d, s, p, c);
      return [
        l,
        mwh(x.grid),
        fmt(x.pct, 1) + "%",
        money(x.value),
        x.co2 === null ? "—" : fmt(x.co2),
      ];
    }),
  );
}
function planResults(d, s, r) {
  let { need, best } = solve(d, s);
  return `<article class="panel"><h2>Combined impact · ${period(d)}</h2>${impact(r)}${pathways(d, s)}
<div class="mint"><b>${s.goal}% target · ${r.pct + 1e-8 >= s.goal ? "Within reach" : "Below target"}</b><p>${need === null ? "No solution within the search limit (500,000 panels). Check direct use and shade." : need === 0 ? "The selected efficiency assumption alone meets the target." : `${fmt(need, 0)} modules · ${fmt(need * 0.4, 1)} kWp · ${fmt(need * 2, 0)} m² usable area required. ${need > r.panels ? fmt(need * 2 - s.roof, 0) + " m² more than available." : "Fits the available area."}`}</p></div>
<p>${mwh(r.saved)} MWh avoided through efficiency + ${mwh(r.used)} MWh solar used on site. ${mwh(r.excess)} MWh uncredited. Missing factors appear as dashes.</p></article>
<article class="panel"><h2>Investment options · ${currency()}</h2>
<p>Full scenario cost <b>${money(r.capex)}</b> · Simple payback <b>${r.payback === null ? "Unavailable" : fmt(r.payback, 1) + " years"}</b>. Payback requires twelve months, a positive tariff, savings and investment costs.</p>
<div class="mint"><b>${best ? (best.pct + 1e-8 >= s.goal ? "Lowest cost meeting target" : "Best reduction within budget") : "Budget optimization"}</b><p>${best ? `${best.cut}% efficiency · ${best.panels} panels · ${fmt(best.kw, 1)} kWp · ${money(best.capex)} investment · ${fmt(best.pct, 1)}% reduction. This alternative is separate from the full-roof scenario.` : "Enter a budget, solar cost and efficiency cost to compare whole-panel installations with or without the efficiency package."}</p></div>${page === "plan" ? go("report", "Review audit report") : ""}</article>`;
}
function planUI(d, s, r) {
  return `<div class="split inv"><article class="panel"><h2>Planning assumptions</h2><p>Adjustable examples · ${currency()}</p>${field("roof")}${slide("cut", "Demand reduction", 60)}${slide("use", "Direct solar use", 100)}${slide("goal", "Grid reduction target", 100, 1)}
${field("ef")}${field("rate")}${field("cost")}${field("project")}${field("budget")}<small>Use a verified local grid factor and campus quotes. Solar performance and shading are in Solar map.</small></article><div id="results" aria-live="polite">${planResults(d, s, r)}</div></div>`;
}
function updatePlan() {
  let d = campusData(),
    s = state(),
    r = balance(d, s);
  if (page === "solar") {
    $("#solarTotals").innerHTML = solarTotals(r);
    $("#page .table tbody").innerHTML = r.rows
      .map(
        (x, i) =>
          "<tr>" +
          [months[i], fmt(d.ghi[i], 3), fmt(x.pv), fmt(x.used), fmt(x.excess)]
            .map((v) => "<td>" + v + "</td>")
            .join("") +
          "</tr>",
      )
      .join("");
  } else $("#results").innerHTML = planResults(d, s, r);
}
function reportUI(d, s, r, f) {
  return `<article class="panel"><div class="line"><h2>${d.title} · ${d.name}</h2><button class="solid" onclick="window.print()">Print / Save PDF</button></div>
<p>${d.scope}</p><p>${s.hours} hours/week · HVAC: ${s.hvac} · Lighting: ${s.lighting} · ${s.area ? fmt(r.base / s.area) + " kWh/m² over reporting period" : "Floor area unconfirmed"}</p>
<h3>Recommended checks</h3>${recommendations(d, s, r, f)}
<p>${f.pred ? "Retrospective WAPE · Temperature model " + fmt(f.weather, 1) + "%, daily mean " + fmt(f.simple, 1) + "%." : "No matching temperature model."} ${s.lighting !== "LED" ? "Confirm fixture types and test an LED retrofit on one circuit." : ""} ${s.hvac !== "Unknown" ? "Check " + s.hvac + " operating hours against bookings." : ""}</p></article>
${planResults(d, s, r)}
<article class="panel"><h2>Energy ledger · kWh</h2>${monthly(d, r)}
<p>${s.roof} m² usable (${s.poly.length ? "map estimate · "+fmt(footprint(s.poly),0)+" m² gross · "+(Number(s.blocked)||0)+" m² obstacles · "+Number(s.reserve??30)+"% reserve" : "manual"}) · ${r.panels} × 400 W · performance ${s.pr}% · shading loss ${s.shade}% · direct use ${s.use}% · efficiency ${s.cut}%.</p>
<p>Grid factor ${s.ef === "" ? "unset" : s.ef + " kg CO₂/kWh"} · Tariff ${s.rate === "" ? "unset" : s.rate + " " + currency() + "/kWh"} · Solar / kWp ${money(s.cost === "" ? null : s.cost)} · Efficiency ${money(s.project === "" ? null : s.project)} · Budget ${money(s.budget === "" ? null : s.budget)}.</p>
<h3>Verification plan</h3><p>Confirm the meter boundary, collect interval load, inspect the roof and request supplier quotes. Compare matched operating days before and after changes. Track solar output and grid imports separately.</p></article>
<article class="panel copilot"><h2>Ask about this plan</h2><a href="#agent">Open Gemini agent →</a><p>Local, rule-based answers about the current scenario. No bills are sent to a language model.</p>
<div class="controls">${["How much solar?", "Why this month?", "What is the payback?", "Can we meet the target?"].map((t) => `<button onclick="ask(this.textContent)">${t}</button>`).join("")}</div>
<form class="controls" onsubmit="event.preventDefault();ask($('#query').value)"><input id="query" aria-label="Question" placeholder="Ask about grid imports, solar, carbon or cost"><button class="solid">Ask</button></form>
<p id="answer" aria-live="polite"></p><button onclick="speakAnswer()">Read answer aloud</button></article>`;
}
function ask(q) {
  let d = campusData(),
    s = state(),
    r = balance(d, s),
    f = auditFit(d);
  $("#answer").textContent = /payback|cost|money|invest|budget/i.test(q)
    ? $("#page .panel:nth-of-type(3)").innerText
    : /target|meet|how many/i.test(q)
      ? advice(d, s, r, f)[2][1]
      : /month|why|peak|anomal/i.test(q)
        ? advice(d, s, r, f)[0].join(". ")
        : /carbon|co2|emission/i.test(q)
          ? r.co2 === null
            ? "Add your campus grid factor to the scenario planner."
            : fmt(r.co2) + " tonnes of CO₂ potentially avoided."
          : /solar|roof|pv|panel/i.test(q)
            ? `${r.panels} modules produce an estimated ${mwh(r.pv)} MWh. ${mwh(r.used)} MWh is used on site.`
            : /grid|usage|energy|sav/i.test(q)
              ? `Grid imports fall from ${mwh(r.base)} to ${mwh(r.grid)} MWh in this scenario.`
              : "Try asking about solar output, carbon, grid use, payback, the peak month or the target.";
}
function speakAnswer() {
  if (!window.speechSynthesis)
    return toast("Speech unavailable in this browser");
  if (!$("#answer").textContent) return toast("Ask a question first");
  speechSynthesis.cancel();
  let u = new SpeechSynthesisUtterance($("#answer").textContent);
  u.lang = "en-US";
  speechSynthesis.speak(u);
}
