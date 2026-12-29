const network = {
  vku: {
    title: "VKU",
    area: "Da Nang, Vietnam",
    country: "Vietnam",
    year: 2024,
    start: "2024-01",
    kind: "Reported campus total",
    badge: "Reported",
    isSynthetic: false,
    isPartial: false,
    defaultWay: 1044449889,
    scope:
      "University of Danang · VKU monthly electricity, 2024. The readings cover the institution. They cannot locate waste in a particular building.",
    boundaryNote:
      "12 reported monthly institution totals (2024). No building-level sub-metering or measured end-use split.",
    load: [
      92234, 58048, 133824, 134739, 140420, 134924, 97044, 114842, 131977,
      132613, 115457, 104934,
    ],
    days: [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    ghi: [
      3.1848, 4.3541, 4.9202, 5.6597, 6.0096, 5.8423, 5.587, 5.3702, 4.9337,
      3.8782, 3.1918, 2.5906,
    ],
    lat: 15.975,
    lon: 108.25,
    name: "Vietnam–Korea University of ICT",
    center: [15.97443, 108.25401],
    temp: [
      23.16, 24.04, 25.45, 29.14, 29.45, 31.04, 29.99, 30.93, 29.2, 26.71,
      25.46, 22.94,
    ],
    efPresets: [
      {
        id: "vn_2023_dcc",
        label: "Vietnam Grid 2023 · 0.6592 kg CO₂/kWh (DCC / Quacert)",
        value: 0.6592,
        gasBasis: "CO₂",
        country: "Vietnam",
        year: 2023,
        units: "kg CO₂/kWh",
        source: "Department of Climate Change (MONRE) / Quacert 2023 Vietnam Grid EF",
        url: "https://quacert.gov.vn/tin-tuc/chi-tiet/2539",
        note: "Published 2023 national grid factor applied to 2024 VKU purchased electricity.",
      },
      {
        id: "vn_2026_mae",
        label: "Vietnam Grid 2026 · 0.6187 kg CO₂/kWh (MAE Letter 11232)",
        value: 0.6187,
        gasBasis: "CO₂",
        country: "Vietnam",
        year: 2026,
        units: "kg CO₂/kWh",
        source: "Ministry of Agriculture and Environment · Official Letter No. 11232/BNNMT-BĐKH (Sep 30, 2026)",
        url: "",
        note: "Team 06 compiled 2026 Vietnam national grid factor; match year to billing period.",
      },
    ],
    endUse: null,
    sampleAction: {
      role: "Campus Facility & Electrical Operations Manager",
      unitMassKg: 1.4,
      coolingTrimKw: 35,
    },
  },
  jnu: {
    title: "JNU",
    area: "Jeju, South Korea",
    country: "South Korea",
    year: 2023,
    start: "2023-01",
    kind: "Reported site record",
    badge: "Reported",
    isSynthetic: false,
    isPartial: false,
    defaultWay: 286085051,
    scope:
      "JNU Ara campus, lot 1 · monthly electricity, January 2023 to August 2026. Three street addresses appear under this lot. Confirm the meter boundary before using it as a site baseline.",
    boundaryNote:
      "44 reported months on Ara Lot 1. The 2026 total covers January through August. Buildings on other lots are not included.",
    // The full record from the team dataset. The figures use the full record.
    history: {
      start: "2023-01",
      load: [
        183288, 182419, 188795, 165913, 175589, 164612, 194686, 203529, 190651, 166848, 197383, 203330,
        227508, 208531, 218044, 195983, 161689, 158954, 218259, 222164, 208712, 202225, 219723, 253647,
        254466, 247543, 248478, 210796, 190409, 210482, 248885, 248598, 244391, 204705, 223273, 251627,
        258108, 227861, 258775, 218931, 208212, 215659, 257871, 252421,
      ],
    },
    days: [30, 31, 30, 31, 31, 28, 31, 30, 31, 30, 31, 31],
    ghi: [
      4.1244, 3.6794, 2.5692, 1.915, 2.0654, 2.8858, 4.0632, 4.8434, 5.1295,
      4.5866, 4.7995, 4.9656,
    ],
    lat: 33.455,
    lon: 126.56,
    name: "Jeju National University",
    center: [33.45499, 126.56194],
    temp: [6.8, 7.7, 12.3, 15.5, 19.1, 23.4, 28.1, 28.8, 25.5, 19.4, 13.7, 9.4, 7.8, 9.5, 10.9, 16.4, 19.1, 23.1, 28.9, 29.9, 27.6, 20.9, 15.1, 8.7, 6.7, 5.2, 11.5, 15.4, 18.0, 23.4, 28.3, 29.6, 27.1, 21.9, 14.4, 9.6, 5.9, 7.9, 10.7, 15.4, 19.5, 22.7, 28.8, 29.2],
    efPresets: [
      {
        id: "kr_2023_mcee",
        label: "Korea Grid 2023 · 0.4173 kg CO₂e/kWh (MCEE)",
        value: 0.4173,
        gasBasis: "CO₂e",
        country: "South Korea",
        year: 2023,
        units: "kg CO₂e/kWh",
        source: "Korea Ministry of Climate, Energy and Environment (2023 National Grid GHG Factor)",
        url: "https://mcee.go.kr/home/web/board/read.do?boardId=1829260&boardMasterId=939&menuId=10598",
        note: "Historical 2023 CO₂e factor used for the electricity record; do not mix CO₂e with CO₂-only factors.",
      },
    ],
    endUse: null,
    sampleAction: {
      role: "Ara Campus Building Energy Manager",
      unitMassKg: 1.5,
      coolingTrimKw: 55,
    },
  },
  kmutnb: {
    title: "KMUTNB",
    area: "Bangkok, Thailand",
    country: "Thailand",
    year: 2024,
    start: "2024-01",
    kind: "Synthetic load",
    badge: "Illustrative",
    isSynthetic: true,
    isPartial: false,
    defaultWay: 158474996,
    scope:
      "KMUTNB team scenario · three simulated buildings B001–B003. These figures are not measured at KMUTNB or at Chulalongkorn University.",
    boundaryNote:
      "Synthetic 3-building scenario (B001 Academic 12,000 m², B002 Lab 8,500 m², B003 Office 6,500 m²). Mapped OSM roofs are separate spatial references.",
    load: [
      86212.24, 82654.14, 54330.47, 54345.47, 55781.47, 81711.81, 93029.58,
      86606.37, 86944.65, 54471.41, 84598.42, 79645.31,
    ],
    days: [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    ghi: [
      5.0498, 5.4948, 5.7043, 6.0636, 5.5397, 5.3297, 5.1427, 5.1178, 4.9238,
      4.7189, 4.855, 4.877,
    ],
    lat: 13.82,
    lon: 100.515,
    name: "King Mongkut’s University of Technology North Bangkok",
    center: [13.82156, 100.51408],
    temp: [
      27.24, 27.58, 28.14, 28.9, 29.77, 30.43, 30.67, 30.46, 29.73, 28.85,
      27.92, 27.5,
    ],
    efPresets: [
      {
        id: "th_2026_tgo",
        label: "Thailand Grid 2026 · 0.5562 kg CO₂/kWh (TGO)",
        value: 0.5562,
        gasBasis: "CO₂",
        country: "Thailand",
        year: 2026,
        units: "kg CO₂/kWh",
        source: "Thailand Greenhouse Gas Management Organization (TGO Mitigation Project EF, May 21, 2026)",
        url: "",
        note: "Illustrative application only — KMUTNB electricity series is synthetic (B001–B003).",
      },
    ],
    endUse: {
      status: "Simulated",
      provenance: "Explicitly simulated in Team 06 synthetic daily dataset (B001–B003, 27,000 m² total)",
      matchedFloorAreaM2: 27000,
      ac: [
        29623.94, 28241.91, 17580.35, 18216.91, 19238.46, 29768.74, 34714.43,
        32080.62, 31830.88, 18449.05, 29394.89, 27249.58,
      ],
      lighting: [
        15403.76, 14646.55, 7711.02, 7735.07, 7829.06, 13769.33, 15842.31,
        14744.38, 14725.85, 7738.85, 14882.86, 13875.2,
      ],
      equipment: [
        41184.49, 39765.72, 29039.08, 28393.62, 28713.86, 38173.79, 42472.88,
        39781.42, 40387.94, 28283.49, 40320.7, 38520.58,
      ],
    },
    sampleAction: {
      role: "Academic Building Operations Coordinator (Scenario)",
      unitMassKg: 1.3,
      coolingTrimKw: 28,
    },
  },
};

// NASA POWER climatology provides one reference value per calendar month.
const jnuClimatology = [...network.jnu.ghi.slice(4), ...network.jnu.ghi.slice(0, 4)];
network.jnu.load = network.jnu.history.load;
network.jnu.days = network.jnu.load.map((_, i) => daysInMonth(network.jnu, i));
network.jnu.ghi = network.jnu.load.map((_, i) => jnuClimatology[i % 12]);

/**
 * What each dataset is, where it comes from and how far it can be trusted.
 * The figures live in `network` above; every screen reads both from this file.
 */
const manifest = {
  vku: {
    source: "University of Danang · VKU monthly electricity totals, 2024",
    coverage: { start: "2024-01", end: "2024-12" },
    unit: "kWh",
    status: "reported",
    geographicScope: { country: "Vietnam", city: "Da Nang", meter: "Whole institution" },
    visualScope: { city: "Da Nang", subject: "VKU administration building (approximate 3D model)" },
    caveats: ["No building or end-use sub-metering."],
  },
  jnu: {
    source: "MOLIT Architecture HUB, building electricity, 1 Ara-il-dong (Team 06 dataset, retrieved 2026-12-17)",
    coverage: { start: "2023-01", end: "2026-08" },
    unit: "kWh",
    status: "reported",
    geographicScope: { country: "South Korea", city: "Jeju", meter: "Ara campus lot 1" },
    visualScope: { city: "Jeju", subject: "JNU administration building (approximate 3D model)" },
    caveats: [
      "One main lot; buildings on other lots may be missing.",
      "The record moves between three street addresses of the same lot.",
      "Only January to August 2026 was checked against the original CSV.",
    ],
  },
  kmutnb: {
    source: "Team 06 synthetic daily dataset, three buildings (B001–B003)",
    coverage: { start: "2024-01", end: "2024-12" },
    unit: "kWh",
    status: "simulated",
    geographicScope: { country: "Thailand", city: "Bangkok", meter: "Three simulated buildings" },
    visualScope: { city: "Rayong", subject: "KMUTNB Rayong campus video and 3D model" },
    caveats: ["Simulated, not measured at KMUTNB."],
  },
};

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const UNIT_TO_KWH = { kWh: 1, MWh: 1000, GWh: 1000000 };

/** Calendar position of reading `i` (0 is the first reading; negative and later positions work too). */
function monthOf(d, i) {
  const [year, month] = (d.start || `${d.year}-01`).split("-").map(Number);
  const total = year * 12 + month - 1 + i;
  return { year: Math.floor(total / 12), month: ((total % 12) + 12) % 12 };
}
const monthName = (d, i) => MONTH_ABBR[monthOf(d, i).month];
const monthLabel = (d, i) => `${monthName(d, i)} ${monthOf(d, i).year}`;
const monthIso = (d, i) => `${monthOf(d, i).year}-${String(monthOf(d, i).month + 1).padStart(2, "0")}`;
function daysInMonth(d, i) {
  const { year, month } = monthOf(d, i);
  return new Date(year, month + 1, 0).getDate();
}
const periodLabel = (d) =>
  d.load.length > 1 ? `${monthLabel(d, 0)} – ${monthLabel(d, d.load.length - 1)}` : monthLabel(d, 0);

function annualElectricity(d) {
  const totals = new Map();
  d.load.forEach((kwh, i) => {
    const { year } = monthOf(d, i);
    if (!totals.has(year)) totals.set(year, { year, months: 0, kwh: 0 });
    const total = totals.get(year);
    total.months++;
    total.kwh += kwh;
  });
  return [...totals.values()];
}

function sharedElectricityWindow(a, b) {
  const other = new Map(b.load.map((kwh, i) => [monthIso(b, i), kwh]));
  const months = a.load.map((kwh, i) => ({ month: monthIso(a, i), days: a.days[i], first: kwh }))
    .filter(({ month }) => other.has(month));
  if (!months.length) return null;
  return {
    start: months[0].month,
    end: months.at(-1).month,
    count: months.length,
    days: months.reduce((sum, row) => sum + row.days, 0),
    vku: months.reduce((sum, row) => sum + row.first, 0),
    jnu: months.reduce((sum, row) => sum + other.get(row.month), 0),
  };
}

/** Illustrative series, kept apart from the reported comparison and always labelled. */
function illustrativeRows() {
  return Object.values(network).filter((d) => d.isSynthetic && d.load.length).map((d) => ({
    title: d.title,
    period: periodLabel(d),
    days: d.days.reduce((sum, value) => sum + value, 0),
    kwh: d.load.reduce((sum, value) => sum + value, 0),
  }));
}

/** Converts a reading to kWh. An unknown unit is an error, never a guess. */
function toKwh(value, unit = "kWh") {
  if (!Object.hasOwn(UNIT_TO_KWH, unit)) throw new Error(`Unknown energy unit "${unit}". Use kWh, MWh or GWh.`);
  return Number(value) * UNIT_TO_KWH[unit];
}

/**
 * Checks a dataset against its manifest. Returns what does not line up instead of merging it silently.
 * "error" means a figure could be wrong; "warning" means it needs a person to confirm it.
 */
function validateDataset(d, m) {
  if (m?.status === "requested" && !d.load.length) return [];
  const issues = [];
  const add = (level, code, message) => issues.push({ level, code, message });
  if (!m) return [{ level: "error", code: "manifest-missing", message: "This dataset has no manifest." }];
  for (const field of ["source", "coverage", "unit", "geographicScope", "visualScope", "caveats"]) {
    if (!m[field]) add("error", "metadata-missing", `The manifest has no ${field}.`);
  }
  if (!Object.hasOwn(UNIT_TO_KWH, m.unit)) add("error", "unit-unknown", `Unit "${m.unit}" is not supported.`);
  const n = d.load.length;
  if (!n || d.load.some((v) => !Number.isFinite(v) || v < 0)) add("error", "reading-invalid", "Readings must be nonnegative numbers.");
  if (d.days.length < n || d.load.some((_, i) => d.days[i] !== daysInMonth(d, i))) {
    add("error", "days-mismatch", "Day counts do not match the calendar months of the readings.");
  }
  if (m.coverage && n && (m.coverage.start !== monthIso(d, 0) || m.coverage.end !== monthIso(d, n - 1))) {
    add("error", "coverage-mismatch", `The manifest covers ${m.coverage.start} to ${m.coverage.end}; the readings cover ${monthIso(d, 0)} to ${monthIso(d, n - 1)}.`);
  }
  if (d.temp && d.temp.length < n) add("warning", "temperature-short", "Monthly temperature does not cover every reading.");
  if (!d.temp) add("warning", "temperature-missing", "No temperature series matches these months, so weather checks are off.");
  if (m.geographicScope && m.geographicScope.country !== d.country) add("error", "country-mismatch", "The manifest and the readings name different countries.");
  for (const factor of d.efPresets || []) {
    if (factor.country !== d.country) add("error", "factor-country", `Grid factor ${factor.id} is for ${factor.country}.`);
  }
  if (m.visualScope && m.geographicScope && m.visualScope.city !== m.geographicScope.city) {
    add("warning", "scope-mismatch", `Pictures and 3D model show ${m.visualScope.city}; the readings describe ${m.geographicScope.city}.`);
  }
  return issues;
}

/** The checks for the source data, or for bills typed in during this session. */
function dataIssues(d, m, sessionBills) {
  if (!sessionBills) return validateDataset(d, m);
  const issues = [
    { level: "warning", code: "session-bills", message: "These readings replace the source record for this session. Its source and coverage no longer apply." },
  ];
  if (!sessionBills.temp) issues.push({ level: "warning", code: "temperature-missing", message: "No temperature series matches these months, so weather checks are off." });
  return issues;
}

/**
 * Bills typed in by a user start in January of `year`. Sun and temperature are matched by calendar month,
 * never by position, and the source history is dropped so the two records are not mixed.
 */
function sessionDataset(base, load, year) {
  const data = { year, start: `${year}-01`, load, history: null };
  const at = Array.from({ length: 12 }, (_, i) => i);
  const sourceIndex = (i) => base.load.findIndex((_, j) => monthIso(base, j) === monthIso(data, i));
  data.days = at.map((i) => daysInMonth(data, i));
  data.ghi = at.map((i) => base.ghi[base.ghi.findIndex((_, j) => monthOf(base, j).month === i)]);
  const temps = load.map((_, i) => base.temp?.[sourceIndex(i)]);
  data.temp = temps.every(Number.isFinite) ? temps : null;
  return data;
}

const campusBrands = {
  vku: {
    logo: "assets/logos/vku-logo.png",
    paletteName: "VKU Signature · Red · Yellow · Blue",
    swatches: [
      ["#C81E2B", "Crimson Red"],
      ["#F5931E", "Solar Yellow"],
      ["#2B4C8C", "Navy Blue"]
    ]
  },
  jnu: {
    logo: "assets/logos/jnu-logo.png",
    paletteName: "JNU Signature · Blue · Light Blue · Grey · Green",
    swatches: [
      ["#1E469B", "Cobalt Blue"],
      ["#00A0E9", "Sky Blue"],
      ["#7D8B96", "Crest Grey"],
      ["#62B62F", "Leaf Green"]
    ]
  },
  kmutnb: {
    logo: "assets/logos/kmutnb-logo.png",
    paletteName: "KMUTNB Signature · Orange · Grey · Green",
    swatches: [
      ["#E86328", "Vermilion Orange"],
      ["#767A7E", "Slate Grey"],
      ["#1E8E1E", "Kelly Green"]
    ]
  }
};

function renderCampusSwatches(k = active) {
  const b = campusBrands[k];
  if (!b) return "";
  return `<span class="campus-swatches" title="${b.paletteName}">${b.swatches
    .map(([hex, label]) => `<i style="--sw:${hex}" title="${label} (${hex})"></i>`)
    .join("")}</span>`;
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { network, manifest, campusBrands, monthOf, monthLabel, periodLabel, toKwh, validateDataset, dataIssues, sessionDataset };
}
