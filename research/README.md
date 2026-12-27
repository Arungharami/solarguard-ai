# Measured-data workflow

A Python 3.12 environment is separate from the static website. The browser has no access to private telemetry.

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r research/requirements.txt
OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1 python3 -m unittest discover -s research -v
```

## La Réunion v3

Use the [Graillet et al. repository](https://zenodo.org/records/7828879) and [data paper](https://doi.org/10.1016/j.dib.2022.108723). Review the license and credit the authors before reuse. Verify the record checksums and keep the original files unchanged. The three large files are not bundled.

| Local input beginning | Role | Required fields |
| --- | --- | --- |
| dt1 | Plane-of-array weather | ISO timestamp, GTI in W/m² |
| dt2 | Target inverter | ISO timestamp, Pg in AC watts, Fault |
| dt3 | Reference inverter | ISO timestamp, Pg in AC watts |

Put one CSV of each kind in `data/private/raw`. Inspect actual headers and timezone first. Use derivatives with normalized headers if the sources differ. Choose the same timestamp field for all three files. The program accepts comma, semicolon and tab separators. Offset-aware timestamps preserve their stated offsets. Specify UTC or Réunion local time for naive records. Choose date boundaries after auditing dates and intervention counts. The example below assumes a column called time and naive UTC timestamps. These are example choices only.

```sh
python3 research/prepare.py data/private/raw data/private/run01 \
  --stamp time --naive UTC --units W,W/m2 \
  --train-end 2022-01-15 --cal-end 2022-02-07
OMP_NUM_THREADS=1 python3 research/compare.py data/private/run01 > data/private/comparison.json
```

The target drives alignment. Match the peer exactly, use the latest weather observation at most two seconds old, and keep unmatched cells empty. Avoid future interpolation. Record local dates in UTC+04. The reader rejects duplicate timestamps and possible events spanning partitions. Inspect the transition days manually when labels are missing. Audit sensor units, clock offsets, irradiance negatives, unobserved periods and site-specific plausible ranges before fitting. Gross range checks flag values below −100 or above 2,000 W/m² or 4,000 W. They do not detect a mislabeled kW column.

The audit summary counts missing values on the target timeline. An incomplete day can still appear as one date. Use a fresh output folder per run and disregard incomplete output if the process fails. Open `audit.json` in Datasets & runs. Fault 0 means normal. Recorded shading codes are 1, 2.1, 2.2, 2.3, 3.1, 3.2 and 4. Preserve unknown codes as missing.

## Screening study

`compare.py` runs five healthy-reference or anomaly baselines. A peer linear model and a weather linear model isolate the inputs. A random forest and gradient boosting estimate healthy power. Isolation Forest evaluates the joint measurements. The study uses healthy training samples only, a fixed 99th percentile of healthy calibration scores and unchanged test labels. For each detector, the tool reports a clean run and 16 single-channel perturbations. A larger-than-threshold residual triggers a flag. Isolation Forest has no power MAE.

This preliminary screen reports per-reading errors. A percentile is not an event budget. Evaluate the final episode policy and coverage on separately reserved dates before making operator claims. Missing values and GTI or peer power below 100 in their respective units are excluded before perturbations. Inspect the exclusion rate and ensure the test includes normal and shaded intervals. The alignment stage streams. The subsequent fit loads aligned day files in memory and caps fitting at 80,000 samples. A large campaign may require a high-memory host.

Use [PVDAQ](https://data.openei.org/submissions/4568) for potential external-site evaluation. Confirm timestamps, sensor channels and labels independently. Unlabeled traces cannot validate fault detection recall.

## Optional physical reference

```sh
python3 research/physics.py data/private/weather.csv > data/private/reference.csv
```

Supply `time,dni_Wm2,ghi_Wm2,dhi_Wm2,ambient_C,wind_ms` with timezone-aware ISO times. The script uses [pvlib](https://pvlib-python.readthedocs.io/) solar position, tilted irradiance, SAPM open-rack temperature, PVWatts DC and the PVWatts inverter model. Defaults illustrate Boca Raton at 26.37°, −80.1°, 25° tilt and 180° azimuth. Replace geometry, loss assumptions and coefficients with site values. This independent example needs different inputs from the Réunion GTI pipeline. It models mismatch as a fixed fraction and omits cell-level bypass-diode effects. For the latter, obtain module topology and validated substring I–V curves before simulating series bottlenecks or hot spots.
