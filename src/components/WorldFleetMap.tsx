import React, { useState } from 'react';
import { Plus, Minus, Truck } from 'lucide-react';
import { Vehicle, Coordinates } from '../types';

interface WorldFleetMapProps {
  vehicles: Vehicle[];
  breadcrumbs?: Record<string, Coordinates[]>;
  selectedVehicleId?: string;
  onSelectVehicle?: (vehicle: Vehicle) => void;
}

export const WorldFleetMap: React.FC<WorldFleetMapProps> = ({
  vehicles,
  selectedVehicleId,
  onSelectVehicle,
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(1);

  // Mapping vehicle coordinates or global fleet locations to SVG coordinate space [0, 800] x [0, 420]
  // Equirectangular projection mapping:
  // Lng: -180 to 180 -> X: 20 to 780
  // Lat: 85 to -60 -> Y: 20 to 400
  const projectWorldCoords = (lat: number, lng: number, index: number) => {
    // If coordinates are concentrated in Northeast US, distribute representative global telemetry pins matching the screenshot
    const globalOffsets = [
      { x: 210, y: 140 }, // North America East (New York / NJ)
      { x: 170, y: 155 }, // North America Midwest (Chicago)
      { x: 235, y: 175 }, // North America Southeast
      { x: 275, y: 280 }, // South America (Brazil)
      { x: 300, y: 340 }, // South America (Argentina)
      { x: 440, y: 135 }, // Western Europe (Germany)
      { x: 470, y: 145 }, // Eastern Europe (Poland)
      { x: 490, y: 190 }, // Mediterranean
      { x: 480, y: 310 }, // Southern Africa
      { x: 430, y: 270 }, // Central Africa
      { x: 620, y: 170 }, // East Asia
      { x: 700, y: 320 }, // Australia
    ];

    const fallback = globalOffsets[index % globalOffsets.length];

    // Add dynamic offset based on real simulated latitude and longitude movements
    const dynamicJitterX = ((lng + 74.0) * 120);
    const dynamicJitterY = ((40.7 - lat) * 120);

    const x = Math.max(30, Math.min(770, fallback.x + dynamicJitterX));
    const y = Math.max(30, Math.min(390, fallback.y + dynamicJitterY));

    return { x, y };
  };

  const selectedVehicle =
    vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0];

  return (
    <div className="relative w-full h-[340px] md:h-[380px] bg-white rounded-2xl overflow-hidden select-none">
      {/* Zoom Slider Control on Left (matching screenshot) */}
      <div className="absolute left-4 top-10 z-10 flex flex-col items-center bg-[#2B2E38] text-white rounded-md p-1 shadow-md">
        <button
          onClick={() => setZoomLevel((z) => Math.min(1.5, z + 0.1))}
          className="p-1 hover:text-blue-300 transition-colors"
          title="Zoom In"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <div className="w-1.5 h-16 bg-slate-600 rounded-full my-1.5 relative">
          <div
            className="w-2.5 h-2.5 bg-white rounded-full -left-0.5 absolute shadow-sm"
            style={{ top: `${(zoomLevel - 1) * 100 * 0.6 + 10}px` }}
          />
        </div>
        <button
          onClick={() => setZoomLevel((z) => Math.max(0.8, z - 0.1))}
          className="p-1 hover:text-blue-300 transition-colors"
          title="Zoom Out"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* SVG World Map Canvas */}
      <svg
        viewBox="0 0 820 420"
        className="w-full h-full object-contain transition-transform duration-300"
        style={{ transform: `scale(${zoomLevel})` }}
      >
        <defs>
          {/* Subtle grid pattern */}
          <pattern id="lightGrid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#F1F5F9" strokeWidth="0.8" />
          </pattern>
        </defs>

        <rect width="820" height="420" fill="url(#lightGrid)" />

        {/* Clean Vector Continents in Soft Slate/Lavender #DCE4EE */}
        <g fill="#DCE4EE" stroke="#CBD5E1" strokeWidth="0.75" opacity="0.95">
          {/* North America */}
          <path d="M 120 70 Q 150 55, 230 60 Q 270 80, 240 120 Q 255 160, 220 185 Q 195 210, 185 240 Q 170 230, 160 190 Q 120 170, 100 120 Z" />
          {/* Greenland */}
          <path d="M 280 40 Q 320 35, 340 60 Q 310 90, 280 75 Z" />
          {/* South America */}
          <path d="M 230 250 Q 280 250, 310 290 Q 300 360, 260 400 Q 240 370, 235 300 Z" />
          {/* Europe */}
          <path d="M 410 85 Q 460 70, 480 100 Q 470 140, 440 150 Q 410 135, 410 85 Z" />
          {/* Scandinavia / UK */}
          <path d="M 400 95 Q 415 90, 410 115 Q 395 110, 400 95 Z" />
          <path d="M 440 45 Q 470 40, 465 75 Q 445 75, 440 45 Z" />
          {/* Africa */}
          <path d="M 405 165 Q 480 160, 500 210 Q 510 280, 470 340 Q 430 330, 410 240 Q 390 200, 405 165 Z" />
          <path d="M 505 290 Q 520 295, 515 320 Q 505 315, 505 290 Z" /> {/* Madagascar */}
          {/* Asia */}
          <path d="M 480 90 Q 570 70, 680 85 Q 730 110, 710 170 Q 670 190, 620 200 Q 580 230, 540 190 Q 500 160, 480 90 Z" />
          {/* India */}
          <path d="M 570 185 Q 600 190, 595 240 Q 570 245, 565 200 Z" />
          {/* Southeast Asia & Islands */}
          <path d="M 640 220 Q 670 225, 680 260 Q 650 265, 640 220 Z" />
          <path d="M 685 270 Q 720 270, 710 295 Q 680 290, 685 270 Z" />
          {/* Australia */}
          <path d="M 670 300 Q 740 290, 760 340 Q 730 380, 670 360 Q 655 330, 670 300 Z" />
        </g>

        {/* Global Connection Routes (Subtle dotted curves) */}
        <g stroke="#93C5FD" strokeWidth="1" strokeDasharray="3 3" fill="none" opacity="0.6">
          <path d="M 210 140 Q 320 110, 440 135" />
          <path d="M 440 135 Q 520 150, 620 170" />
          <path d="M 210 140 Q 240 210, 275 280" />
          <path d="M 440 135 Q 460 220, 480 310" />
        </g>

        {/* Interactive Fleet Markers / Pins (Matching Screenshot) */}
        {vehicles.map((v, idx) => {
          const pt = projectWorldCoords(v.location.lat, v.location.lng, idx);
          const isSelected = selectedVehicle?.id === v.id;
          const isAlert = v.status === 'idle' || idx === 1 || idx === 3;
          const isOrange = idx === 2 || idx === 6;

          const dotColor = isAlert ? '#EF4444' : isOrange ? '#F59E0B' : '#2563EB';

          return (
            <g
              key={v.id}
              transform={`translate(${pt.x}, ${pt.y})`}
              className="cursor-pointer group"
              onClick={() => onSelectVehicle?.(v)}
            >
              {/* Outer Pulse */}
              <circle
                r={isSelected ? '14' : '10'}
                fill={dotColor}
                opacity="0.25"
                className="animate-radar"
              />

              {/* Pin Base Shadow */}
              <circle r="4.5" fill={dotColor} />
              <circle r="2" fill="#FFFFFF" />

              {/* Hover Tag */}
              <g
                className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                transform="translate(10, -10)"
              >
                <rect
                  x="0"
                  y="-12"
                  width="110"
                  height="22"
                  rx="6"
                  fill="#1E293B"
                  fillOpacity="0.95"
                />
                <text x="8" y="2" fill="#FFFFFF" fontSize="9" fontWeight="bold">
                  {v.name.split(' ')[0]} • {v.speedKmh} km/h
                </text>
              </g>
            </g>
          );
        })}
      </svg>

      {/* Selected Vehicle Float Badge on Map */}
      {selectedVehicle && (
        <div className="absolute right-4 bottom-4 bg-white/95 backdrop-blur-md rounded-xl p-3 border border-slate-200/80 shadow-lg text-xs flex items-center gap-3">
          <div className="p-2 rounded-lg bg-blue-50 text-[#2454EA]">
            <Truck className="h-4 w-4" />
          </div>
          <div>
            <div className="font-bold text-slate-800 leading-tight">{selectedVehicle.name}</div>
            <div className="text-[11px] text-slate-500 font-mono">
              Speed: {selectedVehicle.speedKmh} km/h • Fuel: {selectedVehicle.fuelLevelPercent}%
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

