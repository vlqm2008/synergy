<a id="readme-top"></a>

[![Forks][forks-shield]][forks-url]
[![Stargazers][stars-shield]][stars-url]
[![Issues][issues-shield]][issues-url]

<br />
<div align="center">
  <img src="assets/synergy-logo.png" alt="Synergy logo" width="96" height="96">

  <h3 align="center">Synergy 2.0</h3>

  <p align="center">
    AI-powered energy monitoring and decision support for low-carbon campuses — built by Team 06 for the Global Net-Zero AI Co-Lab &amp; Hackathon 2026.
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
        <li><a href="#evidence-boundaries--attribution">Evidence Boundaries &amp; Attribution</a></li>
        <li><a href="#forecast-backtest">Forecast Backtest</a></li>
      </ul>
    </li>
    <li><a href="#getting-started">Getting Started</a></li>
    <li><a href="#usage">Usage</a></li>
    <li><a href="#authentication">Authentication</a></li>
    <li><a href="#contributing">Contributing</a></li>
    <li><a href="#license">License</a></li>
    <li><a href="#contact">Contact</a></li>
    <li><a href="#collaborators">Collaborators</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

## About The Project

![Synergy workspace: VKU energy overview](assets/workspace-preview.webp)

Client-side **AI-powered energy monitoring and decision support for low-carbon campuses** — providing chronological forecasting, Scope-2 carbon disclosure, climate sensitivity testing, circular equipment planning, 3D building twins, and geospatial roof validation for academic campuses in **Vietnam (VKU)**, **South Korea (JNU Ara)**, and **Thailand (KMUTNB)**, built for the **Global Net-Zero AI Co-Lab & Hackathon 2026**.

### Key Interface & UX Highlights

- **Auto-Sliding Hero Showcase:** Smooth automatic crossfade/zoom transitions cycling through real campus photography (VKU Da Nang, JNU Ara Jeju, KMUTNB Bangkok).
- **Liquid Glass Dashboard & Floating Campus Rail:** Frosted-glass navigation pills and floating campus selector cards (`VKU · Da Nang`, `JNU Ara · Jeju`, `KMUTNB · Bangkok`) with seamless visual flow into the rounded Evidence section.
- **Fluid Campus Switching:** Animated transitions when switching between the three campus datasets across the Evidence panel and 3D building stage.
- **Multi-Color Monthly Energy Chart:** Distinct per-month bar colors in the monthly consumption chart for clearer visual comparison across the year.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

* [![HTML5][HTML5-shield]][HTML5-url]
* [![CSS][CSS-shield]][CSS-url]
* [![JavaScript][JavaScript-shield]][JavaScript-url]
* [![Three.js][Three.js-shield]][Three.js-url]
* [![Leaflet][Leaflet-shield]][Leaflet-url]
* [![ONNX Runtime Web][ONNX_Runtime_Web-shield]][ONNX_Runtime_Web-url]
* [![Tesseract.js][Tesseract.js-shield]][Tesseract.js-url]
* [![PDF.js][PDF.js-shield]][PDF.js-url]
* [![GSAP][GSAP-shield]][GSAP-url]

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Evidence Boundaries & Attribution

- **VKU (Da Nang, Vietnam):** 12 reported institutional monthly electricity totals for 2024 ([University of Danang Decision 5495](https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045)) paired with Da Nang ERA5 monthly mean temperature.
- **JNU (Jeju, South Korea):** 8 reported monthly totals (`Jan–Aug 2026`, Ara Lot 1; two road addresses appear under one lot ID — verify meter boundary; `Sep–Dec 2026` remain explicit gaps and are never silently annualized).
- **KMUTNB (Bangkok, Thailand):** Team 06 synthetic 3-building scenario (`B001` Academic `12,000 m²`, `B002` Lab `8,500 m²`, `B003` Office `6,500 m²`, 2024). Separate CU-BEMS Bangkok and SeoulTech Mirae Hall hourly benchmarks remain isolated in **Reference Lab**.
- **114 Reference Roof Outlines (`data/`):** Derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Screening proxies only — OSM edit timestamps are not survey dates, rotated bounding boxes are not surveyed wall dimensions, and outlines do not represent 114 independent energy meters.
- **Solar Climatology:** [NASA POWER SYN1deg](https://power.larc.nasa.gov/) (2001–2025 monthly horizontal irradiance).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Forecast Backtest

Each forecast is one month ahead. After the first two recorded months, each method uses only earlier load measurements and the next month's calendar length. The Audit displays WAPE (total absolute error divided by total observed kWh), shared test count, and data limits beside the forecast.

| Dataset | Test months | Last-month repeat | Expanding daily mean | Calendar-adjusted repeat (benchmark) | Used in the app |
| --- | ---: | ---: | ---: | ---: | --- |
| VKU 2024 | 10 | 15.23% | 18.26% | 15.41% | Last-month repeat |
| JNU Ara Lot 1 Jan–Aug 2026 | 6 | 9.67% | 8.69% | 7.84% | Expanding daily mean |
| KMUTNB 2024 (simulated) | 10 | 19.32% | 23.35% | 21.47% | Last-month repeat |

The app selects between its two established methods by MAE on these same short backtests. The calendar-adjusted challenger ran on the same origins and remains a benchmark until longer records support another selection. These scores are indicative. No multi-year or independent holdout is available and the KMUTNB scores apply to the simulation only.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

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
   python -m http.server 8080
   ```
3. Open `http://localhost:8080`

Serve this directory over HTTP (e.g., `python -m http.server 8080`) or publish directly from the `main` branch root on GitHub Pages (`/synergy/`). Bundled third-party browser libraries (`Leaflet`, `Three.js`, `ONNX Runtime Web`, `PDF.js`, `Tesseract.js`) carry licenses in `vendor/`, with `Inter` and `Lucide` notices in the root.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Usage

### Website entry points

- The GitHub Pages root opens **Synergy Field Lab**, with approximate Three.js models of campus administration buildings, interactive campus evidence, a scenario lab and public project references.
- **Explore tools**, campus selection, the VKU case study and the application use workspace.html. Bookmarks to the original root URL with a workspace hash automatically open the corresponding workspace view. Existing scenarios stay on the same GitHub Pages origin.
- The model identifies the VKU Administrative Building, JNU Ara building 101 and the KMUTNB Bangkok Office of the President (Building 22). It links to university photos or renderings and marks the geometry as approximate. Scenario calculations remain tied to their original campus data.
- Campus imagery is attributed in [image credits](field/credits.html). Public project references are explicitly separate from Synergy's modeled interventions. The design's tool discovery and concise top navigation were informed by [SpringWave](https://www.springwave.io.vn/explore.html).

### Primary Three-Minute Facility Manager Flow

1. **Overview (`#home`)** — Select a campus (`VKU` default, `JNU`, or `KMUTNB`) and inspect its actual reporting window and provenance (`Reported`, `Reported · Partial (8 mo)`, or `Simulated`). Review observed monthly electricity (`kWh`), daily-average intensity (`kWh/day`), the chronological next-month operational forecast vs. last-month baseline, an inline **Hotter month (`+Δ°C`)** stress control, and the top ranked operational recommendation with quantified kWh and Scope-2 carbon impact.
2. **Energy Audit (`#audit`)** — Inspect monthly electricity shifts, matched-boundary EUI (`kWh/m²` only when floor area matches meter scope), end-use breakdowns (only when measured, explicitly simulated as in KMUTNB `B001–B003`, or explicitly user-supplied), expanding-window next-month forecast backtests (past inputs only, reporting honestly when the last-month baseline wins), separate retrospective weather diagnostics, and sourced Scope-2 grid emission factors (`CO₂` vs `CO₂e`).
3. **Scenario Planner (`#plan`)** — Configure reproducible operational interventions (**Lighting & Circular Economy equipment ledger** `fixtures × ΔW × hours ÷ 1,000` or **HVAC/Schedule curtailment** `kW × hours avoided`, with zero blanket-percentage double counting), compare **Keep/Repair vs. Partial Retrofit vs. Full Replacement** with strict fixture inventory balance (`retained + reused + sent for recycling + disposed + unknown = original`), run the whole-module solar & budget solver, and compare campuses side-by-side with explicit scope and data-status badges.
4. **Decision Report (`#report`)** — Print or save a one-page **Executive Decision Summary** (`Print / Save PDF`) with optional technical appendices, export audited CSV ledgers, and enter a subsequent monthly bill for non-causal post-action M&V comparison.
5. **Solar Map & Roof Validation Lab (`#solar`)** — Search 114 campus building footprints (`14 VKU`, `58 JNU`, `42 KMUTNB`), run multi-scale browser CV segmentation (`ONNX Runtime Web` + connected color/edge fallback), open **Compare outlines** to evaluate Raw CV vs. Edited outlines against OSM proxies or the analyst-defined `VKU-north-wing.geojson` split (`IoU`, signed/absolute area difference, centroid offset in metres, extent/displacement flags), and confirm gross-to-usable PV allowances.
6. **Deterministic & Gemini Advisor (`#agent`)** — Run allowlisted deterministic calculation tools 100% offline, or explicitly opt in with a personal session API key to generate natural-language explanations of verified aggregate outputs (live outbound JSON payload preview included; zero raw bills, polygons, or private documents transmitted).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Authentication

This static checkout has no configured identity provider or protected API. Browser-local workspace data has no cross-device account. To add account access for Team 06, a project owner can connect Supabase Auth and a GitHub OAuth app, allowlist the exact production and local callback routes, and keep the OAuth client secret inside the provider. Publish only the Supabase project URL and publishable key in the frontend. Any future synced workspace or private records require access policies enforced by the backend. The GitHub Pages files themselves remain public. Validate sign-in, sign-out, expiry and a denied cross-user read before releasing private features.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contributing

Contributions are welcome! If you have a suggestion that would make this better, please fork the repo and create a pull request.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`)
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the Branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## License

No explicit license file is currently included for the project code. Contact the authors for usage permissions. Third-party libraries, fonts, map data and images keep their own licenses (see `vendor/` and [image credits](field/credits.html)).

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Contact

Team 06

Project Link: [https://github.com/vlqm2008/synergy](https://github.com/vlqm2008/synergy)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Collaborators

<p>
  <a href="https://github.com/vlqm2008"><img src="https://github.com/vlqm2008.png?size=160" width="80" alt="@vlqm2008"></a>&nbsp;&nbsp;&nbsp;<a href="https://github.com/khgngx"><img src="https://github.com/khgngx.png?size=160" width="80" alt="Khang (@khgngx)"></a>
</p>

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Documentation (`docs/`)

* **Architecture & Design System:** [UX Audit](docs/UX-AUDIT.md) &middot; [Design System ("The Living Campus")](docs/DESIGN-SYSTEM.md) &middot; [Motion & GLSL Choreography](docs/MOTION-DESIGN.md) &middot; [UX Redesign](docs/UX-REDESIGN.md)
* **Verification, Performance & Attribution:** [Phase 2 & 3 Browser Test Results](docs/TEST-RESULTS.md) &middot; [WebGL & Runtime Performance](docs/PERFORMANCE.md) &middot; [2-Minute Judge Demo Script](docs/DEMO-SCRIPT.md) &middot; [Asset & Dataset Credits](docs/ASSET-CREDITS.md)
* **Team 06 Handoff Notes (VI):** [Tiến độ Synergy](docs/PROGRESS.md) &middot; [Bàn giao UX/UI](docs/UX-UI-HANDOFF.md) &middot; [Demo 2 phút](docs/DEMO-2-PHUT.md)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

## Acknowledgments

* [OpenStreetMap](https://www.openstreetmap.org/copyright)
* [NASA POWER](https://power.larc.nasa.gov/)
* [SpringWave](https://www.springwave.io.vn/explore.html)
* [Best-README-Template](https://github.com/othneildrew/Best-README-Template)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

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
[ONNX_Runtime_Web-shield]: https://img.shields.io/badge/ONNX_Runtime_Web-005CED?style=for-the-badge&logo=onnx&logoColor=white
[ONNX_Runtime_Web-url]: https://onnxruntime.ai/
[Tesseract.js-shield]: https://img.shields.io/badge/Tesseract.js-333333?style=for-the-badge&logo=webassembly&logoColor=white
[Tesseract.js-url]: https://tesseract.projectnaptha.com/
[PDF.js-shield]: https://img.shields.io/badge/PDF.js-B30B00?style=for-the-badge
[PDF.js-url]: https://mozilla.github.io/pdf.js/
[GSAP-shield]: https://img.shields.io/badge/GSAP-0AE448?style=for-the-badge&logo=greensock&logoColor=white
[GSAP-url]: https://gsap.com/
