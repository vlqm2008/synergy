# UI tests

They open the site in a real headless browser and check what a visitor sees. Nothing to install: only Node.js 22 or newer and Chrome or Chromium.

```bash
node --test "tests/*.test.mjs"
```

| File | Checks |
|---|---|
| `landing.test.mjs` | Header alignment, screen sizes in both languages, hero videos and campus cards, mouse wheel on the 3D building, logos |
| `workspace.test.mjs` | Sidebar buttons, top bar alignment, every page, the home page button, the compiled A4 report |
| `files.test.mjs` | Links to missing files, texts missing in one language |

- Set `CHROME_PATH` if Chrome is not found.
- Requests to other sites are blocked, so web fonts and map tiles are not covered.
- Safari and real phones are not covered.
