<a id="readme-top"></a>

[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]

<br />
<div align="center">
  <a href="https://github.com/vlqm2008/synergy">
    <img src="assets/logo.svg" alt="Synergy logo" width="80" height="80">
  </a>

  <h3 align="center">Synergy 2.0</h3>

  <p align="center">
    AI-powered energy monitoring and decision support for low-carbon campuses, built by Team 06 for the Global Net-Zero AI Co-Lab &amp; Hackathon 2026.
    <br />
    <a href="#about-the-project"><strong>Explore the docs »</strong></a>
    <br />
    <br />
    <a href="https://vlqm2008.github.io/synergy/">View Live Demo</a>
    &middot;
    <a href="https://github.com/vlqm2008/synergy/issues/new?labels=bug">Report Bug</a>
    &middot;
    <a href="https://github.com/vlqm2008/synergy/issues/new?labels=enhancement">Request Feature</a>
  </p>
</div>

<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#built-with">Built With</a></li>
        <li><a href="#project-structure">Project Structure</a></li>
      </ul>
    </li>
    <li>
      <a href="#getting-started">Getting Started</a>
      <ul>
        <li><a href="#prerequisites">Prerequisites</a></li>
        <li><a href="#installation">Installation</a></li>
      </ul>
    </li>
    <li><a href="#usage">Usage</a></li>
    <li>
      <a href="#data--evaluation">Data &amp; Evaluation</a>
      <ul>
        <li><a href="#data-sources">Data Sources</a></li>
        <li><a href="#emission-factors">Emission Factors</a></li>
        <li><a href="#forecast-backtest">Forecast Backtest</a></li>
        <li><a href="#hourly-benchmarks">Hourly Benchmarks</a></li>
      </ul>
    </li>
    <li><a href="#authentication">Authentication</a></li>
    <li><a href="#documentation">Documentation</a></li>
    <li><a href="#roadmap">Roadmap</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#collaborators">Collaborators</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

## About The Project

![Synergy workspace: VKU energy audit and forecast](assets/workspace-preview.webp)

University facility managers often have past electricity bills but no clear view of what to do next. **Synergy** turns those records into a forecast, a carbon estimate, and an action they can test before spending money.

* **Three countries:** VKU (Da Nang, Vietnam) is the main case, with JNU Ara (Jeju, South Korea) and KMUTNB (Bangkok, Thailand) as regional benchmarks.
* **Carbon by local grid:** each campus uses its own country's emission factor, so the same kWh gives a different result.
* **What-if scenarios:** test lighting, schedules, a hotter month, equipment reuse, or rooftop solar, and see every formula.

### Key Features

| Area | Capabilities |
|---|---|
| Overview | Electricity use, daily average, next-month forecast, and Scope-2 baseline, with 5% and 10% what-if reductions |
| Energy audit | Monthly chart and table, peak month, and forecast error compared with simple baselines |
| Compare actions | Lighting retrofit and schedule adjustment with live formulas, plus hotter-month and equipment reuse checks |
| Advanced planner | Solar and budget solver, circular equipment ledger, and four-pathway and cross-campus comparisons |
| Decision report | A4 summary with the formula, assumptions, and measurement plan. Print, save as PDF, or export CSV |
| Solar map | 107 named OpenStreetMap roof outlines, manual corner editing, 3D preview, and usable PV area |
| Your own data | Monthly bills from CSV, PDF, or image (OCR), and hourly meter CSV with a local next-day forecast. Files stay in the browser |
| Energy advisor | Offline calculation tools, with optional explanations from Gemini (your own API key) or on-device Gemini Nano |
| Landing page | Campus video hero, monthly evidence, before/after Energy Shift lab, and a five-step 3D building story, in Vietnamese and English |
| Reference Lab | Hourly benchmarks from separate public datasets, never mixed with campus totals |

> **Note:** KMUTNB electricity data is **simulated**. The 3D buildings are approximations estimated from photographs, and roof outlines are for screening only, not surveyed measurements.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

### Built With

* [![HTML5][HTML5-shield]][HTML5-url]
* [![CSS][CSS-shield]][CSS-url]
* [![JavaScript][JavaScript-shield]][JavaScript-url]
* [![Three.js][Three.js-shield]][Three.js-url]
* [![Leaflet][Leaflet-shield]][Leaflet-url]
* [![Tesseract.js][Tesseract.js-shield]][Tesseract.js-url]
* [![PDF.js][PDF.js-shield]][PDF.js-url]
* [![GSAP][GSAP-shield]][GSAP-url]

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

### Project Structure

```txt
.
├── index.html              # landing page (Synergy Field Lab)
├── workspace.html          # campus decision workspace
├── login.html              # sign-in page (needs Supabase configuration)
├── field/                  # landing page scripts, styles, 3D models, and media
├── js/                     # workspace logic
│   ├── energy.js           # energy, forecast, and carbon calculations
│   ├── decision.js         # guided audit, compare actions, and report views
│   ├── planner.js          # advanced planner, solar map, and technical report
│   ├── roof.js             # roof map, outline editing, and comparison
│   ├── bills.js            # local bill reading (PDF.js + Tesseract.js)
│   ├── meter.js            # hourly meter import and next-day forecast
│   ├── agent.js            # deterministic and Gemini advisor
│   └── i18n.js             # Vietnamese / English interface
├── css/                    # workspace and sign-in styles
├── data/                   # roof outlines and sample data
├── docs/                   # design, testing, and handoff notes
├── supabase/               # schema and row-level security policies
├── assets/                 # logo, fonts, and preview image
└── vendor/                 # bundled browser libraries and licenses
```

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Getting Started

### Prerequisites

* A modern web browser
* Python 3, or any other static HTTP server

### Installation

1. Clone the repository
   ```sh
   git clone https://github.com/vlqm2008/synergy.git
   cd synergy
   ```
2. Serve the directory over HTTP
   ```sh
   python3 -m http.server 8080
   ```
3. Open `http://localhost:8080`

There is no build step. The live site is published with GitHub Pages under `/synergy/`.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Usage

Open the [live demo](https://vlqm2008.github.io/synergy/), choose a campus, then work through the four main views in order:

| Step | View | What to do |
|---|---|---|
| 1 | [Overview](https://vlqm2008.github.io/synergy/workspace.html#home) | Check the reporting period, data status, electricity use, and Scope-2 baseline |
| 2 | [Energy audit](https://vlqm2008.github.io/synergy/workspace.html#audit) | Find the peak month and see how accurate the forecast is |
| 3 | [Compare actions](https://vlqm2008.github.io/synergy/workspace.html#plan) | Enter your assumptions and choose a lighting or schedule action |
| 4 | [Decision report](https://vlqm2008.github.io/synergy/workspace.html#report) | Print or save the A4 summary, or export the decision CSV |

Other tools support the main flow:

* **[Advanced planner](https://vlqm2008.github.io/synergy/workspace.html#plan?view=detail):** combine savings with solar and a budget, compare keep/repair, partial retrofit, and full replacement, and compare campuses.
* **[Solar map](https://vlqm2008.github.io/synergy/workspace.html#solar):** choose a building, adjust its roof corners, and apply the usable PV area to your scenario.
* **[Meter CSV import](https://vlqm2008.github.io/synergy/workspace.html#import):** load at least 35 full days from one meter (15, 30, or 60-minute readings) and test a next-day forecast locally.
* **[Energy advisor](https://vlqm2008.github.io/synergy/workspace.html#agent):** ask questions offline, or opt in to Gemini with your own key. You can inspect the outgoing payload, which contains no raw bills, roof polygons, or private documents.
* **[Reference Lab](https://vlqm2008.github.io/synergy/workspace.html#forecasts):** compare hourly forecasting models on separate benchmark data.

### How savings are calculated

* **Lighting:** `fixtures × ΔW × hours ÷ 1,000`
* **HVAC / schedule:** `kW × hours avoided`
* **Example:** replacing 100 fixtures of 40 W with 24 W for 2,000 hours saves an estimated 3,200 kWh, or 2.109 t CO₂ with the Vietnam 2023 factor. This is a potential saving, not a verified one, so measure a pilot circuit before scaling up.
* **Equipment balance:** `retained + reused + recycled + disposed + unknown = original`

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Data & Evaluation

### Data Sources

| Dataset | Coverage | Status |
|---|---|---|
| VKU, Da Nang | 1,391,056 kWh over 12 months, 2024 ([University of Danang Decision 5495](https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045)), paired with ERA5 monthly mean temperature | Reported |
| JNU Ara Lot 1, Jeju | 1,897,838 kWh over 8 months, Jan–Aug 2026. Sep–Dec stay as gaps and are not annualized | Reported, partial |
| KMUTNB, Bangkok | 900,331 kWh over 12 months, 2024, for a 3-building scenario: `B001` Academic 12,000 m², `B002` Lab 8,500 m², `B003` Office 6,500 m² | Simulated |
| Roof outlines | 107 named buildings shown in the app (12 VKU, 56 JNU, 39 KMUTNB), from [OpenStreetMap](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/) | Screening only |
| Solar climatology | [NASA POWER SYN1deg](https://power.larc.nasa.gov/) monthly horizontal irradiance, 2001–2025 | Reference |

* JNU lists two road addresses under one lot ID, so the meter boundary still needs checking.
* The roof files in `data/` hold 114 outlines; the app hides the 7 without a name. See the [roof data notes](data/README.md) for methods and limits.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

### Emission Factors

Scope-2 estimates multiply electricity by a national grid factor, which you can change in the workspace.

| Grid | Factor | Source |
|---|---:|---|
| Vietnam 2023 (default for VKU) | 0.6592 kg CO₂/kWh | [DCC / Quacert](https://quacert.gov.vn/tin-tuc/chi-tiet/2539) |
| Vietnam 2026 (alternative) | 0.6187 kg CO₂/kWh | MAE Letter 11232/BNNMT-BĐKH |
| South Korea 2023 | 0.4173 kg CO₂e/kWh | [MCEE](https://mcee.go.kr/home/web/board/read.do?boardId=1829260&boardMasterId=939&menuId=10598) |
| Thailand 2026 | 0.5562 kg CO₂/kWh | TGO |

The Korean factor is in CO₂e and the others are CO₂ only, so do not compare the campuses' carbon totals directly.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

### Forecast Backtest

Each forecast looks one month ahead and uses only earlier months. Scores are WAPE (total absolute error ÷ total observed kWh, lower is better); **bold** marks the method used in the app.

| Dataset | Test months | Last-month repeat | Expanding daily mean | Calendar-adjusted repeat |
|---|---:|---:|---:|---:|
| VKU 2024 | 10 | **15.23%** | 18.26% | 15.41% |
| JNU Ara Lot 1, Jan–Aug 2026 | 6 | 9.67% | **8.69%** | 7.84% |
| KMUTNB 2024 (simulated) | 10 | **19.32%** | 23.35% | 21.47% |

The app picks between the first two methods by MAE on these same months. The calendar-adjusted repeat is only a benchmark for now, even though it scores better on JNU. The records are short and there is no independent holdout, so treat the scores as indicative.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

### Hourly Benchmarks

Day-ahead forecasts on two separate hourly datasets. These are not KMUTNB or JNU data. Scores are WAPE.

| Dataset | Gradient boosting | Best simple baseline | Better method |
|---|---:|---:|---|
| SeoulTech, Mirae Hall | 15.84% | 17.18% (weekly median) | Gradient boosting |
| CU-BEMS Bangkok, Floor 4 lighting | 44.95% | 39.05% (historical profile) | Simple baseline |

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Authentication

Synergy works in **guest mode** without an account, and workspace data stays in the browser. The code includes optional Supabase sign-in (email, Google, Microsoft) with Cloudflare Turnstile, but no provider is configured in this repository.

To enable it, follow the [authentication setup guide (VI)](docs/AUTH-SETUP.md). Put only public keys in `js/auth-config.js`; never commit a `service_role` key or an OAuth client secret.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Documentation

| Topic | Documents |
|---|---|
| Design | [UX audit](docs/UX-AUDIT.md) &middot; [UX redesign](docs/UX-REDESIGN.md) &middot; [Design system](docs/DESIGN-SYSTEM.md) &middot; [Motion design](docs/MOTION-DESIGN.md) |
| Quality | [Test results](docs/TEST-RESULTS.md) &middot; [Performance](docs/PERFORMANCE.md) |
| Demo | [2-minute demo script](docs/DEMO-SCRIPT.md) &middot; [Demo 2 phút (VI)](docs/DEMO-2-PHUT.md) |
| Credits | [Asset and dataset credits](docs/ASSET-CREDITS.md) &middot; [Image credits](field/credits.html) |
| Team notes (VI) | [Tiến độ](docs/PROGRESS.md) &middot; [Bàn giao UX/UI](docs/UX-UI-HANDOFF.md) &middot; [Cấu hình đăng nhập](docs/AUTH-SETUP.md) |

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Roadmap

- [x] Campus overview, energy audit, action comparison, and decision report
- [x] Forecast backtests for all three campuses
- [x] Solar map with 107 named roofs and manual corner editing
- [x] 3D building story and Vietnamese / English interface
- [ ] Check roof outlines against field surveys
- [ ] Add measured KMUTNB data and building-level meters
- [ ] Configure and test account sign-in

See the [open issues](https://github.com/vlqm2008/synergy/issues) for a full list of proposed features and known issues.

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Contributing

Contributions are welcome!

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'feat: add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## License

No explicit license file is currently included for the project code. Contact the authors for usage permissions. Third-party libraries, fonts, map data, and images keep their own licenses; see `vendor/`, `assets/`, and the [image credits](field/credits.html).

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Contact

Team 06 - [@vlqm2008](https://github.com/vlqm2008) &middot; [@khgngx](https://github.com/khgngx)

Project Link: [https://github.com/vlqm2008/synergy](https://github.com/vlqm2008/synergy)

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Collaborators

**Team 06**: five students from Vietnam, Thailand, and South Korea.

| Member | University | Major |
|---|---|---|
| Vo Le Quang Minh | VKU, Vietnam | AI & Data Science |
| Nguyen Van Khang | VKU, Vietnam | AI & Data Science |
| Nawaporn Noksawang | KMUTNB, Thailand | Energy Technology and Management |
| Peeraphat Intharadet | KMUTNB, Thailand | Data Science and Computational for Business and Industry |
| Kim Sujeong | JNU, South Korea | Tourism Development |

<p>
  <a href="https://github.com/vlqm2008"><img src="https://github.com/vlqm2008.png?size=160" width="80" alt="@vlqm2008"></a>&nbsp;&nbsp;&nbsp;<a href="https://github.com/khgngx"><img src="https://github.com/khgngx.png?size=160" width="80" alt="Khang (@khgngx)"></a>
</p>

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

## Acknowledgments

* [OpenStreetMap](https://www.openstreetmap.org/copyright)
* [NASA POWER](https://power.larc.nasa.gov/)
* [SpringWave](https://www.springwave.io.vn/explore.html), a reference for tool discovery and navigation
* [Best-README-Template](https://github.com/othneildrew/Best-README-Template)

<p align="right"><a href="#readme-top"><picture><source media="(prefers-color-scheme: dark)" srcset=".github/assets/top-dark.svg"><img src=".github/assets/top-light.svg" width="26" height="26" alt="Back to top"></picture></a></p>

[forks-shield]: https://img.shields.io/github/forks/vlqm2008/synergy.svg?style=for-the-badge
[forks-url]: https://github.com/vlqm2008/synergy/network/members
[stars-shield]: https://img.shields.io/github/stars/vlqm2008/synergy.svg?style=for-the-badge
[stars-url]: https://github.com/vlqm2008/synergy/stargazers
[issues-shield]: https://img.shields.io/github/issues/vlqm2008/synergy.svg?style=for-the-badge
[issues-url]: https://github.com/vlqm2008/synergy/issues
[HTML5-shield]: https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white
[HTML5-url]: https://developer.mozilla.org/docs/Web/HTML
[CSS-shield]: https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white
[CSS-url]: https://developer.mozilla.org/docs/Web/CSS
[JavaScript-shield]: https://img.shields.io/badge/JavaScript-323330?style=for-the-badge&logo=javascript&logoColor=white
[JavaScript-url]: https://developer.mozilla.org/docs/Web/JavaScript
[Three.js-shield]: https://img.shields.io/badge/Three.js-000000?style=for-the-badge&logo=threedotjs&logoColor=white
[Three.js-url]: https://threejs.org/
[Leaflet-shield]: https://img.shields.io/badge/Leaflet-199900?style=for-the-badge&logo=leaflet&logoColor=white
[Leaflet-url]: https://leafletjs.com/
[Tesseract.js-shield]: https://img.shields.io/badge/Tesseract.js-333333?style=for-the-badge&logo=webassembly&logoColor=white
[Tesseract.js-url]: https://tesseract.projectnaptha.com/
[PDF.js-shield]: https://img.shields.io/badge/PDF.js-B30B00?style=for-the-badge
[PDF.js-url]: https://mozilla.github.io/pdf.js/
[GSAP-shield]: https://img.shields.io/badge/GSAP-0AE448?style=for-the-badge&logo=greensock&logoColor=white
[GSAP-url]: https://gsap.com/
