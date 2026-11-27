import React, { createContext, useContext, useState, useCallback } from 'react';
import { DEFAULT_REGION, FleetRegion, PRESET_REGIONS } from '../services/regionService';
import { gpsSimulator } from '../simulation/gpsSimulator';
import { geofenceService } from '../services/geofenceService';
import { alertService } from '../services/alertService';
import { aiService } from '../services/aiService';

interface RegionContextType {
  region: FleetRegion;
  presetRegions: FleetRegion[];
  selectRegion: (next: FleetRegion) => void;
  regionVersion: number;
}

const RegionContext = createContext<RegionContextType | undefined>(undefined);

export const RegionProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [region, setRegion] = useState<FleetRegion>(DEFAULT_REGION);
  const [regionVersion, setRegionVersion] = useState<number>(0);

  const selectRegion = useCallback((next: FleetRegion) => {
    gpsSimulator.setRegion(next);
    geofenceService.setRegion(next);
    alertService.setRegion(next);
    aiService.setRegion(next);
    setRegion(next);
    setRegionVersion((v) => v + 1);
  }, []);

  return (
    <RegionContext.Provider
      value={{
        region,
        presetRegions: PRESET_REGIONS,
        selectRegion,
        regionVersion,
      }}
    >
      {children}
    </RegionContext.Provider>
  );
};

export const useRegion = (): RegionContextType => {
  const ctx = useContext(RegionContext);
  if (!ctx) {
    throw new Error('useRegion must be used within a RegionProvider');
  }
  return ctx;
};

