import { useState, useCallback } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';

export interface RealtimeStatus {
  isConnected: boolean;
  lastSync: Date;
  statusText: string;
  isMockMode: boolean;
  refresh: () => void;
}

/**
 * Event-driven sync metadata hook (no local setInterval polling).
 */
export function useRealtime(channelName: string = 'alexa_vehicle_telemetry'): RealtimeStatus {
  const [lastSync, setLastSync] = useState<Date>(() => new Date());
  const isMock = !isSupabaseConfigured();

  const refresh = useCallback(() => {
    setLastSync(new Date());
  }, []);

  return {
    isConnected: true,
    lastSync,
    statusText: isMock ? `Stream Channel (${channelName})` : `Live Channel (${channelName})`,
    isMockMode: isMock,
    refresh,
  };
}
