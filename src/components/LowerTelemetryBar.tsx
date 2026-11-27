import React, { useState, useRef, useEffect } from 'react';
import {
  Zap,
  Clock,
  Gauge,
  Droplet,
  Send,
  CheckCircle2,
  Radio,
  MapPin,
  ChevronDown,
} from 'lucide-react';
import { Vehicle } from '../types';
import { useRegion } from '../context/RegionContext';
import { gpsSimulator } from '../simulation/gpsSimulator';

interface LowerTelemetryBarProps {
  vehicle: Vehicle;
  onDispatch?: (vehicle: Vehicle, destination: string) => void;
  onLocate?: (vehicle: Vehicle) => void;
}

export const LowerTelemetryBar: React.FC<LowerTelemetryBarProps> = ({
  vehicle,
  onDispatch,
  onLocate,
}) => {
  const { region } = useRegion();
  const [dispatchOpen, setDispatchOpen] = useState(false);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);
  const dispatchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dispatchRef.current && !dispatchRef.current.contains(e.target as Node)) {
        setDispatchOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const handleConfirmDispatch = (hubName: string, hubIdx: number) => {
    const updated = gpsSimulator.dispatchVehicle(vehicle.id, hubName, hubIdx);
    setDispatchOpen(false);
    setDispatchStatus(`Dispatched ${vehicle.name.split(' ')[0]} → ${hubName}`);
    if (updated) {
      onDispatch?.(updated, hubName);
    }
    window.setTimeout(() => {
      setDispatchStatus(null);
    }, 3500);
  };

  const nextDistM = gpsSimulator.getNextWaypointDistanceMeters(vehicle.id);
  const distDisplay =
    nextDistM >= 1000
      ? `${(nextDistM / 1000).toFixed(2)} km`
      : `${nextDistM.toLocaleString()} m`;

  const fuelLiters = (vehicle.fuelLevelPercent * 0.58).toFixed(1);
  const engineHours = (3200 + parseInt(vehicle.id.replace(/\D/g, '') || '1') * 312.4).toFixed(1);
  const odometerKm = vehicle.odometerKm.toLocaleString();
  const powerOutput = (vehicle.status === 'active' ? 280 + vehicle.speedKmh * 0.85 : 18.4).toFixed(1);
  const loadPct = vehicle.status === 'active' ? Math.min(98, Math.round(48 + vehicle.speedKmh * 0.52)) : 8;

  return (
    <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl p-4 shadow-sm select-none transition-colors w-full">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3.5 border-b border-[#D3DED8] dark:border-[#1B2D32]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] flex items-center justify-center font-bold shrink-0 border border-[#37D4C4]/30">
            <Radio className="h-4 w-4 animate-pulse" />
          </div>
          <div>
            <span className="font-mono text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] font-semibold tracking-wider uppercase block">
              CORRIDOR TELEMETRY · {region.name.toUpperCase()}
            </span>
            <div className="text-sm font-bold text-[#0D1B1E] dark:text-[#E8F0EC] flex flex-wrap items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full shrink-0 ${
                  vehicle.status === 'active'
                    ? 'bg-[#0E8F55] dark:bg-[#5EE0A0]'
                    : vehicle.status === 'idle'
                    ? 'bg-[#FFB800]'
                    : 'bg-[#FF6A4D]'
                }`}
              />
              <span>{vehicle.name}</span>
              <span className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] font-normal">
                ({vehicle.plateNumber})
              </span>
              {onLocate && (
                <button
                  type="button"
                  onClick={() => onLocate(vehicle)}
                  title="Center map on this vehicle"
                  className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/35 hover:bg-[#37D4C4] hover:text-[#091113] transition-colors cursor-pointer"
                >
                  Track
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5 sm:gap-7">
          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#4A5F5A] dark:text-[#97ACA6]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#37D4C4]" />
              <span>Waypoint Dist</span>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-[#0D1B1E] dark:text-[#E8F0EC] font-mono tracking-tight mt-0.5">
              {distDisplay}
            </div>
            <div className="text-[9px] font-mono text-[#0E8F55] dark:text-[#5EE0A0] font-semibold">
              Live GPS Sync
            </div>
          </div>

          <div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-[#4A5F5A] dark:text-[#97ACA6]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#5EE0A0]" />
              <span>Eco Efficiency</span>
            </div>
            <div className="text-sm sm:text-base font-extrabold text-[#0E8F55] dark:text-[#5EE0A0] font-mono tracking-tight mt-0.5">
              {region.analysis.ecoEfficiency}
            </div>
            <div className="text-[9px] font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
              Eco Index Mode
            </div>
          </div>
        </div>

        <div className="relative" ref={dispatchRef}>
          <button
            type="button"
            onClick={() => setDispatchOpen((o) => !o)}
            className="px-4 py-2 rounded-xl bg-[#FFB800] hover:brightness-105 text-[#1A1300] font-display text-sm tracking-wider uppercase font-bold shadow-sm flex items-center gap-2 transition-all active:scale-95 cursor-pointer shrink-0"
          >
            <Send className="h-3.5 w-3.5" />
            <span>Dispatch Unit</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {dispatchOpen && (
            <div className="absolute right-0 bottom-full mb-2 w-64 bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-xl shadow-2xl p-2 z-50 space-y-1">
              <div className="px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-[#4A5F5A] dark:text-[#97ACA6]">
                Dispatch {vehicle.name.split(' ')[0]} to Hub
              </div>
              {region.hubNames.map((hub, idx) => (
                <button
                  key={hub}
                  type="button"
                  onClick={() => handleConfirmDispatch(hub, idx)}
                  className="w-full text-left px-2.5 py-2 rounded-lg text-xs text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4] shrink-0" />
                  <span className="truncate font-medium">{hub}</span>
                </button>
              ))}
            </div>
          )}

          {dispatchStatus && (
            <div className="absolute right-0 top-11 z-50 bg-[#111D21] text-[#E8F0EC] text-xs font-mono px-3 py-1.5 rounded-xl border border-[#5EE0A0]/50 shadow-xl flex items-center gap-2 whitespace-nowrap">
              <CheckCircle2 className="h-4 w-4 text-[#5EE0A0] shrink-0" />
              <span>{dispatchStatus}</span>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3 w-full">
        <div className="bg-[#EDF2EE] dark:bg-[#0D181B] p-3 rounded-xl border border-[#BFCDC6] dark:border-[#1B2D32] transition-colors">
          <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span>Engine Hours</span>
            <Clock className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4] shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[#0D1B1E] dark:text-[#E8F0EC] font-mono tracking-tight">
            {engineHours}h
          </div>
          <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5 truncate">
            Operations Log
          </div>
        </div>

        <div className="bg-[#EDF2EE] dark:bg-[#0D181B] p-3 rounded-xl border border-[#BFCDC6] dark:border-[#1B2D32] transition-colors">
          <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span>Odometer</span>
            <Gauge className="h-3.5 w-3.5 text-[#855000] dark:text-[#FFB800] shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[#0D1B1E] dark:text-[#E8F0EC] font-mono tracking-tight">
            {odometerKm} km
          </div>
          <div className="text-[10px] text-[#0E8F55] dark:text-[#5EE0A0] font-semibold mt-0.5 truncate">
            Verified {region.platePrefix} Trip
          </div>
        </div>

        <div className="bg-[#EDF2EE] dark:bg-[#0D181B] p-3 rounded-xl border border-[#BFCDC6] dark:border-[#1B2D32] transition-colors">
          <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span>Fuel Remaining</span>
            <Droplet className="h-3.5 w-3.5 text-[#855000] dark:text-[#FFB800] shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[#0D1B1E] dark:text-[#E8F0EC] font-mono tracking-tight">
            {fuelLiters}L
          </div>
          <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5 truncate">
            Tank: {vehicle.fuelLevelPercent}%
          </div>
        </div>

        <div className="bg-[#EDF2EE] dark:bg-[#0D181B] p-3 rounded-xl border border-[#BFCDC6] dark:border-[#1B2D32] transition-colors">
          <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span>Power Rating</span>
            <Zap className="h-3.5 w-3.5 text-[#0E8F55] dark:text-[#5EE0A0] shrink-0" />
          </div>
          <div className="text-base sm:text-lg font-bold text-[#0D1B1E] dark:text-[#E8F0EC] font-mono tracking-tight">
            {powerOutput} kW
          </div>
          <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5 truncate">
            {loadPct}% Load Output
          </div>
        </div>
      </div>
    </div>
  );
};
