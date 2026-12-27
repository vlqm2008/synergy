# Synergy 2.0 — Phase 2 & Phase 3 Browser Audit & Test Results (`TEST-RESULTS.md`)

> **Note:** These results were recorded before the Solar Map was simplified. The app now shows 107 named roofs (12 VKU, 56 JNU, 39 KMUTNB) and no longer offers automatic roof detection.

## 1. Test Methodology & Environment

- **Execution Environment:** Live Chromium browser automation against `index.html` and `workspace.html` + Node v24 deterministic math verification across `campuses.js` and `energy.js`.
- **Console & Network Integrity:**
  - `index.html`: **19/19** assets returned `HTTP 200`, **0** console errors, **0** uncaught page exceptions.
  - `workspace.html`: **50/50** assets returned `HTTP 200`, **0** console errors, **0** uncaught page exceptions.

## 2. Deterministic Formula & Dataset Verification

| Test Case | Formula / Check | Expected | Observed | Status |
| --- | --- | --- | --- | --- |
| **Lighting Retrofit Benchmark** | `100 × (40 − 24) × 2,000 ÷ 1,000` | `3,200 kWh` (`2.109 t CO₂` at VKU `0.6592`) | `3,200 kWh` (`2.109 t CO₂`) | **PASS** |
| **Live Assumption Scaling** | `150 × (40 − 24) × 2,000 ÷ 1,000` | `4,800 kWh` (`3.164 t CO₂`) | `4,800 kWh` (`3.164 t CO₂`) | **PASS** |
| **VKU 2024 Forecast WAPE** | Chronological 1-step backtest (`10` test mo) | `15.23% WAPE` (Last-month repeat) | `15.23% WAPE` (`104,934 kWh` Jan 2025) | **PASS** |
| **JNU Ara 2026 Forecast WAPE** | Partial 8m (`Jan–Aug`), `6` test mo, `Sep–Dec` gap | `8.69% WAPE` (Expanding daily mean) | `8.69% WAPE`, `Oct–Dec` hatched unrecorded gap | **PASS** |
| **KMUTNB 2024 Forecast WAPE** | Synthetic 3-building load (`10` test mo) | `19.32% WAPE` (Simulated label preserved) | `19.32% WAPE` (`Simulated` badge on all views) | **PASS** |
| **OSM Roof Reference Pack** | `data/buildings.geojson` unique footprints | `114` (`14 VKU`, `58 JNU`, `42 KMUTNB`) | `114` unique ways loaded under ODbL 1.0 | **PASS** |

## 3. Nine-Viewport Responsive & Overflow Matrix (`320×640` → `1920×1080`)

| Viewport | `index.html` (`maxRight <= innerWidth`) | `workspace.html#plan` (`maxRight <= innerWidth`) | Mobile Sticky / Desktop Split | Status |
| --- | --- | --- | --- | --- |
| `320 × 640` | `305 <= 320` (0 overflow) | `305 <= 320` (55px single-row `#bar`) | `#plan-mobile-sticky` active | **PASS** |
| `375 × 812` | `360 <= 375` (0 overflow) | `360 <= 375` (55px single-row `#bar`) | `#plan-mobile-sticky` active | **PASS** |
| `390 × 844` | `375 <= 390` (0 overflow) | `375 <= 390` (0 overflow) | `#plan-mobile-sticky` active | **PASS** |
| `414 × 896` | `399 <= 414` (0 overflow) | `399 <= 414` (0 overflow) | `#plan-mobile-sticky` active | **PASS** |
| `768 × 1024` | `753 <= 768` (0 overflow) | `753 <= 768` (0 overflow) | `#plan-mobile-sticky` active | **PASS** |
| `1024 × 768` | `1009 <= 1024` (0 overflow) | `1009 <= 1024` (0 overflow) | `#plan-mobile-sticky` active | **PASS** |
| `1280 × 800` | `1265 <= 1280` (0 overflow) | `1265 <= 1280` (0 overflow) | Desktop sticky `Live Impact Ledger` | **PASS** |
| `1440 × 900` | `1425 <= 1440` (0 overflow) | `1425 <= 1440` (0 overflow) | Desktop sticky `Live Impact Ledger` | **PASS** |
| `1920 × 1080` | `1905 <= 1920` (0 overflow) | `1920 <= 1920` (0 overflow) | Desktop sticky `Live Impact Ledger` | **PASS** |

## 4. Twelve User Journeys & Phase 2 Defect Remediation

All defects uncovered during the initial Phase 2 critique were resolved and re-verified in the browser:

1. **J1 · 3s Hero Hook & Auth Disclosure:** Hero headline, 3-campus telemetry rail (`VKU`, `JNU Ara`, `KMUTNB` + WAPE), and `Guest · Local` modal (`dialog#auth-dialog[open]`) verified on both Landing and Workspace.
2. **J2 · 5-Chapter Scroll Narrative & 10s Reel:** Chapters `01`–`05`, `Skip story → Lab`, `.reel-timeline-hud` (`ARCHITECTURE → ENERGY → INTERVENTION → IMPACT`), continuous GSAP choreography, and discrete 4-beat `prefers-reduced-motion` stepper verified.
3. **J3 · Three.js / GLSL 3D Controls:** `VKU`, `JNU Ara (101)`, and `KMUTNB (Bldg 22)` switch cleanly with single-row header, manual `Separate floors` / `Join floors` (`data-floors-split="true"`), `Wireframe`, `Rotate`, and *Approximate model* attribution.
4. **J4 · `Electricity by month` Chart Fix:** All 13 VKU bars render with verified pixel heights (`65.8px–159.1px`, `38px` wide); JNU Ara renders 8 observed bars + `Sep*` forecast + 3 hatched `Oct–Dec` unrecorded gap slots + table + CSV export.
5. **J5 · Signature "Energy Shift" Before/After Stage:** Unclipped top KPI cards + full-width Before/After circuit schematic wipe (`0–100%` keyboard/mouse/touch) + live `Lighting`, `Hotter month`, and `Equipment reuse` formulas.
6. **J6 · Clean Campus Photography & Credits:** All 3 campus WebP photos render in `#views` with zero overlapping caption overlays and full attribution in `field/credits.html`.
7. **J7 · Cross-Route State Sync to `#plan`:** Clicking `Sync to Workspace #plan →` carries live assumptions directly into `workspace.html#plan` with confirmation banner and matched kWh/CO₂ ledger.
8. **J8 · `#tools` Unified Discovery:** Keyword filter (`"roof"` → `1 of 8 tools`), workflow category pills (`"Plan"` → `3 of 8 tools`), campus dataset picker, and full `Reset filters` verified.
9. **J9 · `#choose` & `#case`:** Campus dataset cards with WAPE badges and VKU `3,200 kWh` retrofit case study verified.
10. **J10 · `#home` → `#audit` → `#plan` → `#report` + A4 Print:** Unified context strip (`Campus`, `Boundary`, `WAPE`, `Step 1–4`, `Next action`) and `@media print` A4 one-page executive brief verified.
11. **J11 · `#solar` 114 OSM Roofs & 5-State Workflow:** `114` OSM footprints, 5-state `#roofStateBar`, `Undo corner`, `Reset to raw CV`, `Clear / Manual trace`, `Edit OSM proxy`, and IoU validation lab verified.
12. **J12 · `#agent` Local-First AI Advisor & Keyboard Nav:** Offline deterministic tool presets execute immediately; switching to `Gemini Cloud API` requires explicit opt-in checkbox and displays exact outbound JSON payload preview.

## 5. Final Awwwards Critique Scorecard (Post-Phase 3 Pass)

| Dimension | Phase 2 Initial | Post-Fix & Phase 3 | Evidence Summary |
| --- | ---: | ---: | --- |
| 1. 3-Second Hook | 8.0 / 10 | **9.2 / 10** | High-contrast editorial hero, 3-campus WAPE rail, live Guest/OAuth modal. |
| 2. 10-Second Transition | 2.5 / 10 | **9.2 / 10** | 4-beat `ARCHITECTURE → ENERGY → INTERVENTION → IMPACT` HUD + reduced-motion stepper. |
| 3. 3D & GLSL Lighting | 5.5 / 10 | **9.3 / 10** | Instanced campus context, SDF contact shadow, GLSL energy risers, exploded floors + CAD wireframe. |
| 4. Before / After Slider | 7.5 / 10 | **9.2 / 10** | Non-clipped dual KPI HUD above schematic circuit wipe (`50%` default, keyboard/touch accessible). |
| 5. Live Assumption Impact | 8.5 / 10 | **9.4 / 10** | Instant formula sync across 3D shaders, Energy Shift, `localStorage`, and `#plan` URL handoff. |
| 6. Typography & Hierarchy | 7.5 / 10 | **9.1 / 10** | Editorial `Manrope` display + strict `tabular-nums`, fixed dialog heading & select ellipsis. |
| 7. Data Visualization & Charts | 9.0 / 10 | **9.3 / 10** | Pre-rendered + interactive monthly bars, explicit forecast WAPE badges, honest JNU gaps, CSV table. |
| 8. Mobile & Keyboard UX | 6.0 / 10 | **9.2 / 10** | Clean 55px single-row mobile topbar at `320px`/`375px`, mobile sticky `#plan` bar, visible focus rings. |
| 9. Scroll & Motion Smoothness | 6.5 / 10 | **9.0 / 10** | Native non-hijacked scroll scrub, adaptive DPR, offscreen WebGL sleep, zero scroll-scrub override bug. |
| 10. Math & Boundary Integrity | 9.5 / 10 | **9.8 / 10** | 100% match with `energy.js` (`3,200 kWh`, `15.2% / 8.7% / 19.3% WAPE`, 114 OSM proxies). |
| 11. 2-Minute Demo Flow | 5.5 / 10 | **9.4 / 10** | Frictionless path from Hero → 10s 3D Reel → Energy Shift → `#plan` → `#report` / `#solar` / `#agent`. |
| 12. PDF A4 Print Brief | 8.5 / 10 | **9.2 / 10** | `@page { size: A4 portrait; margin: 11mm 12mm; }` executive letterhead with M&V protocol. |
