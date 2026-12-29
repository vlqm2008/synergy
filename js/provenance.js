const provenanceCopy = {
  en: {
    title: "Data Provenance",
    intro: "Check where the figures come from, what they cover and where to use caution.",
    language: "Language",
    campus: "Campus datasets",
    campusCols: ["Campus", "Data", "Period", "Status", "Source", "Limitation"],
    rows: [
      ["Monthly electricity · 12 months", "Jan–Dec 2024", "Reported", "University of Danang · Decision 5495", "Institution-wide totals cannot identify waste in individual buildings or by end use."],
      ["Monthly electricity · Ara Lot 1", "Sep 2025 – Aug 2026 (summary window)", "Reported", "MOLIT Architecture HUB · Team 06 dataset", "Confirm the meter boundary. Three addresses appear under the lot, which excludes other lots. Only Jan–Aug 2026 was checked against the original CSV. Forecast testing uses Jan 2023 – Aug 2026 (44 months)."],
      ["Monthly electricity · buildings B001–B003", "Jan–Dec 2024", "Illustrative", "Team 06 synthetic dataset", "Not measured at KMUTNB. The published FY2023 total for Faculty of Technical Education buildings 52 and 44 is a separate record."]
    ],
    solar: "Solar method",
    formula: "PV generation (kWh) = capacity (kWp) × daily irradiance (kWh/m²/day) × days × performance ratio × (1 − shading fraction).",
    solarNote: "Use one 400 W module per 2 m² of usable roof. Apply efficiency savings first, cap self-use at remaining monthly demand and exclude exports from avoided grid use.",
    solarSource: "2001–2025 monthly climatology · Daily horizontal irradiance",
    solarCols: ["Campus", "Latitude", "Longitude", "Source"],
    factors: "Emission factors",
    factorCols: ["Country", "Value", "Unit", "Year", "Publisher", "Note"],
    countries: ["Vietnam", "South Korea", "Thailand"],
    factorsNotes: ["2023 factor used with VKU’s 2024 record.", "Official Letter No. 11232/BNNMT-BĐKH.", "2023 historical proxy for the JNU record. Values are in CO₂e.", "Mitigation project factor. Applied to KMUTNB’s illustrative series only."],
    reference: "Reference datasets",
    referenceNotes: ["Floor 4 lighting, Dec 2019.", "Source TotalLoad scale · CC BY 4.0.", "Sustainability Report 2023, Table 4."],
    referenceScope: "These benchmarks are separate from campus electricity records.",
    licenses: "Licenses",
    osm: "107 mapped footprints (12 VKU, 56 JNU, 39 KMUTNB) plus a derived VKU north-wing subdivision outside that count.",
    osmLimits: "OSM edit dates differ from survey dates. Rotated boxes approximate dimensions. Footprints are separate from meter coverage.",
    credits: "Asset credits"
  },
  vi: {
    title: "Nguồn gốc dữ liệu",
    intro: "Xem nguồn, phạm vi và giới hạn của từng bộ số liệu.",
    language: "Ngôn ngữ",
    campus: "Dữ liệu các trường",
    campusCols: ["Trường", "Dữ liệu", "Kỳ", "Trạng thái", "Nguồn", "Giới hạn"],
    rows: [
      ["Điện theo tháng · 12 tháng", "01–12/2024", "Đã công bố", "Đại học Đà Nẵng · Quyết định 5495", "Tổng điện toàn trường không xác định được lãng phí theo từng tòa nhà hay mục đích sử dụng."],
      ["Điện theo tháng · Lô Ara 1", "09/2025 – 08/2026 (kỳ tóm tắt)", "Đã công bố", "MOLIT Architecture HUB · Dữ liệu Team 06", "Cần xác nhận phạm vi công tơ. Lô có ba địa chỉ và không bao gồm các lô khác. Chỉ 01–08/2026 đã được đối chiếu với CSV gốc. Kiểm thử dự báo dùng 44 tháng từ 01/2023 đến 08/2026."],
      ["Điện theo tháng · toà B001–B003", "01–12/2024", "Minh hoạ", "Dữ liệu tổng hợp Team 06", "Không phải số đo của KMUTNB. Tổng công bố năm tài chính 2023 của toà 52 và 44 (Khoa Sư phạm Kỹ thuật) là một số liệu riêng."]
    ],
    solar: "Phương pháp tính điện mặt trời",
    formula: "Điện mặt trời (kWh) = công suất (kWp) × bức xạ ngày (kWh/m²/ngày) × số ngày × tỷ lệ hiệu suất × (1 − tỷ lệ che bóng).",
    solarNote: "Tính một tấm 400 W cho mỗi 2 m² mái khả dụng. Trừ điện tiết kiệm trước, giới hạn tự dùng theo nhu cầu tháng còn lại và loại điện phát lên lưới khỏi lượng điện lưới tránh dùng.",
    solarSource: "Trung bình tháng giai đoạn 2001–2025 · Bức xạ ngang ngày",
    solarCols: ["Trường", "Vĩ độ", "Kinh độ", "Nguồn"],
    factors: "Hệ số phát thải",
    factorCols: ["Quốc gia", "Giá trị", "Đơn vị", "Năm", "Cơ quan", "Ghi chú"],
    countries: ["Việt Nam", "Hàn Quốc", "Thái Lan"],
    factorsNotes: ["Dùng hệ số 2023 cho dữ liệu VKU năm 2024.", "Công văn 11232/BNNMT-BĐKH.", "Dùng hệ số lịch sử năm 2023 làm giá trị đại diện cho JNU. Đơn vị là CO₂e.", "Hệ số dự án giảm phát thải. Chưa có ước tính cho KMUTNB."],
    reference: "Dữ liệu tham chiếu",
    referenceNotes: ["Chiếu sáng tầng 4, 12/2019.", "Thang TotalLoad gốc · CC BY 4.0.", "Báo cáo bền vững 2023, Bảng 4."],
    referenceScope: "Các bộ tham chiếu được trình bày riêng với dữ liệu điện của các trường.",
    licenses: "Giấy phép",
    osm: "107 đường bao tòa nhà (12 VKU, 56 JNU, 39 KMUTNB). Phần mái cánh bắc VKU được tách riêng và nằm ngoài số đếm.",
    osmLimits: "Ngày sửa OSM khác ngày khảo sát. Khung xoay chỉ ước lượng kích thước. Đường bao tách biệt với phạm vi công tơ.",
    credits: "Ghi công tài nguyên"
  },
  ko: {
    title: "데이터 출처",
    intro: "수치의 출처와 적용 범위, 해석할 때의 한계를 확인하세요.",
    language: "언어",
    campus: "대학별 데이터",
    campusCols: ["대학", "데이터", "기간", "상태", "출처", "한계"],
    rows: [
      ["월별 전력 사용량 · 12개월", "2024년 1–12월", "보고됨", "다낭대학교 · 결정 제5495호", "대학 전체 합계로는 건물이나 용도별 낭비를 파악할 수 없습니다."],
      ["월별 전력 사용량 · 아라 1번지", "2025년 9월 – 2026년 8월 (요약 기간)", "보고됨", "국토교통부 건축HUB · Team 06 데이터", "계량 범위를 확인해야 합니다. 이 지번에는 주소 세 곳이 나타나며 다른 지번은 제외됩니다. 2026년 1–8월만 원본 CSV와 대조했습니다. 예측 검증에는 2023년 1월부터 2026년 8월까지 44개월을 사용합니다."],
      ["월별 전력 사용량 · B001–B003동", "2024년 1–12월", "예시", "Team 06 합성 데이터", "KMUTNB 실측값이 아닙니다. 기술교육학부 52·44동의 2023 회계연도 공개 합계는 별도 기록입니다."]
    ],
    solar: "태양광 산정 방법",
    formula: "발전량 (kWh) = 용량 (kWp) × 일평균 일사량 (kWh/m²/일) × 일수 × 성능비 × (1 − 음영 비율).",
    solarNote: "사용 가능한 지붕 2 m²마다 400 W 모듈 한 장을 적용합니다. 절감량을 먼저 빼고 월 잔여 수요까지만 자체 소비로 인정합니다. 역송 전력은 제외합니다.",
    solarSource: "2001–2025년 월별 평년값 · 일평균 수평면 일사량",
    solarCols: ["대학", "위도", "경도", "출처"],
    factors: "배출계수",
    factorCols: ["국가", "값", "단위", "연도", "발행기관", "비고"],
    countries: ["베트남", "대한민국", "태국"],
    factorsNotes: ["2023년 계수를 VKU 2024년 자료에 적용.", "공문 제11232/BNNMT-BĐKH호.", "JNU 자료에 2023년 계수를 대리값으로 적용합니다. 단위는 CO₂e입니다.", "감축 사업 계수입니다. KMUTNB 배출량 추정치는 없습니다."],
    reference: "참조 데이터",
    referenceNotes: ["4층 조명, 2019년 12월.", "원본 TotalLoad 척도 · CC BY 4.0.", "2023 지속가능성 보고서 표 4."],
    referenceScope: "벤치마크는 대학 전력 기록과 별도로 제공합니다.",
    licenses: "라이선스",
    osm: "건물 외곽선 107개(VKU 12, JNU 56, KMUTNB 39)와 집계에서 제외한 VKU 북쪽 동 분할 영역입니다.",
    osmLimits: "OSM 수정일은 현장 조사일과 다릅니다. 회전 경계 상자는 대략적인 치수입니다. 외곽선은 계량기 범위와 별개입니다.",
    credits: "자산 출처"
  },
  th: {
    title: "ที่มาของข้อมูล",
    intro: "ตรวจสอบแหล่งที่มา ขอบเขต และข้อจำกัดของตัวเลขแต่ละชุด",
    language: "ภาษา",
    campus: "ข้อมูลของแต่ละมหาวิทยาลัย",
    campusCols: ["มหาวิทยาลัย", "ข้อมูล", "ช่วงเวลา", "สถานะ", "แหล่งที่มา", "ข้อจำกัด"],
    rows: [
      ["ไฟฟ้ารายเดือน · 12 เดือน", "ม.ค.–ธ.ค. 2024", "รายงานแล้ว", "มหาวิทยาลัยดานัง · คำตัดสิน 5495", "ยอดรวมทั้งมหาวิทยาลัยใช้ระบุความสูญเปล่าแยกตามอาคารหรือประเภทการใช้ไม่ได้"],
      ["ไฟฟ้ารายเดือน · แปลง Ara Lot 1", "ก.ย. 2025 – ส.ค. 2026 (ช่วงสรุป)", "รายงานแล้ว", "MOLIT Architecture HUB · ข้อมูล Team 06", "ต้องยืนยันขอบเขตมิเตอร์ แปลงนี้มีสามที่อยู่และไม่รวมแปลงอื่น ตรวจสอบกับ CSV ต้นฉบับเฉพาะ ม.ค.–ส.ค. 2026 ใช้ 44 เดือนตั้งแต่ ม.ค. 2023 ถึง ส.ค. 2026 เพื่อทดสอบการพยากรณ์"],
      ["ไฟฟ้ารายเดือน · อาคาร B001–B003", "ม.ค.–ธ.ค. 2024", "ข้อมูลตัวอย่าง", "ชุดข้อมูลสังเคราะห์ Team 06", "ไม่ใช่ค่าที่วัดจาก มจพ. ยอดปีงบประมาณ 2023 ที่เผยแพร่ของอาคาร 52 และ 44 คณะครุศาสตร์อุตสาหกรรม เป็นข้อมูลแยกต่างหาก"]
    ],
    solar: "วิธีคำนวณพลังงานแสงอาทิตย์",
    formula: "พลังงานไฟฟ้า (kWh) = กำลังติดตั้ง (kWp) × รังสีรายวัน (kWh/m²/วัน) × จำนวนวัน × อัตราส่วนสมรรถนะ × (1 − สัดส่วนเงาบัง)",
    solarNote: "ใช้หนึ่งแผงขนาด 400 W ต่อหลังคาที่ใช้ได้ 2 m² หักไฟฟ้าที่ประหยัดก่อน จำกัดการใช้เองตามความต้องการรายเดือนที่เหลือ และไม่นับไฟที่ส่งเข้าระบบ",
    solarSource: "ค่าเฉลี่ยรายเดือน 2001–2025 · รังสีบนพื้นราบรายวัน",
    solarCols: ["มหาวิทยาลัย", "ละติจูด", "ลองจิจูด", "แหล่งที่มา"],
    factors: "ปัจจัยการปล่อย",
    factorCols: ["ประเทศ", "ค่า", "หน่วย", "ปี", "หน่วยงาน", "หมายเหตุ"],
    countries: ["เวียดนาม", "เกาหลีใต้", "ไทย"],
    factorsNotes: ["ใช้ค่าปี 2023 กับข้อมูล VKU ปี 2024", "หนังสือราชการเลขที่ 11232/BNNMT-BĐKH", "ใช้ค่าปี 2023 เป็นค่าตัวแทนสำหรับข้อมูล JNU หน่วยเป็น CO₂e", "ปัจจัยสำหรับโครงการลดการปล่อย ไม่มีค่าประมาณการปล่อยของ KMUTNB"],
    reference: "ชุดข้อมูลอ้างอิง",
    referenceNotes: ["แสงสว่างชั้น 4 ธ.ค. 2019", "สเกล TotalLoad ต้นฉบับ · CC BY 4.0", "รายงานความยั่งยืน 2023 ตารางที่ 4"],
    referenceScope: "ชุดข้อมูลอ้างอิงแสดงแยกจากข้อมูลไฟฟ้าของมหาวิทยาลัย",
    licenses: "ใบอนุญาต",
    osm: "ขอบเขตอาคาร 107 แห่ง (VKU 12, JNU 56, KMUTNB 39) ส่วนย่อยปีกเหนือ VKU ไม่รวมในจำนวนนี้",
    osmLimits: "วันที่แก้ไข OSM เป็นคนละวันกับการสำรวจภาคสนาม กรอบหมุนแสดงขนาดโดยประมาณ ขอบเขตอาคารแยกจากขอบเขตมิเตอร์",
    credits: "เครดิตสื่อ"
  }
};

function provenanceLink(label, url) {
  return url ? `<a href="${escapeHtml(url)}">${escapeHtml(label)}</a>` : escapeHtml(label);
}

function provenanceTable(id, columns, rows) {
  return `<table class="dp-table" role="table" aria-labelledby="${id}">
    <thead role="rowgroup"><tr role="row">${columns.map((col) => `<th scope="col" role="columnheader">${escapeHtml(col)}</th>`).join("")}</tr></thead>
    <tbody role="rowgroup">${rows.map(([name, ...cells]) => `<tr role="row"><th scope="row" role="rowheader">${escapeHtml(name)}</th>
      ${cells.map((cell, index) => `<td role="cell"${cell ? "" : " class='dp-empty'"}><span class="dp-mobile-label" aria-hidden="true">${escapeHtml(columns[index + 1])}</span><span>${cell || "—"}</span></td>`).join("")}</tr>`).join("")}</tbody>
  </table>`;
}

function renderDataProvenance() {
  const lang = window.SynergyI18n.getLang();
  const text = provenanceCopy[lang];
  const campusSources = [
    "https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045",
    "https://docs.google.com/spreadsheets/d/1jB93ZZ6vRQGkZy22vuCh1YkHkYOsAPZZWNADCQ_IsgM/edit?gid=1049218885#gid=1049218885"
  ];
  const badge = (label, reported) => `<span class="dp-badge ${reported ? "dp-reported" : "dp-requested"}">${escapeHtml(label)}</span>`;
  const campusCards = ["VKU", "JNU", "KMUTNB"].map((name, index) => {
    const [data, period, status, source, limit] = text.rows[index];
    const entries = [escapeHtml(data), escapeHtml(period), badge(status, index < 2), provenanceLink(source, campusSources[index]), escapeHtml(limit)];
    return `<article class="dp-campus-card"><h3>${name}</h3><dl>
      ${entries.map((entry, i) => `<div><dt>${escapeHtml(text.campusCols[i+1])}</dt><dd>${entry || "—"}</dd></div>`).join("")}
    </dl></article>`;
  });
  const factors = [
    [0, network.vku.efPresets[0], "Department of Climate Change / Quacert"],
    [0, network.vku.efPresets[1], "Ministry of Agriculture and Environment"],
    [1, network.jnu.efPresets[0], "Ministry of Climate, Energy and Environment"],
    [2, { value: 0.5562, units: "kg CO₂/kWh", year: 2026 }, "Thailand Greenhouse Gas Management Organization"]
  ].map(([country, factor, publisher], i) => [
    text.countries[country], factor.value, escapeHtml(factor.units), factor.year,
    provenanceLink(publisher, factor.url), escapeHtml(text.factorsNotes[i])
  ]);
  const solarRows = Object.values(network).map((site) => [
    site.title, site.lat, site.lon, provenanceLink("NASA POWER", nasa(site))
  ]);
  const reference = [
    ["CU-BEMS Bangkok", "Pipattanasomporn et al. (2020)", "https://www.nature.com/articles/s41597-020-00582-3"],
    ["SeoulTech Mirae Hall", "Hyuk-Yoon Kwon (2025)", "https://data.mendeley.com/datasets/cmt3nd67fg/1"],
    ["EIU Vietnam", "EIU Sustainability Report 2023", "https://eiusc.eiu.edu.vn/wp-content/uploads/2024/04/EIUSRC_2023_Posted.pdf#page=148"]
  ];
  const languages = [["en", "English"], ["vi", "Tiếng Việt"], ["ko", "한국어"], ["th", "ไทย"]];
  return `<article class="dp-page" lang="${lang}">
    <header class="dp-header"><div><h1>${text.title}</h1><p>${text.intro}</p></div>
      <label>${text.language}<select class="dp-lang" onchange="SynergyI18n.setLang(this.value)">
        ${languages.map(([key, name]) => `<option lang="${key}" value="${key}" ${key === lang ? "selected" : ""}>${name}</option>`).join("")}
      </select></label>
    </header>
    <section class="dp-section"><h2 id="dp-campus">${text.campus}</h2><div class="dp-campus-grid">${campusCards.join("")}</div></section>
    <section class="dp-section"><h2 id="dp-solar">${text.solar}</h2>
      <p class="dp-formula">${text.formula}</p><p>${text.solarNote}</p><p>${text.solarSource}</p>
      ${provenanceTable("dp-solar", text.solarCols, solarRows)}
    </section>
    <section class="dp-section"><h2 id="dp-factors">${text.factors}</h2>${provenanceTable("dp-factors", text.factorCols, factors)}</section>
    <details class="dp-details"><summary>${text.reference}</summary>
      <p>${text.referenceScope}</p><ul>${reference.map(([dataset, author, url], i) => `<li><strong>${dataset}</strong> · ${provenanceLink(author, url)} · ${text.referenceNotes[i]}</li>`).join("")}</ul>
    </details>
    <details class="dp-details"><summary>${text.licenses}</summary>
      <p>© ${provenanceLink("OpenStreetMap contributors", "https://www.openstreetmap.org/copyright")} · ${provenanceLink("ODbL 1.0", "https://opendatacommons.org/licenses/odbl/1-0/")}</p>
      <p>${text.osm} ${text.osmLimits}</p><p>${provenanceLink(text.credits, "field/credits.html")}</p>
    </details>
  </article>`;
}
