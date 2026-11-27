import React from 'react';
import { Vehicle } from '../types';
import { Gauge, Fuel, BatteryCharging, ChevronRight, User } from 'lucide-react';

interface VehicleCardProps {
  vehicle: Vehicle;
  isSelected?: boolean;
  onSelect?: (vehicle: Vehicle) => void;
}

export const VehicleCard: React.FC<VehicleCardProps> = ({
  vehicle,
  isSelected = false,
  onSelect,
}) => {
  const getStatusBadge = () => {
    switch (vehicle.status) {
      case 'active':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border border-[#5EE0A0]/30">
            <span className="h-1.5 w-1.5 rounded-full bg-[#0E8F55] dark:bg-[#5EE0A0] animate-pulse" />
            In Transit
          </span>
        );
      case 'idle':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FFB800]/15 text-[#855000] dark:text-[#FFB800] border border-[#FFB800]/30">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FFB800]" />
            Idle
          </span>
        );
      case 'maintenance':
        return (
          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#FF6A4D]/15 text-[#C93216] dark:text-[#FF6A4D] border border-[#FF6A4D]/30">
            Maintenance
          </span>
        );
      default:
        return (
          <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-[#E3EAE5] dark:bg-[#172A2F] text-[#4A5F5A] dark:text-[#97ACA6]">
            Offline
          </span>
        );
    }
  };

  return (
    <div
      onClick={() => onSelect?.(vehicle)}
      className={`p-3.5 rounded-xl border transition-all duration-200 cursor-pointer ${
        isSelected
          ? 'bg-[#E3EAE5] dark:bg-[#172A2F] border-[#FFB800] shadow-md'
          : 'bg-[#EDF2EE] dark:bg-[#0D181B] border-[#BFCDC6] dark:border-[#1B2D32] hover:border-[#0A7F75] dark:hover:border-[#37D4C4]'
      }`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <div>
          <h4 className="text-sm font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
            {vehicle.name}
          </h4>
          <span className="text-xs font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
            {vehicle.plateNumber}
          </span>
        </div>
        <div>{getStatusBadge()}</div>
      </div>

      <div className="flex items-center justify-between text-xs py-1.5 border-t border-[#D3DED8] dark:border-[#1B2D32] mb-2 text-[#0D1B1E] dark:text-[#E8F0EC]">
        <span className="flex items-center gap-1.5 text-[#4A5F5A] dark:text-[#97ACA6]">
          <User className="h-3.5 w-3.5" />
          {vehicle.driver.name}
        </span>
        <span className="text-[11px] font-mono text-[#0A7F75] dark:text-[#37D4C4] font-semibold">
          ★ {vehicle.driver.rating.toFixed(1)}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2 py-2 px-2.5 rounded-lg bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] text-center text-xs">
        <div>
          <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] flex items-center justify-center gap-1">
            <Gauge className="h-3 w-3 text-[#0A7F75] dark:text-[#37D4C4]" /> Speed
          </span>
          <span className="font-mono font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
            {vehicle.speedKmh} km/h
          </span>
        </div>
        <div>
          <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] flex items-center justify-center gap-1">
            <Fuel className="h-3 w-3 text-[#0E8F55] dark:text-[#5EE0A0]" /> Fuel
          </span>
          <span className="font-mono font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
            {vehicle.fuelLevelPercent}%
          </span>
        </div>
        <div>
          <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] flex items-center justify-center gap-1">
            <BatteryCharging className="h-3 w-3 text-[#855000] dark:text-[#FFB800]" /> Health
          </span>
          <span className="font-mono font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
            {vehicle.batteryHealthPercent}%
          </span>
        </div>
      </div>

      {vehicle.currentRoute && (
        <div className="mt-2.5 space-y-1">
          <div className="flex justify-between text-[11px] text-[#4A5F5A] dark:text-[#97ACA6]">
            <span className="truncate max-w-[140px]">{vehicle.currentRoute.destination}</span>
            <span className="text-[#0A7F75] dark:text-[#37D4C4] font-mono font-semibold">
              ETA {vehicle.currentRoute.eta}
            </span>
          </div>
          <div className="w-full bg-[#D3DED8] dark:bg-[#1B2D32] rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#37D4C4] to-[#FFB800] h-1.5 rounded-full"
              style={{ width: `${vehicle.currentRoute.progressPercent}%` }}
            />
          </div>
        </div>
      )}

      <div className="mt-2 pt-2 border-t border-[#D3DED8] dark:border-[#1B2D32] flex items-center justify-between text-[11px] text-[#4A5F5A] dark:text-[#97ACA6]">
        <span className="truncate max-w-[200px]">{vehicle.location.address}</span>
        <ChevronRight className="h-3.5 w-3.5" />
      </div>
    </div>
  );
};
