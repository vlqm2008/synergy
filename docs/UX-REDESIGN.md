# Synergy 2.0 — UX Redesign Architecture (`UX-REDESIGN.md`)

## 1. End-to-End Information Architecture

Synergy connects an editorial 3D exploration surface (`index.html`) with a rigorous multi-module decision workspace (`workspace.html`) over zero-backend static hosting (`/synergy/`):

```
index.html (The Living Campus)
 ├── #landing    3-Second Hook Hero + 3-Campus Telemetry Rail (VKU / JNU Ara / KMUTNB)
 ├── #story      5-Chapter Reversible Scroll Narrative + Sticky Three.js/GLSL Twin + 10s Reel
 ├── #evidence   Pre-rendered + Interactive Monthly Electricity Chart + Forecast WAPE + CSV
 ├── #lab        Signature Interaction: "The Energy Shift" (Before/After Slider + Live Assumptions)
 ├── #views      Clean Sourced Campus Photography (zero overlapping labels)
 ├── #projects   Documented University Reference Initiatives (UD-DUT Solar, JNU Green H2)
 └── #about      Live Scenario Brief (.txt download + Direct Sync to workspace.html#plan)

workspace.html (Unified Decision Suite)
 ├── Public Discovery Surface
 │    ├── #tools   Unified Search + Stage Filter + Campus Dataset Selector (8 Tools)
 │    ├── #choose  Campus Dataset Picker with Provenance & Forecast WAPE Cards
 │    └── #case    VKU 3,200 kWh Lighting Retrofit Case Study & M&V Walkthrough
 └── Unified Workspace Shell (Campus · Boundary · WAPE · Step 1–4 · Next Action · Guest Auth)
      ├── #home    Step 1: Campus Overview, Observed kWh, Daily Avg, Forecast Snapshot
      ├── #audit   Step 2: Monthly Consumption & Forecast SVG Chart, WAPE, Table, CSV Import/Export
      ├── #plan    Step 3: Desktop Split / Mobile Sticky Action Comparison (Synced from Landing Lab!)
      ├── #report  Step 4: One-Page A4 Executive Decision Report (Print PDF + Audited CSV + M&V)
      ├── #solar   Spatial Lab: 114 OSM Roof Outlines, 5-State Workflow, CV Scan, Undo/Reset/Edit
      └── #agent   Offline-First Deterministic Energy Advisor + Explicit Opt-In Gemini Disclosure
```

## 2. Signature Interaction: "The Energy Shift"

- **Dual Input Ergonomics:** Users scrub a high-contrast Before/After split viewport (`#shift-slider`, accessible via pointer drag, touch drag, and Left/Right keyboard arrows) while adjusting physical sliders (`Fixtures`, `Watts before`, `Watts after`, `Operating hours`, `+Δ°C`, `Cooling sensitivity`, `Keep / Reuse`).
- **Cross-Route Continuity:** Every edit updates `localStorage` (`syn-decisions-1`) AND serializes query parameters (`#plan?campus=vku&from=lab&mode=lighting&count=100&before=40&after=24&hours=2000`). Opening Workspace `#plan` hydrates those exact values and confirms synchronization with a status banner.

## 3. Unified Workspace Shell & Responsive Ergonomics

- **Consistent Orientation:** Users always see which campus is active (`VKU`, `JNU`, `KMUTNB`), its true data boundary (`Reported`, `Reported · Partial 8m`, `Simulated`), its chronological backtest accuracy (`~15.2%`, `~8.7%`, `~19.3% WAPE`), their current step (`1`–`4`), and the recommended **Next action**.
- **Desktop Split vs. Mobile Sticky (`#plan`):** On viewports `≥ 1081px`, a sticky right-hand **Live Impact Ledger** tracks kWh saved, remaining grid imports, Scope-2 carbon, and formula proof alongside the inputs. On viewports `≤ 1080px`, a compact midnight **Sticky Result Bar** pins to the top below the app header so mobile facility managers see real-time impact while editing fields.
- **5-State Solar Roof Bar (`#solar`):** Explicitly communicates `1 · Reference OSM proxy` → `2 · Detecting CV` → `3 · Raw CV candidate` → `4 · Manual edit` → `5 · Applied (Unverified proxy)`, paired with one-click `Undo corner`, `Reset to raw CV`, `Clear / Manual trace`, and `Edit OSM proxy`.
- **Honest Auth Disclosure:** Both headers display `Guest · Local`, opening a transparent modal detailing browser-local persistence today and the planned **Supabase Auth + GitHub OAuth** architecture for future cross-device sync.
