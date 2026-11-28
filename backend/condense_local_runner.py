#!/usr/bin/env python3
"""
FleetGuard AI — Local Condense Pipeline Bridge Runner
Consumes from Kafka `alexa_vehicle_telemetry`, applies `condense/transforms.py`,
produces to `alexa_geofence_alerts`, and optionally forwards to the frontend SSE bridge.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from typing import Any, Dict

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from condense.transforms import evaluate_geofences_and_anomalies, sanitize_telemetry

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:
    pass

try:
    from confluent_kafka import Consumer, Producer  # type: ignore
except ImportError:
    Consumer = None
    Producer = None

try:
    from kafka import KafkaConsumer, KafkaProducer  # type: ignore
except ImportError:
    KafkaConsumer = None
    KafkaProducer = None


BOOTSTRAP_SERVERS = os.getenv("KAFKA_BOOTSTRAP_SERVERS", "20.219.168.118:9093")
SECURITY_PROTOCOL = os.getenv("KAFKA_SECURITY_PROTOCOL", "SASL_PLAINTEXT")
SASL_MECHANISM = os.getenv("KAFKA_SASL_MECHANISM", "SCRAM-SHA-512")
SASL_USERNAME = os.getenv("KAFKA_SASL_USERNAME", "alexa")
SASL_PASSWORD = os.getenv("KAFKA_SASL_PASSWORD", "")

INPUT_TOPIC = os.getenv("KAFKA_INPUT_TOPIC", "alexa_vehicle_telemetry")
ALERTS_TOPIC = os.getenv("KAFKA_ALERTS_TOPIC", "alexa_geofence_alerts")
GROUP_ID = os.getenv("KAFKA_GROUP_ID", "alexa_condense_pipeline_group")
BRIDGE_SINK_URL = os.getenv("BRIDGE_SINK_URL", "http://127.0.0.1:8787/api/condense-sink")
SINK_ONLY = os.getenv("CONDENSE_SINK_ONLY", "false").lower() == "true"


def forward_to_bridge(payload: Dict[str, Any]) -> None:
    if not BRIDGE_SINK_URL:
        return
    req = urllib.request.Request(
        BRIDGE_SINK_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=2.0):
            pass
    except urllib.error.URLError:
        pass


def _create_clients(subscribe_topic: str):
    """Return `(poll_fn, produce_fn, close_fn)` backed by confluent-kafka or kafka-python-ng."""
    if Consumer is not None and Producer is not None:
        consumer = Consumer(
            {
                "bootstrap.servers": BOOTSTRAP_SERVERS,
                "security.protocol": SECURITY_PROTOCOL,
                "sasl.mechanisms": SASL_MECHANISM,
                "sasl.username": SASL_USERNAME,
                "sasl.password": SASL_PASSWORD,
                "group.id": GROUP_ID,
                "auto.offset.reset": "latest",
            }
        )
        producer = Producer(
            {
                "bootstrap.servers": BOOTSTRAP_SERVERS,
                "security.protocol": SECURITY_PROTOCOL,
                "sasl.mechanisms": SASL_MECHANISM,
                "sasl.username": SASL_USERNAME,
                "sasl.password": SASL_PASSWORD,
                "client.id": "alexa_condense_sink_producer",
            }
        )
        consumer.subscribe([subscribe_topic])

        def poll_records() -> list[Dict[str, Any]]:
            msg = consumer.poll(0.5)
            if msg is None:
                return []
            if msg.error():
                print(f"[Condense Runner Warn] {msg.error()}", file=sys.stderr)
                return []
            return [json.loads(msg.value().decode("utf-8"))]

        def produce_record(topic: str, key: str, payload: Dict[str, Any]) -> None:
            try:
                producer.produce(
                    topic=topic,
                    key=key.encode("utf-8"),
                    value=json.dumps(payload).encode("utf-8"),
                )
                producer.poll(0)
            except BufferError:
                producer.poll(0.5)

        def close_clients() -> None:
            producer.flush(5.0)
            consumer.close()

        return poll_records, produce_record, close_clients

    if KafkaConsumer is not None and KafkaProducer is not None:
        common = {
            "bootstrap_servers": [s.strip() for s in BOOTSTRAP_SERVERS.split(",") if s.strip()],
            "security_protocol": SECURITY_PROTOCOL,
            "sasl_mechanism": SASL_MECHANISM,
            "sasl_plain_username": SASL_USERNAME,
            "sasl_plain_password": SASL_PASSWORD,
        }
        consumer = KafkaConsumer(
            subscribe_topic,
            group_id=GROUP_ID,
            auto_offset_reset="latest",
            value_deserializer=lambda raw: json.loads(raw.decode("utf-8")),
            **common,
        )
        producer = KafkaProducer(
            client_id="alexa_condense_sink_producer",
            key_serializer=lambda k: k.encode("utf-8"),
            value_serializer=lambda v: json.dumps(v).encode("utf-8"),
            **common,
        )

        def poll_records() -> list[Dict[str, Any]]:
            records_by_tp = consumer.poll(timeout_ms=500, max_records=50)
            return [rec.value for records in records_by_tp.values() for rec in records]

        def produce_record(topic: str, key: str, payload: Dict[str, Any]) -> None:
            producer.send(topic, key=key, value=payload)

        def close_clients() -> None:
            producer.flush(timeout=5.0)
            producer.close()
            consumer.close()

        return poll_records, produce_record, close_clients

    return None


def main() -> None:
    if not SASL_PASSWORD:
        print(
            "[Condense Runner] Requires KAFKA_SASL_PASSWORD in .env.",
            file=sys.stderr,
        )
        sys.exit(1)

    subscribe_topic = ALERTS_TOPIC if SINK_ONLY else INPUT_TOPIC
    clients = _create_clients(subscribe_topic)
    if clients is None:
        print(
            "[Condense Runner] Requires confluent-kafka or kafka-python-ng installed in .venv.",
            file=sys.stderr,
        )
        sys.exit(1)

    poll_records, produce_record, close_clients = clients
    state: Dict[str, Dict[str, Any]] = {}
    if SINK_ONLY:
        print(f"[Condense Sink Bridge] Consuming Condense output `{ALERTS_TOPIC}` -> {BRIDGE_SINK_URL}")
    else:
        print(f"[Condense Runner] Subscribed to {INPUT_TOPIC} -> producing to {ALERTS_TOPIC}")

    try:
        while True:
            try:
                for payload in poll_records():
                    if SINK_ONLY:
                        forward_to_bridge(payload)
                        continue

                    clean_packet = sanitize_telemetry(payload)
                    if clean_packet is None:
                        continue

                    enriched = evaluate_geofences_and_anomalies(clean_packet, state)
                    produce_record(ALERTS_TOPIC, enriched["vehicle_id"], enriched)
                    forward_to_bridge(enriched)
            except Exception as exc:
                print(f"[Condense Runner Reconnect Wait] {exc}", file=sys.stderr)
                import time

                time.sleep(1.5)
    except KeyboardInterrupt:
        pass
    finally:
        close_clients()


if __name__ == "__main__":
    main()

