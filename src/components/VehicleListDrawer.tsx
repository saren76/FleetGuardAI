import React from 'react';
import { Truck, Navigation, AlertTriangle, CheckCircle2, X } from 'lucide-react';
import { Vehicle } from '../types';
import { useRegion } from '../context/RegionContext';

export type DriverStatusFilter = 'all' | 'en_route' | 'idle' | 'offline' | 'delayed';

interface VehicleListDrawerProps {
  vehicles: Vehicle[];
  selectedVehicleId: string;
  onSelectVehicle: (vehicle: Vehicle) => void;
  statusFilter?: DriverStatusFilter;
  onClearFilter?: () => void;
}

export function matchesDriverStatusFilter(
  v: Vehicle,
  filter: DriverStatusFilter
): boolean {
  if (filter === 'all') return true;
  if (filter === 'en_route') return v.status === 'active';
  if (filter === 'idle') return v.status === 'idle';
  if (filter === 'offline') return v.status === 'offline';
  if (filter === 'delayed') {
    return (
      v.status === 'maintenance' ||
      (v.currentRoute !== undefined && v.currentRoute.progressPercent < 30)
    );
  }
  return true;
}

const FILTER_LABELS: Record<Exclude<DriverStatusFilter, 'all'>, string> = {
  en_route: 'En Route',
  idle: 'On Staging',
  offline: 'Offline',
  delayed: 'Delayed / Maint',
};

export const VehicleListDrawer: React.FC<VehicleListDrawerProps> = ({
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
  statusFilter = 'all',
  onClearFilter,
}) => {
  const { region } = useRegion();
  const visibleVehicles = vehicles.filter((v) =>
    matchesDriverStatusFilter(v, statusFilter)
  );

  return (
    <div className="w-full bg-[#F7FAF7] dark:bg-[#111D21] flex flex-col justify-between p-3.5 select-none shrink-0 h-full overflow-hidden transition-colors">
      <div>
        <div className="flex items-center justify-between pb-3 mb-2 border-b border-[#D3DED8] dark:border-[#1B2D32]">
          <h3 className="font-mono text-xs font-semibold text-[#0D1B1E] dark:text-[#E8F0EC] tracking-wider uppercase flex items-center gap-2">
            <span>Vehicles</span>
            <span className="text-[10px] font-mono text-[#0A7F75] dark:text-[#37D4C4] font-bold px-1.5 py-0.5 rounded bg-[#37D4C4]/10 border border-[#37D4C4]/30">
              {visibleVehicles.length}
            </span>
          </h3>
          <span className="text-[10px] font-mono text-[#0E8F55] dark:text-[#5EE0A0] flex items-center gap-1 font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0E8F55] dark:bg-[#5EE0A0] animate-pulse" />
            {region.platePrefix} Fleet
          </span>
        </div>

        {statusFilter !== 'all' && (
          <div className="mb-2 flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-[#FFB800]/15 border border-[#FFB800]/40 text-[11px] font-mono">
            <span className="text-[#855000] dark:text-[#FFC933] font-semibold">
              Filter: {FILTER_LABELS[statusFilter]}
            </span>
            {onClearFilter && (
              <button
                type="button"
                onClick={onClearFilter}
                className="flex items-center gap-1 text-[#0D1B1E] dark:text-[#E8F0EC] hover:text-[#FFB800] cursor-pointer"
              >
                <span>All</span>
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        )}

        <div className="space-y-1.5 overflow-y-auto max-h-[calc(100vh-230px)] pr-1">
          {visibleVehicles.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#4A5F5A] dark:text-[#97ACA6] space-y-2">
              <p>No vehicles currently in "{FILTER_LABELS[statusFilter as Exclude<DriverStatusFilter, 'all'>]}".</p>
              {onClearFilter && (
                <button
                  type="button"
                  onClick={onClearFilter}
                  className="px-3 py-1.5 rounded-lg bg-[#FFB800] text-[#1A1300] font-mono font-bold text-[11px] cursor-pointer"
                >
                  Show all vehicles
                </button>
              )}
            </div>
          ) : (
            visibleVehicles.map((v) => {
              const isSelected = selectedVehicleId === v.id;
              const isMoving = v.status === 'active';
              const isIdle = v.status === 'idle';

              const statusText = isMoving
                ? 'En Route'
                : isIdle
                ? 'On Staging'
                : 'Maintenance';

              const distanceLabel = isMoving
                ? `${Math.round(v.speedKmh * 0.45)} M`
                : isIdle
                ? '030 M'
                : '230 M';

              return (
                <div
                  key={v.id}
                  onClick={() => onSelectVehicle(v)}
                  className={`p-2.5 rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2.5 border ${
                    isSelected
                      ? 'bg-[#E3EAE5] dark:bg-[#172A2F] text-[#0D1B1E] dark:text-[#E8F0EC] border-[#FFB800] shadow-sm'
                      : 'bg-[#EDF2EE]/70 dark:bg-[#0D181B]/80 text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        isSelected
                          ? 'bg-[#FFB800] text-[#1A1300]'
                          : isMoving
                          ? 'bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4]'
                          : isIdle
                          ? 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFB800]'
                          : 'bg-[#FF6A4D]/15 text-[#C93216] dark:text-[#FF6A4D]'
                      }`}
                    >
                      {isMoving ? (
                        <Navigation className="h-3.5 w-3.5" />
                      ) : isIdle ? (
                        <Truck className="h-3.5 w-3.5" />
                      ) : (
                        <AlertTriangle className="h-3.5 w-3.5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="text-xs font-bold truncate leading-tight">
                        {v.name.split(' ')[0]} {v.name.split(' ')[1] || ''}
                      </div>
                      <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate flex items-center gap-1">
                        <span>{statusText}</span>
                        <span>•</span>
                        <span className="font-mono">
                          {v.plateNumber.split('-')[0]}-{v.plateNumber.split('-')[1]}
                        </span>
                      </div>
                    </div>
                  </div>

                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-lg shrink-0 ${
                      isSelected
                        ? 'bg-[#FFB800] text-[#1A1300]'
                        : 'bg-[#E3EAE5] dark:bg-[#172A2F] text-[#4A5F5A] dark:text-[#97ACA6]'
                    }`}
                  >
                    {distanceLabel}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      <div className="p-2.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32] text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 min-w-0">
          <CheckCircle2 className="h-3 w-3 text-[#0E8F55] dark:text-[#5EE0A0] shrink-0" />
          <span className="truncate">{region.name} Online</span>
        </span>
        <span className="text-[#0A7F75] dark:text-[#37D4C4] font-bold shrink-0">100%</span>
      </div>
    </div>
  );
};
