import React from 'react';

export const CurrentFleetStatusCard: React.FC = () => {
  // Donut chart angles: 200 (66.7%), 50 (16.7%), 50 (16.7%) of 300 total
  // Radius: 36, circumference: 226.2
  const c = 2 * Math.PI * 34; // ~213.6

  // Slices:
  // Slice 1 (On the road: 200/300 = 66.7%): length = 142.4
  // Slice 2 (Damaged: 50/300 = 16.7%): length = 35.6
  // Slice 3 (Valid, inactive: 50/300 = 16.7%): length = 35.6

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
      <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-3">
        CURRENT FLEET STATUS
      </div>

      <div className="flex items-center justify-between gap-4">
        {/* Donut Chart */}
        <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 80 80" className="w-full h-full -rotate-90">
            {/* Slice 1: On the road (Light Blue #60A5FA) */}
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="transparent"
              stroke="#60A5FA"
              strokeWidth="12"
              strokeDasharray={`${c * 0.67} ${c * 0.33}`}
              strokeDashoffset="0"
            />
            {/* Slice 2: Damaged (Cobalt Blue #2454EA) */}
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="transparent"
              stroke="#2454EA"
              strokeWidth="12"
              strokeDasharray={`${c * 0.17} ${c * 0.83}`}
              strokeDashoffset={`-${c * 0.67}`}
            />
            {/* Slice 3: Valid, inactive (Deep Navy #1E293B) */}
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="transparent"
              stroke="#1E293B"
              strokeWidth="12"
              strokeDasharray={`${c * 0.16} ${c * 0.84}`}
              strokeDashoffset={`-${c * 0.84}`}
            />
          </svg>
        </div>

        {/* Legend */}
        <div className="space-y-1 text-xs">
          <div className="flex justify-between items-center gap-4 text-slate-700 font-bold mb-1">
            <span>All Vehicles</span>
            <span className="font-mono text-slate-900">300</span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-600 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#60A5FA]" />
              On the road
            </span>
            <span className="font-mono font-semibold text-slate-800">200</span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-600 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#2454EA]" />
              Damaged
            </span>
            <span className="font-mono font-semibold text-slate-800">50</span>
          </div>

          <div className="flex items-center justify-between gap-4 text-slate-600 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#1E293B]" />
              Valid, inactive
            </span>
            <span className="font-mono font-semibold text-slate-800">50</span>
          </div>
        </div>
      </div>
    </div>
  );
};

