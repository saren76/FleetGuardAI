import React, { useState, useEffect } from 'react';
import { Geofence } from '../types';
import { geofenceService } from '../services/geofenceService';
import { RealFleetMap } from '../components/RealFleetMap';
import { VehicleCard } from '../components/VehicleCard';
import { SimulationController } from '../components/SimulationController';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import { useRegion } from '../context/RegionContext';
import { Search, Filter, Compass, Radio } from 'lucide-react';

export const Tracking: React.FC = () => {
  const { region, regionVersion } = useRegion();
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'idle' | 'maintenance'>('all');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('veh-001');

  const {
    vehicles: liveVehicles,
    breadcrumbs,
    isLiveCondenseStream,
    isBridgeConnected,
    isReconnecting,
    connectionNote,
    streamRunning,
    emitHz,
    toggleStream,
    reconnectStream,
    setStreamHz,
    injectAnomaly,
  } = useRealtimeFleet();

  useEffect(() => {
    geofenceService.getGeofences().then((res) => setGeofences(res));
  }, [regionVersion]);

  const filteredVehicles = liveVehicles.filter((v) => {
    const matchesSearch =
      v.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.plateNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      v.driver.name.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === 'all' || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const selectedVehicle =
    liveVehicles.find((v) => v.id === selectedVehicleId) || filteredVehicles[0];

  return (
    <div className="space-y-5">
      <SimulationController
        isRunning={streamRunning}
        speedMultiplier={emitHz}
        isLiveStream={isLiveCondenseStream}
        isBridgeConnected={isBridgeConnected}
        isReconnecting={isReconnecting}
        connectionNote={connectionNote}
        onToggle={() => void toggleStream()}
        onReset={() => void reconnectStream()}
        onSetMultiplier={(hz) => void setStreamHz(hz)}
        onTriggerAnomaly={(type) => void injectAnomaly(type)}
      />

      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] shadow-sm flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <h2 className="font-display text-xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
              Live Telemetry Fleet Tracking
            </h2>
            <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6]">
              Tracking {liveVehicles.length} vehicles across {region.displayName} ({region.scope}) via{' '}
              {isLiveCondenseStream ? 'Condense SSE stream' : 'Simulated Sandbox fallback'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-56">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#4A5F5A] dark:text-[#97ACA6]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plate or driver..."
              className="w-full bg-[#EDF2EE] dark:bg-[#0D181B] text-xs text-[#0D1B1E] dark:text-[#E8F0EC] placeholder-[#4A5F5A] dark:placeholder-[#97ACA6] rounded-xl pl-9 pr-3 py-2 border border-[#BFCDC6] dark:border-[#25393F] focus:outline-none focus:border-[#FFB800]"
            />
          </div>

          <div className="flex items-center gap-1 bg-[#EDF2EE] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            <Filter className="h-3.5 w-3.5 text-[#4A5F5A] dark:text-[#97ACA6] ml-2 mr-1" />
            {(['all', 'active', 'idle', 'maintenance'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setStatusFilter(filter)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold capitalize transition-colors cursor-pointer ${statusFilter === filter
                  ? 'bg-[#FFB800] text-[#1A1300]'
                  : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
                  }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 min-h-[580px]">
        <div className="lg:col-span-8 flex flex-col">
          <RealFleetMap
            vehicles={filteredVehicles}
            geofences={geofences}
            breadcrumbs={breadcrumbs}
            selectedVehicleId={selectedVehicle?.id}
            onSelectVehicle={(v) => setSelectedVehicleId(v.id)}
            className="flex-1 min-h-[520px]"
          />
        </div>

        <div className="lg:col-span-4 bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] shadow-sm p-4 flex flex-col h-[560px] transition-colors">
          <div className="flex items-center justify-between pb-3 border-b border-[#D3DED8] dark:border-[#1B2D32] mb-3">
            <span className="font-mono text-xs font-bold text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4] animate-pulse" />
              Units ({filteredVehicles.length})
            </span>
            <span className="text-[11px] text-[#0E8F55] dark:text-[#5EE0A0] font-mono font-semibold">
              {filteredVehicles.filter((v) => v.status === 'active').length} In Transit
            </span>
          </div>

          <div className="overflow-y-auto space-y-2.5 flex-1 pr-1">
            {filteredVehicles.length === 0 ? (
              <div className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] text-center py-10">
                No vehicles matched your filter.
              </div>
            ) : (
              filteredVehicles.map((vehicle) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  isSelected={selectedVehicle?.id === vehicle.id}
                  onSelect={(v) => setSelectedVehicleId(v.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
