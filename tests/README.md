# Tests

Most open the site in a real headless browser and check what a visitor sees. `energy.test.mjs` checks the calculations without a browser. Nothing to install: only Node.js 22 or newer and Chrome or Chromium.

```bash
node --test "tests/*.test.mjs"
```

| File | Checks |
|---|---|
| `landing.test.mjs` | Header alignment, screen sizes in both languages, hero videos and campus cards, mouse wheel, dragging and starting angle of the 3D buildings, logos |
| `workspace.test.mjs` | Sidebar buttons, top bar alignment, every page, the home page button, the overview, cards and their details, the printed and compiled A4 reports |
| `scenario.test.mjs` | The same scenario on every page, edits that reach the other pages, data saved by earlier versions |
| `energy.test.mjs` | Savings, emissions, solar, budget solver, forecast, published campus totals |
| `files.test.mjs` | Links to missing files, texts missing in one language |

- Set `CHROME_PATH` if Chrome is not found.
- Requests to other sites are blocked, so web fonts and map tiles are not covered.
- Safari and real phones are not covered.
