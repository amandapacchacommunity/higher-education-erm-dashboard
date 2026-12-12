# Higher Education Risk & Control Dashboard (RCSA · COSO · ISO 31000)

<a href="https://amandapacchacommunity.github.io/resume2026/portfolio.html"><img src="assets/amanda-paccha-mark.svg" alt="Amanda Paccha logo" width="24" height="24" align="absmiddle"></a> by [Amanda Paccha](https://amandapacchacommunity.github.io/resume2026/portfolio.html). See more of my work in the [portfolio](https://amandapacchacommunity.github.io/resume2026/portfolio.html).

A synthetic, portfolio-safe demonstration of a Risk & Control Self-Assessment (RCSA) program for a decentralized higher education institution, aligned to the COSO Internal Control framework and informed by ISO 31000.

**Live site:** https://amandapacchacommunity.github.io/higher-education-erm-dashboard/

## Pages

| Page | What it shows |
|---|---|
| `index.html` — Executive summary | Generated takeaway, KPIs, inherent heat map with residual bands, inherent vs residual mix, COSO coverage, top residual risks, department averages |
| `register.html` — RCSA register | Filterable, searchable, sortable register of all risk-control pairs (stacks into cards on mobile) |
| `framework.html` — Framework mapping | How RCSA, COSO, and ISO 31000 fit together; COSO coverage split by residual band; ISO lifecycle coverage in process order |
| `forecast.html` — Scenario forecasting | Sliders and presets that re-score every risk in the register under budget, incident, control, and compliance shifts |

## Scoring method

- **Inherent risk** = impact × likelihood (1–25)
- **Residual risk** = inherent × (1 − control rating ÷ 5), minimum 1
- **Bands:** High ≥ 10 · Moderate 5–9 · Low ≤ 4
- **Scenario model:** percent shifts scale each risk's 1–5 ratings (capped at 1 and 5). Compliance complexity applies fully to Compliance and Claims risks and at half weight to others. Illustrative only, not predictive.

## Files

- `data.json` — synthetic RCSA register (16 records): the single source of truth for every page
- `script.js` — all scoring, charts (plain HTML/SVG, no chart library), filters, and scenario logic
- `style.css` — palette and layout; light and dark mode

## Run locally

Pages load `data.json` with `fetch`, so serve the folder rather than opening files directly:

```bash
python3 -m http.server
# then open http://localhost:8000
```

## Data note

All data is synthetic. No real institution, people, vendors, unions, contracts, or incidents are represented.

## Author

Amanda Paccha — Institutional Strategy, Governance & Decision Support
