# Synergy 2.0 — WebGL, Asset & Runtime Performance (`PERFORMANCE.md`)

## 1. Zero-Build Static Efficiency

Synergy runs directly on GitHub Pages (`/synergy/`) as lean ES modules and vanilla scripts with **zero framework runtime overhead**, **zero external font CDNs** (local `manrope.woff2` 24.8 KB + `inter.woff2` 48.3 KB preloaded with `font-display: swap`), and **100% WebP imagery** (`mobile` + `desktop` responsive `<picture>` sources).

## 2. Three.js & GLSL GPU Optimization (`field/campus-model.js`)

| Technique | Implementation | Impact |
| --- | --- | --- |
| **Instanced Campus Context** | Surrounding campus massing blocks, tree trunks, tree canopies, and promenade light bollards use `THREE.InstancedMesh` (`4` instanced draw calls instead of `50+` individual meshes). | Cuts scene draw-call overhead by >65% while adding rich architectural context. |
| **Shared Geometry & Material Pooling** | Unit `BoxGeometry`, `CylinderGeometry`, `IcosahedronGeometry`, and shared `ShaderMaterial` instances are reused across wings and floors. | Minimizes VRAM footprint across VKU, JNU Ara, and KMUTNB switches. |
| **Adaptive Device Pixel Ratio (DPR)** | Caps initial DPR at `Math.min(devicePixelRatio, 1.75)` and automatically steps down to `1.0` if sustained frame deltas exceed `26 ms`. | Maintains smooth scroll/reel FPS on integrated laptop and mobile GPUs. |
| **On-Demand & Offscreen Sleep Loop** | Uses `IntersectionObserver` + `document.visibilitychange` to halt `requestAnimationFrame` shader ticks whenever the 3D stage scrolls out of view, the tab backgrounds, or `prefers-reduced-motion: reduce` is set. | Drops idle GPU/CPU usage to **0%** while reading below-the-fold sections. |
| **Explicit VRAM `dispose()`** | Tracks every allocated `BufferGeometry`, `MeshStandardMaterial`, `LineBasicMaterial`, and `ShaderMaterial` in `Set` registries and disposes all GPU resources + renderer on `pagehide` / teardown. | Eliminates WebGL memory leaks across navigation cycles. |
| **Graceful WebGL Fallback** | Pre-renders campus-specific `.model-poster` WebP (`model-vku.webp`, `model-jnu.webp`, `model-kmutnb.webp`) and handles `webglcontextlost` / `webglcontextrestored` cleanly. | Guarantees visual continuity even when hardware acceleration is disabled. |

## 3. Lazy Heavy-Vendor Loading (`workspace.html`)

Heavy specialized libraries (`vendor/leaflet.js`, `vendor/three.min.js`, `vendor/ort.wasm.min.js`, `vendor/pdf.min.mjs`, `vendor/tesseract.min.js`) are loaded **exclusively on demand** when entering `#solar` or uploading a PDF/image utility bill, keeping initial `#home`, `#audit`, `#plan`, and `#report` loads instantaneous.
