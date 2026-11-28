import React, { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react';
import { useRegion } from './RegionContext';
import { gpsSimulator } from '../simulation/gpsSimulator';
import { geofenceService } from '../services/geofenceService';
import { alertService } from '../services/alertService';
import { Alert, Coordinates, Vehicle } from '../types';

export type KafkaTopic = 'alexa_vehicle_telemetry' | 'alexa_geofence_alerts';

export interface TopicMessage {
  id: string;
  topic: KafkaTopic;
  partition: number;
  offset: number;
  key: string;
  timestamp: string;
  payload: Record<string, unknown>;
}

export interface StreamMetrics {
  rawPublished: number;
  condensedPublished: number;
  dedupedDropped: number;
  geofenceEvents: number;
  speedAnomalies: number;
  criticalAlerts: number;
  compressionRatioPct: number;
  lastBatchLatencyMs: number;
  rollingAvgSpeedKmh?: number;
  peakSpeedKmh?: number;
  maxDwellSeconds?: number;
}

interface StreamContextType {
  vehicles: Vehicle[];
  breadcrumbs: Record<string, Coordinates[]>;
  alerts: Alert[];
  connected: boolean;
  hasActiveEvents: boolean;
  sandboxFallback: boolean;
  isReconnecting: boolean;
  connectionNote: string | null;
  lastEventAt: string | null;
  streamRunning: boolean;
  emitHz: number;
  condenseDedupEnabled: boolean;
  topicOffsets: Record<KafkaTopic, number>;
  messages: TopicMessage[];
  metrics: StreamMetrics;
  geofenceCounts: Record<string, number>;
  toggleSandboxFallback: () => void;
  reconnectStream: () => Promise<void>;
  resolveAlert: (id: string, resolutionAction?: string) => Promise<void>;
  toggleStream: () => Promise<void>;
  setStreamHz: (hz: number) => Promise<void>;
  toggleCondenseDedup: () => Promise<void>;
  injectStreamAnomaly: (type: 'overspeed' | 'geofence_breach' | 'sudden_braking') => Promise<void>;
}

const STREAM_BASE =
  (import.meta.env.VITE_STREAM_BRIDGE_URL as string | undefined) || 'http://127.0.0.1:8787';
const STREAM_WS_URL = import.meta.env.VITE_STREAM_WS_URL as string | undefined;

const DEFAULT_OFFSETS: Record<KafkaTopic, number> = {
  alexa_vehicle_telemetry: 0,
  alexa_geofence_alerts: 0,
};

const DEFAULT_METRICS: StreamMetrics = {
  rawPublished: 0,
  condensedPublished: 0,
  dedupedDropped: 0,
  geofenceEvents: 0,
  speedAnomalies: 0,
  criticalAlerts: 0,
  compressionRatioPct: 0,
  lastBatchLatencyMs: 0,
};

const StreamContext = createContext<StreamContextType | undefined>(undefined);

export const StreamProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { region, regionVersion } = useRegion();

  const [vehicles, setVehicles] = useState<Vehicle[]>(() => gpsSimulator.getVehicles());
  const [breadcrumbs, setBreadcrumbs] = useState<Record<string, Coordinates[]>>(() =>
    gpsSimulator.getAllBreadcrumbs()
  );
  const [alerts, setAlerts] = useState<Alert[]>([]);

  const [connected, setConnected] = useState<boolean>(false);
  const [hasActiveEvents, setHasActiveEvents] = useState<boolean>(false);
  const [sandboxFallback, setSandboxFallback] = useState<boolean>(false);
  const [isReconnecting, setIsReconnecting] = useState<boolean>(false);
  const [connectionNote, setConnectionNote] = useState<string | null>(null);
  const [connectNonce, setConnectNonce] = useState<number>(0);
  const [lastEventAt, setLastEventAt] = useState<string | null>(null);

  const [streamRunning, setStreamRunning] = useState<boolean>(true);
  const [emitHz, setEmitHz] = useState<number>(1);
  const [condenseDedupEnabled, setCondenseDedupEnabled] = useState<boolean>(true);
  const [topicOffsets, setTopicOffsets] = useState<Record<KafkaTopic, number>>(DEFAULT_OFFSETS);
  const [messages, setMessages] = useState<TopicMessage[]>([]);
  const [metrics, setMetrics] = useState<StreamMetrics>(DEFAULT_METRICS);
  const [geofenceCounts, setGeofenceCounts] = useState<Record<string, number>>({});

  const breadcrumbsRef = useRef<Record<string, Coordinates[]>>(breadcrumbs);
  breadcrumbsRef.current = breadcrumbs;

  // Sync graceful fallback demo snapshot when region changes & push region config to external bridge
  useEffect(() => {
    setVehicles(gpsSimulator.getVehicles());
    const initBreadcrumbs = gpsSimulator.getAllBreadcrumbs();
    setBreadcrumbs(initBreadcrumbs);
    alertService.getAlerts().then((initialAlerts) => setAlerts(initialAlerts));

    geofenceService.getGeofences().then((geos) => {
      if (sandboxFallback) return;
      fetch(`${STREAM_BASE}/api/region`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ region, geofences: geos }),
      }).catch(() => undefined);
    });
  }, [region, regionVersion, sandboxFallback]);

  const ingestAlertsFromMessages = useCallback(
    (incomingMsgs: TopicMessage[]) => {
      const freshAlerts: Alert[] = [];
      for (const m of incomingMsgs) {
        if (m.topic !== 'alexa_geofence_alerts') continue;
        const p = m.payload;
        const alertList = Array.isArray(p.alerts) ? (p.alerts as Record<string, unknown>[]) : [];
        for (const item of alertList) {
          const alertObj: Alert = {
            id: String(item.alert_id || m.id),
            vehicleId: String(p.vehicle_id || 'veh-001'),
            vehicleName: String(p.vehicle_name || 'Fleet Unit'),
            plateNumber: String(p.plate_number || 'KA-01-FG'),
            type:
              item.type === 'overspeed' ||
              item.type === 'sudden_braking' ||
              item.type === 'idle_extended' ||
              item.type === 'battery_low' ||
              item.type === 'route_deviation'
                ? item.type
                : 'geofence_breach',
            severity:
              item.severity === 'critical'
                ? 'critical'
                : item.severity === 'high'
                ? 'high'
                : item.severity === 'low'
                ? 'low'
                : 'medium',
            message: String(item.message || 'Condense geofence/anomaly alert'),
            timestamp: 'Just now',
            resolved: false,
            location: {
              lat: Number(p.latitude || region.lat),
              lng: Number(p.longitude || region.lng),
              address: String(item.geofence_name || region.name),
            },
          };
          alertService.pushLiveAlert(alertObj);
          freshAlerts.push(alertObj);
        }
      }

      if (freshAlerts.length > 0) {
        setAlerts((prev) => {
          const existingIds = new Set(prev.map((a) => a.id));
          const deduped = freshAlerts.filter((a) => !existingIds.has(a.id));
          return deduped.length > 0 ? [...deduped, ...prev].slice(0, 60) : prev;
        });
      }
    },
    [region.lat, region.lng, region.name]
  );

  const applyLiveFrame = useCallback(
    (data: Record<string, unknown>) => {
      const nowIso = new Date().toISOString();
      gpsSimulator.pause();
      setConnected(true);
      setHasActiveEvents(true);
      setIsReconnecting(false);
      setConnectionNote(null);
      setLastEventAt(nowIso);

      if (typeof data.streamRunning === 'boolean') setStreamRunning(data.streamRunning);
      if (typeof data.emitHz === 'number') setEmitHz(data.emitHz);
      if (typeof data.condenseDedupEnabled === 'boolean') {
        setCondenseDedupEnabled(data.condenseDedupEnabled);
      }
      if (data.topicOffsets) {
        setTopicOffsets(data.topicOffsets as Record<KafkaTopic, number>);
      }
      if (data.metrics) {
        setMetrics((m) => ({ ...m, ...(data.metrics as Partial<StreamMetrics>) }));
      }
      if (data.geofenceCounts) {
        setGeofenceCounts(data.geofenceCounts as Record<string, number>);
      }

      if (Array.isArray(data.fleet)) {
        const patches = data.fleet as Array<{
          id: string;
          lat: number;
          lng: number;
          speedKmh: number;
          headingDeg: number;
          fuelLevelPercent: number;
          odometerKm: number;
          status: Vehicle['status'];
          address: string;
        }>;
        const patchMap = new Map(patches.map((p) => [p.id, p]));

        setVehicles((prevVehicles) =>
          prevVehicles.map((v) => {
            const p = patchMap.get(v.id);
            if (!p) return v;
            return {
              ...v,
              status: p.status,
              speedKmh: p.speedKmh,
              headingDeg: p.headingDeg,
              fuelLevelPercent: p.fuelLevelPercent,
              odometerKm: p.odometerKm,
              location: {
                lat: p.lat,
                lng: p.lng,
                address: p.address,
                updated_at: nowIso,
              },
            };
          })
        );

        setBreadcrumbs((prevTrail) => {
          const nextTrail: Record<string, Coordinates[]> = { ...prevTrail };
          for (const p of patches) {
            if (p.status !== 'active') continue;
            const existing = nextTrail[p.id] ? [...nextTrail[p.id]] : [];
            const last = existing[existing.length - 1];
            if (!last || last.lat !== p.lat || last.lng !== p.lng) {
              existing.push({
                lat: p.lat,
                lng: p.lng,
                address: p.address,
                updated_at: nowIso,
              });
              if (existing.length > 24) existing.shift();
              nextTrail[p.id] = existing;
            }
          }
          return nextTrail;
        });

        gpsSimulator.applyExternalStreamFrame(patches);
      }

      if (Array.isArray(data.messages) && data.messages.length > 0) {
        const incoming = data.messages as TopicMessage[];
        ingestAlertsFromMessages(incoming);
        setMessages((prev) => [...incoming, ...prev].slice(0, 120));
      }
    },
    [ingestAlertsFromMessages]
  );

  // Pure external stream subscription (SSE or optional WebSocket); NO local setInterval timers
  useEffect(() => {
    if (sandboxFallback) {
      setConnected(false);
      setHasActiveEvents(false);
      return;
    }

    let es: EventSource | null = null;
    let ws: WebSocket | null = null;
    let disposed = false;

    if (STREAM_WS_URL) {
      try {
        ws = new WebSocket(STREAM_WS_URL);
        ws.onopen = () => {
          if (!disposed) setConnected(true);
        };
        ws.onmessage = (ev) => {
          if (disposed) return;
          try {
            const data = JSON.parse(ev.data as string) as Record<string, unknown>;
            applyLiveFrame(data);
          } catch {
            // ignore malformed frame
          }
        };
        ws.onerror = () => {
          if (!disposed) {
            setConnected(false);
            setHasActiveEvents(false);
          }
        };
        ws.onclose = () => {
          if (!disposed) {
            setConnected(false);
            setHasActiveEvents(false);
          }
        };
      } catch {
        setConnected(false);
      }
    } else {
      try {
        es = new EventSource(`${STREAM_BASE}/api/stream`);

        es.addEventListener('snapshot', (ev: MessageEvent) => {
          if (disposed) return;
          const data = JSON.parse(ev.data) as Record<string, unknown>;
          gpsSimulator.pause();
          setConnected(true);
          setIsReconnecting(false);
          if (typeof data.streamRunning === 'boolean') setStreamRunning(data.streamRunning);
          if (typeof data.emitHz === 'number') setEmitHz(data.emitHz);
          if (typeof data.condenseDedupEnabled === 'boolean') {
            setCondenseDedupEnabled(data.condenseDedupEnabled);
          }
          if (data.topicOffsets) {
            setTopicOffsets(data.topicOffsets as Record<KafkaTopic, number>);
          }
          if (data.metrics) {
            setMetrics((m) => ({ ...m, ...(data.metrics as Partial<StreamMetrics>) }));
          }
          if (data.geofenceCounts) {
            setGeofenceCounts(data.geofenceCounts as Record<string, number>);
          }
          if (Array.isArray(data.messages)) {
            setMessages(data.messages as TopicMessage[]);
            if ((data.messages as TopicMessage[]).length > 0) {
              setHasActiveEvents(true);
              setLastEventAt(new Date().toISOString());
              setConnectionNote(null);
            } else {
              setConnectionNote('Bridge connected · Waiting for Kafka/Condense telemetry');
            }
          }
        });

        es.addEventListener('telemetry', (ev: MessageEvent) => {
          if (disposed) return;
          const data = JSON.parse(ev.data) as Record<string, unknown>;
          applyLiveFrame(data);
        });

        es.onerror = () => {
          if (disposed) return;
          setConnected(false);
          setHasActiveEvents(false);
          setIsReconnecting(false);
          setConnectionNote('Bridge offline (127.0.0.1:8787) · Local sandbox active');
          es?.close();
        };
      } catch {
        setConnected(false);
        setHasActiveEvents(false);
        setIsReconnecting(false);
        setConnectionNote('Bridge offline (127.0.0.1:8787) · Local sandbox active');
      }
    }

    return () => {
      disposed = true;
      es?.close();
      ws?.close();
    };
  }, [sandboxFallback, connectNonce, applyLiveFrame]);

  const isLiveCondense = connected && hasActiveEvents && !sandboxFallback;

  // Run local sandbox fallback engine whenever no active external Condense stream is flowing
  useEffect(() => {
    if (isLiveCondense) {
      gpsSimulator.pause();
      return;
    }
    if (streamRunning) {
      gpsSimulator.setSpeedMultiplier(emitHz);
      gpsSimulator.start();
    } else {
      gpsSimulator.pause();
    }
    const unsubTick = gpsSimulator.onTick((updatedVehicles, updatedBreadcrumbs) => {
      if (connected && hasActiveEvents && !sandboxFallback) return;
      setVehicles(updatedVehicles);
      setBreadcrumbs(updatedBreadcrumbs);
    });
    return () => {
      unsubTick();
      gpsSimulator.pause();
    };
  }, [isLiveCondense, sandboxFallback, connected, hasActiveEvents, streamRunning, emitHz]);

  const toggleSandboxFallback = () => {
    setSandboxFallback((prev) => {
      const next = !prev;
      if (!next) {
        setStreamRunning(true);
        setConnectionNote('Reconnecting to stream bridge...');
        setConnectNonce((n) => n + 1);
      } else {
        setConnected(false);
        setHasActiveEvents(false);
        setConnectionNote('Simulated Sandbox Mode enabled');
      }
      return next;
    });
  };

  const reconnectStream = async () => {
    setSandboxFallback(false);
    setStreamRunning(true);
    setIsReconnecting(true);
    setConnectionNote('Checking SSE bridge on 127.0.0.1:8787...');

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    try {
      const res = await fetch(`${STREAM_BASE}/api/health`, { signal: controller.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      setConnectNonce((n) => n + 1);
    } catch {
      setConnected(false);
      setHasActiveEvents(false);
      setIsReconnecting(false);
      setConnectionNote('Bridge offline (127.0.0.1:8787) · Run npm run stream');
    } finally {
      window.clearTimeout(timer);
    }
  };

  const resolveAlert = async (id: string, resolutionAction?: string) => {
    const actionLabel = resolutionAction || 'Operator Acknowledged';
    const resolvedAt = new Date().toLocaleTimeString('en-GB');
    await alertService.resolveAlert(id, actionLabel);
    setAlerts((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, resolved: true, resolutionAction: actionLabel, resolvedAt } : a
      )
    );
  };

  const toggleStream = async () => {
    const next = !streamRunning;
    setStreamRunning(next);
    if (isLiveCondense) {
      await fetch(`${STREAM_BASE}/api/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ streamRunning: next }),
      }).catch(() => undefined);
    } else if (next) {
      gpsSimulator.setSpeedMultiplier(emitHz);
      gpsSimulator.start();
    } else {
      gpsSimulator.pause();
    }
  };

  const setStreamHz = async (hz: number) => {
    setEmitHz(hz);
    gpsSimulator.setSpeedMultiplier(hz);
    if (connected && !sandboxFallback) {
      await fetch(`${STREAM_BASE}/api/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emitHz: hz }),
      }).catch(() => undefined);
    }
  };

  const toggleCondenseDedup = async () => {
    const next = !condenseDedupEnabled;
    setCondenseDedupEnabled(next);
    if (connected && !sandboxFallback) {
      await fetch(`${STREAM_BASE}/api/control`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ condenseDedupEnabled: next }),
      }).catch(() => undefined);
    }
  };

  const injectStreamAnomaly = async (type: 'overspeed' | 'geofence_breach' | 'sudden_braking') => {
    if (isLiveCondense) {
      await fetch(`${STREAM_BASE}/api/anomaly`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ type }),
      }).catch(() => undefined);
    } else {
      const alert = gpsSimulator.triggerAnomaly(type);
      if (alert) {
        alertService.pushLiveAlert(alert);
        setAlerts((prev) => [alert, ...prev]);
        setMetrics((m) => ({
          ...m,
          criticalAlerts: m.criticalAlerts + 1,
          speedAnomalies: type === 'overspeed' ? m.speedAnomalies + 1 : m.speedAnomalies,
        }));
      }
    }
  };

  return (
    <StreamContext.Provider
      value={{
        vehicles,
        breadcrumbs,
        alerts,
        connected,
        hasActiveEvents,
        sandboxFallback,
        isReconnecting,
        connectionNote,
        lastEventAt,
        streamRunning,
        emitHz,
        condenseDedupEnabled,
        topicOffsets,
        messages,
        metrics,
        geofenceCounts,
        toggleSandboxFallback,
        reconnectStream,
        resolveAlert,
        toggleStream,
        setStreamHz,
        toggleCondenseDedup,
        injectStreamAnomaly,
      }}
    >
      {children}
    </StreamContext.Provider>
  );
};

export const useStream = (): StreamContextType => {
  const ctx = useContext(StreamContext);
  if (!ctx) throw new Error('useStream must be used within a StreamProvider');
  return ctx;
};
