# Synergy 2.0 — Motion & 3D Choreography (`MOTION-DESIGN.md`)

## 1. Motion Philosophy

Every animation in **The Living Campus** serves diagnostic comprehension: revealing how electricity flows through a campus building, how floor-level circuits respond to an operational assumption, and how a modeled scenario condenses into a verifiable decision.

- **Zero Scroll-Hijacking:** Native browser scrolling is preserved at 100% fidelity. Users can scroll at any speed, reverse direction smoothly, jump via chapter anchor pills (`01`–`05`), or bypass narrative motion altogether via **Skip story → Lab**.
- **Strict `prefers-reduced-motion` Respect:** CSS transitions collapse to `0.01ms`, GSAP timelines are gated behind `gsap.matchMedia("(prefers-reduced-motion: no-preference)")`, the WebGL render loop halts continuous time ticks when reduced motion is active, and `playReel()` jumps cleanly to the resolved impact state.

## 2. Five-Step Story (`field/site.js` + `field/campus-model.js`)

A rail with five round stops sits under the 3D view and selects the step by click, drag or arrow keys. On desktop the 3D stage is pinned while the five chapter cards scroll beside it: scrolling moves the rail, and the rail scrolls the page. At 900 px and below, the rail swaps the single card shown under the stage. The step never changes the viewing angle.

| Step | Building | Window panes |
| --- | --- | --- |
| **01 · Campus** | Whole | Natural colors |
| **02 · Energy** | Storeys lifted apart | Amber baseline load |
| **03 · Intervene** / **04 · Impact** | Whole | Follow the active scenario: lighting, warmer month or reuse |
| **05 · Workspace** | Whole | Natural colors |

The 0–360° slider, the Rotate button and dragging the model all control the same angle. With reduced motion, changes apply without a transition.

## 4. Custom GLSL Shaders

1. **Energy-Flow Conduit Shader (`ENERGY_FLOW_FRAG`):** Computes world-space travelling wave pulses `fract(coord - uTime * uFlowSpeed)` with additive edge glow, blending smoothly between Electric Cyan (`#22D3EE`), Energy Emerald (`#34D399`), and Thermal Amber (`#F59E0B`) based on `uShift` and `uHeat`.
2. **Analytic SDF Contact Shadow Shader (`CONTACT_SHADOW_FRAG`):** Evaluates a signed-distance rounded box (`sdRoundBox`) beneath each campus footprint, dynamically increasing penumbra blur (`0.48 + uSpread * 1.15`) and attenuating shadow density as floors lift upward.
