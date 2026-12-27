# Validation report · 27 December 2026

The [automated run for the application code](https://github.com/Arungharami/solarguard-ai/actions/runs/52161022234) passed on Linux. This report describes software verification. No field installation was connected.

| Check | Result and scope |
| --- | --- |
| Node test suite | 15 tests passed, including the seven original checks. The extended engine reproduces the five baseline scenarios at the original settings. |
| Historical CLI | The replay preserved original confusion counts and the repeated-seed results. With a +5% weather reference offset, 784 of 2,010 healthy readings triggered the logistic classifier. |
| Robustness | With incompatible references the dual rule can defer all readings. The event recall and coverage tests keep this failure visible. |
| Python audit | A 120-row synthetic target fixture verified exact peer alignment, no look-ahead, missing data and chronological splits. The test scored 85 method and disturbance combinations. |
| Physics | A synthetic weather sample produced positive AC output within the inverter limit using pvlib in CI. |
| Embedded | The C++ host replay compiled and exercised persistence, resets, stale readings, decision thresholds and missing input. |
| Browser | Chromium checked each route at 360, 390, 768 and 1440 CSS pixels for page overflow and invalid numerical text. It exercised mobile navigation, theme switch, selection, 2D mode, missing data, the +5% replay, 100 trials, quantized weights, presentation steps, exit with 15-minute sampling and standalone HTML navigation. |
| Accessibility | Labeled controls, keyboard activation for module groups, alternative schematic, reduced motion and focus styles implemented. A screen-reader audit and manual contrast review remain open. |

## Review boundaries

- Real Réunion ingestion has not been run on the full archive. Confirm timestamp format, units, license and label transitions. The fixtures cannot verify the source files.
- The 3D scene uses projected coordinates. Moving clouds and solar angle illustrate the model. Thermal colors represent one shared simulated temperature, without actual thermal images or electrical substring calculations.
- The dashboard decision rule and exploratory detector comparison have different operating points. Field calibration, independent-site replication and measured counterfactual loss remain open.
- No fabricated device metrics, site access, future equipment failures, customer interviews, avoided dispatches or grant approval are represented. The controller is a portable policy example. The PCB is an architecture illustration.
- Use the offline HTML if Vercel requests project access. Keep production unchanged until review.
