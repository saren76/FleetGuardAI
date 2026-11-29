import { useMemo } from 'react';
import {
  useStream,
  KafkaTopic,
  TopicMessage,
  StreamMetrics,
  VehicleWindowMetrics,
} from '../context/StreamContext';
import { Alert, Coordinates, Vehicle } from '../types';

export interface RealtimeFleetOverview {
  activeVehicles: number;
  speedAnomalies: number;
  openAlerts: number;
  avgFleetSpeedKmh: number;
  fleetSafetyScore: number;
}

export interface UseRealtimeFleetReturn {
  vehicles: Vehicle[];
  breadcrumbs: Record<string, Coordinates[]>;
  alerts: Alert[];
  isLiveCondenseStream: boolean;
  isBridgeConnected: boolean;
  isSandboxMode: boolean;
  isReconnecting: boolean;
  connectionNote: string | null;
  streamStatusLabel: 'Live Condense Stream' | 'Simulated Sandbox Mode';
  lastEventAt: string | null;
  streamRunning: boolean;
  emitHz: number;
  condenseDedupEnabled: boolean;
  topicOffsets: Record<KafkaTopic, number>;
  messages: TopicMessage[];
  metrics: StreamMetrics;
  geofenceCounts: Record<string, number>;
  windowMetrics: Record<string, VehicleWindowMetrics>;
  overview: RealtimeFleetOverview;
  resolveAlert: (id: string, resolutionAction?: string) => Promise<void>;
  toggleSandboxFallback: () => void;
  reconnectStream: () => Promise<void>;
  toggleStream: () => Promise<void>;
  setStreamHz: (hz: number) => Promise<void>;
  toggleCondenseDedup: () => Promise<void>;
  injectAnomaly: (type: 'overspeed' | 'geofence_breach' | 'sudden_braking') => Promise<void>;
}

/**
 * Pure event-driven hook consuming live streaming data from the external
 * Kafka / Condense bridge (`alexa_vehicle_telemetry` & `alexa_geofence_alerts`)
 * with graceful fallback to Simulated Sandbox Mode when disconnected.
 */
export function useRealtimeFleet(): UseRealtimeFleetReturn {
  const {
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
    windowMetrics,
    resolveAlert,
    toggleSandboxFallback,
    reconnectStream,
    toggleStream,
    setStreamHz,
    toggleCondenseDedup,
    injectStreamAnomaly,
  } = useStream();

  const isLiveCondenseStream = connected && hasActiveEvents && !sandboxFallback;
  const isSandboxMode = !isLiveCondenseStream;

  const overview = useMemo<RealtimeFleetOverview>(() => {
    const unresolved = alerts.filter((a) => !a.resolved);
    const openAlerts = unresolved.length;
    const activeList = vehicles.filter((v) => v.status === 'active');
    const activeVehicles = activeList.length;
    const liveOverspeedCount = unresolved.filter((a) => a.type === 'overspeed').length;
    const speedAnomalies = Math.max(metrics.speedAnomalies, liveOverspeedCount);

    const avgFleetSpeedKmh =
      activeList.length > 0
        ? Math.round(activeList.reduce((sum, v) => sum + v.speedKmh, 0) / activeList.length)
        : 0;

    const penalty = unresolved.reduce((acc, a) => {
      if (a.severity === 'critical') return acc + 5;
      if (a.severity === 'high') return acc + 3;
      return acc + 1.5;
    }, 0);
    const overspeedPenalty = vehicles.filter((v) => v.speedKmh > 90).length * 4;
    const fleetSafetyScore = Math.max(42, Math.min(100, Math.round(100 - penalty - overspeedPenalty)));

    return {
      activeVehicles,
      speedAnomalies,
      openAlerts,
      avgFleetSpeedKmh,
      fleetSafetyScore,
    };
  }, [vehicles, alerts, metrics.speedAnomalies]);

  return {
    vehicles,
    breadcrumbs,
    alerts,
    isLiveCondenseStream,
    isBridgeConnected: connected && !sandboxFallback,
    isSandboxMode,
    isReconnecting,
    connectionNote,
    streamStatusLabel: isLiveCondenseStream
      ? 'Live Condense Stream'
      : 'Simulated Sandbox Mode',
    lastEventAt,
    streamRunning,
    emitHz,
    condenseDedupEnabled,
    topicOffsets,
    messages,
    metrics,
    geofenceCounts,
    windowMetrics,
    overview,
    resolveAlert,
    toggleSandboxFallback,
    reconnectStream,
    toggleStream,
    setStreamHz,
    toggleCondenseDedup,
    injectAnomaly: injectStreamAnomaly,
  };
}
