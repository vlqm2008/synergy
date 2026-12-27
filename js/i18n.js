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
      "hero.title": "AI-powered energy monitoring and decision support<br><em>for low-carbon campuses.</em>",
      "hero.lede": "Decision support for university facility managers: review reported electricity use and peaks, check forecast accuracy, track <strong>Scope-2</strong> emissions with sourced national factors, and test <strong>potential what-if savings</strong> before investing.",
      "hero.ctaPrimary": "Open Workspace →",
      "hero.ctaSecondary": "Explore Evidence",
      "hero.prev": "Previous campus video",
      "hero.next": "Next campus video",
      "hero.play": "Play background video",
      "steps.label": "How to start in 3 steps",
      "steps.1.title": "1. Read reported meter records",
      "steps.1.desc": "Inspect VKU 2024 totals, May peak (140,420 kWh), and forecast accuracy (WAPE).",
      "steps.2.title": "2. Test one change before investing",
      "steps.2.desc": "Compare 100 vs. 1,000 LED fixtures, warmer months (+°C), or fixture reuse.",
      "steps.3.title": "3. Export an A4 decision brief",
      "steps.3.desc": "Carry assumptions into Workspace to inspect 107 OSM roofs and print M&V plans.",
      "story.eyebrow": "Interactive Architectural Narrative",
      "story.title": "From building massing to traceable impact.",
      "evidence.eyebrow": "Meter Evidence and Forecast Boundary",
      "evidence.title": "Read the meter<br>before you act.",
      "evidence.sub": "Campus records below are monthly utility totals (showing daily intensity in kWh/day and next-month chronological forecasts). Day-ahead (24h) ML vs. baseline forecasting is demonstrated separately on hourly reference meters in Workspace.",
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
      "lab.tagBefore": "BEFORE · Baseline",
      "lab.baseLoad": "Baseline period load",
      "lab.carbonImpact": "Scope-2 carbon impact",
      "story.approx": "Approximate model · Campus-level meter boundary",
      "model.rotate": "Auto-rotate",
      "step.slider": "Story step",
      "step.1": "Campus",
      "step.2": "Energy",
      "step.3": "Intervene",
      "step.4": "Impact",
      "step.5": "Workspace",
      "orbit.slider": "Rotate the building 360 degrees",
      "orbit.front": "Front",
      "orbit.right": "Right",
      "orbit.back": "Back",
      "orbit.left": "Left",
      "ch1.buildingLabel": "Building shown",
      "ch1.dataLabel": "Electricity data",
      "model.floors": "Separate floors",
      "model.wire": "Wireframe",
      "ch1.num": "01 · Boundaries",
      "ch1.title": "Ground the model in real meter scope.",
      "ch1.desc": "Synergy pairs each administration building with its true evidence boundary — separating full reported totals (VKU) from partial records (JNU Ara) and simulations (KMUTNB).",
      "ch2.num": "02 · Baseline",
      "ch2.title": "Separate floors to inspect daily load.",
      "ch2.desc": "Floor plates separate to highlight daily load intensity and seasonal peaks without claiming room-level sub-meters where only campus bills exist.",
      "ch2.dailyLabel": "Daily intensity",
      "ch2.peakLabel": "Peak recorded month",
      "ch3.num": "03 · Intervene",
      "ch3.title": "Test one transparent operational lever.",
      "ch3.desc": "Choose a single physical change — LED lighting, a +2 °C warmer month, or circular fixture reuse — and see the circuit respond live.",
      "ch3.pillLight": "Lighting (40W → 24W)",
      "ch3.pillHeat": "Warmer month (+2 °C)",
      "ch3.pillReuse": "Circular reuse (100 units)",
      "ch4.num": "04 · Impact",
      "ch4.title": "Verify the math before investing.",
      "ch4.desc": "Every kWh and Scope-2 carbon estimate prints its exact formula beside the chronological forecast error (WAPE).",
      "ch5.num": "05 · Action",
      "ch5.title": "Carry your plan into Workspace.",
      "ch5.desc": "Continue into Workspace to inspect expanding-window forecasts, 107 named OSM roof outlines, and print an A4 decision brief.",
      "ch5.ctaPlan": "Continue in Workspace #plan →",
      "ch5.ctaLab": "Tune in Energy Shift ↑",
      "views.eyebrow": "Campus Photography and Scope",
      "views.title": "See where the<br>numbers come from.",
      "views.sub": "Reported campus views across VKU (Vietnam), JNU (South Korea), and KMUTNB (Thailand). Full licenses and sources are listed in Image credits.",
      "projects.eyebrow": "Public Reference Projects",
      "projects.title": "What universities<br>are putting to work.",
      "projects.sub": "Two documented initiatives illustrate how campuses turn energy infrastructure into living laboratories — kept explicitly distinct from Synergy’s modeled scenarios.",
      "proj.1.meta": "<span>Operating since 2018</span> Da Nang, Vietnam",
      "proj.1.title": "Metered rooftop solar at UD-DUT",
      "proj.1.desc": "The University of Danang documents a 49.6 kWp SolarBK installation at its University of Science and Technology. Digital meters log generation for teaching and operational research.",
      "proj.1.note": "Boundary note: UD-DUT is a separate member campus from VKU. Synergy’s VKU electricity series pertains exclusively to VKU.",
      "proj.1.link1": "Read university report ↗",
      "proj.1.link2": "Inspect 107 roof outlines →",
      "proj.2.meta": "<span>Site agreement · Nov 2026</span> Jeju, South Korea",
      "proj.2.title": "Green hydrogen research at JNU Ara",
      "proj.2.desc": "Jeju National University and Korea Hydro & Nuclear Power announced a site agreement at Ara Campus to test green hydrogen demonstration systems with variable renewable power.",
      "proj.2.note": "Boundary note: Announced research agreement; separate from the Ara Lot 1 January–August 2026 electricity series.",
      "proj.2.link1": "Read project coverage ↗",
      "proj.2.link2": "Review JNU Ara evidence →",
      "about.eyebrow": "Decision Governance",
      "about.title": "Make every number<br>traceable.",
      "about.sub": "Every Synergy estimate carries its inputs, meter boundary, forecast WAPE, and physical verification protocol — ready for A4 PDF printing or CSV audit export.",
      "about.road.1": "<strong>01 Survey</strong><span>Audit fixtures &amp; runtime</span>",
      "about.road.2": "<strong>02 Pilot</strong><span>Test 100 fixtures (~2.1 t CO₂/yr)</span>",
      "about.road.3": "<strong>03 Measure</strong><span>Verify metered kWh</span>",
      "about.road.4": "<strong>04 Scale</strong><span>Roll out 1,000+ (~21.1 t CO₂/yr)</span>",
      "about.openPlan": "Open Scenario in Workspace #plan",
      "about.browseTools": "Browse all 8 energy tools",
      "about.saveSign": "Save draft and Sign in",
      "about.download": "Download decision note (.txt)",
      "about.report": "A4 Report and Print PDF →",
      "note.eyebrow": "Live Scenario Brief",
      "note.dtSource": "Selected evidence",
      "note.dtResult": "Modeled result (potential)",
      "note.dtVerify": "On-site verification step",
      "acc.1.q": "Data boundaries, coverage, and forecast accuracy (Reported · Partial · Simulated)",
      "acc.1.a": "<strong>VKU (Da Nang, Vietnam · Reported 2024):</strong> 12 reported institutional monthly totals (1,391,056 kWh; May peak 140,420 kWh; ~15.2% WAPE across 10 chronological test months). <strong>JNU Ara (Jeju · Partial Jan–Aug 2026):</strong> 8 reported Ara Lot 1 readings (~8.7% WAPE across 6 test months; Sep–Dec 2026 remain explicit unrecorded gaps and are never annualized). <strong>KMUTNB (Bangkok · Simulated 2024):</strong> Synthetic 3-building scenario covering Academic (B001), Laboratory (B002), and Office (B003) (~19.3% WAPE across 10 simulated test months).",
      "acc.2.q": "107 OpenStreetMap roof outlines and AI anomaly methodology",
      "acc.2.a": "Rooftop screening includes 107 named OpenStreetMap building outlines (12 VKU, 56 JNU, 39 KMUTNB; ODbL 1.0) requiring field survey before engineering procurement. Hourly 24h day-ahead ML forecasting and anomaly detection are demonstrated on <strong>SeoulTech</strong> and <strong>CU-BEMS (Thailand)</strong> benchmark datasets in Workspace and clearly labeled as separate method-validation datasets. Local calculations run 100% offline by default.",
      "acc.3.q": "4-step Net-Zero rollout and physical verification (M&V) protocol",
      "acc.3.a": "<strong>01 Survey:</strong> verify lamp power (W) and operating hours. <strong>02 Pilot:</strong> retrofit 100 fixtures (~3,200 kWh/yr potential; ~2.1 t CO₂/yr Scope 2 at Vietnam grid factor 0.6592 kg CO₂/kWh). <strong>03 Measure:</strong> sub-meter the pilot circuit on matched occupied days before and after replacement to confirm actual savings. <strong>04 Scale:</strong> expand to 1,000+ fixtures (~21.1 t CO₂/yr potential) only after pilot savings are confirmed. <a href=\"./workspace.html#sources\">Workspace data sources</a> · <a href=\"./field/credits.html\">Image credits</a> · <a href=\"./workspace.html#case\">VKU case study</a>",
      "team.eyebrow": "Cross-Campus Collaboration · VKU · KMUTNB · JNU",
      "team.title": "Meet Team 06",
      "team.sub": "Five students across Vietnam, Thailand, and South Korea collaborating on low-carbon university energy monitoring and decision support.",
      "team.inst.kmutnb": "KMUTNB, Thailand",
      "team.inst.vku": "VKU, Vietnam",
      "team.inst.jnu": "JNU, South Korea",
      "team.m1.major": "Energy Technology and Management",
      "team.m2.major": "Data Science and Computational for Business and Industry",
      "team.m3.major": "AI & Data Science",
      "team.m4.major": "AI & Data Science",
      "team.m5.major": "Tourism Development",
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
      "hero.lede": "Hỗ trợ ra quyết định cho cán bộ quản lý cơ sở đại học: theo dõi điện năng đã báo cáo và tháng cao điểm, kiểm tra độ chính xác dự báo, tính phát thải <strong>Scope 2</strong> có nguồn hệ số quốc gia, và thử nghiệm <strong>kịch bản tiết kiệm tiềm năng</strong> trước khi đầu tư.",
      "hero.ctaPrimary": "Mở Workspace →",
      "hero.ctaSecondary": "Xem dữ liệu thực",
      "hero.prev": "Video campus trước",
      "hero.next": "Video campus tiếp theo",
      "hero.play": "Phát video nền",
      "steps.label": "Bắt đầu nhanh trong 3 bước",
      "steps.1.title": "1. Đọc số liệu công tơ đã báo cáo",
      "steps.1.desc": "Xem 12 tháng của VKU 2024, đỉnh tháng 5 (140,420 kWh) và sai số dự báo (WAPE).",
      "steps.2.title": "2. Thử 1 thay đổi trước khi đầu tư",
      "steps.2.desc": "So sánh 100 vs. 1,000 bóng LED, tháng nóng hơn (+°C) hoặc tái sử dụng thiết bị.",
      "steps.3.title": "3. Xuất báo cáo quyết định A4",
      "steps.3.desc": "Mang giả định vào Workspace để xem 107 mái nhà OSM và in kế hoạch kiểm chứng M&V.",
      "story.eyebrow": "Mô hình kiến trúc tương tác",
      "story.title": "Từ khối tòa nhà đến tác động đo đếm được.",
      "evidence.eyebrow": "Bằng chứng công tơ và giới hạn dự báo",
      "evidence.title": "Đọc công tơ<br>trước khi hành động.",
      "evidence.sub": "Dữ liệu cấp trường bên dưới là tổng điện theo tháng (kèm trung bình kWh/ngày và dự báo tháng kế tiếp). Dự báo ML 1 ngày trước (24h) so với baseline được trình diễn riêng trên công tơ tham chiếu theo giờ trong Workspace.",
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
      "lab.tagBefore": "TRƯỚC · Nền chuẩn",
      "lab.baseLoad": "Tổng điện nền kỳ đo",
      "lab.carbonImpact": "Phát thải điện lưới (Scope 2)",
      "story.approx": "Mô hình 3D minh họa · Ranh giới công tơ cấp trường",
      "model.rotate": "Tự xoay",
      "step.slider": "Bước của câu chuyện",
      "step.1": "Campus",
      "step.2": "Năng lượng",
      "step.3": "Can thiệp",
      "step.4": "Tác động",
      "step.5": "Workspace",
      "orbit.slider": "Xoay tòa nhà 360 độ",
      "orbit.front": "Trước",
      "orbit.right": "Phải",
      "orbit.back": "Sau",
      "orbit.left": "Trái",
      "ch1.buildingLabel": "Tòa nhà hiển thị",
      "ch1.dataLabel": "Dữ liệu điện",
      "model.floors": "Tách tầng",
      "model.wire": "Khung dây",
      "ch1.num": "01 · Ranh giới đo",
      "ch1.title": "Neo mô hình vào đúng phạm vi công tơ thực.",
      "ch1.desc": "Synergy gắn mỗi tòa nhà với ranh giới dữ liệu thật — tách bạch số liệu toàn trường đã báo cáo (VKU), dữ liệu thiếu kỳ (JNU Ara) và kịch bản mô phỏng (KMUTNB).",
      "ch2.num": "02 · Tải nền",
      "ch2.title": "Tách tầng để xem cường độ điện theo ngày.",
      "ch2.desc": "Các sàn tách lớp làm nổi bật cường độ tiêu thụ kWh/ngày và đỉnh mùa nóng mà không gán ghép giả định công tơ từng phòng khi chỉ có hóa đơn tổng.",
      "ch2.dailyLabel": "Cường độ ngày",
      "ch2.peakLabel": "Tháng cao điểm ghi nhận",
      "ch3.num": "03 · Can thiệp",
      "ch3.title": "Thử nghiệm một giải pháp vận hành minh bạch.",
      "ch3.desc": "Chọn một thay đổi vật lý — thay đèn LED, kịch bản tháng nóng hơn +2 °C hoặc tái sử dụng bộ đèn — và quan sát mạch tải phản hồi tức thì.",
      "ch3.pillLight": "Đèn LED (40W → 24W)",
      "ch3.pillHeat": "Tháng nóng hơn (+2 °C)",
      "ch3.pillReuse": "Tái sử dụng (100 bộ)",
      "ch4.num": "04 · Tác động",
      "ch4.title": "Kiểm tra công thức trước khi duyệt đầu tư.",
      "ch4.desc": "Mọi ước tính điện năng (kWh) và phát thải Scope 2 đều hiển thị công thức rõ ràng bên cạnh sai số kiểm thử dự báo (WAPE).",
      "ch5.num": "05 · Hành động",
      "ch5.title": "Chuyển kịch bản sang Workspace.",
      "ch5.desc": "Tiếp tục trong Workspace để xem kiểm thử dự báo, 107 mái nhà OSM có tên và xuất báo cáo quyết định A4.",
      "ch5.ctaPlan": "Tiếp tục tại Workspace #plan →",
      "ch5.ctaLab": "Chỉnh thông số ở Energy Shift ↑",
      "views.eyebrow": "Hình ảnh thực tế và phạm vi đo",
      "views.title": "Xem dữ liệu<br>đến từ đâu.",
      "views.sub": "Ảnh thực tế các khuôn viên VKU (Việt Nam), JNU (Hàn Quốc) và KMUTNB (Thái Lan). Đầy đủ giấy phép và nguồn ảnh nằm ở trang Nguồn ảnh.",
      "projects.eyebrow": "Dự án tham khảo công khai",
      "projects.title": "Các trường đại học<br>đang triển khai gì.",
      "projects.sub": "Hai sáng kiến đã công bố cho thấy cách các trường đại học biến hạ tầng năng lượng thành phòng thí nghiệm sống — được tách biệt rõ khỏi các kịch bản mô phỏng của Synergy.",
      "proj.1.meta": "<span>Vận hành từ 2018</span> Đà Nẵng, Việt Nam",
      "proj.1.title": "Điện mặt trời áp mái có đo đếm tại ĐH Bách khoa – ĐHĐN (UD-DUT)",
      "proj.1.desc": "Đại học Đà Nẵng ghi nhận hệ thống SolarBK công suất 49.6 kWp tại Trường ĐH Bách khoa. Công tơ số ghi nhận sản lượng phục vụ giảng dạy và nghiên cứu vận hành.",
      "proj.1.note": "Lưu ý ranh giới: UD-DUT là trường thành viên độc lập với VKU. Chuỗi điện năng VKU trong Synergy chỉ thuộc riêng VKU.",
      "proj.1.link1": "Đọc báo cáo của ĐHĐN ↗",
      "proj.1.link2": "Xem 107 viền mái nhà →",
      "proj.2.meta": "<span>Thỏa thuận địa điểm · T11/2026</span> Jeju, Hàn Quốc",
      "proj.2.title": "Nghiên cứu hydro xanh tại JNU Ara",
      "proj.2.desc": "Đại học Quốc gia Jeju và KHNP công bố thỏa thuận thử nghiệm hệ thống trình diễn hydro xanh kết hợp nguồn năng lượng tái tạo biến thiên tại khuôn viên Ara.",
      "proj.2.note": "Lưu ý ranh giới: Đây là thỏa thuận nghiên cứu được công bố, tách biệt hoàn toàn với chuỗi điện năng Ara Lot 1 (T1–T8/2026).",
      "proj.2.link1": "Xem tin bài dự án ↗",
      "proj.2.link2": "Xem dữ liệu JNU Ara →",
      "about.eyebrow": "Quản trị quyết định",
      "about.title": "Mọi con số đều<br>truy xuất được.",
      "about.sub": "Mỗi ước tính của Synergy đều đi kèm thông số đầu vào, ranh giới công tơ, sai số WAPE và quy trình đo kiểm thực tế — sẵn sàng in PDF A4 hoặc xuất CSV.",
      "about.road.1": "<strong>01 Khảo sát</strong><span>Kiểm đếm đèn &amp; giờ bật</span>",
      "about.road.2": "<strong>02 Thí điểm</strong><span>Thử 100 bộ (~2.1 t CO₂/năm)</span>",
      "about.road.3": "<strong>03 Đo kiểm</strong><span>Đo kWh thực tế trên mạch</span>",
      "about.road.4": "<strong>04 Nhân rộng</strong><span>Mở rộng 1,000+ (~21.1 t CO₂/năm)</span>",
      "about.openPlan": "Mở kịch bản trong Workspace #plan",
      "about.browseTools": "Xem đủ 8 công cụ năng lượng",
      "about.saveSign": "Lưu bản nháp và Đăng nhập",
      "about.download": "Tải ghi chú quyết định (.txt)",
      "about.report": "Báo cáo A4 và In PDF →",
      "note.eyebrow": "Tóm tắt kịch bản đang chọn",
      "note.dtSource": "Dữ liệu đối chiếu",
      "note.dtResult": "Kết quả mô phỏng (tiềm năng)",
      "note.dtVerify": "Bước đo kiểm thực tế (M&V)",
      "acc.1.q": "Ranh giới dữ liệu, độ phủ và kiểm thử dự báo (Thực tế · Thiếu kỳ · Mô phỏng)",
      "acc.1.a": "<strong>VKU (Đà Nẵng, Việt Nam · Thực tế 2024):</strong> 12 tháng tổng điện toàn trường (1,391,056 kWh; đỉnh tháng 5 đạt 140,420 kWh; ~15.2% WAPE trên 10 tháng kiểm thử). <strong>JNU Ara (Jeju · Thiếu kỳ T1–T8/2026):</strong> 8 tháng thực tế tại Ara Lot 1 (~8.7% WAPE trên 6 tháng kiểm thử; T9–T12/2026 để trống minh bạch, không tự quy đổi cả năm). <strong>KMUTNB (Bangkok · Mô phỏng 2024):</strong> Kịch bản giả lập đủ 3 nhóm tòa nhà MVP: Giảng đường Academic (B001), Phòng thí nghiệm Lab (B002) và Văn phòng Office (B003) (~19.3% WAPE trên 10 tháng kiểm thử).",
      "acc.2.q": "107 mái nhà OpenStreetMap và phương pháp dự báo / bất thường AI",
      "acc.2.a": "Sàng lọc điện mặt trời gồm 107 viền mái nhà OpenStreetMap có tên (12 VKU, 56 JNU, 39 KMUTNB; ODbL 1.0), cần khảo sát kết cấu thực tế trước khi mua sắm. Dự báo ML 24h trước (day-ahead) và phát hiện bất thường theo giờ được trình diễn trên bộ dữ liệu chuẩn <strong>SeoulTech</strong> và <strong>CU-BEMS (Thái Lan)</strong> trong Workspace (tách biệt rõ khỏi dữ liệu nền của trường). Mọi phép tính cục bộ chạy 100% offline.",
      "acc.3.q": "Lộ trình Net-Zero 4 bước và quy trình đo kiểm thực tế (M&V)",
      "acc.3.a": "<strong>01 Khảo sát:</strong> xác nhận công suất bóng (W) và số giờ vận hành. <strong>02 Thí điểm:</strong> thay 100 bộ đèn (~3,200 kWh/năm tiềm năng; ~2.1 t CO₂/năm Scope 2 với hệ số lưới điện Việt Nam 0.6592 kg CO₂/kWh). <strong>03 Đo kiểm:</strong> gắn công tơ phụ đo mạch thí điểm trong các ngày học tương đương trước và sau khi thay để xác nhận mức tiết kiệm thực. <strong>04 Nhân rộng:</strong> mở rộng lên 1,000+ bộ đèn (~21.1 t CO₂/năm tiềm năng) chỉ sau khi đã kiểm chứng thí điểm. <a href=\"./workspace.html#sources\">Nguồn dữ liệu Workspace</a> · <a href=\"./field/credits.html\">Nguồn ảnh</a> · <a href=\"./workspace.html#case\">Nghiên cứu điển hình VKU</a>",
      "team.eyebrow": "Hợp tác liên trường · VKU · KMUTNB · JNU",
      "team.title": "Đội ngũ Nhóm 06",
      "team.sub": "Năm sinh viên từ Việt Nam, Thái Lan và Hàn Quốc cùng phát triển công cụ giám sát điện năng và hỗ trợ ra quyết định giảm phát thải cho trường đại học.",
      "team.inst.kmutnb": "KMUTNB, Thái Lan",
      "team.inst.vku": "VKU, Việt Nam",
      "team.inst.jnu": "JNU, Hàn Quốc",
      "team.m1.major": "Công nghệ và Quản lý Năng lượng",
      "team.m2.major": "Khoa học Dữ liệu và Tính toán cho Kinh doanh & Công nghiệp",
      "team.m3.major": "Trí tuệ Nhân tạo & Khoa học Dữ liệu",
      "team.m4.major": "Trí tuệ Nhân tạo & Khoa học Dữ liệu",
      "team.m5.major": "Phát triển Du lịch",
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
    document.querySelectorAll("[data-i18n-aria]").forEach((el) => {
      const key = el.dataset.i18nAria;
      if (t[key] !== undefined) el.setAttribute("aria-label", t[key]);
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
