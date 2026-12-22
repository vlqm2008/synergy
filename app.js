const $ = (s) => document.querySelector(s),
  I = (k) => icons[k],
  fmt = (x, n = 2) =>
    x.toLocaleString("en-US", {
      minimumFractionDigits: n,
      maximumFractionDigits: n,
    });
const date = (s) =>
  new Date(s.slice(0, 10) + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
const pad = (n) => String(n).padStart(2, "0"),
  sum = (a) => a.reduce((v, b) => v + b, 0);
const sites = {
  th: "Chulalongkorn University",
  vn: "VKU · Da Nang",
  kr: "SeoulTech · Mirae Hall",
};
const nav = [
  ["home", "Campus overview", "layout-dashboard"],
  ["audit", "Energy audit", "file-chart-column"],
  ["solar", "Solar map", "sun"],
  ["plan", "Scenario planner", "sliders-horizontal"],
  ["report", "Audit report", "clipboard-check"],["agent","Gemini agent","zap"],
  ["overview", "Meter history", "history"],
  ["forecasts", "Forecasts", "chart-no-axes-combined"],
  ["actions", "Action center", "inbox"],
  ["simulator", "Lighting lab", "sliders-horizontal"],
  ["import", "Import data", "cloud-upload"],
  ["sources", "Data sources", "database"],
];
let page,
  site = "th",
  keys = { th: "2019-12-09/1", kr: Object.keys(db.kr)[0] },
  log = {},
  filter = "All",
  zone = "All zones",
  chartMode = "Both",
  timer;
try {
  log = JSON.parse(localStorage.getItem("synergy-v1")) || {};
} catch {}
function toast(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3500);
}
const options = (o, v) =>
  Object.entries(o)
    .map(
      ([k, label]) =>
        `<option value="${k}" ${k == v ? "selected" : ""}>${label}</option>`,
    )
    .join("");
const list = (a, v) => options(Object.fromEntries(a.map((x) => [x, x])), v);
const select = (o, v, handler, label, icon = "") =>
  `<label class="select">${icon ? I(icon) : ""}<select aria-label="${label}" onchange="${handler.replaceAll('"', "&quot;")}">${o}</select>${I("chevron-down")}</label>`;
function toggleMenu() {
  document.body.classList.toggle("open");
}
function navigate() {
  page = nav.find((r) => r[0] === location.hash.slice(1))?.[0] || "home";
  document.body.classList.remove("open");
  render();
  window.scrollTo(0, 0);
}
function render() {
  leavePlanner();
  document.title = nav.find((n) => n[0] === page)[1] + " · Synergy";
  $("#side").innerHTML =
    `<a class="logo" href="#home"><img src="logo.svg" alt="">Synergy <sup>2.0</sup></a><div class="navlabel">Workspace</div>${nav.map(([id, n, ic], k) => `${k === 6 ? '<div class="navlabel">Reference lab</div>' : k === 10 ? '<div class="navlabel">Data</div>' : ""}<a class="link ${id === page ? "on" : ""}" href="#${id}" onclick="document.body.classList.remove('open')">${I(ic)}${n}${id === "actions" ? `<b>${db.events.filter((_, j) => !log[j]).length}</b>` : ""}</a>`).join("")}<div class="bottom"><a class="link" href="#sources">${I("circle-help")}About Synergy</a><div class="team"><strong>06</strong><div>Team Synergy<small>Global Co-Lab 2026</small></div></div></div>`;
  $("#bar").innerHTML =
    `<button class="mobile" aria-label="Menu" onclick="toggleMenu()">${I("menu")}</button><div class="crumb">${I("panels-top-left")} Campus workspace ${I("chevron-right")} <b>${nav.find((n) => n[0] === page)[1]}</b></div><div class="right"><span class="badge">Historical data</span><button onclick="exportPage()">${I("download")} ${page === "actions" ? "Export log" : "Export CSV"}</button></div>`;
  if (isPlanner()) return showPlanner();
  $("#page").innerHTML = {
    overview,
    forecasts,
    actions,
    simulator,
    sources,
    import: importPage,
  }[page]();
  if (page === "simulator") calc();
  if (page === "import" && result) showImport();
  if (page === "sources")
    $("#page").insertAdjacentHTML(
      "afterbegin",
      "<article class=copy><h2>Campus data · 2.0</h2>" +
        Object.values(network).map(notes).join("<hr>") +
        "</article>",
    );
}
function heading(h, p, ctrl = "") {
  return `<div class="heading"><div><h1>${h}</h1><p>${p}</p></div><div class="controls">${ctrl}</div></div>`;
}
function card(ic, color, name, n, unit, detail, a) {
  let max = Math.max(...a),
    min = Math.min(...a),
    pts = a
      .map((v, i) =>
        [
          (i * 84) / (a.length - 1),
          29 - (26 * (v - min)) / (max - min || 1),
        ].join(","),
      )
      .join(" ");
  return `<article class="stat ${color}"><div class="label"><span class="ico">${I(ic)}</span>${name}</div><div class="value">${n} <span>${unit}</span></div><small>${detail}</small><svg class="spark" viewBox="0 0 84 34"><defs><linearGradient id="${color}" x2="0" y2="1"><stop stop-color="currentColor" stop-opacity=".23"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><polygon points="0,34 ${pts} 84,34" fill="url(#${color})"/><polyline points="${pts}" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg></article>`;
}
function current() {
  return site === "vn" ? db.vn.map((x) => [x]) : db[site][keys[site]];
}
const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
function overview() {
  let th = site === "th",
    vn = site === "vn",
    key = keys[site],
    rows = current(),
    a = rows.map((r) => r[0]),
    b = rows.map((r) => r[1]),
    peak = Math.max(...a),
    unit = site === "kr" ? "load" : "kWh",
    diff = a.map((v, i) => v - b[i]),
    err = diff.map(Math.abs);
  const controls =
    select(
      options(sites, site),
      site,
      'site=this.value;chartMode="Both";render()',
      "Campus",
      "building-2",
    ) +
    (vn
      ? ""
      : select(
          options(
            Object.fromEntries(
              Object.keys(db[site]).map((k) => [
                k,
                date(k) + (th ? " · Zone " + k.slice(-1) : ""),
              ]),
            ),
            key,
          ),
          key,
          "keys[site]=this.value;render()",
          "Date and zone",
          "calendar-days",
        ));
  let stats = vn
    ? [
        [
          "zap",
          "green",
          "Annual energy",
          fmt(sum(a), 0),
          unit,
          "Campus total",
          a,
        ],
        [
          "activity",
          "blue",
          "Monthly mean",
          fmt(sum(a) / 12, 0),
          unit,
          "12 months",
          a.map((_, i) => sum(a.slice(0, i + 1)) / (i + 1)),
        ],
        [
          "arrow-up-right",
          "orange",
          "Peak month",
          fmt(peak, 0),
          unit,
          months[a.indexOf(peak)] + " 2024",
          a,
        ],
        [
          "layers",
          "purple",
          "Coverage",
          "12",
          "months",
          "Reported totals",
          a.map((_, i) => i + 1),
        ],
      ]
    : [
        [
          "zap",
          "green",
          th ? "Energy used" : "Mean load",
          fmt(sum(a) / (th ? 1 : 24)),
          unit,
          th ? "Lighting · 24 hours" : "24 hourly values",
          a,
        ],
        [
          "chart-spline",
          "purple",
          th ? "Forecast" : "Forecast mean",
          fmt(sum(b) / (th ? 1 : 24)),
          unit,
          th ? "One hour ahead" : "Day ahead",
          b,
        ],
        [
          "activity",
          "blue",
          "Peak " + (th ? "usage" : "load"),
          fmt(peak),
          unit,
          "At " + pad(a.indexOf(peak)) + ":00",
          a.map((v, i) => Math.max(...a.slice(0, i + 1))),
        ],
        [
          "target",
          "orange",
          "Forecast error",
          sum(a) ? fmt((100 * sum(err)) / sum(a), 1) : "—",
          sum(a) ? "%" : "",
          "Daily WAPE",
          err,
        ],
      ];
  let ids = db.events.map((e, i) => i).filter((i) => db.events[i][0] === key),
    id = ids.find((i) => !log[i]) ?? ids[0];
  return (
    heading(
      "Energy overview",
      th
        ? "Bangkok, Thailand · Floor 4 lighting · Local time (UTC+7)"
        : vn
          ? "Da Nang, Vietnam · Campus electricity · 2024"
          : "Seoul, South Korea · TotalLoad · Local time (UTC+9)",
      controls,
    ) +
    `<div class="stats">${stats.map((r) => card(...r)).join("")}</div><div class="pair">${chart(rows, vn ? "Monthly electricity" : th ? "Energy consumption" : "Building load", unit, vn ? months : null)}${id != null ? focusCard(id) : `<article class="focus"><h2>${th ? "Review complete" : "Campus insights"}</h2>${campus()}<p>${vn ? "May had the highest demand. Explore what a shorter lighting schedule could save at EIU." : th ? "No flagged evening hours in this selection." : "Compare gradient boosting against four day-ahead benchmarks."}</p><a class="btn primary" href="#${vn ? "simulator" : th ? "actions" : "forecasts"}">${vn ? "Explore simulator" : th ? "Review other dates" : "Compare forecasts"} ${I("arrow-right")}</a></article>`}</div>` +
    (th
      ? eventTable(db.events.map((_, i) => i).slice(0, 5), true)
      : vn
        ? table(
            "Monthly readings",
            ["Month", "Campus", "Electricity (kWh)"],
            a.map((x, i) => [months[i] + " 2024", "VKU", fmt(x, 0)]),
          )
        : bench("KR"))
  );
}
function focusCard(i) {
  let [key, h, a, b] = db.events[i];
  return `<article class="focus"><div class="line"><h2>${I("scan-line")} Event spotlight</h2>${statusTag(i)}</div>${campus()}<div class="line"><h3>Zone ${key.slice(-1)} · Lighting</h3><small>${I("clock-3")} ${pad(h)}:00</small></div><p>Usage was <strong>${fmt(a - b, 3)} kWh</strong> above forecast. Check room bookings and cleaning schedules.</p><button class="primary" onclick="review(${i})">Review event ${I("arrow-right")}</button></article>`;
}

function chart(rows, title, unit, labels = null, local = false) {
  let n = rows.length,
    max = Math.max(...rows.flatMap((r) => r.slice(0, 2))),
    step = 10 ** Math.floor(Math.log10((max || 1) / 6)) / 5,
    top = Math.ceil((max || 1) / (6 * step)) * 6 * step;
  let x = (i) => 44 + (i * 626) / (n - 1),
    y = (v) => 234 - (v * 210) / top;
  const path = (j) =>
    rows.map((r, i) => (i ? "L" : "M") + x(i) + " " + y(r[j])).join(" ");
  const showA = local || labels || chartMode !== "Forecast",
    showB = !labels && (local || chartMode !== "Actual");
  let active =
    site === "th" && !local
      ? (db.events.find((r, i) => r[0] === keys.th && !log[i]) ||
          db.events.find((r) => r[0] === keys.th))?.[1]
      : null;
  let html = `<article class="chart"><div class="line"><h2>${title}</h2>${labels || local ? "" : select(list(["Both", "Actual", "Forecast"], chartMode), chartMode, "chartMode=this.value;render()", "Visible series")}</div>
 <div class="legend">${showA ? "<span>Actual</span>" : ""}${showB ? '<span class="pred">Forecast</span>' : ""}${active != null && showA ? '<span class="alert">Flagged hour</span>' : ""}<small>${unit === "load" ? "TotalLoad" : unit}</small></div>
 <div class="plot"><svg role="img" aria-label="${title}" viewBox="0 0 692 270" preserveAspectRatio="none">
 <defs><linearGradient id="area" x2="0" y2="1"><stop stop-color="#0bb697" stop-opacity=".26"/><stop offset="1" stop-color="#0bb697" stop-opacity=".015"/></linearGradient></defs>
 ${Array.from({ length: 7 }, (_, i) => `<path d="M44 ${234 - i * 35}H670" stroke="#dfe7ed" stroke-dasharray="4 4"/><text x="35" text-anchor="end" y="${238 - i * 35}">${+((i * top) / 6).toFixed(2)}</text>`).join("")}
 ${showA ? `<path d="${path(0)} L670 234H44Z" fill="url(#area)"/><path d="${path(0)}" class="actual"/>` : ""}
 ${showB ? `<path d="${path(1)}" class="forecast"/>` : ""}
 ${rows
   .map(
     (
       r,
       i,
     ) => `${labels || i % 4 === 0 || i === 23 ? `<text x="${x(i)}" y="258" text-anchor="middle">${labels ? labels[i] : pad(i) + ":00"}</text>` : ""}
 ${i === active && showA ? `<path d="M${x(i)} 14V234" stroke="#ea892c" stroke-dasharray="4 4"/><circle cx="${x(i)}" cy="${y(r[0])}" r="12" fill="#ff982c44"/><circle cx="${x(i)}" cy="${y(r[0])}" r="6" fill="#f18a21" stroke="white" stroke-width="2"/>` : ""}
 <rect x="${x(i) - 313 / (n - 1)}" y="0" width="${626 / (n - 1)}" height="244" fill="transparent" onpointerenter="tip(this,${(100 * x(i)) / 692},'${labels ? labels[i] : pad(i) + ":00"}${showA ? " · Actual " + fmt(r[0], labels ? 0 : 3) : ""}${showB ? " · Forecast " + fmt(r[1], 3) : ""}')"/>`,
   )
   .join("")}</svg><output></output></div>
 <details><summary>View readings</summary>${grid(
   [labels ? "Month" : "Hour", "Actual", ...(labels ? [] : ["Forecast"])],
   rows.map((r, i) => [
     labels ? labels[i] : pad(i) + ":00",
     ...r.slice(0, labels ? 1 : 2).map((v) => fmt(v, 3)),
   ]),
 )}</details></article>`;
  return html;
}
function tip(el, x, s) {
  let t = el.closest(".plot").querySelector("output");
  t.style.left = Math.min(74, Math.max(26, x)) + "%";
  t.textContent = s;
}
function grid(head, rows) {
  return `<div class="scroll"><table><thead><tr>${head.map((h) => "<th>" + h + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((c) => "<td>" + c + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`;
}
function table(title, head, rows, extra = "") {
  return `<article class="table"><div class="line"><h2>${title}</h2>${extra}</div>${grid(head, rows)}</article>`;
}
function statusTag(i) {
  return `<span class="pill ${log[i] ? "done" : ""}">${log[i] ? "Reviewed" : "Needs review"}</span>`;
}
function eventTable(ids, mini = false) {
  return table(
    mini ? "Flagged events · Bangkok" : ids.length + " events",
    ["Zone", "Date & time", "Actual", "Forecast", "Deviation", "Status", ""],
    ids.map((i) => {
      let [k, h, a, b] = db.events[i];
      return [
        `<b>Zone ${k.slice(-1)}</b>`,
        date(k) + " · " + pad(h) + ":00",
        fmt(a, 3) + " kWh",
        fmt(b, 3) + " kWh",
        `<strong class="warn">+${fmt(a - b, 3)} kWh</strong>`,
        statusTag(i),
        `<button class="plain" onclick="review(${i})">Review ${I("arrow-right")}</button>`,
      ];
    }),
    mini
      ? '<a href="#actions">View all events →</a>'
      : "<small>Largest deviation first</small>",
  );
}
function filtered() {
  return db.events
    .map((_, i) => i)
    .filter(
      (i) =>
        (zone === "All zones" || zone.endsWith(db.events[i][0].slice(-1))) &&
        (filter === "All" || !!log[i] === (filter === "Reviewed")),
    );
}
function actions() {
  return (
    heading(
      "Action center",
      "Bangkok · December 2019 · Review evening lighting before taking action.",
      select(
        list(["All", "Needs review", "Reviewed"], filter),
        filter,
        "filter=this.value;render()",
        "Status",
      ) +
        select(
          list(
            ["All zones", "Zone 1", "Zone 2", "Zone 3", "Zone 4", "Zone 5"],
            zone,
          ),
          zone,
          "zone=this.value;render()",
          "Zone",
        ),
    ) + eventTable(filtered())
  );
}
const decisions = [
  "Check room schedule",
  "Scheduled activity",
  "Cleaning in progress",
  "Confirmed unnecessary lighting",
  "Other follow-up",
];
function review(i) {
  const [k, h, a, b, t] = db.events[i],
    modal = $("#modal");
  modal.innerHTML = `<form><div class="line"><h2>Zone ${k.slice(-1)} · Lighting review</h2><button type="button" aria-label="Close" onclick="this.closest('dialog').close()">${I("x")}</button></div><p>Bangkok · ${date(k)} · ${pad(h)}:00 (UTC+7)</p>${grid(["Actual", "Forecast", "Gap", "Threshold"], [[a, b, a - b, t].map((x) => fmt(x, 3) + " kWh")])}<p>The gap exceeded the review threshold. Check room use and cleaning schedules before recommending a change.</p><label>Decision<select id="decision">${list(decisions, log[i]?.decision)}</select></label><label>Evidence or next action<textarea required maxlength="500" placeholder="What should the facilities team check?"></textarea></label><p>Saved on this browser. Export the action log to share it.</p><button class="primary">${I("check")} Save decision</button></form>`;
  modal.querySelector("textarea").value = log[i]?.note || "";
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    let note = modal.querySelector("textarea").value.trim();
    if (!note) {
      modal.querySelector("textarea").value = "";
      return;
    }
    log[i] = {
      decision: $("#decision").value,
      note,
      time: new Date().toISOString(),
    };
    try {
      localStorage.setItem("synergy-v1", JSON.stringify(log));
      toast("Decision saved");
    } catch {
      toast("Session only · Export the log before leaving");
    }
    modal.close();
    render();
  };
  modal.showModal();
}
const names = {
  d1: "Previous day",
  d7: "Previous week",
  weekly_median: "Weekly median",
  profile: "Historical profile",
  ai: "Gradient boosting",
};
function bench(s) {
  let data = db.metrics
    .filter((r) => r.source === s)
    .sort((a, b) => a.WAPE_pct - b.WAPE_pct);
  return table(
    s === "KR" ? "SeoulTech · Mirae Hall" : "Bangkok · Lighting",
    ["Day-ahead model", "Samples", "MAE", "WAPE"],
    data.map((r, i) => [
      i ? names[r.method] : "<strong>" + names[r.method] + "</strong>",
      r.n,
      fmt(+r.MAE, 3),
      fmt(+r.WAPE_pct) + "%",
    ]),
  );
}
function forecasts() {
  return (
    heading(
      "Forecasts",
      "Day-ahead predictions on held-out observations. Lower error is better.",
    ) +
    `<div class="duo">${bench("KR")}${bench("TH")}</div><article class="copy"><h2>When does AI help?</h2><p>At Mirae Hall, gradient boosting reduced WAPE by 2.69 percentage points compared with the previous day. In Bangkok, the historical profile outperformed gradient boosting. Validate each model at the target site before using it.</p><p>MAE is mean absolute error in the source unit (TotalLoad for Seoul, kWh per hour for Bangkok). WAPE divides the sum of absolute errors by the total measured load. The Bangkok overview uses a separate one-hour forecast.</p><a href="#import">Test a meter file →</a></article>`
  );
}

let sim = { building: "B11", minutes: 30, share: 10, days: 10, ef: "" };
function simulator() {
  return (
    heading(
      "Lighting simulator",
      "Eastern International University · Vietnam · Planning scenario",
    ) +
    `<div class="duo"><article class="copy"><h2>Lighting schedule</h2><label>Building<select id="building" onchange="calc()">${list(
      db.lights.map((r) => r.building),
      sim.building,
    )}</select></label>${[
      ["minutes", "Minutes saved per day", 180],
      ["share", "Eligible lighting load (%)", 100],
      ["days", "Days per month", 26],
    ]
      .map(
        ([k, n, m]) =>
          `<label>${n}<output id="o${k}"></output><input id="${k}" type="range" min="0" max="${m}" value="${sim[k]}" oninput="calc()"></label>`,
      )
      .join(
        "",
      )}<label>Grid factor (kg CO₂/kWh)<input id="ef" type="number" min="0" step="any" value="${sim.ef}" placeholder="Enter a verified factor" oninput="calc()"></label></article><article class="copy"><h2>Estimated monthly savings</h2>${campus()}<div id="impact"></div><p>Exclude occupied rooms and emergency lighting. Verify savings with metered readings for comparable schedules before and after the trial.</p></article></div>`
  );
}
function calc() {
  const r = db.lights.find((r) => r.building === $("#building").value);
  $("#days").max = r.days_month;
  for (let k of ["minutes", "share", "days"])
    $("#o" + k).textContent = sim[k] = +$("#" + k).value;
  sim.building = r.building;
  sim.ef = $("#ef").value;
  sim.energy =
    ((((r.full_load_kwh_day / r.hours_day) * sim.minutes) / 60) *
      sim.days *
      sim.share) /
    100;
  sim.carbon =
    sim.ef !== "" && +sim.ef >= 0 && Number.isFinite(sim.energy * sim.ef)
      ? sim.energy * sim.ef
      : null;
  $("#impact").innerHTML =
    `<h1>${fmt(sim.energy)} kWh</h1><h3>${sim.carbon === null ? "Enter a verified nonnegative grid factor to estimate CO₂." : fmt(sim.carbon) + " kg CO₂"}</h3><p>${r.lights} lights · ${fmt(r.full_load_kwh_day / r.hours_day)} kW at full load × ${sim.share}% × ${sim.minutes} minutes ÷ 60 × ${sim.days} days.</p>`;
}
let result, imported;
function importPage() {
  return (
    heading(
      "Import meter data",
      "Train and test a next-day model locally. Your file stays in this browser.",
    ) +
    `<article class="copy"><h2>Interval energy · UTC+7</h2><p>Upload at least 35 full days from one meter. Use 15, 30 or 60-minute intervals in kWh with timestamps such as 2026-01-01T00:00:00+07:00. End at midnight.</p><div class="controls"><input type="file" accept=".csv" aria-label="Meter file" onchange="readMeter(this.files[0])"><a href="sample.csv" download>Download Bangkok sample ${I("download")}</a></div><p id="error" role="alert"></p></article><div id="training"></div>`
  );
}
async function readMeter(file) {
  if (!file) return;
  result = null;
  $("#training").innerHTML = "";
  $("#error").textContent = "";
  try {
    if (file.size > 25000000) throw Error("Choose a file under 25 MB.");
    let data = importMeters(await file.text());
    if (data.size !== 1) throw Error("Select a single meter per file.");
    imported = [...data.keys()][0];
    result = trainLocal([...data.values()][0]);
    if (page === "import") showImport();
  } catch (e) {
    if (page === "import") $("#error").textContent = e.message;
  }
}
function showImport() {
  let r = result;
  $("#training").innerHTML =
    `<article class="copy"><h2>${imported} · ${r.best.name}</h2><p>${r.valid} complete hours · Selected by validation MAE · Final week WAPE ${Number.isFinite(r.best.wape) ? fmt(r.best.wape) + "%" : "unavailable"}</p>${r.review ? '<strong class="warn">High error. Check schedule changes before relying on this forecast.</strong>' : ""}</article>` +
    table(
      "Next day · " + r.day,
      ["Local time", "Forecast (kWh)", "Lower estimate", "Upper estimate"],
      r.forecasts.map((r) => [
        r[0].slice(11, 16),
        ...r.slice(1, 4).map((x) => fmt(x, 3)),
      ]),
    );
}
function sources() {
  return (
    heading(
      "Data sources",
      "Synergy · Global Co-Lab Net-Zero Hackathon 2026 · Team 06",
    ) +
    `<article class="copy"><h2>Vietnam · Campus baseline and scenarios</h2><p>VKU monthly electricity totals for 2024 come from the <a href="https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045">University of Da Nang</a>. The simulator uses separate <a href="https://eiusc.eiu.edu.vn/wp-content/uploads/2024/04/EIUSRC_2023_Posted.pdf#page=148">EIU lighting assumptions (2023, table 4)</a>. Enter the applicable grid factor for your study year. Estimates are hypothetical.</p><h2>Thailand · Evening lighting review</h2><p><a href="https://sgrudata.github.io/">CU-BEMS</a>, Chulalongkorn University, Bangkok. Adapted from <a href="https://www.nature.com/articles/s41597-020-00582-3">Pipattanasomporn et al. (2020)</a>. Minute measurements were aggregated into hourly lighting energy. Floor 4 lighting, December 2019. Overview lists complete zone-days only. Action center includes all 56 flagged hours from the team review file, including partial days. The threshold applies to the positive difference between measurement and one-hour forecast. The sample file covers Zone 3 from November 6 to December 31. The team's synthetic series is excluded.</p><h2>South Korea · Day-ahead benchmarking</h2><p>SeoulTech Mirae Hall. Adapted from <a href="https://data.mendeley.com/datasets/cmt3nd67fg/1">Hyuk-Yoon Kwon (2025), Electricity usage dataset v1</a> under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The team selected hourly readings and added forecasts. TotalLoad is shown in its source scale. No conversion to kWh or carbon is assumed. The building illustration is conceptual.</p><h2>Local data</h2><p>Browser storage keeps review notes on this device. CSV exports include the current view or filtered actions. Meter imports are processed in memory. This historical prototype does not control building systems.</p></article>`
  );
}
function exportPage() {
  if (isPlanner()) return exportPlan();
  let data;
  if (page === "overview")
    data = [
      [
        sites[site],
        site === "kr" ? "Actual TotalLoad" : "Actual kWh",
        ...(site === "vn" ? [] : ["Forecast"]),
      ],
      ...current().map((a, i) => [
        site === "vn" ? months[i] + " 2024" : keys[site] + " " + pad(i) + ":00",
        ...a.slice(0, 2),
      ]),
    ];
  if (page === "actions")
    data = [
      [
        "Date/zone",
        "Hour",
        "Actual",
        "Forecast",
        "Threshold",
        "Decision",
        "Notes",
        "Saved UTC",
      ],
      ...filtered().map((i) => [
        ...db.events[i],
        log[i]?.decision,
        log[i]?.note,
        log[i]?.time,
      ]),
    ];
  if (page === "forecasts")
    data = [
      Object.keys(db.metrics[0]),
      ...db.metrics.map((r) => Object.values(r)),
    ];
  if (page === "simulator")
    data = [
      [
        "Building",
        "Minutes",
        "Load percent",
        "Days",
        "kg CO2 per kWh",
        "Estimated kWh",
        "Estimated kg CO2",
      ],
      [
        sim.building,
        sim.minutes,
        sim.share,
        sim.days,
        sim.ef,
        sim.energy,
        sim.carbon,
      ],
    ];
  if (page === "import") {
    if (!result) return toast("Import a meter file first");
    data = [
      ["Time", "Forecast", "Lower", "Upper", "Previous day", "Previous week"],
      ...result.forecasts,
    ];
  }
  if (page === "sources")
    data = [
      ["Site", "Dataset"],
      ...Object.entries(sites).map(([k, n]) => [
        n,
        k === "th"
          ? "CU-BEMS"
          : k === "vn"
            ? "2024 electricity"
            : "Mirae Hall TotalLoad",
      ]),
    ];
  const csv = data
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^([=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + csv], { type: "text/csv" }),
  );
  a.download = "synergy-" + page + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
window.onhashchange = navigate;
navigate();
