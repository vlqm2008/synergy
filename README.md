# Synergy 2.0 • Team 06

[Open the campus planner](https://vlqm2008.github.io/synergy/). A client-side prototype for Global Co-Lab Net-Zero Hackathon 2026. The original forecast, alert review and meter import tools remain in Reference lab and Data.

## Three-minute walkthrough

1. Review the VKU monthly series. In Energy audit compare the temperature fit against a daily mean using held-out months. Add bills accepts CSV (download the template), PDF or image. Verify periods, units and separators before confirmation. Browser OCR is English and scans page one when a PDF lacks readable kWh text.
2. In Solar map zoom to the target roof and click its corners in order. Apply the outline and rotate the illustrative 3D building. Check module count and monthly solar output. Set extra shading loss if appropriate.
3. Set the target, tariff, grid factor, quotes and budget in Scenario planner. Compare the whole roof to the alternative using the fewest whole modules for each of two efficiency choices. Choose the least expensive qualifying option or the greatest achievable reduction within budget.
4. Review the report and use Print / PDF. Switch to JNU and KMUTNB to see how scope and evidence differ.

## Evidence boundary

VKU 2024 institution totals, JNU Ara Lot 1 January–August 2026 (verify the address changes) and a synthetic KMUTNB team scenario of three buildings in 2024. Monthly temperature series accompany the originals. Only aggregates are included. The Bangkok CU-BEMS and SeoulTech series are separate reference datasets. The sources view includes references and assumptions. Regional solar inputs use NASA POWER SYN1deg climatology for 2001–2025. A horizontal irradiation estimate cannot resolve roof obstructions, safety constraints, or actual coincident generation and consumption. Compare identical solar assumptions across campuses on Solar map. Avoid ranking different load periods.

Local estimates only. No authenticated shared workspace or building controls. Documents and imported readings are processed in memory. Scenario settings and outlines persist in localStorage, as do reference action notes. Reset assumptions per campus and refresh to discard session readings. Do not enter confidential data on shared devices. Satellite tiles load from Esri on demand. The report assistant answers a fixed set of intents locally.

## Run

Serve this directory over HTTP (for example python -m http.server 8080) or publish from the main branch root on Pages. No build, API keys or server-side processing required. Use HTTPS or localhost for PDF workers. Leaflet, Three.js, PDF.js, Tesseract.js and Tesseract.js-core are distributed with licenses in vendor. English OCR data comes from @tesseract.js-data/eng (MIT), based on the Tesseract project. Inter and Lucide notices are in the root.

The workflow takes inspiration from [Architec](https://devpost.com/software/audit-kc5eiw) and [Watt’s Up](https://devpost.com/software/watt-s-up). Campus calculations, interaction design and the budget solver were implemented for Synergy.
