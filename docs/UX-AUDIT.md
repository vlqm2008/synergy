# Synergy 2.0 — Live UX & Technical Audit (`UX-AUDIT.md`)

## 1. Executive Summary

Prior to **The Living Campus** redesign, Synergy 2.0 possessed strong deterministic math (`energy.js`), verified multi-campus datasets (**VKU**, **JNU Ara**, **KMUTNB**), 114 OpenStreetMap roof footprints (`data/buildings.geojson`), and offline-first tooling. However, a live audit surfaced critical visual, narrative, and structural gaps preventing an Awwwards-grade first impression and seamless two-minute judge evaluation.

## 2. Live Audit Findings & Root Causes

| ID | Area | Observed Issue | Root Cause | Resolution Implemented |
| --- | --- | --- | --- | --- |
| **AUD-01** | Landing `#evidence` (`Electricity by month`) | Monthly chart rendered empty / `0` before script hydration or collapsed on narrow button grid items. | `#chart`, `#axis-top`, and `#axis-mid` were empty in static HTML (`<span>0</span>` only), and `button.chart-slot` lacked `width: 100%` + next-month forecast / WAPE visualization. | Pre-rendered all 12 VKU 2024 bars + forecast slot directly in `index.html`, enforced `width: 100%` on `.chart-slot`, added explicit forecast bar, WAPE badge, JNU `Sep–Dec` hatched gap, and inline monthly table + CSV export. |
| **AUD-02** | 3D Model (`field/campus-model.js`) | Campus building appeared as an isolated floating block on a flat green slab without urban context or energy shaders. | Single `MeshStandardMaterial` box slab without surrounding campus massing, contact shadow shader, interior floor plates, or GLSL energy conduits. | Upgraded to **The Living Campus** 3D engine: bevelled graphite site plinth, instanced neighbor silhouettes, trees, and promenade bollards, custom GLSL SDF contact shadow shader, CAD wireframe overlay, and custom GLSL energy-flow risers & floor conduits. |
| **AUD-03** | Narrative Flow | Scroll experience used one-shot `y: 26` fade-ins rather than a reversible scroll-driven architectural story. | No continuous `ScrollTrigger` scrub binding scroll progress to 3D camera, floor separation, and energy layers. | Implemented a non-hijacking **5-Chapter Scroll Narrative** (`01 Campus` → `02 Reveal Energy` → `03 Change One Thing` → `04 See Difference` → `05 Workspace`) with reversible scrub, chapter dots, `Skip story` controls, and a 10s choreographed Reel button. |
| **AUD-04** | Signature Interaction | Scenario sliders in `#lab` were disconnected from a visual Before/After comparison and did not carry assumptions into Workspace `#plan`. | `workspaceUrl` linked only to `#home?campus=id` without serializing active fixture counts, wattages, or heat/reuse parameters. | Built **The Energy Shift** Before/After comparison stage (mouse, touch, and keyboard arrow `<input type="range">`) synchronized live with 3D shaders, chart context, `localStorage` (`syn-decisions-1`), and URL params into `workspace.html#plan`. |
| **AUD-05** | Workspace Shell & Routes | `#tools`, `#choose`, `#case`, `#home`, `#audit`, `#plan`, `#report` used disparate headers without unified step/boundary/next-action cues. | Separate `renderWorkspaceStart`, `decisionContext`, and `renderContextHeader` layouts lacked a common context strip. | Added `renderUnifiedShellHeader` displaying **Campus**, **Dataset boundary + WAPE**, **Step rail (1–4 + Solar/AI)**, and **Next action** across workspace views. |
| **AUD-06** | Authentication Clarity | Static Pages checkout had no UI indicator explaining Guest mode vs. planned account sync. | Auth status was documented in `README.md` only. | Added an honest `Guest · Local` status pill in both Landing and Workspace headers opening a clear dialog explaining browser-local storage and planned **Supabase Auth + GitHub OAuth** architecture. |
| **AUD-07** | Campus Photography | Earlier builds overlaid caption pills and crosshairs over campus photographs. | Absolute-positioned `figcaption` and `#hero-credit` elements occluded architectural facades. | Preserved and polished the clean photography layout: zero labels over photos, full source/license attribution below cards and in `field/credits.html`. |

## 3. Data Integrity Guardrails Preserved

- **Audited Lighting Formula:** `100 fixtures × (40 − 24) W × 2,000 h ÷ 1,000 = 3,200 kWh` (`2.109 t CO₂` at VKU `0.6592 kg CO₂/kWh`).
- **Dataset Boundaries & Chronological Forecast Backtests:**
  - **VKU (Da Nang):** 12 reported institutional monthly totals (2024) · **15.23% WAPE** across 10 chronological test months (Last-month repeat).
  - **JNU Ara (Jeju):** 8 reported monthly totals (`Jan–Aug 2026`, Ara Lot 1; two street addresses share one lot ID) · **8.69% WAPE** across 6 chronological test months (Expanding daily mean); `Sep–Dec 2026` explicitly shown as unrecorded gaps and never annualized.
  - **KMUTNB (Bangkok):** Synthetic 3-building scenario (`B001–B003`, 27,000 m², 2024) · **19.32% WAPE** across 10 simulated test months.
- **Spatial & AI Honesty:** 107 named OSM roof outlines (`12 VKU`, `56 JNU`, `39 KMUTNB`, ODbL 1.0) remain labeled as unverified screening proxies; AI Advisor defaults to 100% local deterministic execution with explicit payload preview before optional Gemini Cloud requests.
