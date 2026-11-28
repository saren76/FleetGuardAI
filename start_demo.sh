#!/usr/bin/env bash
# FleetGuard AI — One-Command Live Condense Demo Launcher (macOS / Linux)
set -euo pipefail
cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "Missing .env file. Copy .env.example to .env and set KAFKA_SASL_PASSWORD." >&2
  exit 1
fi

if [ ! -d .venv ]; then
  python3 -m venv .venv
  .venv/bin/pip install -r backend/requirements.txt
fi

BRIDGE_PASSIVE_MODE=true node server/streamServer.mjs &
PID_BRIDGE=$!
.venv/bin/python backend/telemetry_producer.py &
PID_PRODUCER=$!
CONDENSE_SINK_ONLY=true .venv/bin/python backend/condense_local_runner.py &
PID_SINK=$!

trap 'kill $PID_BRIDGE $PID_PRODUCER $PID_SINK 2>/dev/null || true' EXIT

npm run dev

