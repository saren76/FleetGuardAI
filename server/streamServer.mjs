import http from 'node:http';
import crypto from 'node:crypto';

const PORT = Number(process.env.STREAM_PORT || 8787);
const HOST = process.env.STREAM_HOST || '127.0.0.1';
const PASSIVE_MODE = process.env.BRIDGE_PASSIVE_MODE === 'true';

// Configure 2026 Hackathon ACL-Compliant Prefixed Topics
const INPUT_TOPIC = process.env.KAFKA_INPUT_TOPIC || 'alexa_vehicle_telemetry';
const ALERTS_TOPIC = process.env.KAFKA_ALERTS_TOPIC || 'alexa_geofence_alerts';
const TOPICS = [INPUT_TOPIC, ALERTS_TOPIC];

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function hashPartition(key, numPartitions = 3) {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return h % numPartitions;
}

let activeRegion = {
  id: 'bengaluru-in',
  name: 'Bengaluru',
  platePrefix: 'KA',
  lat: 12.9716,
  lng: 77.5946,
  spanDeg: 0.14,
  corridors: [
    'NICE Ring Road Expressway',
    'Outer Ring Road & KR Puram',
    'Airport Expressway NH-44',
  ],
  hubNames: [
    'Peenya Industrial Zone',
    'Electronic City Hub',
    'Whitefield ICD Depot',
    'BLR Airport Cargo Terminal',
  ],
};

let activeGeofences = [
  { id: 'geo-01', name: 'Peenya Industrial Manufacturing Zone', category: 'depot', center: { lat: 13.03, lng: 77.52 }, radiusMeters: 4200 },
  { id: 'geo-02', name: 'Electronic City Tech & Logistics Hub', category: 'waypoint', center: { lat: 12.845, lng: 77.665 }, radiusMeters: 4800 },
  { id: 'geo-03', name: 'Whitefield & ITPL ICD Container Depot', category: 'customer', center: { lat: 12.985, lng: 77.74 }, radiusMeters: 3800 },
  { id: 'geo-04', name: 'BLR Airport Cargo Terminal Devanahalli', category: 'restricted', center: { lat: 13.1986, lng: 77.7066 }, radiusMeters: 5200 },
];

function createInitialFleet(region) {
  const s = region.spanDeg;
  const p = region.platePrefix || 'KA';
  const isBlr = region.id === 'bengaluru-in';
  const fleetTemplates = [
    { id: 'veh-001', name: 'Tata Prima 5530.S #101', plate: `${p}-01-EA-8921`, status: 'active', engine_status: 'RUNNING', speed: 74, fuel: 78, bat: 96, odo: 142850, driver: 'Manjunath Gowda', lat: isBlr ? 12.915 : region.lat + s * 0.35, lng: isBlr ? 77.585 : region.lng - s * 0.45 },
    { id: 'veh-002', name: 'Ashok Leyland AVTR 4220 #104', plate: `${p}-03-MG-3419`, status: 'active', engine_status: 'RUNNING', speed: 82, fuel: 64, bat: 94, odo: 98400, driver: 'Raghavendra Rao', lat: isBlr ? 13.015 : region.lat + s * 0.15, lng: isBlr ? 77.685 : region.lng + s * 0.45 },
    { id: 'veh-003', name: 'Tata Ace EV Delivery King', plate: `${p}-05-EV-5512`, status: 'idle', engine_status: 'IDLE', speed: 0, fuel: 52, bat: 91, odo: 38210, driver: 'Chethan Kumar', lat: isBlr ? 12.935 : region.lat - s * 0.1, lng: isBlr ? 77.625 : region.lng + s * 0.12 },
    { id: 'veh-004', name: 'BharatBenz 3528C Heavy Hauler #209', plate: `${p}-51-KW-7102`, status: 'active', engine_status: 'RUNNING', speed: 68, fuel: 82, bat: 98, odo: 184500, driver: 'Syed Farooq', lat: isBlr ? 13.145 : region.lat + s * 0.55, lng: isBlr ? 77.655 : region.lng + s * 0.25 },
    { id: 'veh-005', name: 'Mahindra Treo Zor Electric', plate: `${p}-04-EV-8830`, status: 'maintenance', engine_status: 'MAINTENANCE', speed: 0, fuel: 88, bat: 79, odo: 28940, driver: 'Deepa Murthy', lat: isBlr ? 12.99 : region.lat + s * 0.05, lng: isBlr ? 77.555 : region.lng - s * 0.2 },
    { id: 'veh-006', name: 'Eicher Pro 6028 Cargo #312', plate: `${p}-53-PB-4421`, status: 'active', engine_status: 'RUNNING', speed: 65, fuel: 58, bat: 92, odo: 165400, driver: 'Venkatesh Prasad', lat: isBlr ? 12.975 : region.lat - s * 0.18, lng: isBlr ? 77.695 : region.lng + s * 0.35 },
    { id: 'veh-007', name: 'Force Traveller Delivery Van', plate: `${p}-02-RP-6192`, status: 'idle', engine_status: 'IDLE', speed: 0, fuel: 68, bat: 95, odo: 71200, driver: 'Anand Kulkarni', lat: isBlr ? 13.03 : region.lat + s * 0.4, lng: isBlr ? 77.52 : region.lng - s * 0.48 },
    { id: 'veh-008', name: 'Mahindra Blazo X 49 #405', plate: `${p}-50-MK-9011`, status: 'active', engine_status: 'RUNNING', speed: 76, fuel: 71, bat: 94, odo: 138600, driver: 'Divya Ramesh', lat: isBlr ? 12.845 : region.lat - s * 0.4, lng: isBlr ? 77.665 : region.lng + s * 0.42 },
  ];

  return fleetTemplates.map((t, i) => {
    const waypoints = [
      { lat: t.lat, lng: t.lng, address: region.hubNames[i % region.hubNames.length] },
      { lat: region.lat + (i % 2 === 0 ? 0.25 : -0.25) * s, lng: region.lng + (i % 3 === 0 ? -0.35 : 0.35) * s, address: region.corridors[i % region.corridors.length] },
      { lat: region.lat + (i % 2 === 0 ? -0.4 : 0.4) * s, lng: region.lng + (i % 2 === 0 ? 0.45 : -0.45) * s, address: region.hubNames[(i + 1) % region.hubNames.length] },
    ];
    return {
      ...t,
      heading: (i * 47) % 360,
      waypoints,
      wpIdx: 0,
      progress: 0.1,
      forward: true,
    };
  });
}

let fleet = createInitialFleet(activeRegion);

const topicOffsets = {
  [INPUT_TOPIC]: 0,
  [ALERTS_TOPIC]: 0,
};
const topicMessages = [];
const sseClients = new Set();

let streamRunning = true;
let emitHz = 1;
let condenseDedupEnabled = true;
const lastCondenseState = new Map();
const insideZones = new Map();
const prevSpeeds = new Map();

const metrics = {
  rawPublished: 0,
  condensedPublished: 0,
  dedupedDropped: 0,
  geofenceEvents: 0,
  speedAnomalies: 0,
  criticalAlerts: 0,
  lastBatchLatencyMs: 1.2,
  rollingAvgSpeedKmh: 0,
  peakSpeedKmh: 0,
  maxDwellSeconds: 0,
};

function publishToTopic(topic, key, payload) {
  const offset = topicOffsets[topic]++;
  const partition = hashPartition(key || 'fleet', 3);
  const msg = {
    id: `${topic}-${offset}`,
    topic,
    partition,
    offset,
    key,
    timestamp: new Date().toISOString(),
    payload,
  };
  topicMessages.unshift(msg);
  if (topicMessages.length > 120) topicMessages.pop();
  return msg;
}

function broadcastEvent(eventName, data) {
  const frame = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(frame);
    } catch {
      sseClients.delete(res);
    }
  }
}

function processInputPacket(rawPacket, generatedMessages) {
  const vid = rawPacket.vehicle_id;
  const lat = Number(rawPacket.latitude);
  const lng = Number(rawPacket.longitude);
  const speed = Number(rawPacket.speed_kmh);
  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();

  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return;
  }

  // Condense deduplication check
  const prev = lastCondenseState.get(vid);
  if (condenseDedupEnabled && prev) {
    const movedM = haversineMeters(prev.lat, prev.lng, lat, lng);
    if (movedM < 8 && Math.abs(prev.speed - speed) < 2 && nowMs - prev.ts < 5000) {
      metrics.dedupedDropped++;
      return;
    }
  }
  lastCondenseState.set(vid, { lat, lng, speed, ts: nowMs });
  metrics.condensedPublished++;

  const prevSet = insideZones.get(vid) || new Set();
  const nextSet = new Set();
  const insideGeofences = [];
  const alerts = [];
  let eventType = 'TELEMETRY_ENRICHED';

  for (const geo of activeGeofences) {
    const dist = haversineMeters(lat, lng, geo.center.lat, geo.center.lng);
    if (dist <= geo.radiusMeters) {
      nextSet.add(geo.id);
      insideGeofences.push({
        geofence_id: geo.id,
        geofence_name: geo.name,
        category: geo.category,
      });
      if (!prevSet.has(geo.id)) {
        metrics.geofenceEvents++;
        eventType = 'GEOFENCE_ENTRY';
        const isRestricted = geo.category === 'restricted';
        if (isRestricted) metrics.criticalAlerts++;
        alerts.push({
          alert_id: `geo-in-${crypto.randomUUID().slice(0, 8)}`,
          type: 'geofence_breach',
          severity: isRestricted ? 'critical' : 'medium',
          geofence_id: geo.id,
          geofence_name: geo.name,
          message: isRestricted
            ? `RESTRICTED ZONE BREACH: ${rawPacket.vehicle_name || vid} entered ${geo.name}`
            : `${rawPacket.vehicle_name || vid} entered ${geo.name}`,
          timestamp: nowIso,
        });
      }
    } else if (prevSet.has(geo.id)) {
      metrics.geofenceEvents++;
      eventType = 'GEOFENCE_EXIT';
      alerts.push({
        alert_id: `geo-out-${crypto.randomUUID().slice(0, 8)}`,
        type: 'geofence_breach',
        severity: 'high',
        geofence_id: geo.id,
        geofence_name: geo.name,
        message: `${rawPacket.vehicle_name || vid} exited ${geo.name}`,
        timestamp: nowIso,
      });
    }
  }
  insideZones.set(vid, nextSet);

  const prevSpeed = prevSpeeds.get(vid) ?? speed;
  if (speed > 90) {
    metrics.speedAnomalies++;
    metrics.criticalAlerts++;
    eventType = 'SPEED_VIOLATION';
    alerts.push({
      alert_id: `spd-${crypto.randomUUID().slice(0, 8)}`,
      type: 'overspeed',
      severity: 'critical',
      geofence_id: insideGeofences[0]?.geofence_id || null,
      geofence_name: insideGeofences[0]?.geofence_name || null,
      message: `Speed Violation: ${rawPacket.vehicle_name || vid} clocked at ${speed} km/h (limit: 90 km/h)`,
      timestamp: nowIso,
    });
  } else if (prevSpeed >= 45 && speed <= 8 && rawPacket.engine_status === 'RUNNING') {
    metrics.criticalAlerts++;
    eventType = 'SUDDEN_STOP';
    alerts.push({
      alert_id: `brk-${crypto.randomUUID().slice(0, 8)}`,
      type: 'sudden_braking',
      severity: 'high',
      geofence_id: insideGeofences[0]?.geofence_id || null,
      geofence_name: insideGeofences[0]?.geofence_name || null,
      message: `Sudden Stop Anomaly: Speed dropped from ${prevSpeed} to ${speed} km/h`,
      timestamp: nowIso,
    });
  }
  prevSpeeds.set(vid, speed);

  const outputPayload = {
    event_id: `evt-${crypto.randomUUID().slice(0, 10)}`,
    event_type: eventType,
    vehicle_id: vid,
    vehicle_name: rawPacket.vehicle_name || vid,
    plate_number: rawPacket.plate_number || 'KA-01-FG',
    latitude: lat,
    longitude: lng,
    speed_kmh: speed,
    heading: rawPacket.heading,
    fuel_or_battery_level: rawPacket.fuel_or_battery_level,
    engine_status: rawPacket.engine_status,
    inside_geofences: insideGeofences,
    alerts,
    processed_at: nowIso,
    pipeline_stage: 'condense_geofence_evaluator',
  };

  generatedMessages.push(publishToTopic(ALERTS_TOPIC, vid, outputPayload));
}

function computeGeofenceCounts() {
  const counts = {};
  for (const geo of activeGeofences) counts[geo.id] = 0;
  for (const geoSet of insideZones.values()) {
    for (const gid of geoSet) {
      if (counts[gid] !== undefined) counts[gid]++;
    }
  }
  return counts;
}

function buildMetricsPayload() {
  return {
    ...metrics,
    compressionRatioPct:
      metrics.rawPublished > 0
        ? Number(((metrics.dedupedDropped / metrics.rawPublished) * 100).toFixed(1))
        : 0,
  };
}

function toFleetPatchFromEvent(evt, fallbackAddress) {
  const lat = Number(evt.latitude);
  const lng = Number(evt.longitude);
  const speed = Number(evt.speed_kmh || 0);
  const heading = Number(evt.heading || 0);
  const fuel = Number(evt.fuel_or_battery_level || 70);
  const status =
    evt.engine_status === 'RUNNING'
      ? 'active'
      : evt.engine_status === 'MAINTENANCE'
      ? 'maintenance'
      : 'idle';
  const existing = fleet.find((f) => f.id === evt.vehicle_id);
  const nextOdo = existing ? Math.round(existing.odo + speed / 3600) : 120000;
  if (existing) {
    existing.lat = lat;
    existing.lng = lng;
    existing.speed = speed;
    existing.heading = heading;
    existing.fuel = fuel;
    existing.odo = nextOdo;
    existing.status = status;
    existing.address = fallbackAddress;
  }
  return {
    id: evt.vehicle_id,
    lat,
    lng,
    speedKmh: speed,
    headingDeg: heading,
    fuelLevelPercent: fuel,
    odometerKm: nextOdo,
    status,
    address: fallbackAddress,
  };
}

function runTick() {
  if (!streamRunning) return;
  const tStart = performance.now();
  const generatedMessages = [];

  for (const v of fleet) {
    if (v.status === 'active') {
      const fromWp = v.waypoints[v.wpIdx];
      let nextIdx = v.forward ? v.wpIdx + 1 : v.wpIdx - 1;
      if (nextIdx >= v.waypoints.length) {
        v.forward = false;
        nextIdx = v.wpIdx - 1;
      } else if (nextIdx < 0) {
        v.forward = true;
        nextIdx = v.wpIdx + 1;
      }
      const toWp = v.waypoints[nextIdx];
      v.progress += 0.035;
      const t = Math.min(1, v.progress);
      v.lat = Number((fromWp.lat + (toWp.lat - fromWp.lat) * t).toFixed(6));
      v.lng = Number((fromWp.lng + (toWp.lng - fromWp.lng) * t).toFixed(6));
      v.heading = Math.round(
        ((Math.atan2(toWp.lng - fromWp.lng, toWp.lat - fromWp.lat) * 180) / Math.PI + 360) % 360
      );
      v.speed = Math.max(38, Math.min(94, Math.round(v.speed + (Math.random() - 0.48) * 4)));
      v.odo = Math.round(v.odo + (v.speed / 3600) * (1 / emitHz) * 2);
      v.fuel = Math.max(5, Number((v.fuel - 0.01).toFixed(2)));
      v.address = toWp.address;
      if (v.progress >= 1) {
        v.progress = 0;
        v.wpIdx = nextIdx;
      }
    }

    const rawPacket = {
      vehicle_id: v.id,
      latitude: v.lat,
      longitude: v.lng,
      speed_kmh: v.speed,
      heading: v.heading,
      fuel_or_battery_level: v.fuel,
      engine_status: v.engine_status,
      timestamp: new Date().toISOString(),
      plate_number: v.plate,
      vehicle_name: v.name,
      driver_name: v.driver,
    };
    metrics.rawPublished++;
    generatedMessages.push(publishToTopic(INPUT_TOPIC, v.id, rawPacket));
    processInputPacket(rawPacket, generatedMessages);
  }

  metrics.lastBatchLatencyMs = Number((performance.now() - tStart).toFixed(2));

  broadcastEvent('telemetry', {
    region: activeRegion,
    streamRunning,
    emitHz,
    condenseDedupEnabled,
    metrics: buildMetricsPayload(),
    topicOffsets,
    fleet: fleet.map((v) => ({
      id: v.id,
      lat: v.lat,
      lng: v.lng,
      speedKmh: v.speed,
      headingDeg: v.heading,
      fuelLevelPercent: v.fuel,
      odometerKm: v.odo,
      status: v.status,
      address: v.address || activeRegion.name,
    })),
    geofenceCounts: computeGeofenceCounts(),
    messages: generatedMessages,
  });
}

let loopTimer = null;
function scheduleLoop() {
  if (loopTimer) clearInterval(loopTimer);
  if (PASSIVE_MODE) return;
  loopTimer = setInterval(runTick, Math.round(1000 / emitHz));
}
scheduleLoop();

function readJsonBody(req) {
  return new Promise((resolve) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${HOST}:${PORT}`);

  if (url.pathname === '/api/health') {
    sendJson(res, 200, {
      ok: true,
      service: 'fleetguard-alexa-condense-bridge',
      passiveMode: PASSIVE_MODE,
      topics: TOPICS,
      topicOffsets,
      metrics: buildMetricsPayload(),
      streamRunning,
      emitHz,
    });
    return;
  }

  if (url.pathname === '/api/topics') {
    sendJson(res, 200, {
      topics: TOPICS,
      offsets: topicOffsets,
      messages: topicMessages.slice(0, 60),
      metrics: buildMetricsPayload(),
    });
    return;
  }

  // Direct ingestion endpoint for standalone Python telemetry_producer.py
  if (req.method === 'POST' && url.pathname === '/api/telemetry') {
    const packet = await readJsonBody(req);
    const generated = [];
    if (packet && packet.vehicle_id) {
      metrics.rawPublished++;
      generated.push(publishToTopic(INPUT_TOPIC, packet.vehicle_id, packet));
      processInputPacket(packet, generated);
      broadcastEvent('telemetry', {
        region: activeRegion,
        streamRunning,
        emitHz,
        condenseDedupEnabled,
        metrics: buildMetricsPayload(),
        topicOffsets,
        geofenceCounts: computeGeofenceCounts(),
        fleet: [toFleetPatchFromEvent(packet, activeRegion.name)],
        messages: generated,
      });
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  // Condense Webhook / HTTP Sink endpoint receiving alexa_geofence_alerts events
  if (req.method === 'POST' && url.pathname === '/api/condense-sink') {
    const evt = await readJsonBody(req);
    if (!streamRunning) {
      sendJson(res, 200, { ok: true, paused: true });
      return;
    }
    if (evt && evt.vehicle_id) {
      const msg = publishToTopic(ALERTS_TOPIC, evt.vehicle_id, evt);
      metrics.condensedPublished++;
      if (PASSIVE_MODE && metrics.rawPublished < metrics.condensedPublished) {
        metrics.rawPublished = metrics.condensedPublished;
      }

      const evtZones = new Set(
        Array.isArray(evt.inside_geofences)
          ? evt.inside_geofences.map((g) => String(g.geofence_id || '')).filter(Boolean)
          : []
      );
      insideZones.set(evt.vehicle_id, evtZones);

      const alertList = Array.isArray(evt.alerts) ? evt.alerts : [];
      if (alertList.length > 0) {
        for (const a of alertList) {
          if (a.type === 'overspeed') metrics.speedAnomalies++;
          if (a.type === 'geofence_breach') metrics.geofenceEvents++;
          if (a.severity === 'critical' || a.severity === 'high') metrics.criticalAlerts++;
        }
      } else {
        if (evt.event_type === 'SPEED_VIOLATION') {
          metrics.speedAnomalies++;
          metrics.criticalAlerts++;
        }
        if (evt.event_type === 'GEOFENCE_ENTRY' || evt.event_type === 'GEOFENCE_EXIT') {
          metrics.geofenceEvents++;
        }
      }

      if (evt.window_metrics && typeof evt.window_metrics === 'object') {
        const wm = evt.window_metrics;
        if (typeof wm.rolling_avg_speed_kmh === 'number') {
          metrics.rollingAvgSpeedKmh = wm.rolling_avg_speed_kmh;
        }
        if (typeof wm.peak_speed_kmh === 'number') {
          metrics.peakSpeedKmh = wm.peak_speed_kmh;
        }
        if (typeof wm.dwell_seconds === 'number') {
          metrics.maxDwellSeconds = wm.dwell_seconds;
        }
      }

      if (evt.processed_at) {
        const diffMs = Math.abs(Date.now() - Date.parse(String(evt.processed_at)));
        if (Number.isFinite(diffMs) && diffMs < 60000) {
          metrics.lastBatchLatencyMs = Number(Math.max(0.4, diffMs).toFixed(1));
        }
      }

      const address = evt.inside_geofences?.[0]?.geofence_name || activeRegion.name;
      broadcastEvent('telemetry', {
        topicOffsets,
        metrics: buildMetricsPayload(),
        geofenceCounts: computeGeofenceCounts(),
        fleet: [toFleetPatchFromEvent(evt, address)],
        messages: [msg],
      });
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  if (url.pathname === '/api/stream') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
      'Access-Control-Allow-Origin': '*',
    });
    res.write(
      `event: snapshot\ndata: ${JSON.stringify({
        region: activeRegion,
        streamRunning,
        emitHz,
        condenseDedupEnabled,
        metrics: buildMetricsPayload(),
        geofenceCounts: computeGeofenceCounts(),
        topicOffsets,
        messages: topicMessages.slice(0, 40),
      })}\n\n`
    );
    sseClients.add(res);
    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/control') {
    const body = await readJsonBody(req);
    if (typeof body.streamRunning === 'boolean') streamRunning = body.streamRunning;
    if (typeof body.emitHz === 'number' && [1, 2, 5].includes(body.emitHz)) {
      emitHz = body.emitHz;
      scheduleLoop();
    }
    if (typeof body.condenseDedupEnabled === 'boolean') {
      condenseDedupEnabled = body.condenseDedupEnabled;
    }
    sendJson(res, 200, { ok: true, streamRunning, emitHz, condenseDedupEnabled });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/region') {
    const body = await readJsonBody(req);
    if (body.region) {
      activeRegion = body.region;
      fleet = createInitialFleet(activeRegion);
      lastCondenseState.clear();
      insideZones.clear();
      prevSpeeds.clear();
    }
    if (Array.isArray(body.geofences)) {
      activeGeofences = body.geofences;
    }
    sendJson(res, 200, { ok: true, region: activeRegion.name, geofences: activeGeofences.length });
    return;
  }

  if (req.method === 'POST' && url.pathname === '/api/anomaly') {
    const body = await readJsonBody(req);
    streamRunning = true;
    const target = fleet.find((v) => v.status === 'active') || fleet[0];
    if (target) {
      if (body.type === 'overspeed') target.speed = 108;
      if (body.type === 'geofence_breach') {
        const restricted =
          activeGeofences.find((g) => g.category === 'restricted') ||
          activeGeofences[activeGeofences.length - 1];
        target.lat = restricted?.center?.lat ?? 13.1965;
        target.lng = restricted?.center?.lng ?? 77.704;
      }
      if (body.type === 'sudden_braking') target.speed = 5;
      const generated = [];
      const packet = {
        vehicle_id: target.id,
        latitude: target.lat,
        longitude: target.lng,
        speed_kmh: target.speed,
        heading: target.heading,
        fuel_or_battery_level: target.fuel,
        engine_status: 'RUNNING',
        timestamp: new Date().toISOString(),
        plate_number: target.plate,
        vehicle_name: target.name,
      };
      processInputPacket(packet, generated);
      broadcastEvent('telemetry', {
        streamRunning,
        forceApply: true,
        topicOffsets,
        metrics: buildMetricsPayload(),
        geofenceCounts: computeGeofenceCounts(),
        fleet: [toFleetPatchFromEvent(packet, `${activeRegion.name} Corridor`)],
        messages: generated,
      });
    }
    sendJson(res, 200, { ok: true });
    return;
  }

  sendJson(res, 404, { error: 'Not found' });
});

server.listen(PORT, HOST, () => {
  console.log(`[FleetGuard Bridge] Listening on http://${HOST}:${PORT} (topics: ${TOPICS.join(', ')})`);
});
