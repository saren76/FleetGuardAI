#!/usr/bin/env python3
"""
FleetGuard AI — Condense Cloud Stream Processor Application
Consumes live vehicle telemetry from Kafka (`alexa_vehicle_telemetry`),
applies `sanitize_telemetry` and `evaluate_geofences_and_anomalies`,
writes enriched states/alerts to Kafka (`alexa_geofence_alerts`),
and exposes HTTP health & latest-events endpoints for Condense monitoring.
"""

from __future__ import annotations

import json
import os
import signal
import sys
import threading
import time
from collections import deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any, Deque, Dict

from kafka import KafkaConsumer, KafkaProducer

from transforms import evaluate_geofences_and_anomalies, sanitize_telemetry

BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "20.219.168.118:9093")
SECURITY_PROTOCOL = os.getenv("KAFKA_SECURITY_PROTOCOL", "SASL_PLAINTEXT")
SASL_MECHANISM = os.getenv("KAFKA_SASL_MECHANISM", "SCRAM-SHA-512")
SASL_USERNAME = os.getenv("KAFKA_SASL_USERNAME", "alexa")
SASL_PASSWORD = os.getenv("KAFKA_SASL_PASSWORD", "")

INPUT_TOPIC = os.getenv("KAFKA_INPUT_TOPIC", "alexa_vehicle_telemetry")
ALERTS_TOPIC = os.getenv("KAFKA_ALERTS_TOPIC", "alexa_geofence_alerts")
GROUP_ID = os.getenv("KAFKA_GROUP_ID", "alexa_condense_pipeline_group")
PORT = int(os.getenv("PORT", "8080"))

metrics: Dict[str, Any] = {
    "status": "starting",
    "consumed": 0,
    "produced": 0,
    "alerts_emitted": 0,
    "last_event_at": None,
    "last_error": None,
}
recent_events: Deque[Dict[str, Any]] = deque(maxlen=25)
running = True


class HealthHandler(BaseHTTPRequestHandler):
    def do_GET(self) -> None:
        if self.path in ("/", "/health", "/api/health"):
            body = json.dumps(
                {
                    "service": "alexa-fleetguard-stream",
                    "input_topic": INPUT_TOPIC,
                    "output_topic": ALERTS_TOPIC,
                    **metrics,
                }
            ).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        if self.path == "/latest":
            body = json.dumps({"events": list(recent_events)}).encode("utf-8")
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return

        self.send_response(404)
        self.end_headers()

    def log_message(self, format: str, *args: Any) -> None:
        return


def start_http_server() -> ThreadingHTTPServer:
    server = ThreadingHTTPServer(("0.0.0.0", PORT), HealthHandler)
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    print(f"[Condense App] HTTP health server listening on 0.0.0.0:{PORT}")
    return server


def run_stream_loop() -> None:
    if not SASL_PASSWORD:
        metrics["status"] = "waiting_for_kafka_password"
        print(
            "[Condense App Error] KAFKA_SASL_PASSWORD is not set in environment.",
            file=sys.stderr,
        )

    state: Dict[str, Dict[str, Any]] = {}
    common = {
        "bootstrap_servers": [s.strip() for s in BOOTSTRAP_SERVERS.split(",") if s.strip()],
        "security_protocol": SECURITY_PROTOCOL,
        "sasl_mechanism": SASL_MECHANISM,
        "sasl_plain_username": SASL_USERNAME,
        "sasl_plain_password": SASL_PASSWORD,
    }

    while running:
        consumer = None
        producer = None
        try:
            if not os.getenv("KAFKA_SASL_PASSWORD", SASL_PASSWORD):
                time.sleep(3.0)
                continue

            common["sasl_plain_password"] = os.getenv("KAFKA_SASL_PASSWORD", SASL_PASSWORD)
            consumer = KafkaConsumer(
                INPUT_TOPIC,
                group_id=GROUP_ID,
                auto_offset_reset="latest",
                value_deserializer=lambda raw: json.loads(raw.decode("utf-8")),
                **common,
            )
            producer = KafkaProducer(
                client_id="alexa_condense_cloud_app",
                key_serializer=lambda k: k.encode("utf-8"),
                value_serializer=lambda v: json.dumps(v).encode("utf-8"),
                retries=5,
                **common,
            )
            metrics["status"] = "streaming"
            metrics["last_error"] = None
            print(
                f"[Condense App] Streaming {INPUT_TOPIC} -> transforms -> {ALERTS_TOPIC}"
            )

            while running:
                records_by_tp = consumer.poll(timeout_ms=500, max_records=50)
                for records in records_by_tp.values():
                    for rec in records:
                        metrics["consumed"] += 1
                        clean_packet = sanitize_telemetry(rec.value)
                        if clean_packet is None:
                            continue
                        enriched = evaluate_geofences_and_anomalies(clean_packet, state)
                        producer.send(
                            ALERTS_TOPIC,
                            key=enriched["vehicle_id"],
                            value=enriched,
                        )
                        metrics["produced"] += 1
                        metrics["alerts_emitted"] += len(enriched.get("alerts", []))
                        metrics["last_event_at"] = enriched["processed_at"]
                        recent_events.appendleft(enriched)
                producer.flush(timeout=1.0)
        except Exception as exc:
            metrics["status"] = "reconnecting"
            metrics["last_error"] = str(exc)
            print(f"[Condense App Reconnect] {exc}", file=sys.stderr)
            time.sleep(2.5)
        finally:
            if producer is not None:
                try:
                    producer.close()
                except Exception:
                    pass
            if consumer is not None:
                try:
                    consumer.close()
                except Exception:
                    pass


def main() -> None:
    def handle_stop(_signum: int, _frame: Any) -> None:
        global running
        running = False

    signal.signal(signal.SIGINT, handle_stop)
    signal.signal(signal.SIGTERM, handle_stop)

    http_server = start_http_server()
    try:
        run_stream_loop()
    finally:
        http_server.shutdown()


if __name__ == "__main__":
    main()

