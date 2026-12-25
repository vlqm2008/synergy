// Synergy Bilingual (VI / EN) UI Controller + Accessible Accordion Controller
// Strictly translates UI chrome/headings/labels only — NEVER alters numerical data, kWh, WAPE, CO2 factors, or formulas.
(function () {
  const LANG_KEY = "syn-lang-1";

  const dict = {
    en: {
      "nav.evidence": "Evidence",
      "nav.lab": "Energy Shift",
      "nav.story": "3D Story",
      "nav.projects": "Projects",
      "nav.workspace": "Open workspace",
      "hero.eyebrow": "Team 06 · Low-Carbon University Buildings in Vietnam",
      "hero.title": "AI-powered energy monitoring<br><em>for low-carbon campuses.</em>",
      "hero.lede": "Built for university electricity managers in Vietnam (VKU, Da Nang). One question before every retrofit: <strong>What should we test before investing?</strong> Monitor monthly records, spot anomalies, simulate operational savings, and export a traceable A4 brief.",
      "hero.ctaPrimary": "Open Workspace →",
      "hero.ctaSecondary": "Explore Evidence",
      "steps.label": "How to start in 3 steps",
      "steps.1.title": "1. Read verified meter records",
      "steps.1.desc": "Inspect VKU 2024 totals, May peak (140,420 kWh), and forecast accuracy (WAPE).",
      "steps.2.title": "2. Test one change before investing",
      "steps.2.desc": "Compare 100 vs. 1,000 LED fixtures, warmer months (+°C), or fixture reuse.",
      "steps.3.title": "3. Export an A4 decision brief",
      "steps.3.desc": "Carry assumptions into Workspace to inspect 107 OSM roofs and print M&V plans.",
      "story.eyebrow": "Interactive Architectural Narrative",
      "story.title": "From building massing to traceable impact.",
      "evidence.eyebrow": "Meter Evidence and Forecast Boundary",
      "evidence.title": "Read the meter<br>before you act.",
      "evidence.sub": "Switch campuses to inspect monthly electricity readings, next-month chronological forecasts, WAPE backtest accuracy, and unrecorded gaps.",
      "evidence.chartTitle": "Electricity by month",
      "evidence.chartSub": "Observed monthly kWh + chronological next-month forecast",
      "evidence.legRecorded": "Recorded kWh",
      "evidence.legPeak": "Peak month",
      "evidence.legFc": "Next-month forecast",
      "evidence.legGap": "Unrecorded gap",
      "evidence.fcLabel": "Next-month forecast",
      "evidence.tableSummary": "Inspect monthly table and CSV",
      "evidence.exportCsv": "Export monthly CSV",
      "evidence.openAudit": "Open full Audit →",
      "lab.eyebrow": "Signature Interaction · The Energy Shift",
      "lab.title": "Scrub before and after.<br>Edit every assumption.",
      "lab.sub": "Drag or use arrow keys on the comparison slider while tuning live assumptions. Every change synchronizes with the 3D building twin and carries straight into Workspace #plan.",
      "lab.modeLighting": "Lighting retrofit",
      "lab.modeHeat": "Warmer month (+°C)",
      "lab.modeReuse": "Equipment reuse",
      "lab.syncPlan": "Sync to Workspace #plan →",
      "views.eyebrow": "Campus Photography and Scope",
      "views.title": "See where the<br>numbers come from.",
      "views.sub": "Verified campus views across VKU (Vietnam), JNU (South Korea), and KMUTNB (Thailand). Full licenses and sources are listed in Image credits.",
      "projects.eyebrow": "Public Reference Projects",
      "projects.title": "What universities<br>are putting to work.",
      "about.eyebrow": "Decision Governance",
      "about.title": "Make every number<br>traceable.",
      "about.sub": "Every Synergy estimate carries its inputs, meter boundary, forecast WAPE, and physical verification protocol — ready for A4 PDF printing or CSV audit export.",
      "about.openPlan": "Open Scenario in Workspace #plan",
      "about.browseTools": "Browse all 8 energy tools",
      "about.saveSign": "Save draft and Sign in",
      "about.download": "Download decision note (.txt)",
      "about.report": "A4 Report and Print PDF →",
      "acc.1.q": "Data boundaries, coverage, and forecast accuracy (Reported · Partial · Simulated)",
      "acc.2.q": "107 OpenStreetMap roof outlines and AI anomaly methodology",
      "acc.3.q": "4-step Net-Zero rollout and physical verification (M&V) protocol",
      "foot.mission": "AI-powered energy monitoring and decision support for low-carbon university buildings in Vietnam (VKU) with regional benchmarks (JNU Ara, KMUTNB).",
      "foot.colExplore": "Explore",
      "foot.colWorkspace": "Workspace",
      "foot.colGov": "Governance & Account",
      "foot.wsHome": "Campus Overview",
      "foot.wsPlan": "Compare Actions",
      "foot.wsSolar": "Solar Map (107 roofs)",
      "foot.wsReport": "A4 Decision Report",
      "foot.sources": "Data sources",
      "foot.tools": "Explore tools",
      "foot.credits": "Image credits",
      "foot.github": "GitHub",
      "foot.legal": "Global Net-Zero AI Co-Lab and Hackathon 2026 · Team 06 · VKU · JNU · KMUTNB",
      "lang.label": "EN",
      "lang.aria": "Switch language to Vietnamese"
    },
    vi: {
      "nav.evidence": "Dữ liệu thực",
      "nav.lab": "Mô phỏng",
      "nav.story": "Mô hình 3D",
      "nav.projects": "Dự án",
      "nav.workspace": "Mở Workspace",
      "hero.eyebrow": "Nhóm 06 · Tòa nhà đại học phát thải thấp tại Việt Nam",
      "hero.title": "Giám sát điện năng bằng AI<br><em>cho đại học phát thải thấp.</em>",
      "hero.lede": "Thiết kế cho cán bộ quản lý điện tại Việt Nam (VKU, Đà Nẵng). Một câu hỏi trước mọi khoản đầu tư: <strong>Nên thử gì trước khi đầu tư?</strong> Theo dõi hóa đơn thực tế, phát hiện bất thường, mô phỏng tiết kiệm và xuất báo cáo A4 rõ nguồn gốc.",
      "hero.ctaPrimary": "Mở Workspace →",
      "hero.ctaSecondary": "Xem dữ liệu thực",
      "steps.label": "Bắt đầu nhanh trong 3 bước",
      "steps.1.title": "1. Đọc số liệu công tơ thực tế",
      "steps.1.desc": "Xem 12 tháng của VKU 2024, đỉnh tháng 5 (140,420 kWh) và sai số dự báo (WAPE).",
      "steps.2.title": "2. Thử 1 thay đổi trước khi đầu tư",
      "steps.2.desc": "So sánh 100 vs. 1,000 bóng LED, tháng nóng hơn (+°C) hoặc tái sử dụng thiết bị.",
      "steps.3.title": "3. Xuất báo cáo quyết định A4",
      "steps.3.desc": "Mang giả định vào Workspace để xem 107 mái nhà OSM và in kế hoạch kiểm chứng M&V.",
      "story.eyebrow": "Mô hình kiến trúc tương tác",
      "story.title": "Từ khối tòa nhà đến tác động đo đếm được.",
      "evidence.eyebrow": "Bằng chứng công tơ và giới hạn dự báo",
      "evidence.title": "Đọc công tơ<br>trước khi hành động.",
      "evidence.sub": "Chuyển giữa các trường để xem điện năng theo tháng, dự báo tháng kế tiếp, sai số kiểm thử WAPE và các tháng thiếu dữ liệu.",
      "evidence.chartTitle": "Điện năng theo tháng",
      "evidence.chartSub": "Sản lượng kWh ghi nhận theo tháng + dự báo tháng kế tiếp",
      "evidence.legRecorded": "kWh ghi nhận",
      "evidence.legPeak": "Tháng đỉnh tải",
      "evidence.legFc": "Dự báo tháng tới",
      "evidence.legGap": "Tháng thiếu dữ liệu",
      "evidence.fcLabel": "Dự báo tháng kế tiếp",
      "evidence.tableSummary": "Xem bảng số liệu tháng và CSV",
      "evidence.exportCsv": "Xuất CSV theo tháng",
      "evidence.openAudit": "Mở kiểm toán đầy đủ →",
      "lab.eyebrow": "Tương tác chính · The Energy Shift",
      "lab.title": "So sánh trước và sau.<br>Tự chỉnh mọi giả định.",
      "lab.sub": "Kéo hoặc dùng phím mũi tên trên thanh so sánh trong khi chỉnh thông số. Mọi thay đổi đồng bộ với mô hình 3D và chuyển thẳng sang Workspace #plan.",
      "lab.modeLighting": "Thay đèn LED",
      "lab.modeHeat": "Tháng nóng hơn (+°C)",
      "lab.modeReuse": "Tái sử dụng thiết bị",
      "lab.syncPlan": "Đồng bộ sang Workspace #plan →",
      "views.eyebrow": "Hình ảnh thực tế và phạm vi đo",
      "views.title": "Xem dữ liệu<br>đến từ đâu.",
      "views.sub": "Ảnh thực tế các khuôn viên VKU (Việt Nam), JNU (Hàn Quốc) và KMUTNB (Thái Lan). Đầy đủ giấy phép và nguồn ảnh nằm ở trang Nguồn ảnh.",
      "projects.eyebrow": "Dự án tham khảo công khai",
      "projects.title": "Các trường đại học<br>đang triển khai gì.",
      "about.eyebrow": "Quản trị quyết định",
      "about.title": "Mọi con số đều<br>truy xuất được.",
      "about.sub": "Mỗi ước tính của Synergy đều đi kèm thông số đầu vào, ranh giới công tơ, sai số WAPE và quy trình đo kiểm thực tế — sẵn sàng in PDF A4 hoặc xuất CSV.",
      "about.openPlan": "Mở kịch bản trong Workspace #plan",
      "about.browseTools": "Xem đủ 8 công cụ năng lượng",
      "about.saveSign": "Lưu bản nháp và Đăng nhập",
      "about.download": "Tải ghi chú quyết định (.txt)",
      "about.report": "Báo cáo A4 và In PDF →",
      "acc.1.q": "Ranh giới dữ liệu, độ phủ và kiểm thử dự báo (Thực tế · Thiếu kỳ · Mô phỏng)",
      "acc.2.q": "107 mái nhà OpenStreetMap và phương pháp phát hiện bất thường AI",
      "acc.3.q": "Lộ trình Net-Zero 4 bước và quy trình đo kiểm thực tế (M&V)",
      "foot.mission": "Giám sát điện năng bằng AI và hỗ trợ ra quyết định cho tòa nhà đại học phát thải thấp tại Việt Nam (VKU) kèm đối chiếu khu vực (JNU Ara, KMUTNB).",
      "foot.colExplore": "Khám phá",
      "foot.colWorkspace": "Không gian làm việc",
      "foot.colGov": "Minh bạch & Tài khoản",
      "foot.wsHome": "Tổng quan trường",
      "foot.wsPlan": "So sánh giải pháp",
      "foot.wsSolar": "Bản đồ mái Solar (107)",
      "foot.wsReport": "Báo cáo quyết định A4",
      "foot.sources": "Nguồn dữ liệu",
      "foot.tools": "Công cụ",
      "foot.credits": "Nguồn ảnh",
      "foot.github": "GitHub",
      "foot.legal": "Global Net-Zero AI Co-Lab and Hackathon 2026 · Nhóm 06 · VKU · JNU · KMUTNB",
      "lang.label": "VI",
      "lang.aria": "Chuyển ngôn ngữ sang tiếng Anh"
    }
  };

  function getLang() {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === "vi" || saved === "en" ? saved : "en";
    } catch {
      return "en";
    }
  }

  function setLang(lang) {
    const next = lang === "vi" ? "vi" : "en";
    try { localStorage.setItem(LANG_KEY, next); } catch {}
    document.documentElement.lang = next;
    const t = dict[next];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.dataset.i18n;
      if (t[key] !== undefined) el.textContent = t[key];
    });
    document.querySelectorAll("[data-i18n-html]").forEach((el) => {
      const key = el.dataset.i18nHtml;
      if (t[key] !== undefined) el.innerHTML = t[key];
    });
    document.querySelectorAll("[data-lang-toggle]").forEach((btn) => {
      btn.textContent = t["lang.label"];
      btn.setAttribute("aria-label", t["lang.aria"]);
      btn.setAttribute("aria-pressed", String(next === "vi"));
    });
    window.dispatchEvent(new CustomEvent("syn-lang-change", { detail: { lang: next } }));
  }

  function initAccordions() {
    document.querySelectorAll(".syn-accordion").forEach((acc) => {
      const triggers = Array.from(acc.querySelectorAll(".syn-acc-trigger"));
      triggers.forEach((btn, idx) => {
        btn.addEventListener("click", () => {
          const expanded = btn.getAttribute("aria-expanded") === "true";
          const panel = document.getElementById(btn.getAttribute("aria-controls"));
          btn.setAttribute("aria-expanded", String(!expanded));
          if (panel) panel.hidden = expanded;
        });
        btn.addEventListener("keydown", (e) => {
          if (e.key === "ArrowDown") {
            e.preventDefault();
            triggers[(idx + 1) % triggers.length].focus();
          } else if (e.key === "ArrowUp") {
            e.preventDefault();
            triggers[(idx - 1 + triggers.length) % triggers.length].focus();
          } else if (e.key === "Home") {
            e.preventDefault();
            triggers[0].focus();
          } else if (e.key === "End") {
            e.preventDefault();
            triggers[triggers.length - 1].focus();
          }
        });
      });
    });
  }

  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-lang-toggle]");
    if (btn) {
      setLang(getLang() === "en" ? "vi" : "en");
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    setLang(getLang());
    initAccordions();
  });

  window.SynergyI18n = { getLang, setLang };
})();
