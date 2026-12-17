# Protocol and evidence

## Power and energy

Each module has a 0.4 kW DC nameplate. At local solar hour t, irradiance is peak irradiance times sin(π(t−6)/12). The cell temperature follows the same shape between 25 °C and the configured maximum. The reference multiplies 0.4 kW by irradiance divided by 1000 W/m² and by 1 − 0.004(T−25). No wind, leading-edge cloud enhancement, MPPT dynamics or bypass diode coupling is modeled.

24 modules share the reference. Performance means simulated output divided by reference and is undefined without reference power. Daily energy uses the left endpoint of each five-minute interval from 06:00 to 18:00. Each cumulative value excludes its own interval. Reported loss is the sum of positive reference gaps times 1/12 hour. Reference bias can generate an apparent gap without physical loss. Missing intervals are excluded, never filled with zero. Avoid valuing these cases as recoverable energy.

Cloud attenuation follows a squared sine across the event interval. Shade and soiling use the chosen loss fraction on selected or all modules. String outage removes one group of six. The seven additional effects and exact multipliers are documented in model.mjs and beside the settings. The degradation scenario is a snapshot after a chosen number of years, not a longitudinal simulation. All event windows are start-inclusive and end-exclusive.

## Detection

The synthetic experiment cycles through clear, cloud, shade, dust and outage cases. Each day has its own irradiance, peak temperature, event timing and severity. The generator excludes irradiance below 100 W/m² and adds independent multiplicative noise. The label indicates whether any module is configured to be affected. That label never enters the input vector.

The rule flags fractional gaps at or above 0.1. Logistic regression uses an intercept, ten times the fractional deficit and optionally ten times the preceding deficit. The previous value is reset at day boundaries. Stochastic gradient descent uses a learning rate of 0.015 with bounded updates. A score at least 0.5 indicates a flagged sample. Log-odds contributions add to the logit. Scores are uncalibrated.

The default seeds are 70 and 97. There are 40 training and 20 test days. On 2,646 synthetic test readings the fixed rule detected 10/12 events and logistic regression detected 11/12. Reading-level F1 was 0.856 and 0.933 respectively. Both observed zero false alarms under the default low-noise assumptions. This is a software benchmark only.

Consecutive positive readings with five-minute spacing on a day form one event. Any flagged reading within it counts as detection. Mean delay excludes missed events. Consecutive false positives form a single alarm. MAE and RMSE describe reference power error on normal samples. The optional linear power baseline fits a single scale through the origin by least squares using normal training samples only. Evaluate its errors on the same held-out normal rows as the unscaled reference. Browser timing excludes preprocessing and telemetry. It is not a microcontroller benchmark.

## CSV and field validation

For the explorer use UTF-8 comma separated values with unique headers. Map timestamp, actual kW, independent expected kW and a verified event flag (0 or 1). A one-day HH:MM file can be explored without training. For training, use at least three UTC days, time-zone-qualified ISO timestamps, verified binary labels in both periods, and a positive reference. Use the first two thirds of days for training and the remainder for testing. Adjustments to clock alignment, daylight filtering and reference calibration belong in documented preprocessing. Never infer maintenance labels from the configured simulator.

Source candidates include [Graillet et al.](https://doi.org/10.1016/j.dib.2022.108723), [Réunion](https://zenodo.org/records/7828879), [mismatch experiments](https://data.mendeley.com/datasets/xjs42j8dtf/1) and [SCADA](https://data.mendeley.com/datasets/9fdvyjrf67/2). They have different formats and sampling rates. None is imported as part of this release. Validate each source, consent, license, sampling and event definitions before use. A prospective fault forecast requires additional time-stamped repair histories.

## Economics

Multiply one representative day's deficit by a flat tariff and assumed recurrence days. Monthly values are annual totals divided by 12. Annual net value is estimated annual gap value times recovery fraction minus annual service. Simple payback divides upfront cost by positive annual net value. No discount rate, tax, financing or time-varying tariff is assumed. Planning estimates are independent of the proposed grant budget.
