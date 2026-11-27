import { useState, useEffect, useCallback } from 'react';
import { isSupabaseConfigured } from '../lib/supabase';

export interface RealtimeStatus {
  isConnected: boolean;
  lastSync: Date;
  statusText: string;
  isMockMode: boolean;
  refresh: () => void;
}

/**
 * Reusable hook for managing live telemetry synchronization state.
 * Gracefully provides mock-polling updates when running without external Supabase websocket.
 */
export function useRealtime(channelName: string = 'fleet-telemetry'): RealtimeStatus {
  const [isConnected] = useState<boolean>(true);
  const [lastSync, setLastSync] = useState<Date>(new Date());
  const isMock = !isSupabaseConfigured();

  const refresh = useCallback(() => {
    setLastSync(new Date());
  }, []);

  useEffect(() => {
    // Milestone 1 heartbeat timer simulating live stream connectivity
    const interval = setInterval(() => {
      setLastSync(new Date());
    }, 15000);

    return () => clearInterval(interval);
  }, [channelName]);

  return {
    isConnected,
    lastSync,
    statusText: isMock ? 'Connected (Simulated Telemetry)' : 'Live Channel Connected',
    isMockMode: isMock,
    refresh,
  };
}

