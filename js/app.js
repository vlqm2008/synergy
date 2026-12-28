// Synergy Application Shell, Navigation & Reference Lab Views
const $ = (s) => document.querySelector(s),
  I = (k) => icons[k] || "",
  fmt = (x, n = 2) =>
    Number(x ?? 0).toLocaleString("en-US", {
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
  th: "CU-BEMS Bangkok (Floor 4 Lighting Reference)",
  vn: "VKU · Da Nang (2024 Monthly Reference)",
  kr: "SeoulTech · Mirae Hall (Hourly Reference)",
};

// Primary 4-step facility manager journey + Spatial/AI tools + Secondary Reference Lab (preserves all URL hashes!)
const nav = [
  ["home", "Overview", "layout-dashboard", "1"],
  ["audit", "Energy Audit", "file-chart-column", "2"],
  ["plan", "Compare Actions", "sliders-horizontal", "3"],
  ["report", "Decision Report", "clipboard-check", "4"],
  ["solar", "Solar & Roof Map", "sun", ""],
  ["agent", "AI Advisor", "zap", ""],
  ["overview", "Meter History", "history", ""],
  ["forecasts", "24h Forecasts", "chart-no-axes-combined", ""],
  ["actions", "Action Log", "inbox", ""],
  ["simulator", "EIU Lighting Lab", "sliders-horizontal", ""],
  ["import", "Import 24h CSV", "cloud-upload", ""],
  ["sources", "Data Provenance", "database", ""],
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
  const el = $("#toast");
  if (!el) return;
  el.textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => (el.textContent = ""), 3500);
}

const options = (o, v) =>
  Object.entries(o)
    .map(([k, label]) => `<option value="${k}" ${k == v ? "selected" : ""}>${label}</option>`)
    .join("");

const list = (a, v) => options(Object.fromEntries(a.map((x) => [x, x])), v);

const select = (o, v, handler, label, icon = "") =>
  `<label class="select">${icon ? I(icon) : ""}<select aria-label="${label}" onchange="${handler.replaceAll('"', "&quot;")}">${o}</select>${I("chevron-down")}</label>`;

function toggleMenu(force) {
  const open = typeof force === "boolean"
    ? document.body.classList.toggle("open", force)
    : document.body.classList.toggle("open");
  const button = $("#bar .mobile");
  button?.setAttribute("aria-expanded", String(open));
  if (open) $("#side a.on")?.focus();
  else if (button && button.offsetParent) button.focus();
}
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && document.body.classList.contains("open")) toggleMenu(false);
});

function navigate() {
  const [rawHash, query] = location.hash.slice(1).split("?");
  if (rawHash === "landing") {
    location.replace(new URL("./index.html", location.href));
    return;
  }
  let view = rawHash || "choose";
  const options = new URLSearchParams(query);
  const search = new URLSearchParams(location.search);
  const values = (options.has("campus") ? options : search).getAll("campus");
  const campus = values[0];
  const invalidCampus = values.length > 1 || (values.length === 1 && !Object.hasOwn(network, campus));
  if (invalidCampus) {
    view = "choose";
  } else if (campus) {
    active = campus;
    persist();
    if (search.has("campus")) {
      const canonical = new URL(location.href);
      canonical.searchParams.delete("campus");
      options.set("campus", campus);
      canonical.hash = view + "?" + options;
      history.replaceState(null, "", canonical);
    }
  }
  if (typeof syncDecisionFromUrlParams === "function") {
    syncDecisionFromUrlParams(options);
  }
  const publicView = Object.hasOwn(publicPages, view);
  const before = topicPanelState();
  document.body.classList.remove("open");
  document.body.dataset.surface = publicView ? "public" : "workspace";
  document.body.dataset.campus = active;
  const shell = document.getElementById("public-site");
  shell.hidden = !publicView;
  if (publicView) {
    leavePlanner();
    renderPublic(view, invalidCampus);
    window.scrollTo(0, 0);
    return;
  }
  shell.replaceChildren();
  openTopic = options.get("view") ?? "";
  page = nav.find((r) => r[0] === rawHash)?.[0] || "home";
  document.body.classList.remove("open");
  render();
  settleTopicPanel(before);
}

function render() {
  leavePlanner();
  document.body.dataset.page = page;
  document.body.dataset.campus = active;
  const currentNav = nav.find((n) => n[0] === page) || nav[0];
  document.title = currentNav[1] + " · Synergy";

  const primaryLinks = nav.slice(0, 4);
  const toolLinks = nav.slice(4, 6);
  const refLinks = nav.slice(6);
  const tools = [...toolLinks, ...refLinks];
  const isToolActive = tools.some(([id]) => id === page);
  const unreviewedCount = db.events.filter((_, j) => !log[j]).length;

  const activeInfo = network[active] || network.vku;
  $("#side").innerHTML = `
    <div class="side-top-row side-brand-glass">
      <a class="logo" href="./index.html">
        <img src="assets/synergy-logo.png" alt="" />
        <span class="side-logo-text">Synergy</span>
      </a>
      <button type="button" class="side-close-btn" aria-label="Close navigation menu" onclick="toggleMenu(false)">×</button>
    </div>

    <div class="workspace-context lg-side-pod" data-ctx-campus="${active}">
      <div class="ws-ctx-head">
        <img src="assets/logos/${active}-logo.png" alt="" class="ws-ctx-logo" />
        <div class="ws-ctx-meta">
          <span class="ws-ctx-kicker">Active Campus</span>
          <strong class="ws-ctx-name">${escapeHtml(activeInfo.title)} · ${escapeHtml(activeInfo.country)}</strong>
          <span class="ws-ctx-badge">${escapeHtml(activeInfo.badge || activeInfo.kind)}</span>
        </div>
      </div>
      <div class="side-campus-pills" role="group" aria-label="Quick campus switch">
        ${Object.entries(network)
          .map(
            ([k, x]) =>
              `<button type="button" class="${active === k ? "is-on" : ""}" aria-pressed="${active === k}" onclick="switchCampus('${k}')">${x.title}</button>`
          )
          .join("")}
      </div>
      <a class="ws-ctx-choose-link" href="#choose">Compare campus datasets →</a>
    </div>

    <div class="side-nav-pod lg-side-pod">
      <div class="navlabel">Decision Workflow</div>
      ${primaryLinks
        .map(
          ([id, n, ic, stepNo]) =>
            `<a class="link ${id === page ? "on" : ""}" href="#${id}?campus=${active}" ${id === page ? 'aria-current="page"' : ""} onclick="document.body.classList.remove('open')">${I(ic)}<span class="side-link-label">${n}</span><em class="side-step-pill">0${stepNo}</em></a>`
        )
        .join("")}
    </div>

    <div class="side-nav-pod lg-side-pod">
      <div class="navlabel">Spatial &amp; AI Labs</div>
      ${toolLinks
        .map(
          ([id, n, ic]) =>
            `<a class="link ${id === page ? "on" : ""}" href="#${id}?campus=${active}" ${id === page ? 'aria-current="page"' : ""} onclick="document.body.classList.remove('open')">${I(ic)}<span class="side-link-label">${n}</span><em class="side-meta-pill">${id === "solar" ? "107" : "Local"}</em></a>`
        )
        .join("")}
    </div>

    <details class="nav-secondary lg-side-pod" ${refLinks.some(([id]) => id === page) ? "open" : ""}>
      <summary><span>Reference Benchmarks</span> ${I("chevron-down")}</summary>
      <div class="nav-sec-list">
        ${refLinks
          .map(
            ([id, n, ic]) =>
              `<a class="link ${id === page ? "on" : ""}" href="#${id}" ${id === page ? 'aria-current="page"' : ""} onclick="document.body.classList.remove('open')">${I(ic)}<span class="side-link-label">${n}</span>${id === "actions" ? `<b>${unreviewedCount}</b>` : ""}</a>`
          )
          .join("")}
      </div>
    </details>

    <div class="bottom">
      <div class="side-quick-links lg-side-pod">
        <a class="link suite-library-link" href="#tools">${I("layout-dashboard")} <span class="side-link-label">Tool Library</span></a>
        <a class="link suite-library-link" href="./index.html#lab">${I("sun")} <span class="side-link-label">3D Shift Lab</span></a>
      </div>
      <div class="team lg-side-pod">
        <strong>06</strong>
        <div>Team Synergy<small>VKU · JNU · KMUTNB</small></div>
      </div>
    </div>
  `;

  $("#bar").innerHTML = `
    <div style="display:flex;align-items:center;gap:10px;min-width:0">
      <button type="button" class="mobile" aria-label="Toggle navigation menu" aria-controls="side" aria-expanded="false" onclick="toggleMenu()">${I("menu")} <span>Menu</span></button>
      <a class="bar-home" href="./index.html" aria-label="Back to home page">${I("chevron-left")} <span>Home page</span></a>
      <div class="crumb">
        ${I("panels-top-left")}
        <span class="crumb-root">${isPlanner() ? "Campus Workspace" : "Benchmark Lab"}</span>
        <span class="crumb-root">${I("chevron-right")}</span>
        <b>${currentNav[1]}</b>
      </div>
    </div>
    <div class="right">
      <div class="bar-actions-slot" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
        <span class="lc-pill lc-pill-light-cyan">Reference Benchmark</span>
        <button type="button" onclick="exportPage()">${I("download")} ${page === "actions" ? "Export Log" : "Export CSV"}</button>
      </div>
    </div>
  `;

  if (isPlanner()) {
    showPlanner();
    // On phones the steps are one swipeable row: start it at the current step.
    const rail = $(".lc-step-rail");
    const step = rail?.querySelector("[aria-current]");
    if (step) rail.scrollLeft = step.offsetLeft - rail.offsetLeft;
    return;
  }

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
  if (page === "sources") {
    $("#page").insertAdjacentHTML(
      "afterbegin",
      `<article class="panel copy" style="margin-bottom:16px"><h2>Campus Decision Datasets · Synergy</h2>` +
        Object.values(network).map(notes).join('<hr style="border:0;border-top:1px solid var(--edge-quiet);margin:12px 0">') +
        `</article>`
    );
  }
}

function heading(h, p, ctrl = "") {
  return `<div class="heading"><div><h1>${h}</h1><p>${p}</p></div><div class="controls">${ctrl}</div></div>`;
}

function card(ic, color, name, n, unit, detail, a) {
  const max = Math.max(...a),
    min = Math.min(...a),
    pts = a
      .map((v, i) =>
        [
          (i * 84) / Math.max(1, a.length - 1),
          29 - (26 * (v - min)) / (max - min || 1),
        ].join(",")
      )
      .join(" ");
  return `<article class="stat ${color}"><div class="label"><span class="ico">${I(ic)}</span>${name}</div><div class="value">${n} <span>${unit}</span></div><small>${detail}</small><svg class="spark" viewBox="0 0 84 34" aria-hidden="true"><polyline points="${pts}" stroke="currentColor" stroke-width="2" fill="none" stroke-linejoin="round"/></svg></article>`;
}

function current() {
  return site === "vn" ? db.vn.map((x) => [x]) : db[site][keys[site]];
}

const months = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function overview() {
  const th = site === "th",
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
      "Reference dataset",
      "building-2"
    ) +
    (vn
      ? ""
      : select(
          options(
            Object.fromEntries(
              Object.keys(db[site]).map((k) => [
                k,
                date(k) + (th ? " · Zone " + k.slice(-1) : ""),
              ])
            ),
            key
          ),
          key,
          "keys[site]=this.value;render()",
          "Date and zone",
          "calendar-days"
        ));
  const stats = vn
    ? [
        ["zap", "green", "Annual energy", fmt(sum(a), 0), unit, "VKU 2024 total", a],
        ["activity", "amber", "Monthly mean", fmt(sum(a) / 12, 0), unit, "12 months", a],
        ["arrow-up-right", "red", "Peak month", fmt(peak, 0), unit, months[a.indexOf(peak)] + " 2024", a],
        ["layers", "green", "Coverage", "12", "months", "Reported totals", a.map((_, i) => i + 1)],
      ]
    : [
        ["zap", "green", th ? "Energy used" : "Mean load", fmt(sum(a) / (th ? 1 : 24)), unit, th ? "Floor 4 lighting · 24h" : "24 hourly values", a],
        ["chart-spline", "amber", th ? "1h Forecast" : "Day-ahead mean", fmt(sum(b) / (th ? 1 : 24)), unit, th ? "One hour ahead" : "Day ahead", b],
        ["activity", "red", "Peak " + (th ? "usage" : "load"), fmt(peak), unit, "At " + pad(a.indexOf(peak)) + ":00", a],
        ["target", "amber", "Forecast error", sum(a) ? fmt((100 * sum(err)) / sum(a), 1) : "—", sum(a) ? "%" : "", "Daily WAPE", err],
      ];
  const ids = db.events.map((e, i) => i).filter((i) => db.events[i][0] === key),
    id = ids.find((i) => !log[i]) ?? ids[0];
  return (
    `<div class="callout" style="margin-bottom:14px"><strong>Reference Lab note:</strong> CU-BEMS (Chulalongkorn Floor 4 lighting, 2019) and SeoulTech Mirae Hall (2022–2024) are standalone technical benchmark datasets — never treated as KMUTNB or JNU campus consumption. <a href="#home">Return to primary Campus Decision Flow →</a></div>` +
    heading(
      "Reference meter history",
      th
        ? "CU-BEMS Bangkok · Floor 4 office lighting · UTC+7 (separate from KMUTNB)"
        : vn
          ? "Da Nang, Vietnam · VKU institutional electricity · 2024"
          : "SeoulTech · Mirae Hall TotalLoad · UTC+9 (separate from JNU)",
      controls
    ) +
    `<div class="stats">${stats.map((r) => card(...r)).join("")}</div><div class="pair">${chart(rows, vn ? "Monthly electricity" : th ? "Hourly lighting energy" : "Hourly building load", unit, vn ? months : null)}${id != null ? focusCard(id) : `<article class="focus"><h2>${th ? "Review complete" : "Benchmark notes"}</h2><p>${vn ? "May had the highest monthly demand. Use the primary Decision Workspace for VKU forecasting and actions." : th ? "No flagged evening hours in this selection." : "Compare gradient boosting against four day-ahead benchmarks."}</p><a class="btn primary" style="margin-top:12px" href="#${vn ? "home" : th ? "actions" : "forecasts"}">${vn ? "Open VKU workspace" : th ? "Review other dates" : "Compare forecasts"} ${I("arrow-right")}</a></article>`}</div>` +
    (th
      ? eventTable(db.events.map((_, i) => i).slice(0, 5), true)
      : vn
        ? table(
            "Monthly readings",
            ["Month", "Campus", "Electricity (kWh)"],
            a.map((x, i) => [months[i] + " 2024", "VKU", fmt(x, 0)])
          )
        : bench("KR"))
  );
}

function focusCard(i) {
  const [key, h, a, b] = db.events[i];
  return `<article class="focus"><div class="line"><h2>${I("scan-line")} Event spotlight</h2>${statusTag(i)}</div><div class="line" style="margin-top:10px"><h3>Zone ${key.slice(-1)} · Lighting</h3><small>${I("clock-3")} ${pad(h)}:00</small></div><p>Usage was <strong>${fmt(a - b, 3)} kWh</strong> above 1-hour forecast. Check room bookings and cleaning schedules before intervening.</p><button type="button" class="primary" style="margin-top:12px" onclick="review(${i})">Review event ${I("arrow-right")}</button></article>`;
}

function chart(rows, title, unit, labels = null, local = false) {
  const n = rows.length,
    max = Math.max(...rows.flatMap((r) => r.slice(0, 2))),
    step = 10 ** Math.floor(Math.log10((max || 1) / 6)) / 5,
    top = Math.ceil((max || 1) / (6 * step)) * 6 * step;
  const x = (i) => 48 + (i * 620) / Math.max(1, n - 1),
    y = (v) => 210 - (v * 186) / (top || 1);
  const path = (j) =>
    rows.map((r, i) => (i ? "L" : "M") + x(i) + " " + y(r[j])).join(" ");
  const showA = local || labels || chartMode !== "Forecast",
    showB = !labels && (local || chartMode !== "Actual");
  const activeHr =
    site === "th" && !local
      ? (db.events.find((r, i) => r[0] === keys.th && !log[i]) ||
          db.events.find((r) => r[0] === keys.th))?.[1]
      : null;
  return `<article class="chart"><div class="line"><h2>${title}</h2>${labels || local ? "" : select(list(["Both", "Actual", "Forecast"], chartMode), chartMode, "chartMode=this.value;render()", "Visible series")}</div>
 <div class="legend">${showA ? "<span>Actual</span>" : ""}${showB ? '<span class="pred">Forecast</span>' : ""}${activeHr != null && showA ? '<span class="alert">Flagged hour</span>' : ""}<small style="margin-left:auto">${unit === "load" ? "TotalLoad (source unit)" : unit}</small></div>
 <div class="plot"><svg role="img" aria-label="${title}" viewBox="0 0 692 238">
 ${Array.from({ length: 7 }, (_, i) => `<path d="M48 ${210 - i * 31}H668" stroke="#e2e8f0" stroke-dasharray="3 3"/><text x="40" text-anchor="end" y="${214 - i * 31}">${+((i * top) / 6).toFixed(2)}</text>`).join("")}
 ${showA ? `<path d="${path(0)}" class="actual"/>` : ""}
 ${showB ? `<path d="${path(1)}" class="forecast"/>` : ""}
 ${rows
   .map(
     (r, i) => `${labels || i % 4 === 0 || i === 23 ? `<text x="${x(i)}" y="230" text-anchor="middle">${labels ? labels[i] : pad(i) + ":00"}</text>` : ""}
 ${i === activeHr && showA ? `<path d="M${x(i)} 14V210" stroke="#b45309" stroke-dasharray="4 4"/><circle cx="${x(i)}" cy="${y(r[0])}" r="6" fill="#d97706" stroke="white" stroke-width="2"/>` : ""}
 <rect x="${x(i) - 310 / Math.max(1, n - 1)}" y="0" width="${620 / Math.max(1, n - 1)}" height="218" fill="transparent" onpointerenter="tip(this,${(100 * x(i)) / 692},'${labels ? labels[i] : pad(i) + ":00"}${showA ? " · Actual " + fmt(r[0], labels ? 0 : 3) : ""}${showB ? " · Forecast " + fmt(r[1], 3) : ""}')"/>`
   )
   .join("")}</svg><output></output></div>
 <details><summary>View readings table</summary>${grid(
   [labels ? "Month" : "Hour", "Actual", ...(labels ? [] : ["Forecast"])],
   rows.map((r, i) => [
     labels ? labels[i] : pad(i) + ":00",
     ...r.slice(0, labels ? 1 : 2).map((v) => fmt(v, labels ? 0 : 3)),
   ])
 )}</details></article>`;
}

function tip(el, x, s) {
  const t = el.closest(".plot").querySelector("output");
  t.style.left = Math.min(76, Math.max(24, x)) + "%";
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
    mini ? "Flagged events · CU-BEMS Bangkok reference" : ids.length + " flagged evening events",
    ["Zone", "Date & time", "Actual", "Forecast", "Deviation", "Status", ""],
    ids.map((i) => {
      const [k, h, a, b] = db.events[i];
      return [
        `<b>Zone ${k.slice(-1)}</b>`,
        date(k) + " · " + pad(h) + ":00",
        fmt(a, 3) + " kWh",
        fmt(b, 3) + " kWh",
        `<strong class="warn">+${fmt(a - b, 3)} kWh</strong>`,
        statusTag(i),
        `<button type="button" class="plain" onclick="review(${i})">Review ${I("arrow-right")}</button>`,
      ];
    }),
    mini ? '<a href="#actions">View all 56 events →</a>' : "<small>Largest deviation first</small>"
  );
}

function filtered() {
  return db.events
    .map((_, i) => i)
    .filter(
      (i) =>
        (zone === "All zones" || zone.endsWith(db.events[i][0].slice(-1))) &&
        (filter === "All" || !!log[i] === (filter === "Reviewed"))
    );
}

function actions() {
  return (
    heading(
      "Evening lighting review log",
      "CU-BEMS Bangkok reference · December 2019 · Human-in-the-loop verification before operational changes.",
      select(list(["All", "Needs review", "Reviewed"], filter), filter, "filter=this.value;render()", "Status") +
        select(list(["All zones", "Zone 1", "Zone 2", "Zone 3", "Zone 4", "Zone 5"], zone), zone, "zone=this.value;render()", "Zone")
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
  modal.innerHTML = `<form><div class="line"><h2>Zone ${k.slice(-1)} · Lighting review</h2><button type="button" aria-label="Close" onclick="this.closest('dialog').close()">${I("x")}</button></div><p>CU-BEMS Bangkok · ${date(k)} · ${pad(h)}:00 (UTC+7)</p>${grid(["Actual", "Forecast", "Gap", "Threshold"], [[a, b, a - b, t].map((x) => fmt(x, 3) + " kWh")])}<p>Gap exceeded 95th-percentile evening validation threshold. Check room bookings and cleaning schedules before intervening.</p><label style="margin-top:10px">Decision<select id="decision">${list(decisions, log[i]?.decision)}</select></label><label style="margin-top:10px">Evidence or next action<textarea required maxlength="500" placeholder="What should the facilities team check?"></textarea></label><p>Saved locally in browser. Export the log to share.</p><button type="submit" class="primary" style="margin-top:12px">${I("check")} Save decision</button></form>`;
  modal.querySelector("textarea").value = log[i]?.note || "";
  modal.querySelector("form").onsubmit = (e) => {
    e.preventDefault();
    const note = modal.querySelector("textarea").value.trim();
    if (!note) return;
    log[i] = {
      decision: $("#decision").value,
      note,
      time: new Date().toISOString(),
    };
    try {
      localStorage.setItem("synergy-v1", JSON.stringify(log));
      toast("Decision saved");
    } catch {
      toast("Session only · Export log before leaving");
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
  const data = db.metrics
    .filter((r) => r.source === s)
    .sort((a, b) => a.WAPE_pct - b.WAPE_pct);
  return table(
    s === "KR" ? "SeoulTech · Mirae Hall (Day-ahead)" : "CU-BEMS Bangkok · Floor 4 Lighting (Day-ahead)",
    ["Day-ahead model", "Test samples", "MAE", "WAPE"],
    data.map((r, i) => [
      i ? names[r.method] : "<strong>" + names[r.method] + " (Winner)</strong>",
      r.n,
      fmt(+r.MAE, 3),
      fmt(+r.WAPE_pct) + "%",
    ])
  );
}

function forecasts() {
  return (
    heading(
      "Hourly day-ahead model benchmarks",
      "Held-out chronological evaluation on separate hourly reference datasets (SeoulTech & CU-BEMS)."
    ) +
    `<div class="duo">${bench("KR")}${bench("TH")}</div><article class="panel copy"><h2>Honest baseline comparison</h2><p>At SeoulTech Mirae Hall, gradient boosting reduced WAPE by 2.69 percentage points vs. previous-day repeat (15.84% vs 18.53%). On CU-BEMS Bangkok Floor 4 lighting, the historical zone-weekday-hour median outperformed gradient boosting (39.05% vs 44.95% WAPE). Synergy always reports when a simpler baseline wins.</p><p style="margin-top:8px"><a href="#import">Test your own interval meter CSV →</a></p></article>`
  );
}

let sim = { building: "B11", minutes: 30, share: 10, days: 10, ef: "" };
function simulator() {
  return (
    heading(
      "EIU lighting schedule reference lab",
      "Eastern International University (2023 Table 4) · Separate Vietnamese published building assumptions"
    ) +
    `<div class="duo"><article class="panel copy"><h2>Lighting schedule parameters</h2><label style="margin-top:10px">Building<select id="building" onchange="calc()">${list(
      db.lights.map((r) => r.building),
      sim.building
    )}</select></label>${[
      ["minutes", "Minutes curtailed per day", 180],
      ["share", "Eligible lighting load (%)", 100],
      ["days", "Operating days per month", 26],
    ]
      .map(
        ([k, n, m]) =>
          `<label style="margin-top:10px">${n} <output id="o${k}" style="float:right;color:var(--teal);font-weight:700"></output><input id="${k}" type="range" min="0" max="${m}" value="${sim[k]}" oninput="calc()"></label>`
      )
      .join("")}<label style="margin-top:10px">Grid factor (kg CO₂/kWh)<input id="ef" type="number" min="0" step="any" value="${sim.ef}" placeholder="Enter reported nonnegative factor" oninput="calc()"></label></article><article class="panel copy"><h2>Estimated monthly savings</h2><div id="impact" style="margin-top:12px"></div><p style="margin-top:12px">Exclude occupied classrooms and emergency egress lighting. Confirm with pre/post circuit measurements.</p></article></div>`
  );
}

function calc() {
  const r = db.lights.find((r) => r.building === $("#building").value);
  $("#days").max = r.days_month;
  for (const k of ["minutes", "share", "days"]) {
    $("#o" + k).textContent = sim[k] = +$("#" + k).value;
  }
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
  $("#impact").innerHTML = `<h1>${fmt(sim.energy)} kWh / month</h1><h3 style="margin-top:6px">${sim.carbon === null ? "Enter a reported nonnegative grid factor to compute CO₂." : fmt(sim.carbon) + " kg CO₂"}</h3><p style="margin-top:8px">${r.lights} luminaires · ${fmt(r.full_load_kwh_day / r.hours_day)} kW full load × ${sim.share}% × ${sim.minutes} min ÷ 60 × ${sim.days} days.</p>`;
}

let result, imported;
function importPage() {
  return (
    heading(
      "Import interval meter CSV",
      "Train and backtest a chronological 24-hour Ridge regression vs. lag baselines locally in browser memory."
    ) +
    `<article class="panel copy"><h2>Interval energy · UTC+7</h2><p>Upload ≥35 full days from a single meter (15, 30 or 60-minute intervals in kWh with ISO timestamps ending in <code>+07:00</code>). Processed strictly in RAM.</p><div class="controls" style="margin-top:12px"><input type="file" accept=".csv" aria-label="Meter CSV file" onchange="readMeter(this.files[0])"><a class="btn" href="data/sample.csv" download="sample.csv">Download CU-BEMS Zone 3 sample ${I("download")}</a></div><p id="error" role="alert"></p></article><div id="training" style="margin-top:14px"></div>`
  );
}

async function readMeter(file) {
  if (!file) return;
  result = null;
  $("#training").innerHTML = "";
  $("#error").textContent = "";
  try {
    if (file.size > 25000000) throw Error("Choose a file under 25 MB.");
    const data = importMeters(await file.text());
    if (data.size !== 1) throw Error("Select a single meter per file.");
    imported = [...data.keys()][0];
    result = trainLocal([...data.values()][0]);
    if (page === "import") showImport();
  } catch (e) {
    if (page === "import") $("#error").textContent = e.message;
  }
}

function showImport() {
  const r = result;
  $("#training").innerHTML =
    `<article class="panel copy" style="margin-bottom:14px"><h2>${escapeHtml(imported)} · Winner: ${escapeHtml(r.best.name)}</h2><p>${r.valid} complete hours · Selected by validation MAE · Final held-out week WAPE: ${Number.isFinite(r.best.wape) ? fmt(r.best.wape) + "%" : "unavailable"}</p>${r.review ? '<div class="callout warn-box">High held-out error (WAPE ≥ 30% or test MAE &gt; 1.5× validation). Check schedule shifts before operational reliance.</div>' : ""}</article>` +
    table(
      "Next 24 hours · " + r.day,
      ["Local time", "Forecast (kWh)", "10th–90th empirical lower", "10th–90th empirical upper"],
      r.forecasts.map((row) => [
        row[0].slice(11, 16),
        ...row.slice(1, 4).map((x) => fmt(x, 3)),
      ])
    );
}

function sources() {
  return (
    heading(
      "Data sources, attribution & licenses",
      "Synergy · Global Net-Zero AI Co-Lab & Hackathon 2026 · Team 06 (VKU · JNU · KMUTNB)"
    ) +
    `<article class="panel copy">
      <h2>107 Campus Building Outlines · OpenStreetMap (ODbL 1.0)</h2>
      <p>Building footprints in <code>data/buildings.geojson</code> (12 VKU, 56 JNU, 39 KMUTNB = 107 unique closed ways) and the derived analyst subdivision <code>data/VKU-north-wing.geojson</code> (excluded from the 107 count) are © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a> under <a href="https://opendatacommons.org/licenses/odbl/1-0/" target="_blank" rel="noreferrer">ODbL 1.0</a>. OSM edit timestamps are not field survey dates; rotated bounding boxes are not surveyed wall dimensions; outlines do not correspond to 107 sub-meters.</p>
      <h2 style="margin-top:14px">National Grid Emission Factors</h2>
      <p><b>Vietnam:</b> 0.6592 kg CO₂/kWh (2023 Department of Climate Change / <a href="https://quacert.gov.vn/tin-tuc/chi-tiet/2539" target="_blank" rel="noreferrer">Quacert</a>) and 0.6187 kg CO₂/kWh (2026 Ministry of Agriculture and Environment Official Letter No. 11232/BNNMT-BĐKH). <b>South Korea:</b> 0.4173 kg CO₂e/kWh (2023 <a href="https://mcee.go.kr/home/web/board/read.do?boardId=1829260&boardMasterId=939&menuId=10598" target="_blank" rel="noreferrer">Ministry of Climate, Energy and Environment</a>, applied as historical proxy to 2026 load). <b>Thailand:</b> 0.5562 kg CO₂/kWh (2026 Thailand Greenhouse Gas Management Organization Mitigation Project EF).</p>
      <h2 style="margin-top:14px">Reference Benchmark Datasets (Kept Separate from Campus Baselines)</h2>
      <p><b>CU-BEMS Bangkok:</b> <a href="https://www.nature.com/articles/s41597-020-00582-3" target="_blank" rel="noreferrer">Pipattanasomporn et al. (2020)</a>, Floor 4 lighting, Dec 2019. <b>SeoulTech Mirae Hall:</b> <a href="https://data.mendeley.com/datasets/cmt3nd67fg/1" target="_blank" rel="noreferrer">Hyuk-Yoon Kwon (2025)</a>, CC BY 4.0, shown in source TotalLoad scale. <b>EIU Vietnam:</b> <a href="https://eiusc.eiu.edu.vn/wp-content/uploads/2024/04/EIUSRC_2023_Posted.pdf#page=148" target="_blank" rel="noreferrer">EIU Sustainability Report 2023 Table 4</a>.</p>
    </article>`
  );
}

function exportPage() {
  if (isPlanner()) return exportPlan();
  let data;
  if (page === "overview") {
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
  } else if (page === "actions") {
    data = [
      ["Date/zone", "Hour", "Actual", "Forecast", "Threshold", "Decision", "Notes", "Saved UTC"],
      ...filtered().map((i) => [...db.events[i], log[i]?.decision, log[i]?.note, log[i]?.time]),
    ];
  } else if (page === "forecasts") {
    data = [Object.keys(db.metrics[0]), ...db.metrics.map((r) => Object.values(r))];
  } else if (page === "simulator") {
    data = [
      ["Building", "Minutes", "Load percent", "Days", "kg CO2 per kWh", "Estimated kWh", "Estimated kg CO2"],
      [sim.building, sim.minutes, sim.share, sim.days, sim.ef, sim.energy, sim.carbon],
    ];
  } else if (page === "import") {
    if (!result) return toast("Import a meter file first");
    data = [["Time", "Forecast", "Lower", "Upper", "Previous day", "Previous week"], ...result.forecasts];
  } else {
    data = [["Site", "Dataset"], ...Object.entries(sites)];
  }
  downloadRows("synergy-" + page, data);
}

// Progressive color-deepening sliders across Workspace views
const campusSliderHue = { vku: 355, jnu: 208, kmutnb: 18 };
function syncWsRangeTone(input) {
  if (!input || input.type !== "range") return;
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const val = Number(input.value) || 0;
  const ratio = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
  const hue = isPlanner() && campusSliderHue[active] ? campusSliderHue[active] : 136;
  const sat = Math.round(48 + ratio * 28);
  const light = Math.round(66 - ratio * 46);
  input.style.setProperty("--range-pct", `${(ratio * 100).toFixed(2)}%`);
  input.style.setProperty("--range-start", `hsl(${hue}, 48%, 76%)`);
  input.style.setProperty("--range-end", `hsl(${hue}, ${sat}%, ${light}%)`);
  input.style.setProperty("--range-glow", `hsla(${hue}, 64%, ${Math.max(20, light)}%, ${(0.16 + ratio * 0.32).toFixed(2)})`);
}

function syncAllWsRanges() {
  document.querySelectorAll('input[type="range"]').forEach(syncWsRangeTone);
}

document.addEventListener("input", (e) => {
  if (e.target && e.target.type === "range") syncWsRangeTone(e.target);
});

const _origRender = render;
render = function () {
  _origRender();
  requestAnimationFrame(syncAllWsRanges);
};

// Circular Scroll-Progress Back-to-Top Button
(function initWsBackTop() {
  const btn = document.getElementById("syn-backtop");
  if (!btn) return;
  const sync = () => {
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    btn.style.setProperty("--scroll-p", p.toFixed(4));
    btn.classList.toggle("is-visible", window.scrollY > 120);
  };
  window.addEventListener("scroll", sync, { passive: true });
  window.addEventListener("resize", sync, { passive: true });
  window.addEventListener("hashchange", () => requestAnimationFrame(sync));
  btn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  sync();
})();

window.onhashchange = navigate;
navigate();
