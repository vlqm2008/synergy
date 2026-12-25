# Synergy 2.0 — Design System (`DESIGN-SYSTEM.md`)

## 1. Visual Identity: "The Living Campus"

**The Living Campus** pairs midnight architectural staging (for 3D digital-twin inspection and narrative focus) with crisp architectural-white analytical sheets (for meter evidence, scenario ledgers, and one-page A4 executive reports).

## 2. Three-Layer Token Architecture (`field/tokens.css`)

### Layer 1 & 2 — Color Palette & Contrast Verification (WCAG 2.2 AA)

| Token | Value | Role | Contrast Pairing | WCAG Ratio |
| --- | --- | --- | --- | --- |
| `--lc-bg-void` | `#070B10` | Deepest stage backdrop & footer | `#F3F7FC` text | **18.4 : 1** (AAA) |
| `--lc-bg-midnight` | `#0B1118` | Hero, 5-chapter story, Energy Shift, Sidebar | `#F3F7FC` / `#B8C8DC` | **17.1 : 1** / **10.4 : 1** |
| `--lc-bg-stage` | `#101823` | Elevated dark cards, HUD chips | `#67E8F9` / `#6EE7B7` | **10.8 : 1** / **10.2 : 1** |
| `--lc-bg-arch` | `#F4F7FA` | Analytical canvas & Workspace background | `#0B131E` primary ink | **16.9 : 1** (AAA) |
| `--lc-bg-paper` | `#FFFFFF` | Evidence cards, audit tables, A4 print sheet | `#3B4D63` muted ink | **7.9 : 1** (AAA) |
| `--lc-cyan` / `--lc-cyan-ink` | `#22D3EE` / `#0E7490` | Active telemetry, energy conduits, primary dark-surface CTA / light-surface link | `#070B10` on `#22D3EE` / `#0E7490` on `#FFFFFF` | **11.6 : 1** / **5.36 : 1** (AA) |
| `--lc-energy` / `--lc-energy-ink` | `#34D399` / `#047857` | Verified reported data, avoided kWh & Scope-2 carbon | `#070B10` on `#34D399` / `#047857` on `#FFFFFF` | **10.7 : 1** / **5.48 : 1** (AA) |
| `--lc-amber` / `--lc-amber-ink` | `#FBBF24` / `#B45309` | `+Δ°C` heat stress, partial/simulated boundary badges | `#B45309` on `#FEF5E6` | **5.02 : 1** (AA) |

### Typography & Numeric Discipline

- **Editorial Display & Headings:** `Manrope` (bundled locally at `field/assets/manrope.woff2`, weights `200–800`, `font-display: swap`). Hero headlines use tight negative tracking (`-0.072em`) and `0.94` line-height; section headings use `clamp(2.15rem, 4.9vw, 4.35rem)` at `-0.055em`.
- **Workspace Analytical Body:** `Inter` (`inter.woff2`) + `Manrope` fallback at `1rem` (`16px`) base size and `1.55` line-height.
- **Formula & Telemetry Monospace:** `ui-monospace, "Cascadia Mono", "SFMono-Regular", Consolas, monospace` for reproducible equations (`100 fixtures × (40 − 24) W × 2,000 h ÷ 1,000`).
- **Tabular Numerals:** `font-variant-numeric: tabular-nums lining-nums` is enforced across all KPI counters, slider outputs, chart axes, WAPE badges, and tables so live scrubbing never causes horizontal layout jitter.

## 3. Core Components & Accessibility Rules

1. **Interactive Touch & Pointer Targets:** Minimum `40–46px` height (`44×44px` on primary navigation, segmented tabs, before/after handle, and mobile controls).
2. **Focus Visibility (WCAG 2.2 AA 2.4.7 & 2.4.11):** `3px` solid high-contrast outline (`#22D3EE` on dark surfaces, `#0E7490` on light surfaces) with `scroll-padding-top: 90px` so sticky headers never obscure focused elements.
3. **Provenance & Boundary Pills (`.lc-pill`):** Distinct semantic styling AND text labels (`Reported 2024`, `Partial · 8 mo`, `Simulated`, `~15.2% WAPE`) — never relying on color alone.
4. **Print / A4 Executive Sheet (`@page { size: A4 portrait; margin: 11mm 12mm; }`):** Automatically strips navigation, sidebars, sticky toolbars, and interactive buttons, rendering a clean bordered executive decision brief on white paper.
