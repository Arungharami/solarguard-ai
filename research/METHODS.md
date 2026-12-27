# Research protocol and interpretation

**Question.** Can a small monitor distinguish local losses from environmental change while one reference is unreliable? The proposed contribution is evaluation under unreliable references. This is a hypothesis, with no claim of priority.

## Related work

- [Leloux et al., Solar Energy (2020)](https://doi.org/10.1016/j.solener.2020.03.015) motivates a peer-only comparator.
- [Hu, Meng and Yuan (2026), unreviewed preprint](https://www.preprints.org/manuscript/202609.1986) uses another array plus weather on the Réunion site. A direct replication of that model is pending.
- [Pyranometer soiling study (2025)](https://www.sciencedirect.com/science/article/pii/S0038092X25003974) motivates signed errors. A dirty sensor can conceal genuine losses. Overestimation can create spurious alarms.

## Three distinct comparisons

1. **Historical replay.** The unchanged `model.mjs` and `experiment.mjs` generate five-minute DC observations for a 24 × 400 W installation. Daylight is a sinusoid across 06:00–18:00 solar time. Expected module power is 400 × G/1000 × [1 − 0.004(T − 25)] W. Five scenarios cycle in fixed order. The same uniform ±4% output perturbation applies to the entire array. Exclude irradiance below 100 W/m². Train logistic regression on 40 days with seed 70. The inputs are the current and previous normalized power deficits, scaled by ten. The previous input resets at each new day. Fit a separate threshold just above the maximum healthy deficit on 40 days with seed 2718. Freeze both before 20 days with seed 97. Each synthetic day has at most one contiguous loss window. The CLI counts any flagged reading inside it. Labels are never classifier inputs.
2. **Exploratory comparison.** Keep eligible rows fixed. Replace each ratio r with r/(1+b) for signed fractional weather bias b. A matched peer has independent ±4% noise around nominal power and a separate optional scale error. A peer-only rule flags a relative gap ≥10%. A physics residual rule flags expected minus measured power ≥0.5 kW. A dual rule requires both gaps ≥5% and defers above 8% divergence. The peer shares the simulated weather and has no independent field dynamics. The dual rule can reduce apparent false positives by refusing hard cases. Inspect coverage and missed events together.
3. **Operator demonstration.** The dashboard independently uses a 4% reference-disagreement test and two consecutive gaps exceeding 6%. Missing or stale measurements and either estimate below 0.9 kW lead to deferral. The thresholds are illustrative. The 24 modules are projected from 3D coordinates. Panel colors show configured truth. The voltage/current split is an illustrative 40 V approximation. The monitor sees no identities or panel-level diagnostic features.

## Scoring

Reading metrics use decided observations. Precision is TP/(TP+FP), recall is TP/(TP+FN), and false positive rate is FP/(FP+TN). Undefined ratios display a dash. Decision coverage is decided observations divided by all eligible observations. The UI counts new alarm starts within an event, matches each event once and keeps deferred events in the denominator. False starts on healthy readings are divided by observed test days. Compute delay only among detected events. Report the missed fraction alongside it. Uncertainty resamples 20 whole days with replacement 1,000 times using seed 720. Intervals describe this generator. The separate repeat study changes only the test seed across 1001–1100.

Healthy-reference MAE and RMSE use healthy power residuals in kW. The signed change in the integrated positive gap compares the biased estimator with its unbiased counterpart, both using noisy output. This is sensitivity to the reference. No measured counterfactual energy is available.

## Field study and criteria

Before unblinding, calibrate all methods against the same operator-agreed alarm budget. Start discussions at ≤1 false episode per seven observed days with ≥95% coverage. Freeze eligibility, exposure accounting, thresholds, grouping and event windows. On held-out dates compare event recall, delay, false episodes and coverage. Retain days with difficult weather. Report paired day-level intervals and sensor-error strata. Stress the target and peer independently and jointly. Verify alignment at the native cadence, then compare 30-second, 1-minute and 5-minute aggregation. Report the fraction of labeled events lost to aggregation. Compare adaptive and continuous sampling on identical traces.

Simultaneous soiling, shared sensor drift, clipping and a degraded peer can be observationally indistinguishable. Obtain independent evidence before diagnosing a cause. A simpler rule that performs equally well is a useful result.

## Financial and environmental estimates

Integrate the positive sensor-based gap only where a reference exists. Separately compute physical loss against the clean synthetic model at the same light level. Multiply the latter by user-specified recurrence and recovery fractions, then subtract monitor electricity (watts × 8.76 kWh/year per watt). Apply the flat tariff and deduct annual service and cleaning. First-year ROI includes the initial cost. A nonpositive annual return has no simple payback.

For the Florida illustration use the [US EPA eGRID 2023 FRCC output rate](https://www.epa.gov/egrid/summary-data), 782.262 lb CO₂/MWh × 0.45359237/1000 kg/kWh. Subtract the entered annualized hardware footprint. This regional average cannot establish actual marginal displacement, travel emissions or lifetime extension.

## Proposed twelve-month plan

| Period | Decision and evidence |
| --- | --- |
| Months 1–3 | Audit data, select normal and event days, validate units and freeze the evaluation protocol. |
| Months 4–5 | Establish the reference baselines and measure the effect of sensor offsets and timing. |
| Months 6–8 | Conduct supervised bench tests if authorized. Otherwise distinguish recorded replay from physical trials. |
| Months 9–10 | Profile candidate boards and measure energy, memory and latency. Seek a second site. |
| Months 11–12 | Report failures, uncertainty and simple baselines. Release code and a manuscript draft. Review operator interest. |

The printable grant view lists $50,000 in proposed costs. Confirm current 2027 requirements, sponsor, personnel, facilities and overlap before submission.
