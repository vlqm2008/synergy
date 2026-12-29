import { yearlyElectricity, campusRecords } from "./campus-data.js?v=6";
import { modelProfiles } from "./model-profiles.js?v=2";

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
    fcMethod: "Same as the latest recorded month",
    fcNextLabel: "Jan 2025",
    computeForecast: (d) => d.load[d.load.length - 1],
    scope: "Whole-campus electricity, Da Nang.",
    limit: "Whole-campus meter. Test room savings separately."
  },
  jnu: {
    badge: "Reported site meter",
    shortBadge: "Reported 2023–26",
    kind: "reported",
    fcMethod: "Same as the latest recorded month",
    fcNextLabel: "Sep 2026",
    computeForecast: (d) => d.load[d.load.length - 1],
    scope: "Ara Lot 1 site meter, Jeju.",
    limit: "One lot under three addresses. Confirm the meter before site use."
  },
  kmutnb: {
    badge: "Illustrative 3-building load",
    shortBadge: "Illustrative 2024",
    kind: "simulated",
    fcMethod: "Same as the latest illustrative month",
    fcNextLabel: "Jan 2025",
    computeForecast: (d) => Math.round(d.load[d.load.length - 1]),
    scope: "Three illustrative buildings, Bangkok (27,000 m²).",
    limit: "Illustrative data, not measured."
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

const activeLang = () => {
  const lang = globalThis.SynergyI18n?.getLang?.();
  return ["vi", "ko", "th"].includes(lang) ? lang : "en";
};
const L = (en, vi, ko, th) => ({ en, vi, ko, th })[activeLang()];
const activeModeCopy = (m = mode) => ({ en: modeCopy, vi: modeCopyVi, ko: modeCopyKo, th: modeCopyTh })[activeLang()][m];

const modeCopyKo = {
  lighting: {
    name: "고효율 LED 조명 설비 개체",
    layer: "조명 분전 회로 · 감축 시나리오",
    afterTag: "시나리오 · LED 개체",
    prompt: "정의된 재실 점등 스케줄에 걸쳐 기존 고전력 등기구를 고효율 LED로 교체합니다.",
    verify: "등기구 정격 소비전력(W)과 실제 가동 시간을 실사한 뒤, 교체 전·후 동일 학사일 조건에서 시범 회로 서브미터링으로 검증합니다."
  },
  heat: {
    name: "외기 온도 상승 냉방 민감도 (+°C)",
    layer: "냉방 부하 응력 · 기후 민감도",
    afterTag: "시나리오 · +°C 고온 월",
    prompt: "기준 월 전력량에 외기 온도 상승분(+°C)과 명시적 냉방 부하 민감도 계수를 적용합니다.",
    verify: "월별 전력 사용량과 기상 관측 데이터를 대조하고, 온도 요인 귀속 전 재실 밀도 및 공조기(HVAC) 설정온도를 먼저 점검합니다."
  },
  reuse: {
    name: "순환형 조명 설비 재사용",
    layer: "순환 자산 원장 · 설비 인벤토리",
    afterTag: "시나리오 · 순환 인벤토리",
    prompt: "기존 등기구 100개를 현위치 계속 사용, 타 공간 전환 재배치, 공인 자재 재활용으로 배분합니다.",
    verify: "등기구별 자산 태그를 부착·실사하여 계속 사용, 부속 공간 재배치, 재활용 반출 수량을 물리적으로 대조 확인합니다."
  }
};

const modeCopyTh = {
  lighting: {
    name: "การปรับปรุงโคมไฟประสิทธิภาพสูง LED",
    layer: "วงจรแสงสว่าง · มาตรการลดคาร์บอน",
    afterTag: "มาตรการ · เปลี่ยนโคม LED",
    prompt: "เปลี่ยนโคมไฟกำลังวัตต์สูงเดิมเป็นโคม LED ประสิทธิภาพสูงตามตารางชั่วโมงการใช้งานจริงของอาคาร",
    verify: "ตรวจวัดพิกัดกำลังวัตต์และชั่วโมงเปิดใช้งานจริง จากนั้นติดตั้งซับมิเตอร์วัดวงจรนำร่องในวันทำการเทียบเท่ากันทั้งก่อนและหลังปรับปรุง"
  },
  heat: {
    name: "ความไวภาระทำความเย็นเมื่ออุณหภูมิเพิ่ม (+°C)",
    layer: "ภาระระบบปรับอากาศ · ความไวต่ออุณหภูมิ",
    afterTag: "มาตรการ · เดือนร้อนขึ้น +°C",
    prompt: "กำหนดอุณหภูมิแวดล้อมที่เพิ่มขึ้น (+°C) และค่าความไวภาระทำความเย็นต่อเดือนฐานที่เลือก",
    verify: "เทียบข้อมูลการใช้ไฟฟ้ารายเดือนกับอุณหภูมิเฉลี่ย พร้อมตรวจสอบตารางการเรียนและค่าตั้งอุณหภูมิระบบปรับอากาศก่อนสรุปผล"
  },
  reuse: {
    name: "การหมุนเวียนใช้ซ้ำอุปกรณ์ตามหลักเศรษฐกิจหมุนเวียน",
    layer: "บัญชีครุภัณฑ์หมุนเวียน · คลังอุปกรณ์",
    afterTag: "มาตรการ · บัญชีหมุนเวียน",
    prompt: "จัดสรรชุดโคมไฟเดิม 100 ชุด แบ่งเป็นการคงใช้งานต่อ การย้ายไปใช้ซ้ำในพื้นที่รอง และการส่งรีไซเคิลอย่างถูกวิธี",
    verify: "ตรวจนับและติดป้ายรหัสครุภัณฑ์จริง เพื่อยืนยันจำนวนที่คงใช้งานต่อ ย้ายติดตั้งภายใน หรือส่งมอบเข้าสู่กระบวนการรีไซเคิล"
  }
};

const defaults = {
  lighting: { count: 1000, before: 40, after: 24, hours: 2000, tariff: "", fixtureCost: "" },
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
  const last = monthOf(d, d.load.length - 1);
  return monthOf(d, 0).year === last.year
    ? `${fullMonths[monthOf(d, 0).month]}–${fullMonths[last.month]} ${last.year}`
    : `${monthLabel(d, 0)} – ${monthLabel(d, d.load.length - 1)}`;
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
    a.href = campus.load.length ? `./workspace.html#home?campus=${campus.id}` : "./workspace.html#choose";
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

const PHOTO_TEXT = {
  vi: { vku: ["Đà Nẵng, Việt Nam", "2024 · Tổng điện toàn trường"], jnu: ["Jeju, Hàn Quốc", "1/2023–8/2026 · Công tơ khu đất"], kmutnb: ["Bangkok, Thái Lan", "2024 · Điện năng minh hoạ"] },
  ko: { vku: ["베트남 다낭", "2024 · 대학 전체 보고 전력량"], jnu: ["대한민국 제주", "2023년 1월–2026년 8월 · 부지 계량기"], kmutnb: ["태국 방콕", "2024 · 예시 전력 사용량"] },
  th: { vku: ["ดานัง เวียดนาม", "2024 · ยอดรวมทั้งสถาบันตามรายงาน"], jnu: ["เชจู เกาหลีใต้", "ม.ค. 2023–ส.ค. 2026 · มิเตอร์พื้นที่"], kmutnb: ["กรุงเทพฯ ไทย", "2024 · การใช้ไฟฟ้าตัวอย่าง"] }
};

function showCampusPhotos() {
  const visuals = getVisuals();
  const host = $("#field-places");
  if (!visuals || !host) return;
  const cards = Object.entries(visuals).map(([key, photo]) => {
    const [location, status] = PHOTO_TEXT[activeLang()]?.[key] || [photo.location, photo.status];
    return { key, ...photo, location, status };
  });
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
          <a class="button button-paper button-sm" data-lab-campus="${photo.key}" href="#lab">${L(`Test ${photo.name}`, `Thử ${photo.name}`, `${photo.name} 분석`, `วิเคราะห์ ${photo.name}`)}</a>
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
      readoutEl.textContent = `Forecast ${meta.fcNextLabel} · ${intFmt.format(fcVal)} kWh`;
    }
  } else {
    const val = campus.load[index];
    const tier = classifyNetZeroTier(val, maxVal, index === peakIdx);
    const tag = index === peakIdx ? " · Peak Alert" : tier === "low" ? " · Low-Carbon" : " · Moderate";
    if (readoutEl) {
      readoutEl.dataset.nzTier = tier;
      readoutEl.textContent = `${monthLabel(campus, index)} · ${intFmt.format(val)} kWh${tag}`;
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
  en: { vku: "Whole campus", jnu: "Ara Lot 1 site meter", kmutnb: "Three illustrative buildings" },
  vi: { vku: "Toàn khuôn viên", jnu: "Công tơ lô Ara Lot 1", kmutnb: "Ba tòa nhà minh hoạ" },
  ko: { vku: "캠퍼스 전체", jnu: "아라 1번지 부지 계량기", kmutnb: "예시 건물 3개 동" },
  th: { vku: "ทั้งวิทยาเขต", jnu: "มิเตอร์แปลง Ara Lot 1", kmutnb: "อาคารตัวอย่าง 3 หลัง" }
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

  const available = campus.load.length > 0;
  evidenceEl.hidden = !available;
  $("#lab").hidden = !available;
  $("#story").hidden = !available;
  $(".about-grid").hidden = !available;
  buildWorkspaceLinks();
  if (!available) return;

  const totalKwh = campus.load.reduce((sum, v) => sum + v, 0);
  $("#annual-electricity").innerHTML = yearlyElectricity(campus).map(({ year, months, kwh }) =>
    `<tr><th scope="row">${year}</th><td>${months} months</td><td>${intFmt.format(kwh)} kWh</td></tr>`).join("");
  const totalDays = campus.days.slice(0, campus.load.length).reduce((sum, v) => sum + v, 0);
  const dailyAvg = Math.round(totalKwh / Math.max(1, totalDays));
  const maxVal = Math.max(...campus.load);
  const peakIdx = campus.load.indexOf(maxVal);
  const lang = activeLang();
  const viNotes = {
    vku: {
      badge: "Tổng điện thực tế toàn trường",
      shortBadge: "Thực tế 2024",
      scope: "Điện toàn trường, Đà Nẵng.",
      limit: "Công tơ toàn trường. Tiết kiệm từng phòng cần đo riêng.",
      fcMethod: "Bằng tháng gần nhất đã ghi nhận"
    },
    jnu: {
      badge: "Công tơ khu đất thực tế",
      shortBadge: "Thực tế 2023–26",
      scope: "Công tơ khu đất Ara lô 1, Jeju.",
      limit: "Một lô, ba địa chỉ. Cần xác nhận công tơ trước khi sử dụng.",
      fcMethod: "Bằng tháng gần nhất đã ghi nhận"
    },
    kmutnb: {
      badge: "Chuỗi minh hoạ 3 tòa nhà",
      shortBadge: "Minh hoạ 2024",
      scope: "Ba tòa nhà minh hoạ, Bangkok (27.000 m²).",
      limit: "Số minh hoạ, không phải số đo.",
      fcMethod: "Bằng tháng minh hoạ gần nhất"
    }
  };
  const otherNotes = {
    ko: {
      vku: { badge: "대학 전체 보고 전력량", shortBadge: "보고값 2024", scope: "다낭 VKU 캠퍼스 전체 전력량.", limit: "캠퍼스 전체 계량값입니다. 실별 절감은 따로 측정해야 합니다.", fcMethod: "가장 최근 기록 월과 동일" },
      jnu: { badge: "부지 계량기 보고값", shortBadge: "보고값 2023–26", scope: "제주 아라 1번지 부지 계량기.", limit: "한 지번에 주소가 세 개입니다. 사용 전 계량 범위를 확인하세요.", fcMethod: "가장 최근 기록 월과 동일" },
      kmutnb: { badge: "예시 3개 동 부하", shortBadge: "예시값 2024", scope: "방콕의 예시 건물 3개 동 (27,000 m²).", limit: "예시 데이터이며 실측값이 아닙니다.", fcMethod: "가장 최근 예시 월과 동일" }
    },
    th: {
      vku: { badge: "ยอดรวมทั้งวิทยาเขตตามรายงาน", shortBadge: "ตามรายงาน 2024", scope: "ไฟฟ้าทั้งวิทยาเขต VKU ดานัง", limit: "มิเตอร์ทั้งวิทยาเขต การประหยัดรายห้องต้องวัดแยก", fcMethod: "เท่ากับเดือนล่าสุดที่บันทึก" },
      jnu: { badge: "มิเตอร์พื้นที่ตามรายงาน", shortBadge: "ตามรายงาน 2023–26", scope: "มิเตอร์แปลง Ara Lot 1 เชจู", limit: "หนึ่งแปลงมีสามที่อยู่ ควรยืนยันขอบเขตมิเตอร์ก่อนใช้งาน", fcMethod: "เท่ากับเดือนล่าสุดที่บันทึก" },
      kmutnb: { badge: "โหลดตัวอย่าง 3 อาคาร", shortBadge: "ข้อมูลตัวอย่าง 2024", scope: "อาคารตัวอย่าง 3 หลัง กรุงเทพฯ (27,000 ตร.ม.)", limit: "ข้อมูลตัวอย่าง ไม่ใช่ค่าที่วัดได้", fcMethod: "เท่ากับเดือนตัวอย่างล่าสุด" }
    }
  };
  const vn = lang === "vi" ? viNotes[campus.id] : otherNotes[lang]?.[campus.id];

  const avgMonthly = totalKwh / Math.max(1, campus.load.length);
  const peakPct = ((maxVal - avgMonthly) / Math.max(1, avgMonthly)) * 100;
  const peakMonth = monthOf(campus, peakIdx);
  if ($("#anomaly-badge")) $("#anomaly-badge").textContent = L("Peak month", "Tháng cao nhất", "최대 사용 월", "เดือนที่ใช้สูงสุด");
  if ($("#anomaly-flag")) {
    const versus = `${peakPct >= 0 ? "+" : ""}${peakPct.toFixed(1)}% ${L("vs avg", "so với TB", "평균 대비", "เทียบค่าเฉลี่ย")}`;
    $("#anomaly-flag").textContent = `${monthLabel(campus, peakIdx)} · ${intFmt.format(maxVal)} kWh (${versus})`;
  }
  if ($("#anomaly-action")) {
    $("#anomaly-action").textContent = L(
      "Hypotheses to test: a midday load peak and higher air-conditioning use. Monthly readings cannot establish either. Check interval meter data and cooling schedules.",
      `Kiểm tra giờ chạy điều hòa và lịch hoạt động tháng ${peakMonth.month + 1}.`,
      `${peakMonth.month + 1}월의 냉방 가동 시간과 일정을 점검하세요.`,
      `ตรวจสอบชั่วโมงทำความเย็นและตารางใช้งานของ ${monthNames[peakMonth.month]}`
    );
  }
  const fcVal = metadata.computeForecast(campus);

  $("#data-badge").textContent = vn ? vn.badge : metadata.badge;
  $("#data-badge").dataset.kind = metadata.kind;
  $("#campus-title").textContent = L(`${campus.title} electricity use`, `Điện năng tiêu thụ ${campus.title}`, `${campus.title} 전력 사용량`, `การใช้ไฟฟ้า ${campus.title}`);
  $("#campus-total").textContent = intFmt.format(totalKwh);
  const daysLine = L(
    `${totalDays} days (${intFmt.format(dailyAvg)} kWh/day)`,
    `${totalDays} ngày (${intFmt.format(dailyAvg)} kWh/ngày)`,
    `${totalDays}일 (${intFmt.format(dailyAvg)} kWh/일)`,
    `${totalDays} วัน (${intFmt.format(dailyAvg)} kWh/วัน)`
  );
  $("#campus-period").textContent = `${period(campus)} · ${campus.load.length} months · ${daysLine}`;
  $("#campus-scope").textContent = vn ? vn.scope : metadata.scope;
  $("#data-note").textContent = vn ? vn.limit : metadata.limit;

  $("#fc-month-label").textContent = metadata.fcNextLabel;
  $("#fc-kwh-value").textContent = `${intFmt.format(fcVal)} kWh`;
  $("#fc-method-note").textContent = vn ? vn.fcMethod : metadata.fcMethod;

  const efByCampus = {
    vku: {
      en: "<strong>Grid factor:</strong> 0.6592 kg CO₂/kWh · Vietnam 2023",
      vi: "<strong>Hệ số phát thải:</strong> 0.6592 kg CO₂/kWh · Việt Nam 2023",
      ko: "<strong>배출계수:</strong> 0.6592 kg CO₂/kWh · 베트남 2023",
      th: "<strong>ค่าการปล่อย:</strong> 0.6592 kg CO₂/kWh · เวียดนาม 2023"
    },
    jnu: {
      en: "<strong>Grid factor:</strong> 0.4173 kg CO₂e/kWh · South Korea 2023",
      vi: "<strong>Hệ số phát thải:</strong> 0.4173 kg CO₂e/kWh · Hàn Quốc 2023",
      ko: "<strong>배출계수:</strong> 0.4173 kg CO₂e/kWh · 대한민국 2023",
      th: "<strong>ค่าการปล่อย:</strong> 0.4173 kg CO₂e/kWh · เกาหลีใต้ 2023"
    },
    kmutnb: {
      en: "<strong>Grid factor:</strong> 0.5562 kg CO₂/kWh · Thailand 2026 (illustrative load)",
      vi: "<strong>Hệ số phát thải:</strong> 0.5562 kg CO₂/kWh · Thái Lan 2026 (tải minh hoạ)",
      ko: "<strong>배출계수:</strong> 0.5562 kg CO₂/kWh · 태국 2026 (예시 부하)",
      th: "<strong>ค่าการปล่อย:</strong> 0.5562 kg CO₂/kWh · ไทย 2026 (โหลดตัวอย่าง)"
    }
  };
  if ($("#ef-source-note")) {
    const efLine = efByCampus[campus.id] || efByCampus.vku;
    $("#ef-source-note").innerHTML = efLine[lang];
  }
  // Story chapters 1-2 & HUD badges
  const buildingName = L(modelProfiles[id].name, modelProfiles[id].nameVi, modelProfiles[id].nameKo, modelProfiles[id].nameTh);
  $("#model-name").textContent = buildingName;
  $("#st-campus").textContent = CAMPUS_LABELS[id];
  $("#st-status").textContent = vn ? vn.shortBadge : metadata.shortBadge;
  $("#st-period").textContent = lang === "vi" ? `${monthOf(campus, 0).month + 1}/${monthOf(campus, 0).year}–${monthOf(campus, campus.load.length - 1).month + 1}/${monthOf(campus, campus.load.length - 1).year}` : period(campus);
  $("#st-scope").textContent = METER_SCOPE[lang][id];
  if ($("#ch2-daily")) $("#ch2-daily").textContent = `${intFmt.format(dailyAvg)} kWh/day`;
  if ($("#ch2-peak")) $("#ch2-peak").textContent = `${monthLabel(campus, peakIdx)} · ${intFmt.format(maxVal)} kWh`;
  if ($("#hud-boundary-badge")) $("#hud-boundary-badge").textContent = `${vn ? vn.shortBadge : metadata.shortBadge}`;
  if ($("#shift-campus-pill")) $("#shift-campus-pill").textContent = `${campus.title} · ${vn ? vn.shortBadge : metadata.shortBadge}`;

  // Build 12-or-13-column chart with explicit forecast & unrecorded gap slots
  const chartMax = Math.ceil(Math.max(maxVal, fcVal) / 50000) * 50000;
  const axisFmt = (v) => `${number.format(v / 1000)}k`;
  $("#axis-top").textContent = axisFmt(chartMax);
  $("#axis-mid").textContent = axisFmt(chartMax / 2);

  const slots = [];
  const totalCols = campus.load.length + 1;
  $("#chart").classList.toggle("long-record", totalCols > 13);
  $("#chart").style.setProperty("--cols", String(totalCols));

  const nzPalette = {
    low: "linear-gradient(180deg, #22c55e 0%, #15803d 100%)",
    mid: "linear-gradient(180deg, #fbbf24 0%, #d97706 100%)",
    high: "linear-gradient(180deg, #ef4444 0%, #b91c1c 100%)"
  };

  for (let i = 0; i < totalCols; i++) {
    if (i < campus.load.length) {
      const val = campus.load[i];
      const isPeak = i === peakIdx;
      const tier = classifyNetZeroTier(val, maxVal, isPeak);
      const ratio = Math.max(0.03, Math.min(1, val / chartMax)).toFixed(4);
      slots.push(
        `<button type="button" class="chart-slot ${isPeak ? "is-peak" : ""}" data-month="${i}" data-nz-tier="${tier}" aria-pressed="${isPeak}" aria-label="${monthLabel(campus, i)}, ${intFmt.format(val)} kilowatt hours${isPeak ? ", peak month" : ""}" style="--bar:${ratio}; --bar-color:${nzPalette[tier]}"><span class="bar" aria-hidden="true"></span><span class="chart-month">${monthNames[monthOf(campus, i).month]}${totalCols > 13 ? " " + String(monthOf(campus, i).year).slice(-2) : ""}</span></button>`
      );
    } else if (i === campus.load.length) {
      // Immediate next-month forecast slot for partial-year series (JNU Sep 2026)
      const ratio = Math.max(0.03, Math.min(1, fcVal / chartMax)).toFixed(4);
      slots.push(
        `<button type="button" class="chart-slot is-forecast" data-forecast="true" data-nz-tier="mid" aria-pressed="false" aria-label="Forecast ${metadata.fcNextLabel}, ${intFmt.format(fcVal)} kilowatt hours" style="--bar:${ratio}"><span class="bar" aria-hidden="true"></span><span class="chart-month">${monthNames[monthOf(campus, i).month]}*</span></button>`
      );
    }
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
          return `<tr data-nz-row="${tier}"><th scope="row">${monthLabel(campus, i)}</th><td class="num nz-cell-${tier}">${intFmt.format(val)}</td><td class="num">${intFmt.format(val / campus.days[i])}</td></tr>`;
        })
        .join("") +
      `<tr data-nz-row="mid"><th scope="row">${metadata.fcNextLabel} (Forecast)</th><td class="num nz-cell-mid">${intFmt.format(fcVal)}</td><td class="num">—</td></tr>`;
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
  if (mode === "lighting") {
    return (
      `<div class="fixture-presets" role="group" aria-label="Quick fixture scale presets">
        <button type="button" data-fixture-preset="100" aria-pressed="${v.count === 100}">${L("100 fixtures (Pilot)", "100 bộ đèn (Thí điểm)", "100개 (시범)", "100 ชุด (นำร่อง)")}</button>
        <button type="button" data-fixture-preset="1000" aria-pressed="${v.count === 1000}">${L("1,000 fixtures (Scale)", "1,000 bộ đèn (Nhân rộng)", "1,000개 (확대)", "1,000 ชุด (ขยายผล)")}</button>
      </div>` +
      rangeField("count", L("Fixtures retrofitted", "Số bộ đèn thay mới", "교체 등기구 수", "จำนวนโคมที่เปลี่ยน"), v.count, 0, 1500, 10, "") +
      rangeField("before", L("Existing fixture power", "Công suất đèn cũ", "기존 등기구 소비전력", "กำลังไฟโคมเดิม"), v.before, 20, 80, 2, " W") +
      rangeField("after", L("Retrofit LED power", "Công suất đèn LED mới", "교체 LED 소비전력", "กำลังไฟโคม LED ใหม่"), v.after, 8, 40, 2, " W") +
      rangeField("hours", L("Operating hours in period", "Số giờ bật trong kỳ", "기간 내 점등 시간", "ชั่วโมงใช้งานในช่วงเวลา"), v.hours, 0, 4000, 100, " h") +
      `<details class="lab-finance">
        <summary>${L("Costs and payback", "Chi phí và hoàn vốn", "비용 및 회수 기간", "ต้นทุนและระยะคืนทุน")}</summary>
        <p>Use one currency. Include installation in fixture cost.</p>
        <div class="lab-finance-inputs">
        <label class="exp-field">Electricity tariff (per kWh)<input id="tariff" name="tariff" type="number" min="0" step="any" inputmode="decimal" value="${v.tariff}"></label>
        <label class="exp-field">Installed cost per fixture<input id="fixture-cost" name="fixtureCost" type="number" min="0" step="any" inputmode="decimal" value="${v.fixtureCost}"></label>
        </div>
        <dl>
          <div><dt>${campus.load.length === 12 ? "Estimated annual bill savings" : "Estimated bill savings for the recorded period"}</dt><dd><output id="bill-savings" for="tariff count before after hours"></output></dd></div>
          <div><dt>Simple payback (years)</dt><dd><output id="led-payback" for="tariff fixture-cost count before after hours"></output></dd></div>
        </dl>
      </details>`
    );
  }
  if (mode === "heat") {
    return (
      `<label class="exp-field"><span>${L("Recorded month", "Tháng đối chiếu", "기준 월", "เดือนอ้างอิง")}</span><select name="month">
        ${campus.load
          .map((_, i) => `<option value="${i}" ${i === v.month ? "selected" : ""}>${L(`${fullMonths[monthOf(campus, i).month]} ${monthOf(campus, i).year}`, `${monthLabel(campus, i)}`, `${monthOf(campus, i).year}년 ${monthOf(campus, i).month + 1}월`, `${monthNames[monthOf(campus, i).month]} ${monthOf(campus, i).year}`)}</option>`)
          .join("")}
      </select></label>` +
      rangeField("delta", L("Temperature increase (+°C)", "Mức tăng nhiệt độ (+°C)", "기온 상승 (+°C)", "อุณหภูมิที่เพิ่มขึ้น (+°C)"), v.delta, 0, 6, 0.5, " °C") +
      rangeField("sensitivity", L("Assumed cooling sensitivity", "Độ nhạy làm mát giả định", "가정 냉방 민감도", "ความไวการทำความเย็นที่สมมติ"), v.sensitivity, 0, 120, 5, " kWh/day/°C")
    );
  }
  return (
    rangeField("keep", L("Keep in service", "Giữ lại vận hành", "계속 사용", "ใช้งานต่อ"), v.keep, 0, 100, 1, L(" fixtures", " bộ", "개", " ชุด")) +
    rangeField("elsewhere", L("Reuse elsewhere", "Điều chuyển tái sử dụng", "다른 곳에 재사용", "นำไปใช้ที่อื่น"), v.elsewhere, 0, 100 - v.keep, 1, L(" fixtures", " bộ", "개", " ชุด"))
  );
}

function summarize() {
  const v = experiments[mode];
  const simulated = notes[campus.id].kind === "simulated"; const baseTotal = campus.load.reduce((a, b) => a + b, 0);

  if (mode === "lighting") {
    const deltaW = Math.max(0, v.before - v.after);
    const kwh = (v.count * deltaW * v.hours) / 1000;
    const avoidedTonnes = campus.ef ? (kwh * campus.ef.value) / 1000 : null;
    const baseTonnes = campus.ef ? (baseTotal * campus.ef.value) / 1000 : null;
    const carbonShort = avoidedTonnes != null
      ? L(`Est. −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} (Scope 2)`, `Ước tính −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} (Scope 2)`, `추정 −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} (Scope 2)`, `ประมาณ −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis} (Scope 2)`)
      : L("Grid EF unset", "Chưa gán hệ số EF", "배출계수 미설정", "ยังไม่กำหนดค่า EF");
    const emissionsNote = avoidedTonnes != null ? ` · ${carbonShort}` : L(" · Grid factor unavailable", " · Chưa có hệ số phát thải lưới", " · 배출계수 없음", " · ไม่มีค่าสัมประสิทธิ์การปล่อย");
    return {
      label: L("Potential electricity saved (modeled)", "Điện năng tiết kiệm tiềm năng (mô phỏng)", "잠재 전력 절감량 (모형 추정)", "ไฟฟ้าที่อาจประหยัดได้ (จากแบบจำลอง)"),
      amount: kwh,
      unit: "kWh",
      hudImpact: L(`Est. −${number.format(kwh)} kWh (potential)`, `Ước tính −${number.format(kwh)} kWh (tiềm năng)`, `추정 −${number.format(kwh)} kWh (잠재)`, `ประมาณ −${number.format(kwh)} kWh (ศักยภาพ)`),
      result: L(`Est. −${number.format(kwh)} kWh (potential, not verified)${emissionsNote}`, `Ước tính −${number.format(kwh)} kWh (tiềm năng, chưa xác minh)${emissionsNote}`, `추정 −${number.format(kwh)} kWh (잠재, 미검증)${emissionsNote}`, `ประมาณ −${number.format(kwh)} kWh (ศักยภาพ ยังไม่ทวนสอบ)${emissionsNote}`),
      formula: `${v.count} fixtures × (${v.before} − ${Math.min(v.before, v.after)}) W × ${intFmt.format(v.hours)} h ÷ 1,000 = ${number.format(kwh)} kWh.`,
      carbonShort,
      beforeEyebrow: L(`BEFORE · ${v.before} W BASELINE CIRCUIT`, `TRƯỚC · MẠCH NỀN ${v.before} W`, `변경 전 · ${v.before} W 기준 회로`, `ก่อน · วงจรฐาน ${v.before} W`),
      beforeMain: `${intFmt.format(baseTotal)} kWh`,
      beforeSub: baseTonnes != null ? `${simulated ? (L("Illustrative baseline", "Nền mô phỏng", "예시 기준선", "ค่าฐานจำลอง")) : L("Reported baseline", "Nền ghi nhận", "보고 기준선", "ค่าฐานตามรายงาน")} · ${number.format(baseTonnes)} t ${campus.ef.gasBasis}` : L("Reported campus period baseline", "Điện nền kỳ ghi nhận", "보고 기간 기준 전력량", "ค่าฐานของช่วงที่รายงาน"),
      afterEyebrow: L(`SCENARIO · ${Math.min(v.before, v.after)} W LED RETROFIT`, `KỊCH BẢN · ĐÈN LED ${Math.min(v.before, v.after)} W`, `시나리오 · ${Math.min(v.before, v.after)} W LED 교체`, `สถานการณ์ · เปลี่ยนเป็น LED ${Math.min(v.before, v.after)} W`),
      afterMain: `${intFmt.format(Math.max(0, baseTotal - kwh))} kWh`,
      afterSub: `${L("Est.", "Ước tính", "추정", "ประมาณ")} −${number.format(kwh)} kWh (${avoidedTonnes != null ? `−${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis}` : L("EF unset", "Chưa gán EF", "배출계수 미설정", "ยังไม่กำหนด EF")}) · ${number.format(100 * kwh / baseTotal)}% of baseline electricity`,
      deltaChip: `${L("Est.", "Ước tính", "추정", "ประมาณ")} −${number.format(kwh)} kWh`,
      carbonChip: avoidedTonnes != null ? `${L("Est.", "Ước tính", "추정", "ประมาณ")} −${carbon.format(avoidedTonnes)} t ${campus.ef.gasBasis}` : L("Factor unset", "Chưa gán EF", "배출계수 미설정", "ยังไม่กำหนด EF"),
      cues: { mode, amount: kwh, count: v.count, before: v.before, after: v.after }
    };
  }

  if (mode === "heat") {
    const days = campus.days[v.month];
    const added = v.delta * v.sensitivity * days;
    const monthBase = campus.load[v.month];
    const addedTonnes = campus.ef ? (added * campus.ef.value) / 1000 : null;
    const carbonShort = addedTonnes != null ? `+${carbon.format(addedTonnes)} t ${campus.ef.gasBasis}` : L("Grid EF unset", "Chưa gán EF", "배출계수 미설정", "ยังไม่กำหนดค่า EF");
    return {
      label: L("Additional cooling electricity (modeled)", "Điện làm mát tăng thêm (mô phỏng)", "추가 냉방 전력 (모형 추정)", "ไฟฟ้าทำความเย็นที่เพิ่มขึ้น (จากแบบจำลอง)"),
      amount: added,
      unit: "kWh",
      result: L(`+${number.format(added)} kWh added in ${fullMonths[monthOf(campus, v.month).month]}`, `+${number.format(added)} kWh tăng thêm trong ${monthNames[monthOf(campus, v.month).month]}`, `${monthOf(campus, v.month).month + 1}월 +${number.format(added)} kWh 증가`, `เพิ่ม +${number.format(added)} kWh ใน ${monthNames[monthOf(campus, v.month).month]}`),
      formula: `+${v.delta} °C × ${v.sensitivity} kWh/day/°C × ${days} days = +${number.format(added)} kWh (${fullMonths[monthOf(campus, v.month).month]} shifts from ${intFmt.format(monthBase)} to ${intFmt.format(monthBase + added)} kWh).`,
      carbonShort,
      beforeEyebrow: `${simulated ? (L("ILLUSTRATIVE", "MÔ PHỎNG", "예시", "จำลอง")) : L("RECORDED", "GHI NHẬN", "기록", "บันทึกจริง")} · ${monthLabel(campus, v.month).toUpperCase()}`,
      beforeMain: `${intFmt.format(monthBase)} kWh`,
      beforeSub: simulated ? (L("Illustrative monthly baseline", "Nền tháng mô phỏng", "예시 월 기준선", "ค่าฐานรายเดือนจำลอง")) : L(`${days} calendar days · observed month baseline`, `${days} ngày · nền tháng thực tế`, `${days}일 · 실측 월 기준선`, `${days} วัน · ค่าฐานเดือนที่บันทึก`),
      afterEyebrow: L(`STRESSED · +${v.delta} °C WARMER MONTH`, `MÔ PHỎNG · NÓNG HƠN +${v.delta} °C`, `시나리오 · +${v.delta} °C 더운 달`, `สถานการณ์ · เดือนที่ร้อนขึ้น +${v.delta} °C`),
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
    label: L("Fixtures kept or reused", "Bộ đèn giữ lại hoặc tái sử dụng", "유지·재사용 등기구", "โคมที่เก็บไว้หรือใช้ซ้ำ"),
    amount: keptOrReused,
    unit: L("of 100", "/ 100 bộ", "/ 100", "จาก 100"),
    result: L(
      `${keptOrReused} of 100 fixtures retained or reused (${recycled} sent for recycling)`,
      `${keptOrReused}/100 bộ đèn giữ lại hoặc tái sử dụng (${recycled} bộ chuyển tái chế)`,
      `100개 중 ${keptOrReused}개 유지·재사용 (${recycled}개 재활용)`,
      `เก็บหรือใช้ซ้ำ ${keptOrReused} จาก 100 ชุด (รีไซเคิล ${recycled} ชุด)`
    ),
    formula: `${v.keep} kept in service + ${v.elsewhere} reused elsewhere + ${recycled} sent for recycling = 100 original fixtures. No unverified embodied carbon assigned.`,
    carbonShort: L("Tracked as hardware ledger", "Theo dõi kiểm kê thiết bị", "설비 목록으로 관리", "ติดตามในบัญชีอุปกรณ์"),
    beforeEyebrow: L("FULL REPLACEMENT · 0 RETAINED", "THAY MỚI TOÀN BỘ · 0 GIỮ LẠI", "전량 교체 · 유지 0", "เปลี่ยนใหม่ทั้งหมด · เก็บไว้ 0"),
    beforeMain: L("100 new units", "100 bộ mới", "신규 100개", "โคมใหม่ 100 ชุด"),
    beforeSub: L("100 fixtures removed without reuse sorting", "Tháo bỏ 100 bộ không phân loại tái sử dụng", "재사용 분류 없이 100개 철거", "ถอด 100 ชุดโดยไม่คัดแยกใช้ซ้ำ"),
    afterEyebrow: L("CIRCULAR LEDGER · BALANCED INVENTORY", "KIỂM KÊ TUẦN HOÀN · CÂN BẰNG", "순환 원장 · 수량 일치", "บัญชีหมุนเวียน · จำนวนครบ"),
    afterMain: L(`${keptOrReused} retained/reused`, `${keptOrReused} giữ lại/tái dùng`, `${keptOrReused}개 유지·재사용`, `เก็บ/ใช้ซ้ำ ${keptOrReused} ชุด`),
    afterSub: L(`${v.keep} kept · ${v.elsewhere} reused · ${recycled} recycled`, `${v.keep} giữ lại · ${v.elsewhere} tái dùng · ${recycled} tái chế`, `유지 ${v.keep} · 재사용 ${v.elsewhere} · 재활용 ${recycled}`, `เก็บ ${v.keep} · ใช้ซ้ำ ${v.elsewhere} · รีไซเคิล ${recycled}`),
    deltaChip: L(`${keptOrReused} / 100 units`, `${keptOrReused} / 100 bộ`, `${keptOrReused} / 100개`, `${keptOrReused} / 100 ชุด`),
    carbonChip: L("No LCA guesswork", "Không suy đoán LCA", "LCA 추측 없음", "ไม่คาดเดาค่า LCA"),
    cues: { mode, amount: keptOrReused, keep: v.keep, elsewhere: v.elsewhere }
  };
}

function syncShiftVisuals() {
  const viewport = $("#shift-viewport");
  if (viewport) viewport.style.setProperty("--split", `${shiftPct}%`);
  if ($("#shift-pct-readout")) {
    $("#shift-pct-readout").textContent = L(`${shiftPct}% intervention reveal`, `So sánh ${shiftPct}%`, `비교 ${shiftPct}%`, `เปรียบเทียบ ${shiftPct}%`);
  }
  model?.setShift(shiftPct / 100);
}

function updateLightingFinance() {
  const v = experiments.lighting;
  const savings = v.tariff === "" ? null : summary.amount * v.tariff;
  const payback = campus.load.length === 12 && savings > 0 && v.fixtureCost !== "" ? v.count * v.fixtureCost / savings : null;
  const financeFormat = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 6 });
  $("#bill-savings").textContent = Number.isFinite(savings) ? financeFormat.format(savings) : "";
  $("#led-payback").textContent = Number.isFinite(payback) ? financeFormat.format(payback) : "";
}

function updateExperiment(animate = false) {
  if (!campus.load.length) return;
  summary = summarize();
  if (mode === "lighting") updateLightingFinance();
  const info = activeModeCopy(mode);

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
      ? L("Cooling stress delta", "Tải làm mát tăng thêm", "냉방 부하 증가분", "ภาระทำความเย็นที่เพิ่ม")
      : mode === "reuse"
        ? L("Hardware retained", "Thiết bị giữ lại/tái dùng", "유지 설비", "อุปกรณ์ที่เก็บไว้")
        : L("Modeled kWh delta (potential)", "Chênh lệch kWh (tiềm năng)", "kWh 변화 (잠재)", "ผลต่าง kWh (ศักยภาพ)");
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
  $("#note-heading").textContent = info.name;
  $("#note-source").textContent = `${campus.title} · ${period(campus)} · ${$("#data-badge").textContent}`;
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
  if (!campus.load.length) return;
  const info = activeModeCopy(mode);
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
      <button id="exp-reset" type="button" class="exp-reset">${L("Reset assumptions", "Đặt lại giả định", "가정 초기화", "รีเซ็ตสมมติฐาน")}</button>
      <a class="button button-dark button-sm" data-workspace-plan href="./workspace.html#plan?campus=${campus.id}">${L("Open in #plan →", "Mở trong #plan →", "#plan에서 열기 →", "เปิดใน #plan →")}</a>
    </div>
  `;

  const form = $("#exp");
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", ({ target }) => {
    const v = experiments[mode];
    if (target.type === "number") {
      v[target.name] = target.value !== "" && target.validity.valid && Number.isFinite(target.valueAsNumber)
        ? target.valueAsNumber : "";
      updateLightingFinance();
      return;
    }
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
    for (const input of form.querySelectorAll('input[type="range"]')) {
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
  if (!campus.load.length) return;
  const info = modeCopy[mode];
  const factor =
    mode === "lighting" && campus.ef
      ? `Grid factor: ${campus.ef.value} ${campus.ef.units} (${campus.ef.source}).`
      : "";
  const content = [
    "SYNERGY · THE LIVING CAMPUS DECISION NOTE",
    `Action: ${info.name}`,
    `Dataset: ${campus.title} · ${period(campus)} · ${notes[campus.id].badge}`,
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
  if (!campus.load.length) return;
  const meta = notes[campus.id];
  const fcVal = meta.computeForecast(campus);
  const lines = [
    "month,status,days,kwh",
    ...campus.load.map((v, i) => `${monthIso(campus, i)},${meta.kind},${campus.days[i]},${v}`),
    `${meta.fcNextLabel},forecast,,${fcVal}`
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
    showCampusPhotos();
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
    const { createModel } = await import("./campus-model.js?v=12");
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
      if (summary && campus.load.length) model.update({ ...summary.cues, shift: shiftPct / 100 });
    }
    model.setStep(storyStep);
    // A slow turn by default; dragging, scrolling or the dial stops it. Visitors who ask for less motion get a still view.
    model.setAutoRotate(!reduced.matches);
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


function renderVkuForecastComparison() {
  const { load } = campusRecords.find(({ id }) => id === "vku");
  const jnu = campusRecords.find(({ id }) => id === "jnu").load;
  const jnuError = jnu.slice(2).reduce((sum, actual, i) => sum + Math.abs(actual - jnu[i + 1]), 0);
  const jnuTotal = jnu.slice(2).reduce((sum, actual) => sum + actual, 0);
  $("#jnu-wape").textContent = `${(100 * jnuError / jnuTotal).toFixed(2)}%`;
  let actualTotal = 0;
  let naiveError = 0;
  let linearError = 0;
  for (let month = 2; month < load.length; month++) {
    const history = load.slice(0, month);
    const meanMonth = (month - 1) / 2;
    const meanLoad = history.reduce((sum, kwh) => sum + kwh, 0) / month;
    const covariance = history.reduce((sum, kwh, i) => sum + (i - meanMonth) * (kwh - meanLoad), 0);
    const variance = history.reduce((sum, _, i) => sum + (i - meanMonth) ** 2, 0);
    const trend = meanLoad + (covariance / variance) * (month - meanMonth);
    actualTotal += load[month];
    naiveError += Math.abs(load[month] - load[month - 1]);
    linearError += Math.abs(load[month] - trend);
  }
  $("#vku-naive-wape").textContent = `${(100 * naiveError / actualTotal).toFixed(2)}%`;
  $("#vku-linear-wape").textContent = `${(100 * linearError / actualTotal).toFixed(2)}%`;
}

renderVkuForecastComparison();
