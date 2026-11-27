import React, { useState } from 'react';
import {
  Layers,
  Maximize2,
  Minus,
  Navigation,
  Plus,
  Radio,
  Truck,
  Eye,
  MapPin,
  Clock,
  Gauge,
  User,
} from 'lucide-react';
import { Vehicle, Geofence, Coordinates } from '../types';
import { GeofenceCircle } from './GeofenceCircle';

interface VehicleMapProps {
  vehicles: Vehicle[];
  geofences: Geofence[];
  breadcrumbs?: Record<string, Coordinates[]>;
  selectedVehicleId?: string;
  onSelectVehicle?: (vehicle: Vehicle) => void;
  className?: string;
}

export const VehicleMap: React.FC<VehicleMapProps> = ({
  vehicles,
  geofences,
  breadcrumbs = {},
  selectedVehicleId,
  onSelectVehicle,
  className = '',
}) => {
  const [zoomLevel, setZoomLevel] = useState<number>(12);
  const [showGeofences, setShowGeofences] = useState<boolean>(true);
  const [showRoutes, setShowRoutes] = useState<boolean>(true);
  const [showLabels, setShowLabels] = useState<boolean>(true);
  const [activeLayer, setActiveLayer] = useState<'dark' | 'satellite'>('dark');

  const selectedVehicle = vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0];

  // Map viewport coordinate projections (mock SVG map representation scaled to Northeast logistics corridor)
  // Mapping Lat [40.58, 40.82] and Lng [-74.22, -73.90] to SVG [0, 800] x [0, 480]
  const projectCoords = (lat: number, lng: number) => {
    const minLat = 40.58;
    const maxLat = 40.82;
    const minLng = -74.22;
    const maxLng = -73.90;

    const x = ((lng - minLng) / (maxLng - minLng)) * 760 + 20;
    // SVG y coordinates are inverted
    const y = ((maxLat - lat) / (maxLat - minLat)) * 440 + 20;
    return { x: Math.max(20, Math.min(780, x)), y: Math.max(20, Math.min(460, y)) };
  };

  return (
    <div
      className={`relative bg-[#0D1527] rounded-2xl border border-[#1B2947] overflow-hidden shadow-2xl flex flex-col ${className}`}
      style={{ minHeight: '440px' }}
    >
      {/* Top Map Header Bar */}
      <div className="absolute top-4 left-4 right-4 z-20 flex items-center justify-between pointer-events-none">
        {/* Left Status Badge */}
        <div className="pointer-events-auto flex items-center gap-2 bg-[#0F192E]/90 backdrop-blur-md px-3.5 py-2 rounded-xl border border-cyan-500/30 shadow-lg">
          <div className="h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
          <div className="h-2 w-2 rounded-full bg-cyan-400 -ml-4" />
          <span className="text-xs font-bold text-white tracking-wide">Live Cartographic Telemetry</span>
          <span className="text-[10px] text-cyan-300 font-mono px-1.5 py-0.5 rounded bg-cyan-500/20">
            {vehicles.filter((v) => v.status === 'active').length} in transit
          </span>
        </div>

        {/* Right Map Toolbar Controls */}
        <div className="pointer-events-auto flex items-center gap-1.5 bg-[#0F192E]/90 backdrop-blur-md p-1.5 rounded-xl border border-[#1E2E50] shadow-lg">
          <button
            onClick={() => setShowGeofences(!showGeofences)}
            title="Toggle Geofences"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              showGeofences
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1A2642]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Geofences</span>
          </button>

          <button
            onClick={() => setShowRoutes(!showRoutes)}
            title="Toggle Routes"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
              showRoutes
                ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1A2642]'
            }`}
          >
            <Navigation className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Routes</span>
          </button>

          <button
            onClick={() => setShowLabels(!showLabels)}
            title="Toggle Labels"
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              showLabels
                ? 'bg-[#1C2C4E] text-slate-200'
                : 'text-slate-400 hover:text-slate-200 hover:bg-[#1A2642]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
          </button>

          <div className="h-4 w-px bg-[#1F2F52] mx-0.5" />

          <button
            onClick={() => setActiveLayer(activeLayer === 'dark' ? 'satellite' : 'dark')}
            title="Map Layer"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-[#1A2642] transition-colors"
          >
            <Layers className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Main Map Canvas Area */}
      <div className="relative w-full h-full min-h-[420px] flex-1 overflow-hidden select-none bg-[#090F1E]">
        <svg
          viewBox="0 0 800 480"
          className="w-full h-full object-cover transition-transform duration-300"
          style={{ transform: `scale(${zoomLevel / 12})`, transformOrigin: 'center center' }}
        >
          <defs>
            {/* Dark Grid Background Pattern */}
            <pattern id="gridPattern" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#14213B" strokeWidth="0.8" />
              <circle cx="40" cy="40" r="1" fill="#1E2F52" />
            </pattern>

            {/* Glowing route lines */}
            <linearGradient id="routeCyan" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#06B6D4" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.9" />
            </linearGradient>

            <linearGradient id="routeOrange" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.8" />
              <stop offset="100%" stopColor="#EF4444" stopOpacity="0.9" />
            </linearGradient>

            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* Grid Background */}
          <rect width="800" height="480" fill="url(#gridPattern)" />

          {/* Stylized Geography: Coastline & River Channels (Hudson / Newark Bay representation) */}
          <path
            d="M 540 0 C 530 100, 500 180, 520 280 C 535 340, 560 410, 580 480 L 800 480 L 800 0 Z"
            fill="#0B1324"
            stroke="#162747"
            strokeWidth="1.5"
          />
          <path
            d="M 220 220 C 260 260, 270 330, 240 480 L 360 480 C 370 380, 340 280, 300 220 Z"
            fill="#0B1324"
            stroke="#162747"
            strokeWidth="1.2"
          />

          {/* Major Road Arterials / Highway Network */}
          <g stroke="#182744" strokeWidth="2.5" fill="none" opacity="0.85">
            {/* Arterial 1: I-95 Corridor */}
            <path d="M 120 470 C 240 380, 360 270, 520 120 C 600 60, 680 20, 780 10" />
            {/* Arterial 2: East-West Belt */}
            <path d="M 20 230 C 180 210, 380 220, 560 190 C 680 170, 780 210, 800 220" />
            {/* Arterial 3: North Spur */}
            <path d="M 450 480 C 460 360, 480 240, 470 120 C 465 50, 470 20, 490 0" />
            {/* Connectors */}
            <path d="M 280 100 L 480 190 L 640 340" strokeWidth="1.5" strokeDasharray="4 4" />
          </g>

          {/* Geofence Circles Layer */}
          {showGeofences && (
            <g className="transition-opacity duration-300">
              {geofences.map((geo) => {
                const pt = projectCoords(geo.center.lat, geo.center.lng);
                return (
                  <GeofenceCircle
                    key={geo.id}
                    geofence={geo}
                    svgX={pt.x}
                    svgY={pt.y}
                    showLabel={showLabels}
                  />
                );
              })}
            </g>
          )}

          {/* Active Navigation Route Lines */}
          {showRoutes && (
            <g className="transition-opacity duration-300">
              {/* Primary Route Cyan Glowing Corridor */}
              <path
                d="M 260 310 C 330 260, 410 240, 510 180 C 560 150, 620 130, 680 100"
                stroke="url(#routeCyan)"
                strokeWidth="3.5"
                fill="none"
                filter="url(#glow)"
                strokeLinecap="round"
              />
              {/* Route Trajectory Points */}
              <circle cx="260" cy="310" r="4" fill="#06B6D4" />
              <circle cx="680" cy="100" r="4" fill="#3B82F6" />

              {/* Alternate / Incident Route Corridor */}
              <path
                d="M 390 280 C 420 320, 480 340, 540 310 C 590 280, 620 220, 640 180"
                stroke="url(#routeOrange)"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                fill="none"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Live Breadcrumb History Trails */}
          {showRoutes && (
            <g className="transition-opacity duration-300 pointer-events-none">
              {vehicles.map((v) => {
                const trail = breadcrumbs[v.id];
                if (!trail || trail.length < 2) return null;
                const pathStr = trail.reduce((acc, coord, idx) => {
                  const pt = projectCoords(coord.lat, coord.lng);
                  return idx === 0 ? `M ${pt.x} ${pt.y}` : `${acc} L ${pt.x} ${pt.y}`;
                }, '');

                return (
                  <path
                    key={`trail-${v.id}`}
                    d={pathStr}
                    stroke={v.id === selectedVehicle?.id ? '#06B6D4' : '#38BDF8'}
                    strokeWidth={v.id === selectedVehicle?.id ? '2' : '1.2'}
                    strokeDasharray="2 3"
                    strokeOpacity={v.id === selectedVehicle?.id ? '0.85' : '0.4'}
                    fill="none"
                  />
                );
              })}
            </g>
          )}

          {/* Vehicle Markers */}
          {vehicles.map((v) => {
            const pt = projectCoords(v.location.lat, v.location.lng);
            const isSelected = selectedVehicle?.id === v.id;
            const isMoving = v.status === 'active';

            return (
              <g
                key={v.id}
                transform={`translate(${pt.x}, ${pt.y})`}
                className="cursor-pointer group transition-transform duration-300"
                onClick={() => onSelectVehicle?.(v)}
              >
                {/* Radar Pulse when active */}
                {isMoving && (
                  <circle
                    r="16"
                    fill="none"
                    stroke={isSelected ? '#06B6D4' : '#38BDF8'}
                    strokeWidth="1.5"
                    className="animate-radar"
                  />
                )}

                {/* Heading Arrow Pointer */}
                {isMoving && (
                  <g transform={`rotate(${v.headingDeg})`}>
                    <polygon
                      points="0,-16 4,-9 -4,-9"
                      fill={isSelected ? '#06B6D4' : '#38BDF8'}
                      opacity="0.9"
                    />
                  </g>
                )}

                {/* Marker Outer Ring */}
                <circle
                  r={isSelected ? 13 : 10}
                  fill={
                    isSelected
                      ? '#06B6D4'
                      : v.status === 'active'
                      ? '#0284C7'
                      : v.status === 'idle'
                      ? '#F59E0B'
                      : '#64748B'
                  }
                  stroke="#0F172A"
                  strokeWidth="2.5"
                  className="transition-all duration-200 group-hover:scale-125"
                  filter={isSelected ? 'url(#glow)' : undefined}
                />

                {/* Inner Icon / Dot */}
                <circle r={isSelected ? 5 : 3.5} fill="#FFFFFF" />

                {/* Vehicle Label Tag */}
                {showLabels && (
                  <g transform="translate(14, -6)" pointerEvents="none">
                    <rect
                      x="0"
                      y="-12"
                      width="100"
                      height="20"
                      rx="4"
                      fill="#0B1325"
                      fillOpacity="0.92"
                      stroke={isSelected ? '#06B6D4' : '#1E2D4A'}
                      strokeWidth="1"
                    />
                    <text
                      x="8"
                      y="1"
                      fill={isSelected ? '#38BDF8' : '#E2E8F0'}
                      fontSize="9"
                      fontWeight="bold"
                      fontFamily="sans-serif"
                    >
                      {v.name.split(' ')[0]} • {v.speedKmh} km/h
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Selected Vehicle Quick Telemetry Floating Card (Bottom-Left overlay) */}
        {selectedVehicle && (
          <div className="absolute bottom-4 left-4 z-20 max-w-xs sm:max-w-sm bg-[#0E172C]/95 backdrop-blur-md rounded-xl p-3.5 border border-[#1E2E50] shadow-2xl">
            <div className="flex items-start justify-between gap-3 mb-2">
              <div className="flex items-center gap-2">
                <div
                  className={`p-2 rounded-lg ${
                    selectedVehicle.status === 'active'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-amber-500/20 text-amber-400'
                  }`}
                >
                  <Truck className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white leading-tight">{selectedVehicle.name}</h4>
                  <span className="text-[10px] text-slate-400 font-mono">{selectedVehicle.plateNumber}</span>
                </div>
              </div>

              <span
                className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase ${
                  selectedVehicle.status === 'active'
                    ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                    : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {selectedVehicle.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center py-2 px-1 rounded-lg bg-[#090F1E] border border-[#16233F] text-[11px] font-mono">
              <div>
                <div className="text-slate-400 text-[10px] flex items-center justify-center gap-1">
                  <Gauge className="h-3 w-3 text-cyan-400" />
                  Speed
                </div>
                <div className="text-white font-bold">{selectedVehicle.speedKmh} km/h</div>
              </div>

              <div>
                <div className="text-slate-400 text-[10px] flex items-center justify-center gap-1">
                  <User className="h-3 w-3 text-blue-400" />
                  Driver
                </div>
                <div className="text-white truncate font-sans text-[11px] font-medium">
                  {selectedVehicle.driver.name.split(' ')[0]}
                </div>
              </div>

              <div>
                <div className="text-slate-400 text-[10px] flex items-center justify-center gap-1">
                  <Clock className="h-3 w-3 text-amber-400" />
                  ETA
                </div>
                <div className="text-white font-bold">
                  {selectedVehicle.currentRoute?.eta || 'On Schedule'}
                </div>
              </div>
            </div>

            <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1 truncate max-w-[200px]">
                <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                {selectedVehicle.location.address}
              </span>
              <span className="text-cyan-400 font-medium">Fuel {selectedVehicle.fuelLevelPercent}%</span>
            </div>
          </div>
        )}

        {/* Map Zoom Controls (Bottom-Right) */}
        <div className="absolute bottom-4 right-4 z-20 flex flex-col gap-1.5 bg-[#0F192E]/90 backdrop-blur-md p-1 rounded-xl border border-[#1E2E50] shadow-lg">
          <button
            onClick={() => setZoomLevel((z) => Math.min(16, z + 1))}
            title="Zoom In"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#1A2642] transition-colors"
          >
            <Plus className="h-4 w-4" />
          </button>
          <div className="h-px w-full bg-[#1F2F52]" />
          <button
            onClick={() => setZoomLevel((z) => Math.max(9, z - 1))}
            title="Zoom Out"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#1A2642] transition-colors"
          >
            <Minus className="h-4 w-4" />
          </button>
          <div className="h-px w-full bg-[#1F2F52]" />
          <button
            onClick={() => setZoomLevel(12)}
            title="Reset View"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#1A2642] transition-colors"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};

