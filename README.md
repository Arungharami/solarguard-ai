# SolarGuard AI

Interactive research prototype for photovoltaic performance and loss detection. Explore a simulated 9.6 kWp array of 24 modules and compare a rule-based detector with logistic regression. All readings are synthetic. There is no live connection to a Florida installation.

## Quick start

Run the following from the project directory with Python 3, then open [the dashboard](http://localhost:8000/).

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Alternatively, use Node.js 20 or later to create a single local file and open **SolarGuard-AI.html** in a browser. No packages or API keys are required.

```sh
node scripts/offline.mjs
```

Use a static host with the project root as the public directory. There is no build step. Do not place private telemetry in the public directory.

## Three-minute walkthrough

1. In **Overview**, use the time slider to cross 11:30. Under partial shading, four modules lose 65% of their output. Inspect the difference between the reference and output traces.
2. Select an orange module to open **Digital twin**. Compare PV-09 with an unaffected neighbor. The view is an interactive isometric schematic.
3. Choose **Passing clouds**. Sunlight falls for both the array and the reference sensor, so output falls without an unexplained deficit.
4. In **Fault simulator**, adjust the weather, event window and energy price. Export CSV for the full day, including per-module kW.
5. Open **Research lab** and run the reproducible synthetic benchmark. The experiment has its own fixed inputs, independent of the dashboard.

## Method and limitations

Each module uses a 400 W rating scaled by irradiance and an assumed −0.4%/°C temperature coefficient relative to 25°C. A sinusoid represents daylight from 06:00 to 18:00 in solar time. Power is sampled every five minutes. Each interval uses the reading at its start. The last row reports daily totals. The energy loss is the integral of the positive reference minus output gap. Performance is output divided by reference power, undefined when the reference is zero. The model ignores inverter limits, electrical coupling and bypass diode behavior.

The dashboard highlights the configured event by design. The separate lab trains a logistic classifier on the current and previous normalized power deficits. It compares against a 10% deficit rule on independent synthetic days. Both splits use the same generator, so these scores cannot demonstrate field performance. Neither detector predicts future failures.

## Validation roadmap

- Check timestamps, sensor alignment and shading labels in the [Réunion rooftop data](https://zenodo.org/records/7828879). Hold out entire later days before fitting.
- Report event recall, false alarms per day and detection delay by irradiance range. Compare with the fixed rule.
- Benchmark memory, latency and energy consumption on a microcontroller.
- Only investigate 24-hour failure prediction after obtaining dated maintenance logs and verified fault onsets.

## Checks

Run `node --test` to verify power and energy calculations, cloud behavior, scenario boundaries, CSV structure, SVG generation and experiment repeatability. The model, chart and classifier are separate ES modules so they can be tested without a browser.
