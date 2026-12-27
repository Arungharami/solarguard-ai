# SolarGuard AI 2.0

**Can a solar monitor tell when its own references are unreliable?** This research studio compares target power with weather-based and neighboring-array estimates. It lets a reviewer reproduce a misleading sensor alarm, inspect the evidence and test when a small monitor should defer an inspection.

Research and development by [Arun Kumar Gharami](https://www.arungharami.info/), Ph.D. student in Computer Engineering at Florida Atlantic University. Independent prototype. The browser uses synthetic data. The funding proposal, manuscripts and board design are works in progress.

## Run the studio

Use Node.js 22. The static build has no runtime packages or network dependencies. From this directory run the following commands.

```sh
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the dashboard](http://127.0.0.1:8000) or open `dist/SolarGuard-AI.html` directly. The standalone HTML contains the full simulation, benchmarks and presentation. `npm run offline` also writes a standalone file at the project root. External references require a connection.

## Present in three minutes

Choose **Launch Research Demo**. Each scene lasts 30 seconds. Pause, advance, restart or use full screen from the presentation controls. Escape exits the presentation. On mobile the play triangle starts the tour.

1. Start with a matched target, reference and peer. Explain the three curves.
2. A cloud reduces production and sunlight together. Lower output alone does not establish a loss.
3. Shade four modules. Orange marks the configured simulation. The monitor sees aggregate data only.
4. Increase the weather reference by 5%. Inspect the false positives and compare the six detectors.
5. Compare the healthy target with the matching peer. The monitor suggests checking the references.
6. Inspect the impact assumptions. The calculator subtracts monitor demand and reports possible negative returns.

## Run a study

| Workspace | What to try |
| --- | --- |
| Overview, digital twin, simulator | Pick a disturbance, alter its duration and panel mask, scrub the power chart or select a module. The projected 3D model has rotation, elevation, zoom and a schematic alternative. |
| Sensor reliability and AI lab | Sweep both references, change the metric and inspect the confusion matrix. Run the 100 additional test seeds and export the benchmark. |
| Maintenance | Review changes in the suggested action and export a template for future service records. |
| Energy and sustainability | Set a tariff, annual recurrence, recovery fraction, service cost and monitor demand. |
| Embedded systems | Compare floating and quantized classifier weights, then enter actual device measurements separately. |
| Datasets and runs | Export or restore a scenario JSON, inspect a local audit summary and access the source datasets. |
| Research | Open the study overview, methodology, publication roadmap or printable proposal. |

## Reproduce the historical experiment

```sh
node SolarGuard-Stress-Test.mjs --repeat > results.csv
```

Seed 97, with models trained and calibrated separately, gives the following synthetic results. The last column replays exactly the same readings with a 5% increase in expected power.

| Method | Recall | F1 | Events hit | Healthy readings flagged at +5% |
| --- | ---: | ---: | ---: | ---: |
| Fixed 10% | 74.8% | 0.856 | 10 / 12 | 0 / 2,010 |
| Logistic regression | 87.4% | 0.933 | 11 / 12 | 784 / 2,010 |
| Calibrated threshold | 91.4% | 0.955 | 12 / 12 | 1,201 / 2,010 |

The CLI preserves the original event convention. The interactive study separately matches alarm starts. See the [methods, evidence and limitations](research/METHODS.md), [data workflow](research/README.md) and [edge test protocol](hardware/README.md).

## Testing and delivery

- `npm test` verifies the original model, calibration, event logic, sensor failures, energy conservation, camera geometry and exports.
- For browser checks use `npm install --ignore-scripts --no-audit --no-fund` and `TEST_BROWSER=1 npm run build` on a compatible Linux system. The development dependencies provide Playwright and Chromium. The test server listens only on loopback.
- GitHub Actions runs browser, JS, Python and C++ checks. See the [validation report](VALIDATION.md).
- Vercel uses the existing static project configuration and serves only the build allowlist in `dist/`. Preview builds produce synthetic diagnostic screenshots and a QA result under `/qa/`. Check the result and CI before promoting. Production builds omit those diagnostics.
- Keep raw telemetry, personal records and secrets out of the repository. Use `data/private/` locally. No upload API or tracking is required. Never serve the project root with private files present.

## Research status

The draft 2027 Janke proposal requests $50,000 in direct costs and outlines a 12-month validation plan. Research access, sponsorship, call requirements and financing require confirmation. No installed equipment, verified savings, failure forecasts, funding award, official FAU endorsement or published SolarGuard study is claimed.
