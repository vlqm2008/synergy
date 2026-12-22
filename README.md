# Synergy 2.0 • Team 06

[Open the campus planner](https://vlqm2008.github.io/synergy/). A client-side prototype for Global Co-Lab Net-Zero Hackathon 2026. The original forecast, alert review and meter import tools remain in Reference lab and Data.

## Three-minute walkthrough

1. Review the VKU monthly series. In Energy audit compare the temperature fit against a daily mean using held-out months. Add bills accepts CSV (download the template), PDF or image. Verify periods, units and separators before confirmation. Browser OCR is English and scans page one when a PDF lacks readable kWh text.
2. In Solar map zoom to the target roof and click its corners in order. Apply the outline and rotate the illustrative 3D building. Check module count and monthly solar output. Set extra shading loss if appropriate.
3. Set the target, tariff, grid factor, quotes and budget in Scenario planner. Compare the whole roof to the alternative using the fewest whole modules for each of two efficiency choices. Choose the least expensive qualifying option or the greatest achievable reduction within budget.
4. Review the report and use Print / PDF. Switch to JNU and KMUTNB to see how scope and evidence differ.

## Evidence boundary

VKU 2024 institution totals, JNU Ara Lot 1 January–August 2026 (verify the address changes) and a synthetic KMUTNB team scenario of three buildings in 2024. Monthly temperature series accompany the originals. Only aggregates are included. The Bangkok CU-BEMS and SeoulTech series are separate reference datasets. The sources view includes references and assumptions. Regional solar inputs use NASA POWER SYN1deg climatology for 2001–2025. A horizontal irradiation estimate cannot resolve roof obstructions, safety constraints, or actual coincident generation and consumption. Compare identical solar assumptions across campuses on Solar map. Avoid ranking different load periods.

Planning estimates only. No authenticated shared workspace or building controls. Documents and imported readings are processed in memory. Scenario settings and outlines persist in localStorage, as do reference action notes. Reset assumptions per campus and refresh to discard session readings. Do not enter confidential data on shared devices. Satellite tiles load from Esri on demand. The report assistant answers a fixed set of intents locally.

## Run

Serve this directory over HTTP (for example python -m http.server 8080) or publish from the main branch root on Pages. The core planner runs without a build or server. Gemini API mode requires a personal key. Use HTTPS or localhost for PDF workers. Leaflet, Three.js, PDF.js, Tesseract.js and Tesseract.js-core are distributed with licenses in vendor. English OCR data comes from @tesseract.js-data/eng (MIT), based on the Tesseract project. Inter and Lucide notices are in the root.

The workflow takes inspiration from [Architec](https://devpost.com/software/audit-kc5eiw) and [Watt’s Up](https://devpost.com/software/watt-s-up). Campus calculations, interaction design and the budget solver were implemented for Synergy.

## Roof detection and Gemini

Center a whole roof inside the square on Solar map, then use Detect roofs. Satellite tiles are processed in the browser. The first scan loads ONNX Runtime Web 1.22 (MIT, vendor) and fetches a pinned [Geobase model](https://huggingface.co/geobase/building-footprint-segmentation) from Hugging Face. Color-based region segmentation runs even when model loading fails. The model is not redistributed here. Review imagery and model terms before wider use.

Compare alternative outlines, adjust the corners and check a known plan area before applying. WGS84 local east/north distances give projected horizontal area. Set excluded area and access reserve independently. The perimeter-based one-metre sensitivity is illustrative, not a confidence bound. Shadows, tree cover, courtyards, image age and perspective can all distort results. Targets illustrate the workflow, with no verified ownership or relationship to meters.

Gemini agent starts in local calculator mode. Chrome Gemini Nano depends on device and browser support. Optional cloud mode sends a question to Google, selects a constrained calculation and sends its aggregate results for interpretation. The personal API key remains in the page input until cleared or navigation. Avoid entering confidential information. Use a dedicated restricted key and check quotas. Never ship a shared key to Pages. Use an authenticated server for any centrally funded deployment. AI responses are advisory only.
