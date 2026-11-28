import React, { useState, useEffect, useRef } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Zap,
  Gauge,
  Radio,
  OctagonAlert,
  ChevronDown,
  Sparkles,
} from 'lucide-react';

interface SimulationControllerProps {
  isRunning: boolean;
  speedMultiplier: number;
  isLiveStream?: boolean;
  isBridgeConnected?: boolean;
  isReconnecting?: boolean;
  connectionNote?: string | null;
  onToggle: () => void;
  onReset: () => void;
  onSetMultiplier: (multiplier: number) => void;
  onTriggerAnomaly: (type: 'overspeed' | 'geofence_breach' | 'sudden_braking') => void;
}

export const SimulationController: React.FC<SimulationControllerProps> = ({
  isRunning,
  speedMultiplier,
  isLiveStream = false,
  isBridgeConnected = false,
  isReconnecting = false,
  connectionNote = null,
  onToggle,
  onReset,
  onSetMultiplier,
  onTriggerAnomaly,
}) => {
  const [showAnomalyMenu, setShowAnomalyMenu] = useState<boolean>(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showAnomalyMenu) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setShowAnomalyMenu(false);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [showAnomalyMenu]);

  return (
    <div className="bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] p-3 shadow-sm flex flex-wrap items-center justify-between gap-3 text-xs transition-colors">
      <div className="flex items-center gap-2.5 flex-wrap">
        <button
          type="button"
          onClick={onToggle}
          className={`px-3.5 py-2 rounded-xl font-display text-sm tracking-wider uppercase font-bold flex items-center gap-2 transition-all shadow-sm cursor-pointer ${
            isRunning
              ? 'bg-[#37D4C4] text-[#091113] hover:brightness-105'
              : 'bg-[#FFB800] text-[#1A1300] hover:brightness-105'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" />
              <span>{isLiveStream ? 'Pause Stream' : 'Pause Sandbox'}</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" />
              <span>{isLiveStream ? 'Resume Stream' : 'Start Sandbox'}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          disabled={isReconnecting}
          title={isLiveStream ? 'Reconnect Live Condense Stream' : 'Retry Connection to Stream Bridge'}
          className="px-2.5 py-2 rounded-xl bg-[#E3EAE5] dark:bg-[#0D181B] text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC] border border-[#BFCDC6] dark:border-[#25393F] transition-colors cursor-pointer disabled:opacity-60 flex items-center gap-1.5 font-mono font-semibold"
        >
          <RotateCcw className={`h-3.5 w-3.5 ${isReconnecting ? 'animate-spin text-[#FFB800]' : ''}`} />
          <span>{isReconnecting ? 'Retrying...' : 'Retry'}</span>
        </button>

        <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#BFCDC6] dark:border-[#25393F]">
          <div className="flex items-center gap-1.5">
            <span
              className={`h-2 w-2 rounded-full ${
                isLiveStream && isRunning
                  ? 'bg-[#0E8F55] dark:bg-[#5EE0A0] animate-ping'
                  : isBridgeConnected
                  ? 'bg-[#37D4C4]'
                  : 'bg-[#FFB800]'
              }`}
            />
            <span className="font-mono text-[11px] text-[#4A5F5A] dark:text-[#97ACA6] font-semibold">
              {isLiveStream
                ? isRunning
                  ? 'Ingesting alexa_vehicle_telemetry'
                  : 'Condense Stream Paused'
                : connectionNote ||
                  (isRunning
                    ? 'Sandbox Preview Moving Locally'
                    : 'Sandbox Preview Paused')}
            </span>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 bg-[#E3EAE5] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
        <span className="font-mono text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold px-2">
          Stream Rate
        </span>
        {[1, 2, 5].map((hz) => (
          <button
            type="button"
            key={hz}
            onClick={() => onSetMultiplier(hz)}
            className={`px-2.5 py-1 rounded-lg font-mono font-bold transition-colors cursor-pointer ${
              speedMultiplier === hz
                ? 'bg-[#FFB800] text-[#1A1300]'
                : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
            }`}
          >
            {hz} Hz
          </button>
        ))}
      </div>

      <div className="relative" ref={menuRef}>
        <button
          type="button"
          onClick={() => setShowAnomalyMenu(!showAnomalyMenu)}
          className="px-3 py-2 rounded-xl bg-[#E3EAE5] dark:bg-[#0D181B] text-[#0D1B1E] dark:text-[#E8F0EC] hover:border-[#FFB800] border border-[#BFCDC6] dark:border-[#25393F] font-mono font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <Zap className="h-3.5 w-3.5 text-[#855000] dark:text-[#FFB800]" />
          <span>Inject Anomaly</span>
          <ChevronDown className="h-3.5 w-3.5 text-[#4A5F5A] dark:text-[#97ACA6]" />
        </button>

        {showAnomalyMenu && (
          <div className="absolute right-0 top-full mt-2 w-60 bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-xl shadow-xl p-1.5 z-50 space-y-1">
            <div className="px-2.5 py-1 text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider flex items-center gap-1">
              <Sparkles className="h-3 w-3 text-[#855000] dark:text-[#FFB800]" />
              Safety Scenarios
            </div>

            <button
              onClick={() => {
                onTriggerAnomaly('overspeed');
                setShowAnomalyMenu(false);
              }}
              className="w-full text-left px-2.5 py-2 rounded-lg text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#FF6A4D]/10 hover:text-[#C93216] dark:hover:text-[#FF6A4D] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Gauge className="h-4 w-4 text-[#C93216] dark:text-[#FF6A4D] shrink-0" />
              <div>
                <div className="font-bold text-xs leading-none">Overspeed Spike</div>
                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
                  Trigger 108 km/h violation (&gt;90 km/h)
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                onTriggerAnomaly('geofence_breach');
                setShowAnomalyMenu(false);
              }}
              className="w-full text-left px-2.5 py-2 rounded-lg text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#FFB800]/10 hover:text-[#855000] dark:hover:text-[#FFB800] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Radio className="h-4 w-4 text-[#855000] dark:text-[#FFB800] shrink-0" />
              <div>
                <div className="font-bold text-xs leading-none">Geofence Drift</div>
                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
                  Enter restricted cargo perimeter
                </div>
              </div>
            </button>

            <button
              onClick={() => {
                onTriggerAnomaly('sudden_braking');
                setShowAnomalyMenu(false);
              }}
              className="w-full text-left px-2.5 py-2 rounded-lg text-[#0D1B1E] dark:text-[#E8F0EC] hover:bg-[#37D4C4]/10 hover:text-[#0A7F75] dark:hover:text-[#37D4C4] flex items-center gap-2 transition-colors cursor-pointer"
            >
              <OctagonAlert className="h-4 w-4 text-[#0A7F75] dark:text-[#37D4C4] shrink-0" />
              <div>
                <div className="font-bold text-xs leading-none">Sudden Stop</div>
                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
                  Emergency decel to 5 km/h
                </div>
              </div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
