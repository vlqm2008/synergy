import { campusRecords } from "./campus-data.js";
import { modelProfiles } from "./model-profiles.js";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
const intFmt = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });
const carbon = new Intl.NumberFormat("en-US", { maximumFractionDigits: 3 });

const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const fullMonths = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

// Audited dataset boundaries & forecast backtest metadata (exact match with energy.js & README)
const notes = {
  vku: {
    badge: "Reported campus totals",
    shortBadge: "Reported 2024",
    kind: "reported",
    wapeText: "15.2% WAPE · 10 test mo",
    fcMethod: "Last-month repeat · 15.23% WAPE across 10 chronological test months",
    fcNextLabel: "Jan 2025",
    computeForecast: (d) => d.load[d.load.length - 1],
    scope: "All-campus electricity for VKU in Da Nang (2024). Supports month-to-month comparison across the institution.",
    limit: "The meter boundary covers the whole institution. A room-level saving needs its own pilot circuit measurement."
  },
  jnu: {
    badge: "Reported · Partial (8 mo)",
    shortBadge: "Partial · 8 mo",
    kind: "partial",
    wapeText: "8.7% WAPE · 6 test mo",
    fcMethod: "Expanding daily mean · 8.69% WAPE across 6 chronological test months",
    fcNextLabel: "Sep 2026",
    computeForecast: (d) => {
      const totalLoad = d.load.reduce((a, b) => a + b, 0);
      const totalDays = d.days.slice(0, d.load.length).reduce((a, b) => a + b, 0);
      return Math.round((totalLoad / totalDays) * 30); // Sep has 30 days
    },
    scope: "Ara Lot 1 readings from Jeju (Jan–Aug 2026). One lot ID appears with two street addresses.",
    limit: "Sep–Dec 2026 are unrecorded gaps and are never annualized. Confirm the meter boundary across both addresses."
  },
  kmutnb: {
    badge: "Simulated 3-building load",
    shortBadge: "Simulated 2024",
    kind: "simulated",
    wapeText: "19.3% WAPE · 10 test mo",
    fcMethod: "Last-month repeat · 19.32% WAPE across 10 simulated test months",
    fcNextLabel: "Jan 2025",
    computeForecast: (d) => Math.round(d.load[d.load.length - 1]),
    scope: "Synthetic Bangkok scenario for three buildings (B001 Academic, B002 Lab, B003 Office · 27,000 m²).",
    limit: "Synthetic dataset for scenario testing only. Collect metered utility records to assess actual KMUTNB consumption."
  }
};

const modeCopy = {
  lighting: {
    name: "Lighting retrofit",
    layer: "Lighting circuit · Scenario",
    afterTag: "SCENARIO · LED Retrofit",
    prompt: "Replace higher-wattage lamps with efficient LEDs across a reported operating schedule.",
    verify: "Confirm lamp wattage and runtime, then meter the pilot circuit on matched occupied days before and after replacing lamps."
  },
  heat: {
    name: "Hotter month",
    layer: "Cooling stress · Scenario",
    afterTag: "SCENARIO · +°C Month",
    prompt: "Apply warming (+°C) and an explicit cooling sensitivity to one recorded month.",
    verify: "Pair monthly electricity and temperature records. Check occupancy and cooling schedules before attributing load shifts to heat."
  },
  reuse: {
    name: "Equipment reuse",
    layer: "Circular ledger · Scenario",
    afterTag: "SCENARIO · Circular Ledger",
    prompt: "Allocate 100 existing fixtures across keeping in service, reuse elsewhere, and recycling.",
    verify: "Count and tag fixtures physically. Confirm whether each unit stays in service, moves to secondary spaces, or ships for recycling."
  }
};

const modeCopyVi = {
  lighting: {
    name: "Thay đèn LED tiết kiệm điện",
    layer: "Mạch chiếu sáng · Kịch bản",
    afterTag: "KỊCH BẢN · Thay đèn LED",
    prompt: "Thay bóng công suất cao bằng đèn LED hiệu suất cao theo lịch vận hành đã báo cáo.",
    verify: "Xác nhận công suất bóng (W) và giờ bật thực tế, sau đó đo công tơ phụ trên mạch thí điểm trước và sau khi thay."
  },
  heat: {
    name: "Kịch bản tháng nóng hơn",
    layer: "Tải làm mát · Kịch bản",
    afterTag: "KỊCH BẢN · +°C",
    prompt: "Áp mức tăng nhiệt độ (+°C) và độ nhạy làm mát giả định cho một tháng đã ghi nhận.",
    verify: "Đối chiếu hóa đơn điện tháng với nhiệt độ trung bình, đồng thời kiểm tra lịch học và lịch bật điều hòa."
  },
  reuse: {
    name: "Tái sử dụng thiết bị",
    layer: "Kiểm kê tuần hoàn · Kịch bản",
    afterTag: "KỊCH BẢN · Tuần hoàn",
    prompt: "Phân bổ 100 bộ đèn hiện hữu cho các hướng: giữ lại vận hành, điều chuyển tái sử dụng và gửi tái chế.",
    verify: "Kiểm đếm và gắn nhãn thực tế từng bộ đèn để xác nhận số lượng giữ lại, điều chuyển nội bộ hoặc bàn giao tái chế."
  }
};

const isViLang = () => globalThis.SynergyI18n?.getLang?.() === "vi";
const activeModeCopy = (m = mode) => (isViLang() ? modeCopyVi[m] : modeCopy[m]);

const defaults = {
  lighting: { count: 100, before: 40, after: 24, hours: 2000 },
  heat: { delta: 2, sensitivity: 45, month: 4 },
  reuse: { keep: 60, elsewhere: 20 }
};

const experiments = Object.fromEntries(
  Object.entries(defaults).map(([key, value]) => [key, { ...value }])
);

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const getVisuals = () =>
  typeof campusVisuals !== "undefined" ? campusVisuals : globalThis.campusVisuals;
let campus = campusRecords[0];
let mode = "lighting";
let shiftPct = 50;
let model = null;
let heroClips = null; // set once the hero videos are wired up
let summary = null;
let resultTween = null;

function period(d) {
  return `January–${fullMonths[d.load.length - 1]} ${d.year}`;
}

function buildWorkspaceLinks() {
  const vLight = experiments.lighting;
  const planParams = new URLSearchParams({
    campus: campus.id,
    from: "lab",
    mode,
    count: String(vLight.count),
    before: String(vLight.before),
    after: String(vLight.after),
    hours: String(vLight.hours)
  });
  if (mode === "heat") {
    planParams.set("heatMonth", String(experiments.heat.month));
    planParams.set("heatDelta", String(experiments.heat.delta));
    planParams.set("heatSens", String(experiments.heat.sensitivity));
  }
  if (mode === "reuse") {
    planParams.set("keep", String(experiments.reuse.keep));
    planParams.set("elsewhere", String(experiments.reuse.elsewhere));
  }

  $$("[data-workspace]").forEach((a) => {
    a.href = `./workspace.html#home?campus=${campus.id}`;
  });
  $$("[data-workspace-audit]").forEach((a) => {
    a.href = `./workspace.html#audit?campus=${campus.id}`;
  });
  $$("[data-workspace-plan]").forEach((a) => {
    a.href = `./workspace.html#plan?${planParams.toString()}`;
  });
  $$("[data-workspace-report]").forEach((a) => {
    a.href = `./workspace.html#report?campus=${campus.id}`;
  });

  // Workspace imports explicit scenario parameters on navigation only.
}

function showCampusPhotos() {
  const visuals = getVisuals();
  const host = $("#field-places");
  if (!visuals || !host) return;
  const cards = Object.entries(visuals).map(([key, photo]) => ({ key, ...photo }));
  host.innerHTML = cards
    .map(
      (photo) => `
    <article class="field-place" data-place-campus="${photo.key}">
      <figure><img class="field-place-photo" src="${photo.asset}" alt="${photo.alt}" loading="lazy" width="1080" height="720"></figure>
      <div class="formal-crest-medallion" aria-hidden="true">
        <img class="field-place-logo" src="./assets/logos/${photo.key}-logo.png" alt="" loading="lazy">
      </div>
      <div class="field-place-body">
        <p class="eyebrow">${photo.location}</p>
        <h3>${photo.name}</h3>
        <p>${photo.status}</p>
        <div class="field-place-links">
          <a class="button button-paper button-sm" data-lab-campus="${photo.key}" href="#lab">Test ${photo.name}</a>
        </div>
      </div>
    </article>`
    )
    .join("");
  $$("[data-lab-campus]").forEach((link) =>
    link.addEventListener("click", () => setCampus(link.dataset.labCampus))
  );
}

function classifyNetZeroTier(val, maxVal, isPeak = false) {
  if (isPeak || val >= maxVal * 0.86) return "high";
  if (val <= maxVal * 0.70) return "low";
  return "mid";
}

function updateMonthReadout(index, isForecast = false) {
  const meta = notes[campus.id];
  const maxVal = Math.max(...campus.load);
  const peakIdx = campus.load.indexOf(maxVal);
  const readoutEl = $("#month-readout");
  if (isForecast) {
    const fcVal = meta.computeForecast(campus);
    if (readoutEl) {
      readoutEl.dataset.nzTier = "mid";
      readoutEl.textContent = `Forecast ${meta.fcNextLabel} · ${intFmt.format(fcVal)} kWh (${meta.wapeText})`;
    }
  } else {
    const val = campus.load[index];
    const tier = classifyNetZeroTier(val, maxVal, index === peakIdx);
    const tag = index === peakIdx ? " · Peak Alert" : tier === "low" ? " · Low-Carbon" : " · Moderate";
    if (readoutEl) {
      readoutEl.dataset.nzTier = tier;
      readoutEl.textContent = `${monthNames[index]} ${campus.year} · ${intFmt.format(val)} kWh${tag}`;
    }
  }
  $$("#chart button").forEach((button) => {
    const activeMatch = isForecast
      ? button.dataset.forecast === "true"
      : !button.dataset.forecast && Number(button.dataset.month) === index;
    button.setAttribute("aria-pressed", String(activeMatch));
    button.classList.toggle("is-month", activeMatch);
  });
}

const CAMPUS_LABELS = { vku: "VKU · Da Nang", jnu: "JNU Ara · Jeju", kmutnb: "KMUTNB · Bangkok" };
const METER_SCOPE = {
  en: { vku: "Whole campus", jnu: "Ara Lot 1 site meter", kmutnb: "Three simulated buildings" },
  vi: { vku: "Toàn khuôn viên", jnu: "Công tơ lô Ara Lot 1", kmutnb: "Ba tòa nhà mô phỏng" }
};

function setCampus(id) {
  const match = campusRecords.find((record) => record.id === id);
  if (!match) return;
  const isSwitch = campus && campus.id !== id;
  campus = match;
  const metadata = notes[campus.id];

  $("#campus-url-status").hidden = true;
  const evidenceEl = $("#campus-evidence");
  evidenceEl.hidden = false;
  $("#campus-experiment").hidden = false;
  const modelStageEl = $("#model-stage");
  if (modelStageEl) modelStageEl.dataset.modelCampus = id;

  if (isSwitch) {
    [evidenceEl, modelStageEl].forEach((el) => {
      if (!el) return;
      el.classList.remove("is-campus-switching");
      void el.offsetWidth;
      el.classList.add("is-campus-switching");
    });
  }

  const poster = $(".model-poster");
  if (poster) {
    poster.src = `./field/assets/model-${id}.webp`;
    poster.hidden = false;
  }
  model?.setCampus(id);
  heroClips?.show(id);

  const url = new URL(location.href);
  if (url.searchParams.has("campus") && url.searchParams.get("campus") !== id) {
    url.searchParams.set("campus", id);
    history.replaceState(null, "", url);
  }

  // Sync all campus switch buttons & hero rail
  $$("[data-campus]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.campus === campus.id))
  );
  $$("[data-rail-campus]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.railCampus === campus.id))
  );

  const totalKwh = campus.load.reduce((sum, v) => sum + v, 0);
  const totalDays = campus.days.slice(0, campus.load.length).reduce((sum, v) => sum + v, 0);
  const dailyAvg = Math.round(totalKwh / Math.max(1, totalDays));
  const maxVal = Math.max(...campus.load);
  const peakIdx = campus.load.indexOf(maxVal);
  const isVi = globalThis.SynergyI18n?.getLang?.() === "vi";
  const viNotes = {
    vku: {
      badge: "Tổng điện thực tế toàn trường",
      shortBadge: "Thực tế 2024",
      scope: "Điện năng tiêu thụ toàn khuôn viên VKU tại Đà Nẵng (12 tháng năm 2024), phục vụ so sánh theo tháng ở cấp toàn trường.",
      limit: "Ranh giới công tơ phủ toàn trường. Tiết kiệm ở từng phòng/tòa cần đo kiểm riêng trên mạch thí điểm.",
      fcMethod: "Lặp lại tháng gần nhất · Sai số 15.2% WAPE trên 10 tháng kiểm thử theo thời gian"
    },
    jnu: {
      badge: "Dữ liệu thực tế (thiếu 4 tháng)",
      shortBadge: "Thiếu kỳ · 8 tháng",
      scope: "8 tháng thực tế (Tháng 1–8/2026) tại JNU Ara Lot 1, Jeju. Các tháng 9–12/2026 để trống minh bạch, không nội suy thành cả năm.",
      limit: "Không nội suy 8 tháng thành 12 tháng. Hai địa chỉ khuôn viên dùng chung một mã lô đo Ara Lot 1.",
      fcMethod: "Trung bình ngày mở rộng · Sai số 8.7% WAPE trên 6 tháng kiểm thử"
    },
    kmutnb: {
      badge: "Kịch bản mô phỏng 3 tòa nhà",
      shortBadge: "Mô phỏng 2024",
      scope: "Kịch bản mô phỏng 3 tòa nhà (B001–B003, 27.000 m²) tại KMUTNB Bangkok dùng làm mẫu đối chiếu phương pháp.",
      limit: "Đây là dữ liệu mô phỏng (không phải hóa đơn thực), dùng để kiểm chứng công thức so sánh kịch bản.",
      fcMethod: "Lặp lại tháng gần nhất · Sai số 19.3% WAPE trên 10 tháng mô phỏng"
    }
  };
  const vn = viNotes[campus.id];

  const avgMonthly = totalKwh / Math.max(1, campus.load.length);
  const peakPct = ((maxVal - avgMonthly) / Math.max(1, avgMonthly)) * 100;
  const campusLabel = (campus.short || campus.id || "").toUpperCase();
  if ($("#anomaly-badge")) {
    $("#anomaly-badge").textContent = isVi
      ? `Kiểm tra tháng cao điểm · ${campusLabel} ${campus.year}`
      : `Peak Check · ${campusLabel} ${campus.year}`;
  }
  if ($("#anomaly-flag")) {
    $("#anomaly-flag").textContent = isVi
      ? `Đỉnh ${monthNames[peakIdx]} ${campus.year}: ${number.format(maxVal)} kWh (${peakPct >= 0 ? "+" : ""}${peakPct.toFixed(1)}% so với TB)`
      : `${fullMonths[peakIdx]} ${campus.year} peak: ${number.format(maxVal)} kWh (${peakPct >= 0 ? "+" : ""}${peakPct.toFixed(1)}% vs avg)`;
  }
  if ($("#anomaly-action")) {
    $("#anomaly-action").innerHTML = isVi
      ? campus.id === "vku"
        ? `Gợi ý kiểm tra: Rà soát lịch điều hòa, mức nhiệt cài đặt và tải giờ trưa trước khi duyệt đầu tư lớn. Phương pháp phát hiện bất thường theo giờ được trình diễn trên dữ liệu <strong>CU-BEMS (Thái Lan)</strong> trong Workspace.`
        : `Gợi ý kiểm tra: Đối chiếu giờ vận hành, mật độ sử dụng và tải làm mát tháng ${monthNames[peakIdx]} với mức trung bình của ${campusLabel} (${number.format(Math.round(avgMonthly))} kWh/tháng). Phương pháp theo giờ trình diễn trên <strong>CU-BEMS (Thái Lan)</strong> trong Workspace.`
      : campus.id === "vku"
        ? `Suggested inspection: Check peak cooling schedules, AC setpoints, and midday loads before approving capital upgrades. Hourly anomaly detection is also demonstrated on <strong>CU-BEMS (Thailand)</strong> benchmark data in Workspace.`
        : `Suggested inspection: Compare ${fullMonths[peakIdx]} operating hours, occupancy, and cooling loads against the ${campusLabel} monthly average (${number.format(Math.round(avgMonthly))} kWh/mo). Hourly interval anomaly method is demonstrated on <strong>CU-BEMS (Thailand)</strong> in Workspace.`;
  }
  const fcVal = metadata.computeForecast(campus);

  $("#data-badge").textContent = isVi && vn ? vn.badge : metadata.badge;
  $("#data-badge").dataset.kind = metadata.kind;
  $("#wape-badge").textContent = metadata.wapeText;
  $("#campus-title").textContent = isVi ? `Điện năng tiêu thụ ${campus.title}` : `${campus.title} electricity use`;
  $("#campus-total").textContent = intFmt.format(totalKwh);
  $("#campus-period").textContent = isVi
    ? `${period(campus)} · ${totalDays} ngày (${intFmt.format(dailyAvg)} kWh/ngày)`
    : `${period(campus)} · ${totalDays} days (${intFmt.format(dailyAvg)} kWh/day)`;
  $("#campus-scope").textContent = isVi && vn ? vn.scope : metadata.scope;
  $("#data-note").textContent = isVi && vn ? vn.limit : metadata.limit;

  $("#fc-month-label").textContent = metadata.fcNextLabel;
  $("#fc-kwh-value").textContent = `${intFmt.format(fcVal)} kWh`;
  $("#fc-method-note").textContent = isVi && vn ? vn.fcMethod : metadata.fcMethod;

  const efByCampus = {
    vku: {
      en: "<strong>Scope-2 grid factor:</strong> 0.6592 kg CO₂/kWh · Vietnam 2023 (DCC / Quacert)",
      vi: "<strong>Hệ số phát thải Scope 2:</strong> 0.6592 kg CO₂/kWh · Việt Nam 2023 (Cục BĐKH / Quacert)"
    },
    jnu: {
      en: "<strong>Scope-2 grid factor:</strong> 0.4173 kg CO₂e/kWh · South Korea 2023 (MCEE)",
      vi: "<strong>Hệ số phát thải Scope 2:</strong> 0.4173 kg CO₂e/kWh · Hàn Quốc 2023 (Bộ MCEE)"
    },
    kmutnb: {
      en: "<strong>Scope-2 grid factor:</strong> 0.5562 kg CO₂/kWh · Thailand 2026 (TGO · illustrative on simulated load)",
      vi: "<strong>Hệ số phát thải Scope 2:</strong> 0.5562 kg CO₂/kWh · Thái Lan 2026 (TGO · minh họa trên tải mô phỏng)"
    }
  };
  if ($("#ef-source-note")) {
    const efLine = efByCampus[campus.id] || efByCampus.vku;
    $("#ef-source-note").innerHTML = isVi ? efLine.vi : efLine.en;
  }
  if ($("#forecast-scope-note")) {
    $("#forecast-scope-note").innerHTML = isVi
      ? `<strong>Phạm vi dự báo thực tế:</strong> Dữ liệu cấp trường là tổng điện theo tháng (dự báo tháng kế tiếp &amp; trung bình kWh/ngày). Dự báo ML 1 ngày trước (24h) được trình diễn trên dữ liệu theo giờ tại <a href="./workspace.html#forecasts">Workspace #forecasts</a>.`
      : `<strong>Forecast scope:</strong> Campus datasets are monthly totals (next-month kWh &amp; daily avg kWh/day). Day-ahead (24h) ML vs. baseline forecasting is demonstrated on hourly reference meters in <a href="./workspace.html#forecasts">Workspace #forecasts</a>.`;
  }

  // Story chapters 1-2 & HUD badges
  const buildingName = isVi ? modelProfiles[id].nameVi : modelProfiles[id].name;
  $("#model-name").textContent = buildingName;
  $("#st-campus").textContent = CAMPUS_LABELS[id];
  $("#st-status").textContent = isVi && vn ? vn.shortBadge : metadata.shortBadge;
  $("#st-period").textContent = isVi ? `Tháng 1–${campus.load.length}/${campus.year}` : period(campus);
  $("#st-scope").textContent = (isVi ? METER_SCOPE.vi : METER_SCOPE.en)[id];
  if ($("#ch2-daily")) $("#ch2-daily").textContent = `${intFmt.format(dailyAvg)} kWh/day`;
  if ($("#ch2-peak")) $("#ch2-peak").textContent = `${monthNames[peakIdx]} · ${intFmt.format(maxVal)} kWh`;
  if ($("#hud-boundary-badge")) $("#hud-boundary-badge").textContent = `${isVi && vn ? vn.shortBadge : metadata.shortBadge} · ~${metadata.wapeText}`;
  if ($("#shift-campus-pill")) $("#shift-campus-pill").textContent = `${campus.title} · ${isVi && vn ? vn.shortBadge : metadata.shortBadge}`;

  // Build 12-or-13-column chart with explicit forecast & unrecorded gap slots
  const chartMax = Math.ceil(Math.max(maxVal, fcVal) / 50000) * 50000;
  const axisFmt = (v) => `${number.format(v / 1000)}k`;
  $("#axis-top").textContent = axisFmt(chartMax);
  $("#axis-mid").textContent = axisFmt(chartMax / 2);

  const slots = [];
  const totalCols = campus.load.length === 12 ? 13 : 12;
  $("#chart").style.setProperty("--cols", String(totalCols));

  const nzPalette = {
    low: "linear-gradient(180deg, #22c55e 0%, #15803d 100%)",
    mid: "linear-gradient(180deg, #fbbf24 0%, #d97706 100%)",
    high: "linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)"
  };

  for (let i = 0; i < 12; i++) {
    if (i < campus.load.length) {
      const val = campus.load[i];
      const isPeak = i === peakIdx;
      const tier = classifyNetZeroTier(val, maxVal, isPeak);
      const ratio = Math.max(0.03, Math.min(1, val / chartMax)).toFixed(4);
      slots.push(
        `<button type="button" class="chart-slot ${isPeak ? "is-peak" : ""}" data-month="${i}" data-nz-tier="${tier}" aria-pressed="${isPeak}" aria-label="${monthNames[i]} ${campus.year}, ${intFmt.format(val)} kilowatt hours${isPeak ? ", peak month" : ""}" style="--bar:${ratio}; --bar-color:${nzPalette[tier]}"><span class="bar" aria-hidden="true"></span><span class="chart-month">${monthNames[i]}</span></button>`
      );
    } else if (i === campus.load.length) {
      // Immediate next-month forecast slot for partial-year series (JNU Sep 2026)
      const ratio = Math.max(0.03, Math.min(1, fcVal / chartMax)).toFixed(4);
      slots.push(
        `<button type="button" class="chart-slot is-forecast" data-forecast="true" data-nz-tier="mid" aria-pressed="false" aria-label="Forecast ${metadata.fcNextLabel}, ${intFmt.format(fcVal)} kilowatt hours" style="--bar:${ratio}"><span class="bar" aria-hidden="true"></span><span class="chart-month">${monthNames[i]}*</span></button>`
      );
    } else {
      slots.push(
        `<div class="chart-slot" data-empty title="${monthNames[i]} ${campus.year} unrecorded gap (not annualized)"><span class="bar" aria-hidden="true"></span><span class="chart-month">${monthNames[i]}</span><span class="sr-only">${monthNames[i]} unrecorded gap</span></div>`
      );
    }
  }
  if (campus.load.length === 12) {
    const ratio = Math.max(0.03, Math.min(1, fcVal / chartMax)).toFixed(4);
    slots.push(
      `<button type="button" class="chart-slot is-forecast" data-forecast="true" data-nz-tier="mid" aria-pressed="false" aria-label="Forecast ${metadata.fcNextLabel}, ${intFmt.format(fcVal)} kilowatt hours" style="--bar:${ratio}"><span class="bar" aria-hidden="true"></span><span class="chart-month">Fcst</span></button>`
    );
  }
  $("#chart").innerHTML = slots.join("");

  $$("#chart button").forEach((button) => {
    const isFc = button.dataset.forecast === "true";
    const idx = Number(button.dataset.month);
    const handler = () => updateMonthReadout(idx, isFc);
    button.addEventListener("pointerenter", handler);
    button.addEventListener("focus", handler);
    button.addEventListener("click", handler);
  });
  updateMonthReadout(peakIdx, false);

  // Populate accessible monthly readings table with Net-Zero intensity indicators
  const tbody = $("#evidence-table-body");
  if (tbody) {
    tbody.innerHTML =
      campus.load
        .map((val, i) => {
          const tier = classifyNetZeroTier(val, maxVal, i === peakIdx);
          return `<tr data-nz-row="${tier}"><th scope="row">${monthNames[i]} ${campus.year}</th><td class="num nz-cell-${tier}">${intFmt.format(val)}</td><td class="num">${intFmt.format(val / campus.days[i])}</td></tr>`;
        })
        .join("") +
      `<tr data-nz-row="mid"><th scope="row">${metadata.fcNextLabel} (Forecast · ${metadata.wapeText})</th><td class="num nz-cell-mid">${intFmt.format(fcVal)}</td><td class="num">—</td></tr>`;
  }

  if (!reduced.matches && globalThis.gsap) {
    gsap.fromTo(
      "#chart button .bar",
      { scaleY: 0.15, opacity: 0.45 },
      { scaleY: 1, opacity: 1, duration: 0.48, stagger: 0.02, ease: "power3.out", overwrite: true }
    );
  }

  experiments.heat.month = Math.min(experiments.heat.month, campus.load.length - 1);
  renderExperiment();
}

function syncRangeTone(input) {
  if (!input || input.type !== "range") return;
  const min = Number(input.min) || 0;
  const max = Number(input.max) || 100;
  const val = Number(input.value) || 0;
  const ratio = max > min ? Math.max(0, Math.min(1, (val - min) / (max - min))) : 0;
  const sat = Math.round(42 + ratio * 24);
  const light = Math.round(62 - ratio * 49); // 62% light sage -> 13% Deep Forest (#0D2614)
  const endColor = `hsl(136, ${sat}%, ${light}%)`;
  input.style.setProperty("--range-pct", `${(ratio * 100).toFixed(2)}%`);
  input.style.setProperty("--range-start", "hsl(136, 44%, 74%)");
  input.style.setProperty("--range-end", endColor);
  input.style.setProperty("--range-glow", `hsla(136, 58%, ${Math.max(16, light)}%, ${(0.18 + ratio * 0.34).toFixed(2)})`);
  const out = document.getElementById(input.id + "-out");
  if (out) {
    out.style.setProperty("--out-bg", `hsla(136, ${sat}%, ${Math.max(15, light)}%, ${(0.1 + ratio * 0.85).toFixed(2)})`);
    out.style.setProperty("--out-ink", ratio > 0.48 ? "#FFFFFF" : "#0D2614");
  }
}

function syncAllRangeTones(root = document) {
  root.querySelectorAll('.exp-field input[type="range"]').forEach(syncRangeTone);
}

function rangeField(id, label, val, min, max, step, unit) {
  return `<div class="exp-field">
    <label for="${id}"><span>${label}</span><output id="${id}-out" for="${id}" class="tabular">${number.format(val)}${unit}</output></label>
    <input type="range" id="${id}" name="${id}" min="${min}" max="${max}" step="${step}" value="${val}" data-unit="${unit}">
  </div>`;
}

function controlsMarkup() {
  const v = experiments[mode];
  const vi = isViLang();
  if (mode === "lighting") {
    return (
      `<div class="fixture-presets" role="group" aria-label="Quick fixture scale presets">
        <button type="button" data-fixture-preset="100" aria-pressed="${v.count === 100}">${vi ? "100 bộ đèn (Thí điểm)" : "100 fixtures (Pilot)"}</button>
        <button type="button" data-fixture-preset="1000" aria-pressed="${v.count === 1000}">${vi ? "1,000 bộ đèn (Nhân rộng)" : "1,000 fixtures (Scale)"}</button>
      </div>` +
      rangeField("count", vi ? "Số bộ đèn thay mới" : "Fixtures retrofitted", v.count, 0, 1500, 10, "") +
      rangeField("before", vi ? "Công suất đèn cũ" : "Existing fixture power", v.before, 20, 80, 2, " W") +
      rangeField("after", vi ? "Công suất đèn LED mới" : "Retrofit LED power", v.after, 8, 40, 2, " W") +
      rangeField("hours", vi ? "Số giờ bật trong kỳ" : "Operating hours in period", v.hours, 0, 4000, 100, " h")
    );
  }
  if (mode === "heat") {
    return (
      `<label class="exp-field"><span>${vi ? "Tháng đối chiếu" : "Recorded month"}</span><select name="month">
        ${campus.load
          .map((_, i) => `<option value="${i}" ${i === v.month ? "selected" : ""}>${vi ? `${monthNames[i]} ${campus.year}` : `${fullMonths[i]} ${campus.year}`}</option>`)
          .join("")}
      </select></label>` +
      rangeField("delta", vi ? "Mức tăng nhiệt độ (+°C)" : "Temperature increase (+°C)", v.delta, 0, 6, 0.5, " °C") +
      rangeField("sensitivity", vi ? "Độ nhạy làm mát giả định" : "Assumed cooling sensitivity", v.sensitivity, 0, 120, 5, " kWh/day/°C")
    );
  }
  return (
    rangeField("keep", vi ? "Giữ lại vận hành" : "Keep in service", v.keep, 0, 100, 1, vi ? " bộ" : " fixtures") +
    rangeField("elsewhere", vi ? "Điều chuyển tái sử dụng" : "Reuse elsewhere", v.elsewhere, 0, 100 - v.keep, 1, vi ? " bộ" : " fixtures")
  );
}

function summarize() {
  const v = experiments[mode];
  const vi = isViLang();
  const simulated = notes[campus.id].kind === "simulated"; const baseTotal = campus.load.reduce((a, b) => a + b, 0);

  if (mode === "lighting") {
    const deltaW = Math.max(0, v.before - v.after);
    const kwh = (v.count * deltaW * v.hours) / 1000;
    const avoidedTonnes = campus.ef ? (kwh * campus.ef.value) / 1000 : null;
    const baseTonnes = campus.ef ? (baseTotal * campus.ef.value) / 1000 : null;
    const carbonShort = avoidedTonnes != null
      ? vi ? `Ước tính −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} (Scope 2)` : `Est. −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} (Scope 2)`
      : vi ? "Chưa gán hệ số EF" : "Grid EF unset";
    const emissionsNote = avoidedTonnes != null ? ` · ${carbonShort}` : vi ? " · Chưa có hệ số phát thải lưới" : " · Grid factor unavailable";
    return {
      label: vi ? "Điện năng tiết kiệm tiềm năng (mô phỏng)" : "Potential electricity saved (modeled)",
      amount: kwh,
      unit: "kWh",
      hudImpact: vi ? `Ước tính −${number.format(kwh)} kWh (tiềm năng)` : `Est. −${number.format(kwh)} kWh (potential)`,
      result: vi ? `Ước tính −${number.format(kwh)} kWh (tiềm năng, chưa xác minh)${emissionsNote}` : `Est. −${number.format(kwh)} kWh (potential, not verified)${emissionsNote}`,
      formula: `${v.count} fixtures × (${v.before} − ${Math.min(v.before, v.after)}) W × ${intFmt.format(v.hours)} h ÷ 1,000 = ${number.format(kwh)} kWh.`,
      carbonShort,
      beforeEyebrow: vi ? `TRƯỚC · MẠCH NỀN ${v.before} W` : `BEFORE · ${v.before} W BASELINE CIRCUIT`,
      beforeMain: `${intFmt.format(baseTotal)} kWh`,
      beforeSub: baseTonnes != null ? `${simulated ? (vi ? "Nền mô phỏng" : "Simulated baseline") : vi ? "Nền ghi nhận" : "Reported baseline"} · ${number.format(baseTonnes)} t ${campus.ef.gasBasis}` : vi ? "Điện nền kỳ ghi nhận" : "Reported campus period baseline",
      afterEyebrow: vi ? `KỊCH BẢN · ĐÈN LED ${Math.min(v.before, v.after)} W` : `SCENARIO · ${Math.min(v.before, v.after)} W LED RETROFIT`,
      afterMain: `${intFmt.format(Math.max(0, baseTotal - kwh))} kWh`,
      afterSub: `${vi ? "Ước tính" : "Est."} −${number.format(kwh)} kWh (${avoidedTonnes != null ? `−${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} · ${vi ? "tiềm năng" : "potential"}` : vi ? "Chưa gán EF" : "EF unset"})`,
      deltaChip: `${vi ? "Ước tính" : "Est."} −${number.format(kwh)} kWh`,
      carbonChip: avoidedTonnes != null ? `${vi ? "Ước tính" : "Est."} −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis}` : vi ? "Chưa gán EF" : "Factor unset",
      cues: { mode, amount: kwh, count: v.count, before: v.before, after: v.after }
    };
  }

  if (mode === "heat") {
    const days = campus.days[v.month];
    const added = v.delta * v.sensitivity * days;
    const monthBase = campus.load[v.month];
    const addedTonnes = campus.ef ? (added * campus.ef.value) / 1000 : null;
    const carbonShort = addedTonnes != null ? `+${carbon.format(addedTonnes)} t ${campus.ef.gasBasis}` : vi ? "Chưa gán EF" : "Grid EF unset";
    return {
      label: vi ? "Điện làm mát tăng thêm (mô phỏng)" : "Additional cooling electricity (modeled)",
      amount: added,
      unit: "kWh",
      result: vi ? `+${number.format(added)} kWh tăng thêm trong ${monthNames[v.month]}` : `+${number.format(added)} kWh added in ${fullMonths[v.month]}`,
      formula: `+${v.delta} °C × ${v.sensitivity} kWh/day/°C × ${days} days = +${number.format(added)} kWh (${fullMonths[v.month]} shifts from ${intFmt.format(monthBase)} to ${intFmt.format(monthBase + added)} kWh).`,
      carbonShort,
      beforeEyebrow: `${simulated ? (vi ? "MÔ PHỎNG" : "SIMULATED") : vi ? "GHI NHẬN" : "RECORDED"} · ${monthNames[v.month].toUpperCase()} ${campus.year}`,
      beforeMain: `${intFmt.format(monthBase)} kWh`,
      beforeSub: simulated ? (vi ? "Nền tháng mô phỏng" : "Simulated monthly baseline") : vi ? `${days} ngày · nền tháng thực tế` : `${days} calendar days · observed month baseline`,
      afterEyebrow: vi ? `MÔ PHỎNG · NÓNG HƠN +${v.delta} °C` : `STRESSED · +${v.delta} °C WARMER MONTH`,
      afterMain: `${intFmt.format(monthBase + added)} kWh`,
      afterSub: `+${number.format(added)} kWh (${carbonShort})`,
      deltaChip: `+${number.format(added)} kWh`,
      carbonChip: carbonShort,
      cues: { mode, amount: added, delta: v.delta }
    };
  }

  const recycled = Math.max(0, 100 - v.keep - v.elsewhere);
  const keptOrReused = v.keep + v.elsewhere;
  return {
    label: vi ? "Bộ đèn giữ lại hoặc tái sử dụng" : "Fixtures kept or reused",
    amount: keptOrReused,
    unit: vi ? "/ 100 bộ" : "of 100",
    result: vi
      ? `${keptOrReused}/100 bộ đèn giữ lại hoặc tái sử dụng (${recycled} bộ chuyển tái chế)`
      : `${keptOrReused} of 100 fixtures retained or reused (${recycled} sent for recycling)`,
    formula: `${v.keep} kept in service + ${v.elsewhere} reused elsewhere + ${recycled} sent for recycling = 100 original fixtures. No unverified embodied carbon assigned.`,
    carbonShort: vi ? "Theo dõi kiểm kê thiết bị" : "Tracked as hardware ledger",
    beforeEyebrow: vi ? "THAY MỚI TOÀN BỘ · 0 GIỮ LẠI" : "FULL REPLACEMENT · 0 RETAINED",
    beforeMain: vi ? "100 bộ mới" : "100 new units",
    beforeSub: vi ? "Tháo bỏ 100 bộ không phân loại tái sử dụng" : "100 fixtures removed without reuse sorting",
    afterEyebrow: vi ? "KIỂM KÊ TUẦN HOÀN · CÂN BẰNG" : "CIRCULAR LEDGER · BALANCED INVENTORY",
    afterMain: vi ? `${keptOrReused} giữ lại/tái dùng` : `${keptOrReused} retained/reused`,
    afterSub: vi ? `${v.keep} giữ lại · ${v.elsewhere} tái dùng · ${recycled} tái chế` : `${v.keep} kept · ${v.elsewhere} reused · ${recycled} recycled`,
    deltaChip: vi ? `${keptOrReused} / 100 bộ` : `${keptOrReused} / 100 units`,
    carbonChip: vi ? "Không suy đoán LCA" : "No LCA guesswork",
    cues: { mode, amount: keptOrReused, keep: v.keep, elsewhere: v.elsewhere }
  };
}

function syncShiftVisuals() {
  const viewport = $("#shift-viewport");
  if (viewport) viewport.style.setProperty("--split", `${shiftPct}%`);
  if ($("#shift-pct-readout")) {
    $("#shift-pct-readout").textContent = isViLang() ? `So sánh ${shiftPct}%` : `${shiftPct}% intervention reveal`;
  }
  model?.setShift(shiftPct / 100);
}

function updateExperiment(animate = false) {
  summary = summarize();
  const info = activeModeCopy(mode);
  const vi = isViLang();

  $("#exp-label").textContent = summary.label;
  $("#exp-unit").textContent = summary.unit;
  $("#exp-formula").textContent = summary.formula;

  // Sync Story HUD + Chapter 4
  $("#model-layer").textContent = info.layer;
  const impact = summary.hudImpact || summary.result.split(" · ")[0];
  $("#hud-impact").textContent = impact;
  $("#st-kpi-energy").textContent = impact;
  $("#hud-carbon").textContent = summary.carbonShort;

  // Sync Before / After Energy Shift Stage
  $("#shift-after-tag").textContent = info.afterTag;
  $("#before-eyebrow").textContent = summary.beforeEyebrow;
  $("#before-load-num").textContent = summary.beforeMain;
  $("#before-load-sub").textContent = summary.beforeSub;
  $("#after-eyebrow").textContent = summary.afterEyebrow;
  $("#after-load-num").textContent = summary.afterMain;
  $("#after-load-sub").textContent = summary.afterSub;

  const simulated = notes[campus.id].kind === "simulated"; const baseTotal = campus.load.reduce((a, b) => a + b, 0);
  $("#shift-m-base").textContent = `${intFmt.format(baseTotal)} kWh`;
  $("#shift-m-delta-label").textContent =
    mode === "heat"
      ? vi ? "Tải làm mát tăng thêm" : "Cooling stress delta"
      : mode === "reuse"
        ? vi ? "Thiết bị giữ lại/tái dùng" : "Hardware retained"
        : vi ? "Chênh lệch kWh (tiềm năng)" : "Modeled kWh delta (potential)";
  $("#shift-m-delta").textContent = summary.deltaChip;
  $("#shift-m-carbon").textContent = summary.carbonChip;

  // Scale After visual bars dynamically
  const afterBarScale =
    mode === "lighting"
      ? Math.max(0.28, 0.78 - summary.amount / 25000)
      : mode === "heat"
        ? Math.min(0.98, 0.62 + summary.amount / 20000)
        : Math.max(0.3, summary.amount / 115);
  $$("#after-bars span").forEach((bar, idx) => {
    const wave = 0.88 + ((idx * 7) % 5) * 0.05;
    bar.style.setProperty("--h", `${Math.round(Math.min(98, afterBarScale * wave * 100))}%`);
  });

  // Sync Decision Note
  const viBadgeMap = {
    vku: "Tổng điện thực tế toàn trường",
    jnu: "Dữ liệu thực tế (thiếu 4 tháng)",
    kmutnb: "Kịch bản mô phỏng 3 tòa nhà"
  };
  $("#note-heading").textContent = info.name;
  $("#note-source").textContent = `${campus.title} · ${period(campus)} · ${vi ? viBadgeMap[campus.id] || notes[campus.id].badge : notes[campus.id].badge}`;
  $("#note-result").textContent = summary.result;
  $("#note-verify").textContent = info.verify;

  model?.update({ ...summary.cues, shift: shiftPct / 100 });
  buildWorkspaceLinks();

  const amountEl = $("#exp-amount");
  resultTween?.kill();
  if (animate && globalThis.gsap && !reduced.matches) {
    const state = { amount: Number(amountEl.textContent.replaceAll(",", "")) || 0 };
    resultTween = gsap.to(state, {
      amount: summary.amount,
      duration: 0.3,
      ease: "power2.out",
      onUpdate: () => {
        amountEl.textContent = number.format(state.amount);
      }
    });
  } else {
    amountEl.textContent = number.format(summary.amount);
  }
}

function renderExperiment() {
  const info = activeModeCopy(mode);
  const vi = isViLang();
  $$("[data-mode]").forEach((button) =>
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode))
  );

  $("#experiment").innerHTML = `
    <h3>${info.name}</h3>
    <p>${info.prompt}</p>
    <form id="exp" class="exp-fields">${controlsMarkup()}</form>
    <div class="exp-result">
      <p class="eyebrow" id="exp-label"></p>
      <div class="exp-result-value"><strong id="exp-amount" class="tabular"></strong><b id="exp-unit"></b></div>
      <p id="exp-formula"></p>
    </div>
    <span id="exp-announcement" class="sr-only" role="status"></span>
    <div class="exp-bottom-actions">
      <button id="exp-reset" type="button" class="exp-reset">${vi ? "Đặt lại giả định" : "Reset assumptions"}</button>
      <a class="button button-dark button-sm" data-workspace-plan href="./workspace.html#plan?campus=${campus.id}">${vi ? "Mở trong #plan →" : "Open in #plan →"}</a>
    </div>
  `;

  const form = $("#exp");
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", ({ target }) => {
    const v = experiments[mode];
    v[target.name] = Number(target.value);
    if (mode === "lighting" && v.after > v.before) {
      if (target.name === "after") {
        v.before = v.after;
        form.elements.before.value = v.before;
      } else {
        v.after = v.before;
        form.elements.after.value = v.after;
      }
    }
    if (mode === "reuse") {
      const other = form.elements.elsewhere;
      other.max = 100 - v.keep;
      v.elsewhere = Math.min(v.elsewhere, Number(other.max));
      other.value = v.elsewhere;
    }
    for (const input of form.querySelectorAll("input")) {
      $("#" + input.id + "-out").textContent = number.format(Number(input.value)) + input.dataset.unit;
      syncRangeTone(input);
    }
    updateExperiment(true);
  });
  form.addEventListener("change", () => {
    $("#exp-announcement").textContent = summary.result;
  });
  form.querySelectorAll("[data-fixture-preset]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const n = Number(btn.dataset.fixturePreset);
      experiments.lighting.count = n;
      const input = form.elements.count;
      if (input) {
        input.value = n;
        $("#count-out").textContent = number.format(n);
        syncRangeTone(input);
      }
      form.querySelectorAll("[data-fixture-preset]").forEach((b) =>
        b.setAttribute("aria-pressed", String(Number(b.dataset.fixturePreset) === n))
      );
      updateExperiment(true);
    });
  });
  $("#exp-reset").addEventListener("click", () => {
    experiments[mode] = { ...defaults[mode] };
    if (mode === "heat") {
      experiments.heat.month = Math.min(experiments.heat.month, campus.load.length - 1);
    }
    renderExperiment();
    $("#exp-reset").focus();
  });

  syncAllRangeTones(form);
  updateExperiment();
}

function downloadDecision() {
  const info = modeCopy[mode];
  const factor =
    mode === "lighting" && campus.ef
      ? `Grid factor: ${campus.ef.value} ${campus.ef.units} (${campus.ef.source}).`
      : "";
  const content = [
    "SYNERGY · THE LIVING CAMPUS DECISION NOTE",
    `Action: ${info.name}`,
    `Dataset: ${campus.title} · ${period(campus)} · ${notes[campus.id].badge} (${notes[campus.id].wapeText})`,
    `Modeled result: ${summary.result}`,
    `Calculation: ${summary.formula}`,
    factor,
    `Boundary: ${notes[campus.id].limit}`,
    `On-site verification: ${info.verify}`,
    `Workspace deep link: ${$("[data-workspace-plan]").href}`
  ]
    .filter(Boolean)
    .join("\r\n\r\n");

  const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = `synergy-${campus.id}-${mode}-decision.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function exportEvidenceCsv() {
  const meta = notes[campus.id];
  const fcVal = meta.computeForecast(campus);
  const lines = [
    "month,status,days,kwh",
    ...campus.load.map((v, i) => `${campus.year}-${String(i + 1).padStart(2, "0")},${meta.kind},${campus.days[i]},${v}`),
    `${meta.fcNextLabel},forecast (${meta.wapeText}),,${fcVal}`
  ];
  const url = URL.createObjectURL(new Blob([lines.join("\r\n")], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `synergy-${campus.id}-monthly-electricity.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

let storyStep = 0;

function showStep(index) {
  storyStep = index;
  $$(".st-tabs [role=tab]").forEach((tab, i) => {
    tab.setAttribute("aria-selected", String(i === index));
    tab.tabIndex = i === index ? 0 : -1;
    tab.classList.toggle("is-done", i < index);
  });
  $$(".st-step").forEach((panel, i) => { panel.hidden = i !== index; });
  model?.setStep(index);
}

/** Steps 01–04 are tabs beside the 3D stage; step 05 stays visible under them. */
function installStoryTabs() {
  const tabs = $$(".st-tabs [role=tab]");
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => showStep(index));
    tab.addEventListener("keydown", (event) => {
      const move = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
      if (move === undefined) return;
      event.preventDefault();
      const next = (move + tabs.length) % tabs.length;
      showStep(next);
      tabs[next].focus();
    });
  });
  // Older links point at one card each; open its step and bring the story into view.
  const linked = /^#chapter-([1-5])$/.exec(location.hash);
  showStep(linked ? Math.min(Number(linked[1]), tabs.length) - 1 : 0);
  if (linked) {
    window.addEventListener("load", () => requestAnimationFrame(() => $("#story").scrollIntoView({ behavior: "instant" })), { once: true });
  }
}

const HERO_CLIP_MS = 4500; // each clip runs 5.5 s, so it is still moving while the next one fades in

const HERO_PLAY_KEY = "syn-hero-play";

/** A campus card or arrow in the hero: select that campus and stay on its video. */
function pickHeroCampus(id) {
  heroClips?.hold();
  setCampus(id);
}

/**
 * Hero background: the aerial clip of the selected campus, so the video, the campus cards and the page data agree.
 * It moves to the next campus by itself until the visitor picks one; pressing play again resumes the rotation.
 * Starts paused when the system asks for reduced motion; the visitor's own play/pause choice wins and is remembered.
 */
function installHeroClips() {
  const clips = $$(".hero-clip");
  const playButton = $("#hero-play");
  const suffix = matchMedia("(max-width: 760px)").matches ? "-mobile" : "";
  const indexOf = (id) => clips.findIndex((clip) => clip.dataset.clip === id);
  let current = indexOf(campus.id);
  let timer = 0;
  let onScreen = true;
  let mostlyVisible = true;
  let advancing = false;
  let held = requestedCampuses.length > 0; // a shared ?campus= link keeps its campus
  let choice = null;
  try { choice = localStorage.getItem(HERO_PLAY_KEY); } catch { /* storage blocked: follow the system setting */ }
  const isPlaying = () => (choice ? choice === "on" : !reduced.matches);

  const prepare = (clip) => {
    if (clip.src) return;
    clip.poster = `./field/assets/hero/${clip.dataset.clip}.webp`;
    if (!isPlaying()) return; // the still frame is enough, so save the download
    clip.preload = "auto";
    clip.src = `./field/assets/hero/${clip.dataset.clip}${suffix}.mp4`;
  };

  const run = () => {
    clearTimeout(timer);
    const clip = clips[current];
    playButton.setAttribute("aria-pressed", String(isPlaying()));
    if (!isPlaying() || !onScreen || document.hidden) {
      clips.forEach((el) => el.pause());
      return;
    }
    prepare(clip);
    // Autoplay can be refused (for example in low power mode); the poster then stays as the background.
    clip.play().catch(() => {});
    prepare(clips[(current + 1) % clips.length]);
    // Rotating also changes the campus data below, so only do it while the hero is what the visitor is looking at.
    if (!held && mostlyVisible) timer = setTimeout(advance, HERO_CLIP_MS);
  };

  const neighbour = (step) => clips[(current + step + clips.length) % clips.length].dataset.clip;

  const advance = () => {
    // Nobody asked for this change, so screen readers should not announce it.
    const live = $$('[aria-live="polite"]');
    live.forEach((el) => el.setAttribute("aria-live", "off"));
    advancing = true;
    setCampus(neighbour(1));
    advancing = false;
    setTimeout(() => live.forEach((el) => el.setAttribute("aria-live", "polite")), 300);
  };

  const show = (id) => {
    const index = indexOf(id);
    if (index === current) return;
    if (!advancing) held = true;
    current = index;
    const clip = clips[current];
    prepare(clip);
    if (clip.readyState > 0) clip.currentTime = 0;
    clips.forEach((el) => el.classList.toggle("is-active", el === clip));
    run();
  };

  const hold = () => {
    held = true;
    choice ??= "on"; // asking for a campus video plays it, unless the visitor pressed pause before
    run();
  };

  clips.forEach((clip, index) => {
    clip.loop = true;
    clip.classList.toggle("is-active", index === current);
    clip.addEventListener("transitionend", () => {
      if (!clip.classList.contains("is-active")) clip.pause();
    });
  });
  prepare(clips[current]);
  heroClips = { show, hold };
  $("#hero-prev").addEventListener("click", () => pickHeroCampus(neighbour(-1)));
  $("#hero-next").addEventListener("click", () => pickHeroCampus(neighbour(1)));
  document.addEventListener("visibilitychange", run);
  reduced.addEventListener("change", run);
  new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    onScreen = entry.isIntersecting;
    mostlyVisible = entry.intersectionRatio >= 0.5;
    run();
  }, { threshold: [0, 0.5] }).observe($(".hero"));
  playButton.addEventListener("click", () => {
    choice = isPlaying() ? "off" : "on";
    if (choice === "on") held = false;
    try { localStorage.setItem(HERO_PLAY_KEY, choice); } catch { /* storage blocked: the choice lasts for this visit */ }
    run();
  });
}

function installStoryAndMotion() {
  installStoryTabs();
  installHeroClips();
  let scrollRaf = 0;

  // Active floating nav section highlight on scroll
  const navSections = ["evidence", "lab", "story", "projects"]
    .map((id) => ({ id, el: document.getElementById(id), link: $(`.site-head nav a[href="#${id}"]`) }))
    .filter((x) => x.el && x.link);

  function syncActiveNav() {
    let current = "";
    for (const s of navSections) {
      if (s.el.getBoundingClientRect().top <= 160) current = s.id;
    }
    for (const s of navSections) {
      const on = s.id === current;
      s.link.classList.toggle("is-active", on);
      if (on) s.link.setAttribute("aria-current", "location");
      else s.link.removeAttribute("aria-current");
    }
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!scrollRaf) {
        scrollRaf = requestAnimationFrame(() => {
          scrollRaf = 0;
          syncActiveNav();
        });
      }
    },
    { passive: true }
  );

  // Re-sync dynamic Evidence/Anomaly strings whenever VI/EN toggles
  window.addEventListener("syn-lang-change", () => {
    setCampus(campus.id);
    syncShiftVisuals();
    showStep(storyStep);
  });

  if (!globalThis.gsap || !globalThis.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    gsap.from(".hero-copy > *", {
      y: 20,
      opacity: 0,
      duration: 0.72,
      stagger: 0.07,
      ease: "power3.out",
      clearProps: "transform,opacity"
    });

    for (const section of $$("[data-reveal]")) {
      gsap.from(section, {
        y: 20,
        opacity: 0,
        duration: 0.62,
        ease: "power3.out",
        scrollTrigger: { trigger: section, start: "top 92%", toggleActions: "play none none reverse" },
        clearProps: "transform,opacity"
      });
    }

    gsap.to(".reading-progress", {
      scaleX: 1,
      ease: "none",
      scrollTrigger: { start: 0, end: "max", scrub: true }
    });

    if (matchMedia("(min-width: 821px)").matches) {
      gsap.to("#hero-clips", {
        yPercent: 9,
        scale: 1.03,
        ease: "none",
        scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: 0.5 }
      });
    }
  });
}

/**
 * Press and hold the round handle, or anywhere on the arc, then drag: mouse, pen and finger.
 * The range input underneath stays for keyboard and screen reader use.
 */
function installOrbitDrag(track, input) {
  const handle = track.querySelector(".orbit-handle");
  let pointer = null;
  let grab = 0; // where on the handle it was picked up, so it does not jump under the finger

  const follow = (event) => {
    const box = track.getBoundingClientRect();
    const share = Math.max(0, Math.min(1, (event.clientX - grab - box.left) / box.width));
    input.value = String(Math.round(share * 360));
    input.dispatchEvent(new Event("input"));
  };
  const release = (event) => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    track.classList.remove("is-held");
  };
  track.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointer !== null) return;
    event.preventDefault();
    pointer = event.pointerId;
    const box = handle.getBoundingClientRect();
    grab = handle.contains(event.target) ? event.clientX - (box.left + box.width / 2) : 0;
    track.setPointerCapture(pointer);
    track.classList.add("is-held");
    input.focus({ preventScroll: true, focusVisible: false });
    follow(event);
  });
  track.addEventListener("pointermove", (event) => {
    if (event.pointerId === pointer) follow(event);
  });
  track.addEventListener("pointerup", release);
  track.addEventListener("pointercancel", release);
  // A long press on a phone must hold the handle, not open a menu.
  track.addEventListener("contextmenu", (event) => event.preventDefault());
}

async function loadModel() {
  if (model) return;
  const turn = $("#model-turn");
  const floors = $("#model-floors");
  const wire = $("#model-wire");
  const orbit = $("#orbit-slider");
  try {
    const { createModel } = await import("./campus-model.js?v=11");
    model = createModel($("#model-stage"), {
      motion: reduced,
      onAngle(degrees) {
        const value = Math.round(degrees) % 360;
        // 0 and 360 are the same view: leave the thumb at whichever end the user dragged it to.
        if (value !== Number(orbit.value) % 360) orbit.value = String(value);
        $("#orbit").style.setProperty("--turn", String(Number(orbit.value) / 360));
        $("#orbit-value").textContent = `${value}°`;
      },
      onDrag: () => { $("#orbit-hint").hidden = true; },
      onAutoRotate: (on) => turn.setAttribute("aria-pressed", String(on)),
      onSpread: (on) => floors.setAttribute("aria-pressed", String(on))
    });
    if (!model) return;
    if (!$("#campus-experiment").hidden) {
      model.setCampus(campus.id);
      model.update({ ...summary.cues, shift: shiftPct / 100 });
    }
    model.setStep(storyStep);
  } catch (error) {
    console.error("3D campus model failed to load", error);
    $("#model-stage").removeAttribute("data-ready");
    return;
  }

  const isPressed = (button) => button.getAttribute("aria-pressed") === "true";
  orbit.addEventListener("input", () => {
    $("#orbit-hint").hidden = true;
    model.setAngle(Number(orbit.value));
  });
  installOrbitDrag($("#orbit"), orbit);
  turn.addEventListener("click", () => model.setAutoRotate(!isPressed(turn)));
  floors.addEventListener("click", () => model.setSpread(!isPressed(floors)));
  wire.addEventListener("click", () => {
    wire.setAttribute("aria-pressed", String(!isPressed(wire)));
    model.setWireframe(isPressed(wire));
  });
  $("#orbit").hidden = false;
  $("#orbit-hint").hidden = false;
  $(".model-controls").hidden = false;
}

// Wire up interactions
$$("[data-campus]").forEach((button) =>
  button.addEventListener("click", () => setCampus(button.dataset.campus))
);
$$("[data-rail-campus]").forEach((button) =>
  button.addEventListener("click", () => pickHeroCampus(button.dataset.railCampus))
);
$$("[data-mode]").forEach((button) =>
  button.addEventListener("click", () => {
    mode = button.dataset.mode;
    renderExperiment();
  })
);

// Before / After Energy Shift Slider
const shiftSlider = $("#shift-slider");
shiftSlider?.addEventListener("input", () => {
  shiftPct = Number(shiftSlider.value);
  syncShiftVisuals();
});

$("#download")?.addEventListener("click", downloadDecision);
$("#export-evidence-csv")?.addEventListener("click", exportEvidenceCsv);

// Circular Scroll-Progress Back-to-Top Button
const backTopBtn = $("#syn-backtop");
if (backTopBtn) {
  const syncBackTop = () => {
    const docEl = document.documentElement;
    const maxScroll = Math.max(1, docEl.scrollHeight - window.innerHeight);
    const p = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    backTopBtn.style.setProperty("--scroll-p", p.toFixed(4));
    backTopBtn.classList.toggle("is-visible", window.scrollY > 140);
  };
  window.addEventListener("scroll", syncBackTop, { passive: true });
  window.addEventListener("resize", syncBackTop, { passive: true });
  backTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduced.matches ? "auto" : "smooth" });
  });
  syncBackTop();
}

showCampusPhotos();
const menu = $(".field-menu");
menu?.querySelectorAll("a").forEach((link) =>
  link.addEventListener("click", () => {
    menu.open = false;
  })
);
menu?.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    menu.open = false;
    menu.querySelector("summary")?.focus();
  }
});

// URL Campus Validation
const requestedCampuses = new URLSearchParams(location.search).getAll("campus");
const requestedCampus = requestedCampuses[0];
if (
  requestedCampuses.length > 1 ||
  (requestedCampuses.length && !campusRecords.some((record) => record.id === requestedCampus))
) {
  const status = $("#campus-url-status");
  status.hidden = false;
  status.textContent = "This link specifies an unknown campus. Choose VKU, JNU Ara, or KMUTNB to load reported records.";
  $("#campus-evidence").hidden = true;
  $("#campus-experiment").hidden = true;
  $$("[data-campus]").forEach((button) => button.setAttribute("aria-pressed", "false"));
  $$("[data-workspace]").forEach((link) => {
    link.href = "./workspace.html#choose";
  });
} else {
  setCampus(requestedCampus ?? campus.id);
}

syncShiftVisuals();
installStoryAndMotion();

if ("IntersectionObserver" in window && $("#model")) {
  const observer = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        observer.disconnect();
        loadModel();
      }
    },
    { rootMargin: "240px" }
  );
  observer.observe($("#model"));
} else {
  loadModel();
}

window.addEventListener("pagehide", () => {
  model?.dispose();
});
