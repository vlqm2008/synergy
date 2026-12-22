# Synergy 2.0 · Campus Energy & Carbon Decision Support (Team 06)

Live platform: **[https://vlqm2008.github.io/synergy/](https://vlqm2008.github.io/synergy/)**

Client-side energy monitoring, chronological forecasting, carbon disclosure, climate sensitivity, circular equipment planning, and geospatial roof validation for academic campuses in **Vietnam (VKU)**, **South Korea (JNU)**, and **Thailand (KMUTNB)** — built for the **Global Net-Zero AI Co-Lab & Hackathon 2026**.

## Website entry points

- The GitHub Pages root opens **Synergy Field Lab**, with a Three.js teaching model, interactive campus evidence, a scenario lab and public project references.
- **Explore tools**, campus selection, the VKU case study and the application use workspace.html. Bookmarks to the original root URL with a workspace hash automatically open the corresponding workspace view. Existing scenarios stay on the same GitHub Pages origin.
- Real campus satellite crops are attributed in [image credits](field/credits.html). Public project references are explicitly separate from Synergy's modeled interventions. The design's tool discovery and concise top navigation were informed by [SpringWave](https://www.springwave.io.vn/explore.html).

## Primary Three-Minute Facility Manager Flow

1. **Overview (`#home`)** — Select a campus (`VKU` default, `JNU`, or `KMUTNB`) and inspect its actual reporting window and provenance (`Reported`, `Reported · Partial (8 mo)`, or `Simulated`). Review observed monthly electricity (`kWh`), daily-average intensity (`kWh/day`), the chronological next-month operational forecast vs. last-month baseline, an inline **Hotter month (`+Δ°C`)** stress control, and the top ranked operational recommendation with quantified kWh and Scope-2 carbon impact.
2. **Energy Audit (`#audit`)** — Inspect monthly electricity shifts, matched-boundary EUI (`kWh/m²` only when floor area matches meter scope), end-use breakdowns (only when measured, explicitly simulated as in KMUTNB `B001–B003`, or explicitly user-supplied), expanding-window next-month forecast backtests (past inputs only, reporting honestly when the last-month baseline wins), separate retrospective weather diagnostics, and sourced Scope-2 grid emission factors (`CO₂` vs `CO₂e`).
3. **Scenario Planner (`#plan`)** — Configure reproducible operational interventions (**Lighting & Circular Economy equipment ledger** `fixtures × ΔW × hours ÷ 1,000` or **HVAC/Schedule curtailment** `kW × hours avoided`, with zero blanket-percentage double counting), compare **Keep/Repair vs. Partial Retrofit vs. Full Replacement** with strict fixture inventory balance (`retained + reused + sent for recycling + disposed + unknown = original`), run the whole-module solar & budget solver, and compare campuses side-by-side with explicit scope and data-status badges.
4. **Decision Report (`#report`)** — Print or save a one-page **Executive Decision Summary** (`Print / Save PDF`) with optional technical appendices, export audited CSV ledgers, and enter a subsequent monthly bill for non-causal post-action M&V comparison.
5. **Solar Map & Roof Validation Lab (`#solar`)** — Search 114 campus building footprints (`14 VKU`, `58 JNU`, `42 KMUTNB`), run multi-scale browser CV segmentation (`ONNX Runtime Web` + connected color/edge fallback), open **Compare outlines** to evaluate Raw CV vs. Edited outlines against OSM proxies or the analyst-defined `VKU-north-wing.geojson` split (`IoU`, signed/absolute area difference, centroid offset in metres, extent/displacement flags), and confirm gross-to-usable PV allowances.
6. **Deterministic & Gemini Advisor (`#agent`)** — Run allowlisted deterministic calculation tools 100% offline, or explicitly opt in with a personal session API key to generate natural-language explanations of verified aggregate outputs (live outbound JSON payload preview included; zero raw bills, polygons, or private documents transmitted).

## Evidence Boundaries & Attribution

- **VKU (Da Nang, Vietnam):** 12 reported institutional monthly electricity totals for 2024 ([University of Danang Decision 5495](https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045)) paired with Da Nang ERA5 monthly mean temperature.
- **JNU (Jeju, South Korea):** 8 reported monthly totals (`Jan–Aug 2026`, Ara Lot 1; two road addresses appear under one lot ID — verify meter boundary; `Sep–Dec 2026` remain explicit gaps and are never silently annualized).
- **KMUTNB (Bangkok, Thailand):** Team 06 synthetic 3-building scenario (`B001` Academic `12,000 m²`, `B002` Lab `8,500 m²`, `B003` Office `6,500 m²`, 2024). Separate CU-BEMS Bangkok and SeoulTech Mirae Hall hourly benchmarks remain isolated in **Reference Lab**.
- **114 Reference Roof Outlines (`data/`):** Derived from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Screening proxies only — OSM edit timestamps are not survey dates, rotated bounding boxes are not surveyed wall dimensions, and outlines do not represent 114 independent energy meters.
- **Solar Climatology:** [NASA POWER SYN1deg](https://power.larc.nasa.gov/) (2001–2025 monthly horizontal irradiance).

## Run Locally

Serve this directory over HTTP (e.g., `python -m http.server 8080`) or publish directly from the `main` branch root on GitHub Pages (`/synergy/`). Bundled third-party browser libraries (`Leaflet`, `Three.js`, `ONNX Runtime Web`, `PDF.js`, `Tesseract.js`) carry licenses in `vendor/`, with `Inter` and `Lucide` notices in the root.
