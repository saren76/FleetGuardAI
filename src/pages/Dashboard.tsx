import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Activity, Gauge, ShieldAlert, Layers } from 'lucide-react';
import { RealFleetMap } from '../components/RealFleetMap';
import {
  VehicleListDrawer,
  DriverStatusFilter,
  matchesDriverStatusFilter,
} from '../components/VehicleListDrawer';
import { LowerTelemetryBar } from '../components/LowerTelemetryBar';
import { RightSidebarPanels } from '../components/RightSidebarPanels';
import { SimulationController } from '../components/SimulationController';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import { geofenceService } from '../services/geofenceService';
import { useRegion } from '../context/RegionContext';
import { gpsSimulator } from '../simulation/gpsSimulator';
import { Geofence, Vehicle } from '../types';

interface DashboardProps {
  onNavigateTab?: (tab: string) => void;
  selectedVehicleId?: string;
  focusTimestamp?: number;
  onSelectVehicleId?: (id: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onNavigateTab,
  selectedVehicleId: externalSelectedId,
  focusTimestamp,
  onSelectVehicleId,
}) => {
  const { region, regionVersion } = useRegion();
  const {
    vehicles,
    breadcrumbs,
    isLiveCondenseStream,
    streamStatusLabel,
    streamRunning,
    emitHz,
    metrics,
    overview,
    toggleStream,
    setStreamHz,
    reconnectStream,
    injectAnomaly,
  } = useRealtimeFleet();

  const [localSelectedVehicleId, setLocalSelectedVehicleId] = useState<string>('veh-001');
  const [localFocusTimestamp, setLocalFocusTimestamp] = useState<number>(0);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [statusFilter, setStatusFilter] = useState<DriverStatusFilter>('all');
  const [selectedCorridorIdx, setSelectedCorridorIdx] = useState<number | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);

  const activeSelectedId = externalSelectedId || localSelectedVehicleId;
  const effectiveFocusTimestamp = Math.max(focusTimestamp || 0, localFocusTimestamp);

  useEffect(() => {
    geofenceService.getGeofences().then((res) => setGeofences(res));
    setSelectedCorridorIdx(null);
  }, [regionVersion]);

  const selectedVehicle =
    vehicles.find((v) => v.id === activeSelectedId) || vehicles[0];

  const handleSelectVehicle = (vehicle: Vehicle) => {
    setLocalSelectedVehicleId(vehicle.id);
    setLocalFocusTimestamp(Date.now());
    onSelectVehicleId?.(vehicle.id);
  };

  const handleStatusFilterChange = (nextFilter: DriverStatusFilter) => {
    setStatusFilter(nextFilter);
    if (nextFilter !== 'all') {
      const firstMatch = vehicles.find((v) => matchesDriverStatusFilter(v, nextFilter));
      if (firstMatch) {
        handleSelectVehicle(firstMatch);
      }
    }
  };

  const highlightedCorridor =
    selectedCorridorIdx !== null
      ? {
          name: region.corridors[selectedCorridorIdx] || region.corridors[0],
          waypoints: gpsSimulator.getCorridorWaypoints(selectedCorridorIdx),
        }
      : null;

  const mapVehicles =
    statusFilter === 'all'
      ? vehicles
      : vehicles.filter((v) => matchesDriverStatusFilter(v, statusFilter));

  return (
    <div className="flex flex-col gap-3.5 select-none w-full">
      <SimulationController
        isRunning={streamRunning}
        speedMultiplier={emitHz}
        isLiveStream={isLiveCondenseStream}
        onToggle={() => void toggleStream()}
        onReset={reconnectStream}
        onSetMultiplier={(hz) => void setStreamHz(hz)}
        onTriggerAnomaly={(type) => {
          void injectAnomaly(type);
          onNavigateTab?.('alerts');
        }}
      />

      {/* Regional Fleet Analysis Strip + Live Stream Metrics */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-sm transition-colors">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#FFB800]/20 text-[#855000] dark:text-[#FFC933] border border-[#FFB800]/40">
              {region.scope} analysis
            </span>
            <span className="text-xs font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
              {region.displayName}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab?.('pipeline')}
              className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full border cursor-pointer ${
                isLiveCondenseStream
                  ? 'bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border-[#5EE0A0]/35'
                  : 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFC933] border-[#FFB800]/40'
              }`}
            >
              {streamStatusLabel}
            </button>
          </div>
          <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] mt-1 truncate">
            {region.analysis.summary}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono shrink-0">
          <div className="flex items-center gap-1.5">
            <Activity className="h-3.5 w-3.5 text-[#0E8F55] dark:text-[#5EE0A0]" />
            <span className="text-[#4A5F5A] dark:text-[#97ACA6]">Active Vehicles:</span>
            <span className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
              {overview.activeVehicles}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-[#855000] dark:text-[#FFB800]" />
            <span className="text-[#4A5F5A] dark:text-[#97ACA6]">Speed Anomalies:</span>
            <span className="font-bold text-[#855000] dark:text-[#FFB800]">
              {overview.speedAnomalies}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#4A5F5A] dark:text-[#97ACA6]">Safety Score:</span>
            <span
              className={`font-bold ${
                overview.fleetSafetyScore >= 85
                  ? 'text-[#0E8F55] dark:text-[#5EE0A0]'
                  : 'text-[#855000] dark:text-[#FFB800]'
              }`}
            >
              {overview.fleetSafetyScore}%
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab?.('alerts')}
            className="flex items-center gap-1.5 cursor-pointer hover:underline"
          >
            <ShieldAlert className="h-3.5 w-3.5 text-[#C93216] dark:text-[#FF6A4D]" />
            <span className="text-[#4A5F5A] dark:text-[#97ACA6]">Open Alerts:</span>
            <span className="font-bold text-[#C93216] dark:text-[#FF6A4D]">
              {overview.openAlerts}
            </span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3.5 items-start">
        <div className="xl:col-span-3 rounded-2xl overflow-hidden shadow-sm border border-[#BFCDC6] dark:border-[#25393F] h-[780px]">
          <VehicleListDrawer
            vehicles={vehicles}
            selectedVehicleId={activeSelectedId}
            onSelectVehicle={handleSelectVehicle}
            statusFilter={statusFilter}
            onClearFilter={() => setStatusFilter('all')}
          />
        </div>

        <div className="xl:col-span-6 flex flex-col gap-3.5">
          <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl px-4 py-3 flex items-center justify-between shadow-sm transition-colors">
            <div className="flex items-center gap-3">
              <h1 className="font-display text-xl font-bold uppercase tracking-wide text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-2.5">
                <span>Real Time</span>
                <span className="text-[11px] font-mono font-medium normal-case text-[#4A5F5A] dark:text-[#97ACA6]">
                  {region.name} Fleet Matrix
                </span>
              </h1>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigateTab?.('pipeline')}
                title="Open Condense & Kafka Stream Inspector"
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E3EAE5] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#FFB800] text-xs font-mono text-[#0D1B1E] dark:text-[#E8F0EC] cursor-pointer transition-colors"
              >
                <Layers className="h-3.5 w-3.5 text-[#855000] dark:text-[#FFB800]" />
                <span>
                  {isLiveCondenseStream ? 'Condense SSE' : 'Sandbox'}: {metrics.condensedPublished}
                </span>
              </button>
              <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#E3EAE5] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-xs font-mono text-[#4A5F5A] dark:text-[#97ACA6] max-w-[200px]">
                <MapPin className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4] shrink-0" />
                <span className="truncate">
                  {selectedCorridorIdx !== null
                    ? region.corridors[selectedCorridorIdx]
                    : region.corridors[0]}
                </span>
              </div>
              <div
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-mono font-semibold ${
                  isLiveCondenseStream
                    ? 'bg-[#0E8F55]/10 dark:bg-[#5EE0A0]/10 border-[#0E8F55]/30 dark:border-[#5EE0A0]/30 text-[#0E8F55] dark:text-[#5EE0A0]'
                    : 'bg-[#FFB800]/15 border-[#FFB800]/40 text-[#855000] dark:text-[#FFC933]'
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    isLiveCondenseStream
                      ? 'bg-[#0E8F55] dark:bg-[#5EE0A0] animate-ping'
                      : 'bg-[#FFB800]'
                  }`}
                />
                <span>{isLiveCondenseStream ? 'Live GPS' : 'Sandbox'}</span>
              </div>
            </div>
          </div>

          <div className="w-full" ref={mapWrapperRef}>
            <RealFleetMap
              vehicles={mapVehicles.length > 0 ? mapVehicles : vehicles}
              geofences={geofences}
              breadcrumbs={breadcrumbs}
              selectedVehicleId={activeSelectedId}
              focusTimestamp={effectiveFocusTimestamp}
              highlightedCorridor={highlightedCorridor}
              onSelectVehicle={handleSelectVehicle}
              className="h-[490px] xl:h-[510px]"
            />
          </div>

          <LowerTelemetryBar
            vehicle={selectedVehicle}
            onLocate={(v) => {
              handleSelectVehicle(v);
              mapWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            onDispatch={(v) => {
              handleSelectVehicle(v);
              mapWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
          />
        </div>

        <div className="xl:col-span-3">
          <RightSidebarPanels
            vehicles={vehicles}
            statusFilter={statusFilter}
            onStatusFilterChange={handleStatusFilterChange}
            selectedCorridorIdx={selectedCorridorIdx}
            onSelectCorridor={(idx) => {
              setSelectedCorridorIdx(idx);
              mapWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            onSelectVehicle={(v) => {
              handleSelectVehicle(v);
              mapWrapperRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }}
            onOpenInsights={() => onNavigateTab?.('insights')}
          />
        </div>
      </div>
    </div>
  );
};
