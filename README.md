# SolarGuard AI 2.0

Explore a simulated 9.6 kWp installation, compare clouds with localized losses, and test fault detection methods. All default readings are synthetic. The name Boca Raton identifies a preset. It does not represent weather records, FAU equipment, a funded project or a live monitoring service.

## Run locally

Use Node.js 22 or 24 and Python 3. From the repository root run

```sh
npm install --legacy-peer-deps
npm test
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local site](http://localhost:8000/). The build copies Three.js, its orbit controls and Geist into the static output. There are no application API keys. The Vercel project uses the settings in vercel.json.

For a standalone HTML demo without a package install, run `node scripts/offline.mjs` and open SolarGuard-AI.html locally. It uses SVG, system fonts and synchronous training. External files such as the PCB, proposal and source links are available separately.

## Walkthrough

1. **Explore** opens the 3D overview. Choose **Guided demo** to replay 10:00–16:00 in one minute. Move the split control to compare cloud attenuation with partial shading. This comparison uses independent default parameters and returns to your previous time.
2. **Monitor** shows the array and chart together. Select PV-09, scrub across 11:30, then select a neighboring module. Orbit with primary drag, pan with secondary drag and zoom with the wheel. The camera and sun angle are visual aids. Use **2D** or the inspector dropdown for keyboard operation. The performance layer indicates relative output and is not a thermal image.
3. **Experiment** exposes twelve scenarios and their assumptions. Save one scenario in local browser storage or export a JSON configuration. CSV contains all five-minute readings in kW plus accumulated kWh and estimated dollar gaps. Use the print action to save a report.
4. **Model lab** compares logistic regression against a fixed rule. Switch off the previous reading to test the importance of history. Export confusion counts and metrics with the settings.
5. **Dataset explorer** previews local CSV files. Column mappings stay in memory. No file contents are uploaded. Set the four mappings before training. See [the protocol](METHODS.md).
6. **Engineering & research** contains a layer viewer, a [KiCad adapter](hardware/SG-Bridge.kicad_pcb), validation plan, editable allocation model and [proposal draft](Janke-SolarGuard-2027.pdf). Roles, funding, budget and institutional approvals remain provisional. The PDF represents the initial budget. Export budget edits separately.

## Reproduction and QA

- `node --test` runs the simulation, data, financial and benchmark checks without a browser.
- `TEST_BROWSER=1 npm run build` additionally uses the bundled Linux headless Chromium package with Playwright. It serves the build on loopback, captures desktop and mobile JPEGs and records results under dist/qa. Preview builds use the same process. Check qa/result.json for exceptions, overflow, browser console errors and optional Lighthouse results. Production builds omit the QA directory on a fresh build.
- Run `python3 scripts/carrier.py` to regenerate the original layout and footprint. Check with `kicad-cli pcb drc --exit-code-violations -o hardware/drc.txt hardware/SG-Bridge.kicad_pcb`. Open the board with the sibling fp-lib-table and SG.pretty directory present. DRC tests geometry and connectivity. It cannot validate electrical behavior or fabrication.
- The educational board is a passive, non-isolated 3.3 V bench adapter for an external sensor and controller. It does not implement a photovoltaic power interface or include the proposed controller. Never connect the board to solar strings, an inverter or mains.

## Code map

The simulation is in model.mjs, with SVG and WebGL in views.mjs and scene.mjs. app.mjs coordinates navigation and the simulation clock. The lab uses analysis.mjs, experiment.mjs, worker.mjs and lab.mjs. engineering.mjs provides the research, hardware and budget views. Keep the offline module order in scripts/offline.mjs in sync when adding modules.
