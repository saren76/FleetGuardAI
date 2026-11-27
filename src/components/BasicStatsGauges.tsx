import React from 'react';

export const BasicStatsGauges: React.FC = () => {
  const gauges = [
    {
      percentage: 85,
      label: 'TIMELY DELIVERIES',
      strokeColor: '#2454EA',
    },
    {
      percentage: 70,
      label: 'VEHICLES ON THE ROAD',
      strokeColor: '#0EA5E9',
    },
    {
      percentage: 60,
      label: 'FOREIGN ROUTES',
      strokeColor: '#60A5FA',
    },
  ];

  const radius = 26;
  const circumference = 2 * Math.PI * radius; // ~163.36

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100">
      <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-4">
        BASIC STATS
      </div>

      <div className="grid grid-cols-3 gap-2">
        {gauges.map((g, idx) => {
          const offset = circumference - (g.percentage / 100) * circumference;

          return (
            <div key={idx} className="flex flex-col items-center text-center">
              {/* Radial Circle */}
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
                  {/* Background track */}
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="transparent"
                    stroke="#F1F5F9"
                    strokeWidth="5"
                  />
                  {/* Progress stroke */}
                  <circle
                    cx="32"
                    cy="32"
                    r={radius}
                    fill="transparent"
                    stroke={g.strokeColor}
                    strokeWidth="5"
                    strokeDasharray={circumference}
                    strokeDashoffset={offset}
                    strokeLinecap="round"
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-slate-800 font-mono">
                  {g.percentage}%
                </div>
              </div>

              {/* Label */}
              <div className="text-[9px] font-bold text-slate-500 uppercase tracking-tight mt-2 leading-tight max-w-[85px]">
                {g.label}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

