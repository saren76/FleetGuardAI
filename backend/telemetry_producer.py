#!/usr/bin/env python3
"""
FleetGuard AI — Standalone Synthetic GPS Telemetry Producer
Configure 2026 Mobility Hackathon (Zeliot & Bosch)

Streams continuous JSON telemetry packets to Kafka topic `alexa_vehicle_telemetry`
using SASL_PLAINTEXT (SCRAM-SHA-512) authentication with team principal `alexa`.
"""

from __future__ import annotations

import json
import math
import os
import random
import signal
import sys
import time
import urllib.error
import urllib.request
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

try:
    from confluent_kafka import Producer as ConfluentProducer  # type: ignore
except ImportError:
    ConfluentProducer = None

try:
    from kafka import KafkaProducer as PythonKafkaProducer  # type: ignore
except ImportError:
    PythonKafkaProducer = None


# --- Configuration (Strictly via Environment Variables; No Hardcoded Secrets) ---
BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "20.219.168.118:9093")
SECURITY_PROTOCOL = os.getenv("KAFKA_SECURITY_PROTOCOL", "SASL_PLAINTEXT")
SASL_MECHANISM = os.getenv("KAFKA_SASL_MECHANISM", "SCRAM-SHA-512")
SASL_USERNAME = os.getenv("KAFKA_SASL_USERNAME", "alexa")
SASL_PASSWORD = os.getenv("KAFKA_SASL_PASSWORD", "")

TEAM_PREFIX = os.getenv("KAFKA_TEAM_PREFIX", "alexa_")
INPUT_TOPIC = os.getenv("KAFKA_INPUT_TOPIC", f"{TEAM_PREFIX}vehicle_telemetry")
EMIT_INTERVAL_SEC = float(os.getenv("TELEMETRY_INTERVAL_SEC", "1.0"))
ANOMALY_PROBABILITY = float(os.getenv("ANOMALY_PROBABILITY", "0.06"))
LOCAL_BRIDGE_FALLBACK_URL = os.getenv("LOCAL_BRIDGE_INGEST_URL", "")

if not INPUT_TOPIC.startswith(TEAM_PREFIX):
    raise ValueError(
        f"ACL violation: topic '{INPUT_TOPIC}' must start with team prefix '{TEAM_PREFIX}'."
    )


@dataclass
class Waypoint:
    lat: float
    lng: float
    label: str


@dataclass
class SimulatedVehicle:
    vehicle_id: str
    plate_number: str
    vehicle_name: str
    driver_name: str
    engine_status: str
    base_speed_kmh: float
    fuel_or_battery_level: float
    waypoints: List[Waypoint]
    wp_index: int = 0
    progress: float = 0.0
    forward: bool = True
    latitude: float = 0.0
    longitude: float = 0.0
    speed_kmh: float = 0.0
    heading: float = 0.0
    anomaly_cooldown: int = 0
    active_anomaly: Optional[str] = field(default=None)

    def __post_init__(self) -> None:
        if self.waypoints:
            self.latitude = self.waypoints[0].lat
            self.longitude = self.waypoints[0].lng
            self.speed_kmh = self.base_speed_kmh if self.engine_status == "RUNNING" else 0.0


def build_metropolitan_fleet() -> List[SimulatedVehicle]:
    """Creates realistic Bengaluru metropolitan freight & EV delivery trajectories."""
    return [
        SimulatedVehicle(
            vehicle_id="veh-001",
            plate_number="KA-01-EA-8921",
            vehicle_name="Tata Prima 5530.S #101",
            driver_name="Manjunath Gowda",
            engine_status="RUNNING",
            base_speed_kmh=72.0,
            fuel_or_battery_level=78.5,
            waypoints=[
                Waypoint(13.0300, 77.5200, "Peenya Industrial Stage 1"),
                Waypoint(12.9850, 77.4950, "NICE Road Magadi Toll"),
                Waypoint(12.9300, 77.5100, "NICE Road Mysore Cloverleaf"),
                Waypoint(12.8750, 77.5500, "NICE Kanakapura Interchange"),
                Waypoint(12.8450, 77.6650, "Electronic City Phase II Depot"),
            ],
        ),
        SimulatedVehicle(
            vehicle_id="veh-002",
            plate_number="KA-03-MG-3419",
            vehicle_name="Ashok Leyland AVTR 4220 #104",
            driver_name="Raghavendra Rao",
            engine_status="RUNNING",
            base_speed_kmh=78.0,
            fuel_or_battery_level=64.0,
            waypoints=[
                Waypoint(12.9850, 77.7400, "Whitefield ICD Container Depot"),
                Waypoint(13.0150, 77.6850, "KR Puram Cable Bridge"),
                Waypoint(13.0350, 77.6200, "Nagawara ORR Junction"),
                Waypoint(13.0350, 77.5950, "Hebbal Flyover Gateway"),
                Waypoint(13.0300, 77.5200, "Peenya Metro Freight Hub"),
            ],
        ),
        SimulatedVehicle(
            vehicle_id="veh-003",
            plate_number="KA-05-EV-5512",
            vehicle_name="Tata Ace EV Delivery King",
            driver_name="Chethan Kumar",
            engine_status="IDLE",
            base_speed_kmh=0.0,
            fuel_or_battery_level=52.0,
            waypoints=[
                Waypoint(12.9350, 77.6250, "Koramangala 4th Block Bay"),
                Waypoint(12.9550, 77.6380, "Domlur Flyover"),
                Waypoint(12.9750, 77.6400, "Indiranagar 100ft Hub"),
            ],
        ),
        SimulatedVehicle(
            vehicle_id="veh-004",
            plate_number="KA-51-KW-7102",
            vehicle_name="BharatBenz 3528C Heavy Hauler #209",
            driver_name="Syed Farooq",
            engine_status="RUNNING",
            base_speed_kmh=69.0,
            fuel_or_battery_level=82.0,
            waypoints=[
                Waypoint(13.1986, 77.7066, "BLR Airport Cargo Terminal"),
                Waypoint(13.1450, 77.6550, "NH-44 Yelahanka Bypass"),
                Waypoint(13.0350, 77.5950, "Hebbal Elevated Entry"),
                Waypoint(12.9180, 77.6250, "Silk Board Flyover"),
                Waypoint(12.8450, 77.6650, "Electronic City Toll"),
            ],
        ),
        SimulatedVehicle(
            vehicle_id="veh-006",
            plate_number="KA-53-PB-4421",
            vehicle_name="Eicher Pro 6028 Cargo #312",
            driver_name="Venkatesh Prasad",
            engine_status="RUNNING",
            base_speed_kmh=65.0,
            fuel_or_battery_level=58.0,
            waypoints=[
                Waypoint(13.0350, 77.5950, "Hebbal Logistics Gateway"),
                Waypoint(13.0000, 77.6800, "Benniganahalli Flyover"),
                Waypoint(12.9750, 77.6950, "Marathahalli ORR"),
                Waypoint(12.9250, 77.6800, "Bellandur Tech Corridor"),
                Waypoint(12.9180, 77.6250, "Central Silk Board Hub"),
            ],
        ),
        SimulatedVehicle(
            vehicle_id="veh-008",
            plate_number="KA-50-MK-9011",
            vehicle_name="Mahindra Blazo X 49 #405",
            driver_name="Divya Ramesh",
            engine_status="RUNNING",
            base_speed_kmh=74.0,
            fuel_or_battery_level=71.0,
            waypoints=[
                Waypoint(12.7800, 77.7500, "Hosur Border Terminal"),
                Waypoint(12.8350, 77.7200, "Attibele Toll Plaza"),
                Waypoint(12.9100, 77.7400, "Sarjapur Freight Crossing"),
                Waypoint(12.9850, 77.7400, "Whitefield ITPL Depot"),
            ],
        ),
    ]


def compute_bearing(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    d_lng = math.radians(lng2 - lng1)
    r_lat1 = math.radians(lat1)
    r_lat2 = math.radians(lat2)
    x = math.sin(d_lng) * math.cos(r_lat2)
    y = math.cos(r_lat1) * math.sin(r_lat2) - math.sin(r_lat1) * math.cos(r_lat2) * math.cos(d_lng)
    bearing = (math.degrees(math.atan2(x, y)) + 360.0) % 360.0
    return round(bearing, 1)


def step_vehicle(v: SimulatedVehicle) -> Dict[str, Any]:
    """Advances vehicle trajectory and occasionally injects realistic anomalies."""
    v.active_anomaly = None
    if v.anomaly_cooldown > 0:
        v.anomaly_cooldown -= 1

    if v.engine_status == "RUNNING" and len(v.waypoints) >= 2:
        from_wp = v.waypoints[v.wp_index]
        next_idx = v.wp_index + 1 if v.forward else v.wp_index - 1
        if next_idx >= len(v.waypoints):
            v.forward = False
            next_idx = v.wp_index - 1
        elif next_idx < 0:
            v.forward = True
            next_idx = v.wp_index + 1
        to_wp = v.waypoints[next_idx]

        step_fraction = 0.045 + (v.base_speed_kmh / 2500.0)
        v.progress += step_fraction
        t = min(1.0, v.progress)

        lat = from_wp.lat + (to_wp.lat - from_wp.lat) * t
        lng = from_wp.lng + (to_wp.lng - from_wp.lng) * t
        speed = max(32.0, min(86.0, v.base_speed_kmh + random.uniform(-4.5, 4.5)))

        # Trigger occasional simulated anomalies for Condense pipeline testing
        if v.anomaly_cooldown == 0 and random.random() < ANOMALY_PROBABILITY:
            anomaly_kind = random.choice(["OVERSPEED", "GEOFENCE_BREACH", "SUDDEN_STOP"])
            v.active_anomaly = anomaly_kind
            v.anomaly_cooldown = 12
            if anomaly_kind == "OVERSPEED":
                speed = round(random.uniform(96.0, 114.0), 1)
            elif anomaly_kind == "GEOFENCE_BREACH":
                if v.vehicle_id == "veh-004":
                    # Smooth step inside BLR Airport Cargo restricted airside perimeter
                    lat = 13.1965 + random.uniform(-0.004, 0.004)
                    lng = 77.7040 + random.uniform(-0.004, 0.004)
                else:
                    # Slight corridor excursion (~400-800m) without long cross-city teleports
                    lat += random.uniform(-0.006, 0.006)
                    lng += random.uniform(-0.006, 0.006)
            elif anomaly_kind == "SUDDEN_STOP":
                speed = round(random.uniform(0.0, 6.0), 1)

        v.heading = compute_bearing(v.latitude, v.longitude, lat, lng)
        v.latitude = round(lat, 6)
        v.longitude = round(lng, 6)
        v.speed_kmh = round(speed, 1)
        v.fuel_or_battery_level = round(max(5.0, v.fuel_or_battery_level - 0.015), 2)

        if v.progress >= 1.0:
            v.progress = 0.0
            v.wp_index = next_idx

    return {
        "vehicle_id": v.vehicle_id,
        "latitude": v.latitude,
        "longitude": v.longitude,
        "speed_kmh": v.speed_kmh,
        "heading": v.heading,
        "fuel_or_battery_level": v.fuel_or_battery_level,
        "engine_status": v.engine_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "plate_number": v.plate_number,
        "vehicle_name": v.vehicle_name,
        "driver_name": v.driver_name,
        "simulated_anomaly": v.active_anomaly,
    }


class KafkaTelemetryTransport:
    """Publishes telemetry packets to Kafka (`SASL_PLAINTEXT` / `SCRAM-SHA-512`) or optional local bridge."""

    def __init__(self) -> None:
        self.mode = "dry_run"
        self.confluent_producer = None
        self.python_producer = None

        if ConfluentProducer is not None and SASL_PASSWORD:
            conf = {
                "bootstrap.servers": BOOTSTRAP_SERVERS,
                "security.protocol": SECURITY_PROTOCOL,
                "sasl.mechanisms": SASL_MECHANISM,
                "sasl.username": SASL_USERNAME,
                "sasl.password": SASL_PASSWORD,
                "client.id": f"{TEAM_PREFIX}telemetry_producer",
                "acks": "all",
                "retries": 3,
            }
            self.confluent_producer = ConfluentProducer(conf)
            self.mode = "confluent_kafka"
        elif PythonKafkaProducer is not None and SASL_PASSWORD:
            self.python_producer = PythonKafkaProducer(
                bootstrap_servers=[s.strip() for s in BOOTSTRAP_SERVERS.split(",")],
                security_protocol=SECURITY_PROTOCOL,
                sasl_mechanism=SASL_MECHANISM,
                sasl_plain_username=SASL_USERNAME,
                sasl_plain_password=SASL_PASSWORD,
                client_id=f"{TEAM_PREFIX}telemetry_producer",
                value_serializer=lambda d: json.dumps(d).encode("utf-8"),
                key_serializer=lambda k: k.encode("utf-8"),
            )
            self.mode = "kafka_python"
        elif LOCAL_BRIDGE_FALLBACK_URL:
            self.mode = "http_bridge"

    def _delivery_cb(self, err: Any, msg: Any) -> None:
        if err is not None:
            print(f"[Kafka Delivery Error] {err}", file=sys.stderr)

    def send(self, key: str, payload: Dict[str, Any]) -> None:
        raw = json.dumps(payload)
        if self.mode == "confluent_kafka" and self.confluent_producer is not None:
            for attempt in range(4):
                try:
                    self.confluent_producer.produce(
                        topic=INPUT_TOPIC,
                        key=key.encode("utf-8"),
                        value=raw.encode("utf-8"),
                        callback=self._delivery_cb,
                    )
                    self.confluent_producer.poll(0)
                    return
                except BufferError:
                    self.confluent_producer.poll(0.5)
                    time.sleep(0.25 * (attempt + 1))
                except Exception as exc:
                    print(f"[Kafka Retry {attempt + 1}/4] {exc}", file=sys.stderr)
                    time.sleep(0.5 * (attempt + 1))
        elif self.mode == "kafka_python" and self.python_producer is not None:
            for attempt in range(4):
                try:
                    self.python_producer.send(INPUT_TOPIC, key=key, value=payload)
                    return
                except Exception as exc:
                    print(f"[Kafka Retry {attempt + 1}/4] {exc}", file=sys.stderr)
                    time.sleep(0.5 * (attempt + 1))
        elif self.mode == "http_bridge" and LOCAL_BRIDGE_FALLBACK_URL:
            req = urllib.request.Request(
                LOCAL_BRIDGE_FALLBACK_URL,
                data=raw.encode("utf-8"),
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            try:
                with urllib.request.urlopen(req, timeout=2.0):
                    pass
            except urllib.error.URLError as exc:
                print(f"[Bridge Warn] {exc}", file=sys.stderr)
        else:
            # stdout JSON line when no SASL password / bridge URL is supplied
            print(raw, flush=True)

    def flush(self) -> None:
        if self.confluent_producer is not None:
            self.confluent_producer.flush(5.0)
        elif self.python_producer is not None:
            self.python_producer.flush(timeout=5.0)


def main() -> None:
    running = True

    def handle_sig(_signum: int, _frame: Any) -> None:
        nonlocal running
        running = False

    signal.signal(signal.SIGINT, handle_sig)
    signal.signal(signal.SIGTERM, handle_sig)

    transport = KafkaTelemetryTransport()
    fleet = build_metropolitan_fleet()

    print(
        f"[FleetGuard Producer] mode={transport.mode} bootstrap={BOOTSTRAP_SERVERS} "
        f"protocol={SECURITY_PROTOCOL}/{SASL_MECHANISM} principal={SASL_USERNAME} topic={INPUT_TOPIC}",
        file=sys.stderr,
    )
    if transport.mode == "dry_run":
        print(
            "[FleetGuard Producer] KAFKA_SASL_PASSWORD not set; printing telemetry JSON to stdout.",
            file=sys.stderr,
        )

    sent_count = 0
    while running:
        for vehicle in fleet:
            packet = step_vehicle(vehicle)
            transport.send(vehicle.vehicle_id, packet)
            sent_count += 1
        transport.flush()
        if sent_count % (len(fleet) * 5) == 0:
            print(f"[FleetGuard Producer] emitted {sent_count} packets to {INPUT_TOPIC}", file=sys.stderr)
        time.sleep(EMIT_INTERVAL_SEC)

    transport.flush()
    print("[FleetGuard Producer] Shutdown complete.", file=sys.stderr)


if __name__ == "__main__":
    main()

