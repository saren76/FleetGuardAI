# FleetGuard AI — One-Command Live Condense Demo Launcher (Windows PowerShell)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

if (-not (Test-Path ".env")) {
    Write-Error "Missing .env file. Copy .env.example to .env and set KAFKA_SASL_PASSWORD."
    exit 1
}

if (-not (Test-Path ".venv\Scripts\python.exe")) {
    Write-Host "Creating Python virtual environment and installing dependencies..." -ForegroundColor Cyan
    python -m venv .venv
    & .\.venv\Scripts\pip.exe install -r backend\requirements.txt
}

Write-Host "Starting Passive SSE Bridge (http://127.0.0.1:8787)..." -ForegroundColor Green
$bridge = Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:BRIDGE_PASSIVE_MODE='true'; node server/streamServer.mjs" -PassThru

Write-Host "Starting Continuous Kafka Telemetry Producer (alexa_vehicle_telemetry)..." -ForegroundColor Green
$producer = Start-Process powershell -ArgumentList "-NoExit", "-Command", ".\.venv\Scripts\python.exe backend\telemetry_producer.py" -PassThru

Write-Host "Starting Condense Cloud Sink Bridge (alexa_geofence_alerts -> SSE)..." -ForegroundColor Green
$sink = Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:CONDENSE_SINK_ONLY='true'; .\.venv\Scripts\python.exe backend\condense_local_runner.py" -PassThru

Write-Host "Starting FleetGuard AI Frontend (http://127.0.0.1:5173)..." -ForegroundColor Yellow
npm run dev

