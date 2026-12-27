# Embedded replay and instrumentation

The C++17 header implements the dashboard inspection policy for the illustrative 9.6 kWp system. It uses integer watts and wide integer products. It is a research comparator. It has no switching or protective function.

```sh
g++ -std=c++17 -Wall -Wextra -Werror hardware/replay.cpp -o /tmp/sg-edge
printf '900 1000 1000 0\n900 1000 1000 0\n1000 1050 1000 0\n' | /tmp/sg-edge
```

The expected actions are wait, inspect and check. Input columns are target W, weather estimate W, normalized peer W and stale flag 0/1. Use −1 for unavailable power. Reset between days or streams. Rounding around policy thresholds can change a decision. Compare with the JavaScript rule at the same precision.

## Design and data path

Use a simulator or approved isolated low-voltage bench under supervision. The PCB view is a concept sketch. Field connection, isolation, protection and layout require professional review. No hardware is controlled from this site.

| Component | Candidate | Evidence to collect |
| --- | --- | --- |
| Local MCU | Arduino Nano 33 BLE Sense or nRF52840 development board | Baseline current, RAM, flash and timing |
| Wireless alternative | ESP32-S3 | Radio energy and reconnect overhead |
| Gateway | Raspberry Pi | Timestamp alignment and buffered uploads |
| Inputs | Calibrated light reference, temperature, DC metering and a peer channel | Range, scale, time skew, uncertainty and missingness |

1. Use synchronized timestamps and channel-level quality flags. Cache raw values separately from calibrated estimates.
2. Normalize comparable peer power using healthy training dates. Match AC with AC or DC with DC.
3. Run the comparison only after data validation. Record both evidence and decision. Defer on invalid inputs.
4. Store locally with a monotonic sequence and UTC timestamp. Batch over an authenticated link to a gateway. A future implementation can use a versioned MQTT topic such as `sg/v1/device-id/observations` with TLS and per-device credentials. Deduplicate by device and sequence. No keys or telemetry belong in the browser bundle.

Example synthetic payload

```json
{"version":1,"device":"bench-01","sequence":45,"utc":"2026-01-01T17:00:00Z","domain":"DC","target_W":900,"weather_W":1000,"peer_W":1000,"stale":false,"action":"wait"}
```

## Bench protocol

Freeze one set of ordered traces. Compare floating point, quantized logistic weights and the integer policy separately. The browser rounds weights using max absolute weight divided by 127 and rescales them before inference. It measures decision disagreement on a computer. A fully quantized target implementation must also validate feature scaling and overflow.

For each board and firmware revision log toolchain, clock, radio state and power mode. Warm up first. Time at least 1,000 decisions and report median and 95th percentile latency. Read flash from the linker map, including model constants. Measure peak RAM including stack. Integrate voltage times measured current over each window and subtract an equivalent idle window. Separate sensing, inference and transmission. Retain raw traces, meter uncertainty and sample counts. Compare continuous and adaptive sampling using the same event labels. Enter measured values in the device form and save its JSON separately.
