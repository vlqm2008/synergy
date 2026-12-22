# Synergy • Campus Energy Copilot

A static English-language prototype by Team 06 for the Global Co-Lab Net-Zero Hackathon 2026. Open index.html directly in Chrome or Edge. Keep the files together. No API, external script, installation or build is required.

## GitHub Pages

1. Confirm the team has permission to redistribute the included derived data and meter sample. Retain attribution and font and icon licenses.
2. Put the contents of this folder at the root of a GitHub repository on main. Check that index.html sits directly at the root.
3. Under Settings → Pages choose Deploy from a branch, main and / (root). Save and wait for the Pages deployment to finish.
4. Open the URL shown by GitHub. Hard refresh after updates. All assets use relative paths. The hash routes support project subdirectories.

## Three-minute walkthrough

- Select VKU in Overview. May 2024 peaked at 140,420 kWh. Monthly bills cannot identify an empty classroom.
- Return to Chulalongkorn University, December 9, Zone 1. Review the 20:00 reading, enter a follow-up and save. In Action center, filter Reviewed and export the log. A flagged hour is a question for staff.
- Open Forecasts and compare SeoulTech with Bangkok. The day-ahead evaluation is separate from the one-hour spotlight.
- In Simulator switch B11 from 30 to 60 minutes, keeping 10% and 10 days. The estimates change from 80.68 to 161.35 kWh. Use a verified location-specific grid factor for carbon estimates.
- For an optional test, choose Import data and load sample.csv. This local model needs UTC+7 timestamps. The final week has high error and triggers a warning.

## Implementation and data

The Data sources view contains attribution and limitations. data.js packages selected team CSV results from Synergy_Technical. No private chats or reports are included. meter.js is reused from 03_Vietnam/Integration. Its regression and baseline selection run in the browser. The other forecast comparisons use precomputed results. Only complete days are offered for the hourly charts. Missing zone-days can still have valid review events.

Review notes use localStorage, scoped to the browser origin. File URLs and the deployed site have separate storage. Avoid personal information and export the log before moving devices. No shared accounts or live meters are connected.

Inter and Lucide are bundled with their license files. campus.js generates a conceptual illustration unrelated to actual floor plans.
