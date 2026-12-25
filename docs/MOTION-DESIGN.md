# Synergy 2.0 — Motion & 3D Choreography (`MOTION-DESIGN.md`)

## 1. Motion Philosophy

Every animation in **The Living Campus** serves diagnostic comprehension: revealing how electricity flows through a campus building, how floor-level circuits respond to an operational assumption, and how a modeled scenario condenses into a verifiable decision.

- **Zero Scroll-Hijacking:** Native browser scrolling is preserved at 100% fidelity. Users can scroll at any speed, reverse direction smoothly, jump via chapter anchor pills (`01`–`05`), or bypass narrative motion altogether via **Skip story → Lab**.
- **Strict `prefers-reduced-motion` Respect:** CSS transitions collapse to `0.01ms`, GSAP timelines are gated behind `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`, the WebGL render loop halts continuous time ticks when reduced motion is active, and `playReel()` jumps cleanly to the resolved impact state.

## 2. Five-Chapter Scroll Choreography (`field/site.js` + `field/campus-model.js`)

`ScrollTrigger` binds `.story-chapters` (`scrub: 0.45`) to `model.setStoryProgress(progress)` across five reversible beats:

| Chapter | Progress Range | Camera (`angle`, `elev`, `zoom`) | Floor Separation (`spread`) | GLSL Shader & Wireframe | Narrative Purpose |
| --- | --- | --- | --- | --- | --- |
| **01 · Architecture** | `0.00 → 0.25` | `0.62→0.84 rad`, `elev 6.4→7.5`, `1.00→1.04×` | `0.00` (Unified volume) | `wire: 0.14`, `flow: 0.25` | Grounds VKU, JNU Ara (101), or KMUTNB (Bldg 22) in its campus plinth & meter boundary. |
| **02 · Reveal Energy** | `0.25 → 0.50` | `0.84→1.26 rad`, `elev 7.5→9.5`, `1.04→1.10×` | `0.00 → 0.42` (Exploded) | `wire: 0.84`, `flow: 0.95` | Separates floor slabs vertically, exposing structural plates and pulsing GLSL vertical risers. |
| **03 · Change One Thing** | `0.50 → 0.75` | `1.26→1.62 rad`, `elev 9.5→8.7`, `1.10→1.15×` | `0.42 → 0.30` | Live `uShift` / `uHeat` | Responds live to Lighting (`40W→24W`), Hotter Month (`+2 °C`), or Circular Reuse (`60/20/20`). |
| **04 · See Difference** | `0.75 → 0.90` | `1.62→1.88 rad`, `elev 8.7→7.5`, `1.15→1.06×` | `0.30 → 0.06` | `uColorBase → uColorSaved` | Re-assembles floors while emissive window zones lock into emerald low-wattage efficiency. |
| **05 · Workspace Handoff** | `0.90 → 1.00` | `1.88→1.96 rad`, `elev 7.5→7.1`, `1.06→1.04×` | `0.00` (Complete) | Calm laminar flow (`0.60`) | Presents final kWh/CO₂ readout and deep-links active assumptions into `workspace.html#plan`. |

## 3. Phase 3 WOW Pass — 10-Second Reel (`playReel`)

For live 2-minute hackathon judging, the **▶ 10s Reel** control in the 3D HUD executes a deterministic 10.0-second GSAP timeline (`ARCHITECTURE → ENERGY → INTERVENTION → IMPACT`), synchronized simultaneously with:
1. Chapter highlight states (`01` → `04`) and HUD beat pills.
2. Floor separation (`spread: 0 → 0.44 → 0`) and CAD wireframe illumination.
3. Custom GLSL energy-flow shader wave transition (`uShift: 0.08 → 1.00`) and Before/After slider scrub (`18% → 100%`).

## 4. Custom GLSL Shaders

1. **Energy-Flow Conduit Shader (`ENERGY_FLOW_FRAG`):** Computes world-space travelling wave pulses `fract(coord - uTime * uFlowSpeed)` with additive edge glow, blending smoothly between Electric Cyan (`#22D3EE`), Energy Emerald (`#34D399`), and Thermal Amber (`#F59E0B`) based on `uShift` and `uHeat`.
2. **Analytic SDF Contact Shadow Shader (`CONTACT_SHADOW_FRAG`):** Evaluates a signed-distance rounded box (`sdRoundBox`) beneath each campus footprint, dynamically increasing penumbra blur (`0.48 + uSpread * 1.15`) and attenuating shadow density as floors lift upward.
