# FleetGuard AI — Real-Time Mobility & Geofencing Platform
**Configure 2026 Mobility Hackathon (Zeliot & Bosch)** · Team Principal: `alexa`

FleetGuard AI is a real-time fleet tracking, telemetry ingestion, spatial geofencing, and anomaly intelligence platform built with **Python Kafka Producers**, **Zeliot Condense Stream Processing**, **SSE Streaming Bridge**, and a **React 18 + TypeScript + Leaflet** operations cockpit.

---

## Problem Statement & Target User

- **Target User:** Fleet dispatchers, regional logistics managers, and safety operations teams monitoring commercial trucks and last-mile EV delivery vans.
- **Mobility Problem Solved:** Fleet managers need sub-second visibility into vehicle trajectories, instant detection when vehicles enter restricted cargo perimeters or exit staging depots, and immediate alerts for speeding violations (`> 90 km/h`) or sudden stops—without relying on delayed batch reports.
- **How Condense Powers It:** Condense ingests continuous GPS telemetry from Kafka topic `alexa_vehicle_telemetry`, sanitizes coordinates, evaluates polygon/bounding-box geofence intersections and speed/deceleration anomalies in real time, and emits enriched vehicle states and alerts to `alexa_geofence_alerts` for live visualization on the FleetGuard AI dashboard.

---

## Architecture Diagram

```mermaid
flowchart LR
  P["Synthetic Telemetry Generator\n(backend/telemetry_producer.py)"] -->|"1 Hz JSON\nSASL_PLAINTEXT / SCRAM-SHA-512"| K1[("Condense Kafka\nalexa_vehicle_telemetry")]
  K1 -->|"Consumer Group:\nalexa_condense_pipeline_group"| C["Condense Cloud Transform App\n(alexa-fleetguard-cep v1.0.1)\nsanitize + window + dwell + geofence"]
  C -->|"Enriched States & Alerts"| K2[("Condense Kafka\nalexa_geofence_alerts")]
  K2 -->|"CONDENSE_SINK_ONLY=true"| R["Sink Bridge Forwarder\n(backend/condense_local_runner.py)"]
  R -->|"POST /api/condense-sink"| S["Passive SSE Bridge\n(server/streamServer.mjs)"]
  S -->|"EventSource /api/stream"| UI["FleetGuard AI Cockpit\n(React + useRealtimeFleet.ts + Leaflet)"]
```

---

## Kafka Cluster & ACL Compliance

| Setting | Value |
| --- | --- |
| Bootstrap Server | `20.219.168.118:9093` |
| Security Protocol | `SASL_PLAINTEXT` |
| SASL Mechanism | `SCRAM-SHA-512` |
| Username / Principal | `alexa` |
| Required Topic / Group Prefix | `alexa_` |
| Input Telemetry Topic | `alexa_vehicle_telemetry` |
| Output Alert / State Topic | `alexa_geofence_alerts` |
| Consumer Group ID | `alexa_condense_pipeline_group` |

---

## Repository Structure

- `backend/telemetry_producer.py`: Standalone Python synthetic GPS generator producing JSON packets (`vehicle_id`, `latitude`, `longitude`, `speed_kmh`, `heading`, `fuel_or_battery_level`, `engine_status`, `timestamp`) with retry/reconnect logic and occasional simulated speed (`> 90 km/h`), sudden-stop, and restricted-zone breach anomalies.
- `backend/condense_local_runner.py`: Local Kafka consumer/producer runner executing `condense/transforms.py` and forwarding sink payloads to the SSE bridge.
- `condense/pipeline_spec.json`, `condense/transforms.py` & `condense/app/`: Deployed Condense Cloud stream transform application (`alexa-fleetguard-cep` v1.0.1, `Dockerfile` with offline `wheels/kafka_python_ng` support) performing coordinate sanitization, ray-casting polygon & bounding-box geofence evaluation, 10-event sliding-window speed analytics (`rolling_avg_speed_kmh`, `peak_speed_kmh`), extended yard dwell detection (`EXTENDED_DWELL`), energy drop detection (`ENERGY_DROP`), and > 90 km/h / sudden-stop anomaly detection.
- `tests/test_condense_transforms.py`: Automated `unittest` suite verifying stream sanitization, polygon geometry, deduplication, sliding windows, sudden braking, dwell, and energy drop rules.
- `start_demo.ps1` & `start_demo.sh`: One-command cross-platform launchers starting the passive bridge, Kafka producer, Condense sink forwarder, and Vite frontend.
- `schemas/vehicle_telemetry.schema.json` & `schemas/geofence_alert.schema.json`: Input and output JSON Schemas.
- `server/streamServer.mjs`: Lightweight SSE + REST bridge (`http://127.0.0.1:8787`) serving live `alexa_vehicle_telemetry` and `alexa_geofence_alerts` events to the frontend (supports `BRIDGE_PASSIVE_MODE=true` so only live external Condense/Kafka sink events are forwarded).
- `src/hooks/useRealtimeFleet.ts` & `src/context/StreamContext.tsx`: React streaming adapter ingesting live SSE/WebSocket payloads and per-vehicle Condense `window_metrics` into Leaflet markers, movement trails, rule-filtered alert queues, Driver Safety Scorecards, Predictive CEP Insights, and overview KPIs, with a header status badge (`Live Condense Stream` vs `Simulated Sandbox Mode`).

---

## Setup & Execution Instructions

### 1. Configure Environment Secrets
Copy `.env.example` to `.env` and fill in your `KAFKA_SASL_PASSWORD` from the Condense Monitoring portal (never commit `.env`):

```powershell
Copy-Item .env.example .env
```

### 2. Configuration Variables Reference (Non-Secret)

| Variable | Default / Example | Purpose |
| --- | --- | --- |
| `KAFKA_BOOTSTRAP_SERVERS` | `20.219.168.118:9093` | Shared Condense Kafka broker address |
| `KAFKA_SECURITY_PROTOCOL` | `SASL_PLAINTEXT` | Kafka transport security protocol |
| `KAFKA_SASL_MECHANISM` | `SCRAM-SHA-512` | Kafka SASL authentication mechanism |
| `KAFKA_SASL_USERNAME` | `alexa` | Assigned Kafka principal / team username |
| `KAFKA_SASL_PASSWORD` | *(set in local `.env` only)* | Secret SASL password from Monitoring portal |
| `KAFKA_INPUT_TOPIC` | `alexa_vehicle_telemetry` | ACL-prefixed inbound telemetry topic |
| `KAFKA_ALERTS_TOPIC` | `alexa_geofence_alerts` | ACL-prefixed Condense output alerts/state topic |
| `KAFKA_GROUP_ID` | `alexa_condense_pipeline_group` | ACL-prefixed consumer group ID |
| `TELEMETRY_INTERVAL_SEC` | `1.0` | Generator emission cadence in seconds |
| `ANOMALY_PROBABILITY` | `0.06` | Probability of overspeed/geofence/sudden-stop event |
| `STREAM_HOST` / `STREAM_PORT` | `127.0.0.1` / `8787` | Local SSE bridge bind host and port |
| `BRIDGE_PASSIVE_MODE` | `true` | Disables local timer ticks so only live sink events render |
| `BRIDGE_SINK_URL` | `http://127.0.0.1:8787/api/condense-sink` | Bridge endpoint receiving processed stream events |
| `CONDENSE_SINK_ONLY` | `false` (`true` with cloud Condense) | `true` reads `alexa_geofence_alerts` directly from Condense; `false` executes `condense/transforms.py` locally |
| `VITE_STREAM_BRIDGE_URL` | `http://127.0.0.1:8787` | Frontend SSE/REST bridge base URL |

### 3. Run Continuous Streaming Pipeline (1-Command or Step-by-Step)
You can start everything cleanly with the single launcher script:
```powershell
.\start_demo.ps1   # Windows PowerShell (or ./start_demo.sh on macOS/Linux)
```
Or run each stage manually:
1. **Create virtual environment & install Python Kafka dependencies:**
   ```powershell
   python -m venv .venv
   .\.venv\Scripts\pip.exe install -r backend\requirements.txt
   ```
2. **Start the SSE bridge in passive mode** (so no simulated browser/server timer runs):
   ```powershell
   $env:BRIDGE_PASSIVE_MODE="true"
   npm run stream
   ```
3. **Start the continuous synthetic telemetry generator** (streams live to Kafka `alexa_vehicle_telemetry`):
   ```powershell
   .\.venv\Scripts\python.exe backend\telemetry_producer.py
   ```
4. **Consume processed alerts into the UI bridge:**
   - **With Condense Studio pipeline deployed (`app.condense.io`):** Deploy `condense/pipeline_spec.json` (2 connectors: `alexa_vehicle_telemetry` → transforms → `alexa_geofence_alerts`) and run:
     ```powershell
     $env:CONDENSE_SINK_ONLY="true"
     .\.venv\Scripts\python.exe backend\condense_local_runner.py
     ```
   - **Pre-deploy / local transform testing against live Kafka:**
     ```powershell
     $env:CONDENSE_SINK_ONLY="false"
     .\.venv\Scripts\python.exe backend\condense_local_runner.py
     ```
5. **Start the React dashboard:**
   ```powershell
   npm install
   npm run dev
   ```

### 4. Run with Docker Compose
```bash
docker compose up --build
```
- Web Dashboard: `http://localhost:5173`
- Stream Bridge Health & Topics: `http://localhost:8787/api/health`

### Judge Access to Condense Pipeline
- **Condense Workspace / Environment:** `Alexa` (`centralindia` · Condense Core v3.0.0), published & running Transform application **`alexa-fleetguard-cep`** (`Version: 1.0.1`, HTTPS Server port `8080`)
- **Kafka Topics:** `alexa_vehicle_telemetry` (source), `alexa_geofence_alerts` (sink)
- **Cloud Round-Trip Verification:** Verified live telemetry produced to `alexa_vehicle_telemetry` is consumed and transformed by `alexa-fleetguard-cep` (`v1.0.1`) into `alexa_geofence_alerts` (`window_metrics: {window_size: 2, rolling_avg_speed_kmh: 83.0, peak_speed_kmh: 104.0}`, emitting `geofence_breach` and `overspeed` alerts).
- *(No passwords or tokens are stored in this repository; judges can inspect the workspace directly via organizer access or replay locally using `.env.example`.)*

---

## Challenges, Limitations & Next Steps

- **Simulation Boundary:** All vehicle GPS coordinates, fuel burn, and anomaly triggers (`OVERSPEED`, `GEOFENCE_BREACH`, `SUDDEN_STOP`) are synthetically generated in sandbox mode by `backend/telemetry_producer.py` in compliance with Configure 2026 safety rules (no real vehicles or hardware).
- **Challenges & Limitations:** Handling shared-cluster broker reconnects safely with `BufferError` backpressure; currently the 4 Bengaluru geofence polygons are defined statically in `condense/transforms.py` while UI-created custom geofences live in-session on the local bridge.
- **Next Steps:** Persist dynamic UI-drawn geofence polygons to Supabase/PostgreSQL with hot-reload into Condense transform workers, and back long-term driver compliance logs with persistent historical storage.

---

## Submission Disclosures (Prebuilt Assets, Third-Party Licenses & AI Tools)

- **Prebuilt Frontend Code:** The base React dashboard (`FleetGuardAI`) and landing/authentication UI (`fleetguard-ai`) were authored prior to the 48-hour build window by the team and integrated/refactored during the hackathon to consume real-time Condense/Kafka streams via `useRealtimeFleet.ts`.
- **Third-Party Libraries & Assets:**
  - `React` & `React DOM` (MIT License)
  - `Leaflet` (BSD-2-Clause License)
  - `Tailwind CSS` (MIT License)
  - `Lucide React` (ISC License)
  - `confluent-kafka` (Apache 2.0 License) & `kafka-python-ng` (LGPL License — used for pure-Python Windows compatibility and Condense Cloud worker image)
  - `@supabase/supabase-js` (MIT License)
  - Public map tiles from OpenStreetMap (ODbL) and Esri ArcGIS World Dark Gray / World Street / World Imagery.
- **AI Tools Disclosure:**
  - **Tool Used:** Antigravity (Gemini) coding assistant.
  - **What It Produced:** Refactored `useRealtimeFleet.ts`, `StreamContext.tsx`, `Drivers.tsx`, `AIInsights.tsx`, `Alerts.tsx`, and `StreamPipeline.tsx`, and scaffolded `backend/telemetry_producer.py`, `backend/condense_local_runner.py`, `condense/transforms.py`, `condense/app/`, JSON schemas (`schemas/`), `tests/`, `server/streamServer.mjs`, Docker configs, and documentation.
  - **How We Verified It:** Validated automated Condense transform tests via `python -m unittest discover tests`, Python compilation via `py_compile`, Node syntax via `node --check server/streamServer.mjs`, TypeScript + Vite chunk-split build via `npx tsc --noEmit && npm run build`, passive `/api/condense-sink` health probes, and end-to-end Condense Cloud Kafka round-trips.

---

## License
Released under the [MIT License](./LICENSE).
