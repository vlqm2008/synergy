const network = {
  vku: {
    title: "VKU",
    area: "Da Nang, Vietnam",
    country: "Vietnam",
    year: 2024,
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
      fixtures: 450,
      wattsBefore: 40,
      wattsAfter: 24,
      opHoursMonth: 220,
      unitMassKg: 1.4,
      schedKw: 35,
      schedHoursMonth: 60,
    },
  },
  jnu: {
    title: "JNU",
    area: "Jeju, South Korea",
    country: "South Korea",
    year: 2026,
    kind: "Partial site record",
    badge: "Reported · Partial (8 mo)",
    isSynthetic: false,
    isPartial: true,
    defaultWay: 286085051,
    scope:
      "JNU ARA LOT1 · January to August 2026 only. Two street addresses appear under the same lot ID. Confirm the meter boundary before using this as a site baseline.",
    boundaryNote:
      "8 reported months (Jan–Aug 2026) on Ara Lot 1. Sep–Dec 2026 are unrecorded gaps — never silently annualized.",
    load: [258108, 227861, 258775, 218931, 208212, 215659, 257871, 252421],
    days: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31],
    ghi: [
      2.0654, 2.8858, 4.0632, 4.8434, 5.1295, 4.5866, 4.7995, 4.9656, 4.1244,
      3.6794, 2.5692, 1.915,
    ],
    lat: 33.455,
    lon: 126.56,
    name: "Jeju National University",
    center: [33.45499, 126.56194],
    temp: [5.9, 7.9, 10.7, 15.4, 19.5, 22.7, 28.8, 29.2],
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
        note: "Historical 2023 CO₂e factor applied to 2026 electricity; do not mix CO₂e with CO₂-only factors.",
      },
    ],
    endUse: null,
    sampleAction: {
      role: "Ara Campus Building Energy Manager",
      fixtures: 600,
      wattsBefore: 42,
      wattsAfter: 24,
      opHoursMonth: 240,
      unitMassKg: 1.5,
      schedKw: 55,
      schedHoursMonth: 65,
    },
  },
  kmutnb: {
    title: "KMUTNB",
    area: "Bangkok, Thailand",
    country: "Thailand",
    year: 2024,
    kind: "Synthetic load",
    badge: "Simulated",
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
      fixtures: 320,
      wattsBefore: 36,
      wattsAfter: 20,
      opHoursMonth: 210,
      unitMassKg: 1.3,
      schedKw: 28,
      schedHoursMonth: 55,
    },
  },
};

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
  module.exports = { network, campusBrands };
}
