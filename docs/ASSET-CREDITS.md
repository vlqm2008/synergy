# Synergy 2.0 — Asset, Dataset & Third-Party Credits (`ASSET-CREDITS.md`)

## 1. Campus Photography (`field/assets/` & `field/credits.html`)

All campus photographs are displayed cleanly without occluding caption overlays, with full attribution and license links surfaced in the Campus Photography cards and [`field/credits.html`](../field/credits.html):

| Campus | Asset Files | Credit & Source | License & Modifications |
| --- | --- | --- | --- |
| **VKU (Da Nang, Vietnam)** | `field/assets/vku-facade.webp`, `vku-facade-mobile.webp` | Entrance photograph supplied by **Team 06** ([`field/credits.html#vku-photo`](../field/credits.html#vku-photo)). | Photographer, capture date, and external reuse license unverified; resized and encoded as WebP. |
| **JNU Ara (Jeju, South Korea)** | `field/assets/jnu-ara-photo.webp`, `jnu-ara-hero-mobile.webp` | `File:Jnuimage.jpg` (`2011-09-24`) by **imagejeju** via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jnuimage.jpg). | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · Resized, converted to WebP, responsive crop. |
| **KMUTNB (Bangkok, Thailand)** | `field/assets/kmutnb-river-photo.webp` | `King Mongkut's University of Technology North Bangkok (view from Chao Phraya River).jpg` (`2019-07-25`) by **Sry85** via [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:King_Mongkut%27s_University_of_Technology_North_Bangkok_%28view_from_Chao_Phraya_River%29.jpg). | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) · Resized, converted to WebP, responsive crop. |

## 2. Procedural 3D Building Models (`field/campus-buildings.js`)

The three scale models are adapted from a 3D diorama file supplied for the project. Geometry is estimated from photographs, is labeled `Approximate model` in the app, and includes elevations for which no photograph was available (for example the VKU rear).

- **VKU Administrative Building:** laid out from a front photograph. The sign logo (`field/assets/vku-sign-logo.webp`) belongs to VKU.
- **JNU main administration building (Bon-gwan)**
- **KMUTNB building, Rayong campus**

### Hero Clips (`field/assets/hero/`)

Short excerpts, without sound, from videos published on YouTube. The videos belong to their owners. **Written permission to reuse them has not been recorded in this repository.**

| Clip | Source | Channel | Excerpt |
|---|---|---|---|
| `vku` | [VKU CAMPUS](https://www.youtube.com/watch?v=Q72BBjVNc-M) | VKU Media | 0:40–0:46 |
| `jnu` | [2024 Jeju National University drone tour](https://www.youtube.com/watch?v=0Gf3-WA9nTM) | 위드드론 | 0:37–0:40, 0:21–0:24 |
| `kmutnb` | [KMUTNB Rayong Campus introduction](https://www.youtube.com/watch?v=fjZOyrcaijk) | KMUTNB Rayong Campus | 0:37–0:42, cropped |

### Organization Logos (`assets/logos/`)

The logos belong to their organizations and only identify the team members' universities and the participating organizations. **Written permission to use them has not been recorded in this repository.**

| File | Source |
|---|---|
| `vku.svg` | [vku.udn.vn](https://vku.udn.vn/) |
| `jnu.svg` | [jejunu.ac.kr](https://www.jejunu.ac.kr/) |
| `kmutnb-seal.png` | [KMUTNB symbols page](https://www.kmutnb.ac.th/about/symbols.aspx) |
| `devplus.png` | [devplus.edu.vn](https://devplus.edu.vn/) |
| `jeju-glocal.png`, `ai-convergence.png`, `sw-korea.png` | Cut from the hackathon standee supplied by **Team 06**, background removed |

## 3. Energy, Climate & Geospatial Datasets

- **VKU Electricity (2024):** Reported monthly institutional totals ([University of Danang Decision 5495](https://www.udn.vn/english/Sustainable-Development-Goals/the-university-of-danang-issues-a-commitment-to-carbon-neutrality-by-2030-and-orientation-to-2045)) + Da Nang ERA5 monthly mean temperature + Vietnam Grid EF (`0.6592 kg CO₂/kWh`, DCC/Quacert 2023; `0.6187 kg CO₂/kWh`, MAE 2026).
- **JNU Ara Electricity (Jan–Aug 2026):** Reported Ara Lot 1 monthly totals (8 months; Sep–Dec unrecorded) + KMA Jeju temperature + Korea National Grid GHG Factor (`0.4173 kg CO₂e/kWh`, MCEE 2023).
- **KMUTNB Synthetic Scenario (2024):** Team 06 synthetic 3-building load (`B001–B003`, 27,000 m²) + Thailand TGO illustrative grid factor (`0.5562 kg CO₂/kWh`).
- **114 Reference Roof Outlines (`data/buildings.geojson`, `data/VKU-north-wing.geojson`):** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The app shows the 107 named buildings.
- **Solar Irradiance:** [NASA POWER SYN1deg](https://power.larc.nasa.gov/) (2001–2025 climatology).

## 4. Bundled Open-Source Fonts & Libraries

- **Typography:** `Manrope` (`field/assets/manrope-license.txt`, SIL OFL 1.1) and `Inter` (`Inter-license.txt`, SIL OFL 1.1).
- **Icons:** `Lucide` (`Lucide-license.txt`, ISC).
- **3D & Motion:** `Three.js` (`field/assets/three-license.txt` / `vendor/three-license.txt`, MIT) and `GSAP + ScrollTrigger` (Standard "No Charge" GreenSock license).
- **Geospatial, CV & Local OCR:** `Leaflet` (`vendor/leaflet-license.txt`, BSD-2-Clause), `ONNX Runtime Web` (`vendor/ort-license.txt`, MIT), `PDF.js` (`vendor/pdfjs-dist-license.txt`, Apache-2.0), `Tesseract.js` (`vendor/tesseract.js-license.txt`, Apache-2.0).
- **Navigation Inspiration:** Tool library discovery informed by [SpringWave](https://www.springwave.io.vn/explore.html).
