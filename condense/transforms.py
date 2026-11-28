"""
FleetGuard AI — Condense Stream Transformation Logic
Implements:
  1. Coordinate validation & sanitization
  2. Polygon & bounding-box geofence intersection evaluation
  3. Stateful sliding-window telemetry (rolling average speed, peak speed)
  4. Anomaly detection (>90 km/h overspeed, sudden stop, restricted breach,
     extended yard dwell time, and sudden fuel/battery drop)
"""

from __future__ import annotations

import os
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional


DWELL_THRESHOLD_SEC = float(os.getenv("CONDENSE_DWELL_THRESHOLD_SEC", "15.0"))
ROLLING_WINDOW_SIZE = 10

LOGISTICS_ZONES: List[Dict[str, Any]] = [
    {
        "geofence_id": "geo-01",
        "geofence_name": "Peenya Industrial Manufacturing Zone",
        "category": "depot",
        "bbox": [13.005, 77.495, 13.055, 77.545],
        "polygon": [
            [13.005, 77.495],
            [13.055, 77.495],
            [13.055, 77.545],
            [13.005, 77.545],
        ],
    },
    {
        "geofence_id": "geo-02",
        "geofence_name": "Electronic City Tech & Logistics Hub",
        "category": "waypoint",
        "bbox": [12.820, 77.640, 12.870, 77.690],
        "polygon": [
            [12.820, 77.640],
            [12.870, 77.640],
            [12.870, 77.690],
            [12.820, 77.690],
        ],
    },
    {
        "geofence_id": "geo-03",
        "geofence_name": "Whitefield & ITPL ICD Container Depot",
        "category": "customer",
        "bbox": [12.960, 77.715, 13.010, 77.765],
        "polygon": [
            [12.960, 77.715],
            [13.010, 77.715],
            [13.010, 77.765],
            [12.960, 77.765],
        ],
    },
    {
        "geofence_id": "geo-04",
        "geofence_name": "BLR Airport Cargo Terminal (Restricted)",
        "category": "restricted",
        "bbox": [13.175, 77.680, 13.225, 77.735],
        "polygon": [
            [13.175, 77.680],
            [13.225, 77.680],
            [13.225, 77.735],
            [13.175, 77.735],
        ],
    },
]


def point_in_bbox(lat: float, lng: float, bbox: List[float]) -> bool:
    min_lat, min_lng, max_lat, max_lng = bbox
    return min_lat <= lat <= max_lat and min_lng <= lng <= max_lng


def point_in_polygon(lat: float, lng: float, polygon: List[List[float]]) -> bool:
    """Ray-casting point-in-polygon check."""
    inside = False
    n = len(polygon)
    if n < 3:
        return False
    j = n - 1
    for i in range(n):
        yi, xi = polygon[i][0], polygon[i][1]
        yj, xj = polygon[j][0], polygon[j][1]
        if ((yi > lat) != (yj > lat)) and (
            lng < (xj - xi) * (lat - yi) / ((yj - yi) or 1e-12) + xi
        ):
            inside = not inside
        j = i
    return inside


def _parse_iso_ts(raw_ts: Optional[str]) -> float:
    if not raw_ts:
        return datetime.now(timezone.utc).timestamp()
    try:
        normalized = str(raw_ts).replace("Z", "+00:00")
        return datetime.fromisoformat(normalized).timestamp()
    except ValueError:
        return datetime.now(timezone.utc).timestamp()


def sanitize_telemetry(packet: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    """Validates coordinates, speed, heading, and required fields."""
    try:
        vehicle_id = str(packet["vehicle_id"]).strip()
        lat = float(packet["latitude"])
        lng = float(packet["longitude"])
        speed = float(packet["speed_kmh"])
        heading = float(packet.get("heading", 0.0)) % 360.0
        fuel = max(0.0, min(100.0, float(packet.get("fuel_or_battery_level", 0.0))))
        engine_status = str(packet.get("engine_status", "RUNNING")).upper()
        timestamp = str(packet.get("timestamp") or datetime.now(timezone.utc).isoformat())
    except (KeyError, TypeError, ValueError):
        return None

    if not vehicle_id or not (-90.0 <= lat <= 90.0) or not (-180.0 <= lng <= 180.0):
        return None
    if speed < 0.0 or speed > 250.0:
        return None

    return {
        **packet,
        "vehicle_id": vehicle_id,
        "latitude": round(lat, 6),
        "longitude": round(lng, 6),
        "speed_kmh": round(speed, 1),
        "heading": round(heading, 1),
        "fuel_or_battery_level": round(fuel, 2),
        "engine_status": engine_status,
        "timestamp": timestamp,
    }


def evaluate_geofences_and_anomalies(
    packet: Dict[str, Any],
    state: Dict[str, Dict[str, Any]],
    zones: Optional[List[Dict[str, Any]]] = None,
    dwell_threshold_sec: Optional[float] = None,
) -> Dict[str, Any]:
    """
    Evaluates polygon/bbox geofences, sliding-window speed aggregates,
    dwell duration inside staging zones, sudden braking, and energy drops.
    """
    zones = zones or LOGISTICS_ZONES
    dwell_limit = DWELL_THRESHOLD_SEC if dwell_threshold_sec is None else dwell_threshold_sec

    vid = packet["vehicle_id"]
    lat = packet["latitude"]
    lng = packet["longitude"]
    speed = packet["speed_kmh"]
    fuel = packet["fuel_or_battery_level"]
    event_epoch = _parse_iso_ts(packet.get("timestamp"))
    now_iso = datetime.now(timezone.utc).isoformat()

    prev_state = state.get(
        vid,
        {
            "zones": set(),
            "prev_speed": speed,
            "prev_fuel": fuel,
            "speed_window": [],
            "dwell_started_at": None,
            "dwell_alerted": False,
        },
    )
    prev_zones = set(prev_state.get("zones", set()))
    prev_speed = float(prev_state.get("prev_speed", speed))
    prev_fuel = float(prev_state.get("prev_fuel", fuel))
    speed_window = list(prev_state.get("speed_window", []))
    dwell_started_at = prev_state.get("dwell_started_at")
    dwell_alerted = bool(prev_state.get("dwell_alerted", False))

    speed_window.append(speed)
    if len(speed_window) > ROLLING_WINDOW_SIZE:
        speed_window = speed_window[-ROLLING_WINDOW_SIZE:]
    rolling_avg = round(sum(speed_window) / len(speed_window), 1)
    peak_speed = round(max(speed_window), 1)

    inside_geofences: List[Dict[str, str]] = []
    current_zones = set()
    alerts: List[Dict[str, Any]] = []
    primary_event_type = "TELEMETRY_ENRICHED"
    vname = packet.get("vehicle_name", vid)

    for zone in zones:
        if point_in_bbox(lat, lng, zone["bbox"]) and point_in_polygon(lat, lng, zone["polygon"]):
            gid = zone["geofence_id"]
            current_zones.add(gid)
            inside_geofences.append(
                {
                    "geofence_id": gid,
                    "geofence_name": zone["geofence_name"],
                    "category": zone["category"],
                }
            )
            if gid not in prev_zones:
                primary_event_type = "GEOFENCE_ENTRY"
                is_restricted = zone["category"] == "restricted"
                alerts.append(
                    {
                        "alert_id": f"geo-in-{uuid.uuid4().hex[:8]}",
                        "type": "geofence_breach",
                        "severity": "critical" if is_restricted else "medium",
                        "geofence_id": gid,
                        "geofence_name": zone["geofence_name"],
                        "message": (
                            f"RESTRICTED ZONE BREACH: {vname} entered {zone['geofence_name']}"
                            if is_restricted
                            else f"{vname} entered {zone['geofence_name']}"
                        ),
                        "timestamp": now_iso,
                    }
                )

    for exited_gid in prev_zones - current_zones:
        exited_zone = next((z for z in zones if z["geofence_id"] == exited_gid), None)
        if exited_zone:
            primary_event_type = "GEOFENCE_EXIT"
            alerts.append(
                {
                    "alert_id": f"geo-out-{uuid.uuid4().hex[:8]}",
                    "type": "geofence_breach",
                    "severity": "high",
                    "geofence_id": exited_gid,
                    "geofence_name": exited_zone["geofence_name"],
                    "message": f"{vname} exited {exited_zone['geofence_name']}",
                    "timestamp": now_iso,
                }
            )

    # Stateful dwell duration inside a zone when vehicle is stopped/idling
    dwell_seconds = 0.0
    if current_zones and speed <= 5.0:
        if dwell_started_at is None:
            dwell_started_at = event_epoch
            dwell_alerted = False
        dwell_seconds = round(max(0.0, event_epoch - float(dwell_started_at)), 1)
        if dwell_seconds >= dwell_limit and not dwell_alerted:
            dwell_alerted = True
            primary_event_type = "EXTENDED_DWELL"
            zone_ref = inside_geofences[0]
            alerts.append(
                {
                    "alert_id": f"dwl-{uuid.uuid4().hex[:8]}",
                    "type": "idle_extended",
                    "severity": "medium",
                    "geofence_id": zone_ref["geofence_id"],
                    "geofence_name": zone_ref["geofence_name"],
                    "message": f"Extended Yard Dwell ({dwell_seconds:.0f}s): {vname} stationary inside {zone_ref['geofence_name']}",
                    "timestamp": now_iso,
                }
            )
    else:
        dwell_started_at = None
        dwell_alerted = False

    if speed > 90.0:
        primary_event_type = "SPEED_VIOLATION"
        alerts.append(
            {
                "alert_id": f"spd-{uuid.uuid4().hex[:8]}",
                "type": "overspeed",
                "severity": "critical",
                "geofence_id": inside_geofences[0]["geofence_id"] if inside_geofences else None,
                "geofence_name": inside_geofences[0]["geofence_name"] if inside_geofences else None,
                "message": f"Speed Violation: {vname} clocked at {speed} km/h (limit: 90 km/h · window avg {rolling_avg} km/h)",
                "timestamp": now_iso,
            }
        )

    if prev_speed >= 45.0 and speed <= 8.0 and packet["engine_status"] == "RUNNING":
        primary_event_type = "SUDDEN_STOP"
        alerts.append(
            {
                "alert_id": f"brk-{uuid.uuid4().hex[:8]}",
                "type": "sudden_braking",
                "severity": "high",
                "geofence_id": inside_geofences[0]["geofence_id"] if inside_geofences else None,
                "geofence_name": inside_geofences[0]["geofence_name"] if inside_geofences else None,
                "message": f"Sudden Stop Anomaly: {vname} dropped from {prev_speed} to {speed} km/h",
                "timestamp": now_iso,
            }
        )

    fuel_drop = round(prev_fuel - fuel, 2)
    if fuel_drop >= 8.0 and packet["engine_status"] == "RUNNING":
        primary_event_type = "ENERGY_DROP"
        alerts.append(
            {
                "alert_id": f"nrg-{uuid.uuid4().hex[:8]}",
                "type": "battery_low",
                "severity": "high",
                "geofence_id": inside_geofences[0]["geofence_id"] if inside_geofences else None,
                "geofence_name": inside_geofences[0]["geofence_name"] if inside_geofences else None,
                "message": f"Sudden Energy Drop ({fuel_drop}%): {vname} fell from {prev_fuel}% to {fuel}%",
                "timestamp": now_iso,
            }
        )

    state[vid] = {
        "zones": current_zones,
        "prev_speed": speed,
        "prev_fuel": fuel,
        "speed_window": speed_window,
        "dwell_started_at": dwell_started_at,
        "dwell_alerted": dwell_alerted,
    }

    return {
        "event_id": f"evt-{uuid.uuid4().hex[:10]}",
        "event_type": primary_event_type,
        "vehicle_id": vid,
        "vehicle_name": vname,
        "plate_number": packet.get("plate_number", "KA-01-FG"),
        "latitude": lat,
        "longitude": lng,
        "speed_kmh": speed,
        "heading": packet["heading"],
        "fuel_or_battery_level": fuel,
        "engine_status": packet["engine_status"],
        "inside_geofences": inside_geofences,
        "window_metrics": {
            "window_size": len(speed_window),
            "rolling_avg_speed_kmh": rolling_avg,
            "peak_speed_kmh": peak_speed,
            "dwell_seconds": dwell_seconds,
        },
        "alerts": alerts,
        "processed_at": now_iso,
        "pipeline_stage": "condense_geofence_evaluator",
    }
