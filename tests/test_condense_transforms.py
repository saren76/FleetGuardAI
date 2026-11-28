"""Unit tests for FleetGuard AI Condense streaming transforms."""

import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from condense.transforms import (
    evaluate_geofences_and_anomalies,
    point_in_bbox,
    point_in_polygon,
    sanitize_telemetry,
)


class CondenseTransformsTest(unittest.TestCase):
    def test_sanitize_telemetry_rejects_invalid_and_clamps_valid(self) -> None:
        self.assertIsNone(sanitize_telemetry({"vehicle_id": "veh-1", "latitude": 120.0, "longitude": 77.5, "speed_kmh": 50}))
        self.assertIsNone(sanitize_telemetry({"vehicle_id": "veh-1", "latitude": 12.9, "longitude": 77.5, "speed_kmh": 310}))

        clean = sanitize_telemetry(
            {
                "vehicle_id": " veh-001 ",
                "latitude": 12.9716123,
                "longitude": 77.5946123,
                "speed_kmh": 64.44,
                "heading": 400,
                "fuel_or_battery_level": 105,
                "engine_status": "running",
            }
        )
        self.assertIsNotNone(clean)
        assert clean is not None
        self.assertEqual(clean["vehicle_id"], "veh-001")
        self.assertEqual(clean["heading"], 40.0)
        self.assertEqual(clean["fuel_or_battery_level"], 100.0)
        self.assertEqual(clean["engine_status"], "RUNNING")

    def test_geofence_entry_dedup_and_exit(self) -> None:
        state = {}
        inside_blr_cargo = sanitize_telemetry(
            {
                "vehicle_id": "veh-004",
                "vehicle_name": "BharatBenz #209",
                "latitude": 13.1965,
                "longitude": 77.7040,
                "speed_kmh": 52.0,
                "timestamp": "2026-11-28T10:00:00+00:00",
            }
        )
        assert inside_blr_cargo is not None
        ev1 = evaluate_geofences_and_anomalies(inside_blr_cargo, state)
        self.assertEqual(ev1["event_type"], "GEOFENCE_ENTRY")
        self.assertEqual(len(ev1["alerts"]), 1)
        self.assertEqual(ev1["alerts"][0]["severity"], "critical")

        # Staying inside must not re-fire GEOFENCE_ENTRY spam
        ev2 = evaluate_geofences_and_anomalies(inside_blr_cargo, state)
        self.assertEqual(ev2["event_type"], "TELEMETRY_ENRICHED")
        self.assertEqual(len(ev2["alerts"]), 0)

        outside = sanitize_telemetry(
            {
                "vehicle_id": "veh-004",
                "vehicle_name": "BharatBenz #209",
                "latitude": 12.9716,
                "longitude": 77.5946,
                "speed_kmh": 60.0,
                "timestamp": "2026-11-28T10:01:00+00:00",
            }
        )
        assert outside is not None
        ev3 = evaluate_geofences_and_anomalies(outside, state)
        self.assertEqual(ev3["event_type"], "GEOFENCE_EXIT")
        self.assertEqual(len(ev3["alerts"]), 1)

    def test_sliding_window_overspeed_and_sudden_stop(self) -> None:
        state = {}
        p1 = sanitize_telemetry(
            {
                "vehicle_id": "veh-001",
                "latitude": 12.95,
                "longitude": 77.55,
                "speed_kmh": 60.0,
                "timestamp": "2026-11-28T10:00:00+00:00",
            }
        )
        p2 = sanitize_telemetry(
            {
                "vehicle_id": "veh-001",
                "latitude": 12.951,
                "longitude": 77.551,
                "speed_kmh": 100.0,
                "timestamp": "2026-11-28T10:00:02+00:00",
            }
        )
        p3 = sanitize_telemetry(
            {
                "vehicle_id": "veh-001",
                "latitude": 12.951,
                "longitude": 77.551,
                "speed_kmh": 4.0,
                "engine_status": "RUNNING",
                "timestamp": "2026-11-28T10:00:04+00:00",
            }
        )
        assert p1 and p2 and p3
        evaluate_geofences_and_anomalies(p1, state)
        ev2 = evaluate_geofences_and_anomalies(p2, state)
        self.assertEqual(ev2["event_type"], "SPEED_VIOLATION")
        self.assertEqual(ev2["window_metrics"]["rolling_avg_speed_kmh"], 80.0)
        self.assertEqual(ev2["window_metrics"]["peak_speed_kmh"], 100.0)

        ev3 = evaluate_geofences_and_anomalies(p3, state)
        self.assertEqual(ev3["event_type"], "SUDDEN_STOP")
        self.assertEqual(ev3["alerts"][0]["type"], "sudden_braking")

    def test_extended_dwell_and_energy_drop(self) -> None:
        state = {}
        t0 = sanitize_telemetry(
            {
                "vehicle_id": "veh-003",
                "latitude": 13.03,
                "longitude": 77.52,
                "speed_kmh": 2.0,
                "fuel_or_battery_level": 80.0,
                "timestamp": "2026-11-28T10:00:00+00:00",
            }
        )
        t1 = sanitize_telemetry(
            {
                "vehicle_id": "veh-003",
                "latitude": 13.03,
                "longitude": 77.52,
                "speed_kmh": 1.0,
                "fuel_or_battery_level": 68.0,
                "engine_status": "RUNNING",
                "timestamp": "2026-11-28T10:00:20+00:00",
            }
        )
        assert t0 and t1
        evaluate_geofences_and_anomalies(t0, state, dwell_threshold_sec=15.0)
        ev = evaluate_geofences_and_anomalies(t1, state, dwell_threshold_sec=15.0)
        alert_types = {a["type"] for a in ev["alerts"]}
        self.assertIn("idle_extended", alert_types)
        self.assertIn("battery_low", alert_types)
        self.assertEqual(ev["window_metrics"]["dwell_seconds"], 20.0)

    def test_geometry_helpers(self) -> None:
        poly = [[13.0, 77.5], [13.1, 77.5], [13.1, 77.6], [13.0, 77.6]]
        self.assertTrue(point_in_bbox(13.05, 77.55, [13.0, 77.5, 13.1, 77.6]))
        self.assertTrue(point_in_polygon(13.05, 77.55, poly))
        self.assertFalse(point_in_polygon(12.95, 77.55, poly))


if __name__ == "__main__":
    unittest.main()

