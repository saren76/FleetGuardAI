import React, { useState } from 'react';
import { FleetActivityPoint } from '../types';
import { Activity, TrendingUp, Zap } from 'lucide-react';

interface FleetActivityChartProps {
  data: FleetActivityPoint[];
}

export const FleetActivityChart: React.FC<FleetActivityChartProps> = ({ data }) => {
  const [activeMetric, setActiveMetric] = useState<'active' | 'speed'>('active');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  if (!data || data.length === 0) return null;

  // Chart coordinate mapping
  const width = 600;
  const height = 180;
  const paddingX = 40;
  const paddingY = 25;

  const points = data.map((d, index) => {
    const x = paddingX + (index / (data.length - 1)) * (width - paddingX * 2);
    // Range: active count roughly 0 - 30; speed roughly 50 - 90
    const val = activeMetric === 'active' ? d.activeCount : d.speedAvg;
    const maxVal = activeMetric === 'active' ? 28 : 100;
    const minVal = activeMetric === 'active' ? 0 : 50;

    const normalized = (val - minVal) / (maxVal - minVal);
    const y = height - paddingY - normalized * (height - paddingY * 2);
    return { x, y, data: d, val };
  });

  // Construct smooth cubic Bezier path
  const linePath = points.reduce((acc, pt, i, arr) => {
    if (i === 0) return `M ${pt.x} ${pt.y}`;
    const prev = arr[i - 1];
    const cp1x = prev.x + (pt.x - prev.x) / 2;
    const cp1y = prev.y;
    const cp2x = prev.x + (pt.x - prev.x) / 2;
    const cp2y = pt.y;
    return `${acc} C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${pt.x} ${pt.y}`;
  }, '');

  // Construct filled area path
  const firstPt = points[0];
  const lastPt = points[points.length - 1];
  const areaPath = `${linePath} L ${lastPt.x} ${height - paddingY} L ${firstPt.x} ${
    height - paddingY
  } Z`;

  return (
    <div className="bg-[#11192C] rounded-2xl p-5 border border-[#1C2945] flex flex-col justify-between shadow-lg">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20">
            <Activity className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Fleet Activity Trend</h3>
            <p className="text-xs text-slate-400">Continuous telemetry throughput & velocity</p>
          </div>
        </div>

        {/* Metric Toggles */}
        <div className="flex items-center gap-1 bg-[#0C1322] p-1 rounded-xl border border-[#182642]">
          <button
            onClick={() => setActiveMetric('active')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeMetric === 'active'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Active Units
          </button>
          <button
            onClick={() => setActiveMetric('speed')}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
              activeMetric === 'speed'
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Avg Velocity
          </button>
        </div>
      </div>

      {/* SVG Chart Graphic */}
      <div className="relative w-full overflow-hidden select-none my-1">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36 overflow-visible">
          <defs>
            <linearGradient id="activityGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.4" />
              <stop offset="70%" stopColor="#06B6D4" stopOpacity="0.05" />
              <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
            </linearGradient>

            <filter id="chartGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Horizontal Grid lines */}
          <line
            x1={paddingX}
            y1={paddingY}
            x2={width - paddingX}
            y2={paddingY}
            stroke="#17243E"
            strokeDasharray="3 3"
          />
          <line
            x1={paddingX}
            y1={height / 2}
            x2={width - paddingX}
            y2={height / 2}
            stroke="#17243E"
            strokeDasharray="3 3"
          />
          <line
            x1={paddingX}
            y1={height - paddingY}
            x2={width - paddingX}
            y2={height - paddingY}
            stroke="#1C2E52"
          />

          {/* Area fill */}
          <path d={areaPath} fill="url(#activityGradient)" />

          {/* Curve line */}
          <path
            d={linePath}
            fill="none"
            stroke="#06B6D4"
            strokeWidth="2.5"
            strokeLinecap="round"
            filter="url(#chartGlow)"
          />

          {/* Data Nodes */}
          {points.map((pt, i) => (
            <g
              key={i}
              className="cursor-pointer"
              onMouseEnter={() => setHoveredIndex(i)}
              onMouseLeave={() => setHoveredIndex(null)}
            >
              {/* Target hit area */}
              <circle cx={pt.x} cy={pt.y} r="12" fill="transparent" />

              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIndex === i ? 6 : 4}
                fill={hoveredIndex === i ? '#38BDF8' : '#06B6D4'}
                stroke="#090F1E"
                strokeWidth="2"
                className="transition-all duration-200"
              />

              {/* Time Label on X-axis */}
              <text
                x={pt.x}
                y={height - 8}
                textAnchor="middle"
                fill="#64748B"
                fontSize="10"
                fontFamily="monospace"
              >
                {pt.data.time}
              </text>
            </g>
          ))}
        </svg>

        {/* Hover Info Tooltip */}
        {hoveredIndex !== null && (
          <div
            className="absolute top-2 bg-[#090F1E] border border-cyan-500/40 rounded-lg px-2.5 py-1 text-xs shadow-xl pointer-events-none transform -translate-x-1/2"
            style={{ left: `${(points[hoveredIndex].x / width) * 100}%` }}
          >
            <span className="text-slate-400 font-mono">{points[hoveredIndex].data.time} — </span>
            <span className="text-cyan-400 font-bold font-mono">
              {activeMetric === 'active'
                ? `${points[hoveredIndex].data.activeCount} Active Units`
                : `${points[hoveredIndex].data.speedAvg} km/h Avg`}
            </span>
          </div>
        )}
      </div>

      {/* Footer Metrics */}
      <div className="pt-3 border-t border-[#1C2945] flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 text-slate-400">
          <Zap className="h-3.5 w-3.5 text-amber-400" />
          <span>Peak Utilization: <strong className="text-slate-200 font-mono">92% at 16:00</strong></span>
        </div>
        <div className="flex items-center gap-1 text-emerald-400 font-semibold">
          <TrendingUp className="h-3.5 w-3.5" />
          <span>+6.4% vs last week</span>
        </div>
      </div>
    </div>
  );
};

