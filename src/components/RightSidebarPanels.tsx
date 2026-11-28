import React, { useState } from 'react';
import {
  UserCheck,
  Zap,
  Gauge,
  Navigation,
  ChevronDown,
  Sparkles,
  MapPin,
  ArrowRight,
  Wrench,
} from 'lucide-react';
import { useRegion } from '../context/RegionContext';
import { Vehicle } from '../types';
import { DriverStatusFilter, matchesDriverStatusFilter } from './VehicleListDrawer';

interface RightSidebarPanelsProps {
  vehicles?: Vehicle[];
  statusFilter?: DriverStatusFilter;
  onStatusFilterChange?: (filter: DriverStatusFilter) => void;
  selectedCorridorIdx?: number | null;
  onSelectCorridor?: (idx: number) => void;
  onSelectVehicle?: (vehicle: Vehicle) => void;
  onOpenInsights?: () => void;
}

export const RightSidebarPanels: React.FC<RightSidebarPanelsProps> = ({
  vehicles = [],
  statusFilter = 'all',
  onStatusFilterChange,
  selectedCorridorIdx = 0,
  onSelectCorridor,
  onSelectVehicle,
  onOpenInsights,
}) => {
  const { region } = useRegion();
  const [expandedCorridor, setExpandedCorridor] = useState<number | null>(0);
  const [activeNodeIdx, setActiveNodeIdx] = useState<number>(5);
  const [showMaintList, setShowMaintList] = useState<boolean>(false);

  const enRouteCount = vehicles.filter((v) =>
    matchesDriverStatusFilter(v, 'en_route')
  ).length;
  const idleCount = vehicles.filter((v) =>
    matchesDriverStatusFilter(v, 'idle')
  ).length;
  const offlineCount = vehicles.filter((v) =>
    matchesDriverStatusFilter(v, 'offline')
  ).length;
  const delayedCount = vehicles.filter((v) =>
    matchesDriverStatusFilter(v, 'delayed')
  ).length;

  const maintenanceDueUnits = [...vehicles]
    .sort((a, b) => a.batteryHealthPercent - b.batteryHealthPercent)
    .slice(0, 3);

  const toggleDriverFilter = (target: Exclude<DriverStatusFilter, 'all'>) => {
    const next = statusFilter === target ? 'all' : target;
    onStatusFilterChange?.(next);
  };

  const handleCorridorClick = (idx: number) => {
    setExpandedCorridor((prev) => (prev === idx ? null : idx));
    onSelectCorridor?.(idx);
  };

  const fallbackVelocities = vehicles.slice(0, 8);
  const selectedBarIdx =
    fallbackVelocities.length > 0 ? Math.min(activeNodeIdx, fallbackVelocities.length - 1) : 0;
  const activeUnit = fallbackVelocities[selectedBarIdx];
  const activeNodeVal = activeUnit ? Math.round(activeUnit.fuelLevelPercent) : 75;
  const activeNodeSpeed = activeUnit ? Math.round(activeUnit.speedKmh) : 64;

  return (
    <div className="flex flex-col gap-3.5 select-none w-full">
      {/* 1. Route Optimization */}
      <div
        onClick={() => onOpenInsights?.()}
        title="Click to open AI Route Optimization insights"
        className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#37D4C4] rounded-2xl p-4 shadow-sm transition-colors cursor-pointer"
      >
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4]" />
            Route Optimization
          </span>
          <div className="text-right">
            <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] font-mono block">
              Est. Savings
            </span>
            <span className="text-xs font-bold text-[#0E8F55] dark:text-[#5EE0A0] font-mono">
              {region.analysis.estimatedMonthlySavings}
            </span>
          </div>
        </div>

        <div className="w-full h-16 relative">
          <svg viewBox="0 0 240 70" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="waveGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#37D4C4" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#37D4C4" stopOpacity="0.0" />
              </linearGradient>
            </defs>
            <path
              d="M 0 50 Q 30 20, 60 25 T 120 15 T 180 35 T 240 20 L 240 70 L 0 70 Z"
              fill="url(#waveGrad)"
            />
            <path
              d="M 0 50 Q 30 20, 60 25 T 120 15 T 180 35 T 240 20"
              fill="none"
              stroke="#37D4C4"
              strokeWidth="2.5"
            />
            <circle cx="60" cy="25" r="3.5" fill="#5EE0A0" />
            <circle cx="120" cy="15" r="3.5" fill="#FFB800" />
            <circle cx="180" cy="35" r="3.5" fill="#37D4C4" />
          </svg>
        </div>
      </div>

      {/* 2. Driver Performance (Live Filter Buttons) */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl p-4 shadow-sm transition-colors">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4]" />
            Driver Performance
          </span>
          <span className="text-[10px] text-[#0E8F55] dark:text-[#5EE0A0] font-mono font-bold">
            {region.analysis.onTimeRate} On Time
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <button
            type="button"
            onClick={() => toggleDriverFilter('en_route')}
            className={`p-2 rounded-xl font-semibold flex items-center justify-between transition-all cursor-pointer ${
              statusFilter === 'en_route'
                ? 'bg-[#37D4C4] text-[#091113] font-bold shadow-sm ring-2 ring-[#37D4C4]/40'
                : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F]'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5" />
              <span>En Route</span>
            </span>
            <span className="font-mono text-[10px] opacity-85">{enRouteCount}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDriverFilter('idle')}
            className={`p-2 rounded-xl font-semibold flex items-center justify-between transition-all cursor-pointer ${
              statusFilter === 'idle'
                ? 'bg-[#FFB800] text-[#1A1300] font-bold shadow-sm ring-2 ring-[#FFB800]/40'
                : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F]'
            }`}
          >
            <span>On Staging</span>
            <span className="font-mono text-[10px] opacity-85">{idleCount}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDriverFilter('offline')}
            className={`p-2 rounded-xl font-semibold flex items-center justify-between transition-all cursor-pointer ${
              statusFilter === 'offline'
                ? 'bg-[#25393F] text-[#E8F0EC] font-bold ring-2 ring-[#37D4C4]/40'
                : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#4A5F5A] dark:text-[#97ACA6] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F]'
            }`}
          >
            <span>Offline</span>
            <span className="font-mono text-[10px] opacity-85">{offlineCount}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleDriverFilter('delayed')}
            className={`p-2 rounded-xl font-semibold flex items-center justify-between transition-all cursor-pointer ${
              statusFilter === 'delayed'
                ? 'bg-[#FF6A4D] text-[#091113] font-bold shadow-sm ring-2 ring-[#FF6A4D]/40'
                : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#C93216] dark:text-[#FF6A4D] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F]'
            }`}
          >
            <span>Delayed</span>
            <span className="font-mono text-[10px] opacity-85">{delayedCount}</span>
          </button>
        </div>

        <p className="mt-2 text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
          {statusFilter === 'all'
            ? 'Click a status pill to filter vehicles on the list & map.'
            : 'Click again to clear filter and show all units.'}
        </p>
      </div>

      {/* 3. Regional Route Corridors (Interactive Expand + Map Highlight) */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl p-4 shadow-sm space-y-2 transition-colors">
        <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#0D1B1E] dark:text-[#E8F0EC] block mb-2">
          {region.name} Route Corridors
        </span>

        {region.corridors.map((corridor, idx) => {
          const isSelected = selectedCorridorIdx === idx;
          const isExpanded = expandedCorridor === idx;
          const originHub = region.hubNames[idx % region.hubNames.length];
          const destHub = region.hubNames[(idx + 1) % region.hubNames.length];
          const estAvg = Math.max(36, region.analysis.avgSpeedKmh + (idx === 0 ? 6 : idx === 1 ? -4 : 2));

          return (
            <div
              key={corridor}
              className={`rounded-xl border transition-all overflow-hidden ${
                isSelected
                  ? 'bg-[#E3EAE5] dark:bg-[#172A2F] border-[#FFB800]'
                  : 'bg-[#EDF2EE] dark:bg-[#0D181B] border-[#BFCDC6] dark:border-[#1B2D32] hover:border-[#37D4C4]'
              }`}
            >
              <button
                type="button"
                onClick={() => handleCorridorClick(idx)}
                className={`w-full p-2.5 text-xs flex items-center justify-between gap-2 cursor-pointer text-left ${
                  isSelected
                    ? 'text-[#855000] dark:text-[#FFC933] font-semibold'
                    : 'text-[#0D1B1E] dark:text-[#E8F0EC]'
                }`}
              >
                <span className="truncate">{corridor}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-75 shrink-0 transition-transform duration-200 ${
                    isExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isExpanded && (
                <div className="px-2.5 pb-2.5 pt-1 border-t border-[#D3DED8] dark:border-[#25393F] text-[11px] space-y-1.5">
                  <div className="flex items-center gap-1.5 text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                    <MapPin className="h-3 w-3 text-[#0A7F75] dark:text-[#37D4C4] shrink-0" />
                    <span className="truncate">
                      {originHub} → {destHub}
                    </span>
                  </div>
                  <div className="flex items-center justify-between font-mono text-[10px]">
                    <span className="text-[#0E8F55] dark:text-[#5EE0A0]">
                      Avg {estAvg} km/h · Active
                    </span>
                    <button
                      type="button"
                      onClick={() => onSelectCorridor?.(idx)}
                      className="text-[#855000] dark:text-[#FFB800] font-bold flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      <span>Highlight Map</span>
                      <ArrowRight className="h-2.5 w-2.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4. Fuel & Activity Histogram (Interactive Bars) */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl p-4 shadow-sm transition-colors">
        <div className="flex items-center justify-between mb-1">
          <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
            <Zap className="h-3.5 w-3.5 text-[#0E8F55] dark:text-[#5EE0A0]" />
            Fuel Flow &amp; Velocity
          </span>
          <span className="text-[10px] text-[#0A7F75] dark:text-[#37D4C4] font-mono font-semibold">
            Live {region.countryCode}
          </span>
        </div>
        <div className="text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] mb-1 truncate">
          {activeUnit ? activeUnit.plateNumber : `Unit #${selectedBarIdx + 1}`}:{' '}
          <b className="text-[#0D1B1E] dark:text-[#E8F0EC]">{activeNodeVal}%</b> fuel ·{' '}
          <b
            className={
              activeNodeSpeed > 90
                ? 'text-[#C93216] dark:text-[#FF6A4D]'
                : 'text-[#0E8F55] dark:text-[#5EE0A0]'
            }
          >
            {activeNodeSpeed} km/h
          </b>
        </div>

        <div className="h-20 w-full flex items-end gap-1.5 pt-2">
          {(fallbackVelocities.length > 0 ? fallbackVelocities : []).map((u, i) => {
            const isActive = i === selectedBarIdx;
            const barHeight = Math.max(12, Math.min(100, Math.round(u.fuelLevelPercent)));
            const isSpeeding = u.speedKmh > 90;
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  setActiveNodeIdx(i);
                  onSelectVehicle?.(u);
                }}
                onMouseEnter={() => setActiveNodeIdx(i)}
                className="flex-1 h-full flex items-end group cursor-pointer border-0 bg-transparent p-0"
                title={`${u.name}: ${Math.round(u.fuelLevelPercent)}% fuel · ${Math.round(u.speedKmh)} km/h`}
              >
                <div
                  className={`w-full rounded-sm transition-all ${
                    isSpeeding
                      ? 'bg-[#FF6A4D] ring-1 ring-[#FF6A4D]'
                      : isActive
                      ? 'bg-[#FFB800] ring-1 ring-[#FFB800]'
                      : 'bg-gradient-to-t from-[#37D4C4] via-[#5EE0A0] to-[#FFB800] opacity-75 group-hover:opacity-100'
                  }`}
                  style={{ height: `${barHeight}%`, minHeight: '6px' }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* 5. Maintenance Schedule Gauge (Interactive Expandable List) */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl p-4 shadow-sm transition-colors">
        <button
          type="button"
          onClick={() => setShowMaintList((s) => !s)}
          className="w-full flex items-center justify-between mb-1 cursor-pointer text-left"
        >
          <span className="font-mono text-xs font-semibold uppercase tracking-wide text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
            <Gauge className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4]" />
            Maintenance Schedule
          </span>
          <span className="text-xs font-bold text-[#0E8F55] dark:text-[#5EE0A0] font-mono flex items-center gap-1">
            <span>92% Optimal</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showMaintList ? 'rotate-180' : ''}`}
            />
          </span>
        </button>

        <div
          onClick={() => setShowMaintList((s) => !s)}
          className="relative w-full h-16 flex items-center justify-center overflow-hidden cursor-pointer"
        >
          <svg viewBox="0 0 160 90" className="w-36 h-20">
            <path
              d="M 20 80 A 60 60 0 0 1 140 80"
              fill="none"
              stroke="currentColor"
              className="text-[#BFCDC6] dark:text-[#25393F]"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <path
              d="M 20 80 A 60 60 0 0 1 128 42"
              fill="none"
              stroke="url(#arcGrad)"
              strokeWidth="10"
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="arcGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#37D4C4" />
                <stop offset="100%" stopColor="#FFB800" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute bottom-1 text-center">
            <span className="text-xs font-extrabold text-[#0D1B1E] dark:text-[#E8F0EC] font-mono">
              {maintenanceDueUnits.length} Units Due
            </span>
          </div>
        </div>

        {showMaintList && maintenanceDueUnits.length > 0 && (
          <div className="mt-2 pt-2 border-t border-[#D3DED8] dark:border-[#1B2D32] space-y-1.5">
            {maintenanceDueUnits.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => onSelectVehicle?.(u)}
                className="w-full p-2 rounded-lg bg-[#EDF2EE] dark:bg-[#0D181B] hover:border-[#FFB800] border border-transparent flex items-center justify-between text-[11px] cursor-pointer text-left"
              >
                <span className="flex items-center gap-1.5 truncate font-semibold text-[#0D1B1E] dark:text-[#E8F0EC]">
                  <Wrench className="h-3 w-3 text-[#FFB800] shrink-0" />
                  <span className="truncate">{u.name.split(' ')[0]} {u.name.split(' ')[1]}</span>
                </span>
                <span className="font-mono text-[10px] text-[#C93216] dark:text-[#FF6A4D] shrink-0">
                  {u.batteryHealthPercent}% SOH
                </span>
              </button>
            ))}
            {onOpenInsights && (
              <button
                type="button"
                onClick={onOpenInsights}
                className="w-full py-1.5 text-center text-[11px] font-mono font-bold text-[#0A7F75] dark:text-[#37D4C4] hover:underline cursor-pointer"
              >
                Open AI Diagnostics →
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
