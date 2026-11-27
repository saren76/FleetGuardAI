import React from 'react';
import { ChevronDown } from 'lucide-react';

export const ReportedCrashesChart: React.FC = () => {
  // Weekly points: 1st week: 20, 2nd week: 32, 3rd week: 20, 4th week: 35
  const points = [
    { x: 30, y: 75, val: 20, label: '1st week' },
    { x: 170, y: 40, val: 32, label: '2nd week' },
    { x: 310, y: 75, val: 20, label: '3rd week' },
    { x: 450, y: 30, val: 35, label: '4th week' },
  ];

  const svgWidth = 480;
  const svgHeight = 120;

  // Path constructing smooth curve
  const pathD = `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y} L ${points[2].x} ${points[2].y} L ${points[3].x} ${points[3].y}`;
  const areaD = `${pathD} L ${points[3].x} 100 L ${points[0].x} 100 Z`;

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase">
          REPORTED CRASHES ON THE ROAD
        </div>

        <div className="flex items-center gap-1 text-xs text-slate-500 bg-slate-50 hover:bg-slate-100 border border-slate-200/60 px-2.5 py-1 rounded-lg cursor-pointer">
          <span>Past Month</span>
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </div>
      </div>

      {/* Area Chart Graphic */}
      <div className="w-full relative mt-1">
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-32 overflow-visible">
          <defs>
            <linearGradient id="crashGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2454EA" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#2454EA" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {/* Horizontal Grid lines with numbers */}
          {[15, 45, 75, 100].map((y, i) => (
            <g key={y}>
              <line x1="25" y1={y} x2={svgWidth - 10} y2={y} stroke="#F1F5F9" strokeWidth="1" />
              <text x="12" y={y + 3} textAnchor="end" fill="#94A3B8" fontSize="9" fontFamily="monospace">
                {[40, 30, 20, 0][i]}
              </text>
            </g>
          ))}

          {/* Area fill */}
          <path d={areaD} fill="url(#crashGradient)" />

          {/* Line */}
          <path d={pathD} fill="none" stroke="#2454EA" strokeWidth="2.5" strokeLinecap="round" />

          {/* Points */}
          {points.map((pt, idx) => (
            <g key={idx}>
              <circle cx={pt.x} cy={pt.y} r="4" fill="#FFFFFF" stroke="#2454EA" strokeWidth="2" />
              <text
                x={pt.x}
                y={svgHeight - 4}
                textAnchor="middle"
                fill="#94A3B8"
                fontSize="9"
                fontFamily="sans-serif"
              >
                {pt.label}
              </text>
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
};

