import { useState, useEffect, useCallback } from 'react';
import { Vehicle, Coordinates, Alert } from '../types';
import { gpsSimulator } from '../simulation/gpsSimulator';

export interface UseGpsSimulationReturn {
  vehicles: Vehicle[];
  breadcrumbs: Record<string, Coordinates[]>;
  isRunning: boolean;
  speedMultiplier: number;
  recentSimAlert: Alert | null;
  toggleSimulation: () => void;
  startSimulation: () => void;
  pauseSimulation: () => void;
  resetSimulation: () => void;
  setSpeedMultiplier: (multiplier: number) => void;
  triggerAnomaly: (type: 'overspeed' | 'geofence_breach' | 'sudden_braking') => Alert | null;
}

export function useGpsSimulation(): UseGpsSimulationReturn {
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => gpsSimulator.getVehicles());
  const [breadcrumbs, setBreadcrumbs] = useState<Record<string, Coordinates[]>>(() =>
    gpsSimulator.getAllBreadcrumbs()
  );
  const [isRunning, setIsRunning] = useState<boolean>(() => gpsSimulator.isRunning());
  const [speedMultiplier, setMultiplierState] = useState<number>(() =>
    gpsSimulator.getSpeedMultiplier()
  );
  const [recentSimAlert, setRecentSimAlert] = useState<Alert | null>(null);

  useEffect(() => {
    // Listen to continuous telemetry ticks
    const unsubscribeTick = gpsSimulator.onTick((updatedVehicles, updatedBreadcrumbs) => {
      setVehicles(updatedVehicles);
      setBreadcrumbs(updatedBreadcrumbs);
      setIsRunning(gpsSimulator.isRunning());
    });

    // Listen to real-time simulation alerts
    const unsubscribeAlert = gpsSimulator.onAlert((newAlert) => {
      setRecentSimAlert(newAlert);
    });

    return () => {
      unsubscribeTick();
      unsubscribeAlert();
    };
  }, []);

  const toggleSimulation = useCallback(() => {
    const nextState = gpsSimulator.toggle();
    setIsRunning(nextState);
  }, []);

  const startSimulation = useCallback(() => {
    gpsSimulator.start();
    setIsRunning(true);
  }, []);

  const pauseSimulation = useCallback(() => {
    gpsSimulator.pause();
    setIsRunning(false);
  }, []);

  const resetSimulation = useCallback(() => {
    gpsSimulator.reset();
    setVehicles(gpsSimulator.getVehicles());
    setBreadcrumbs(gpsSimulator.getAllBreadcrumbs());
    setIsRunning(false);
    setRecentSimAlert(null);
  }, []);

  const setSpeedMultiplier = useCallback((multiplier: number) => {
    gpsSimulator.setSpeedMultiplier(multiplier);
    setMultiplierState(multiplier);
  }, []);

  const triggerAnomaly = useCallback(
    (type: 'overspeed' | 'geofence_breach' | 'sudden_braking') => {
      return gpsSimulator.triggerAnomaly(type);
    },
    []
  );

  return {
    vehicles,
    breadcrumbs,
    isRunning,
    speedMultiplier,
    recentSimAlert,
    toggleSimulation,
    startSimulation,
    pauseSimulation,
    resetSimulation,
    setSpeedMultiplier,
    triggerAnomaly,
  };
}

