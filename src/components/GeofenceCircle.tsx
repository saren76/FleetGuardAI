import React from 'react';
import { Geofence } from '../types';

interface GeofenceCircleProps {
  geofence: Geofence;
  svgX: number;
  svgY: number;
  showLabel?: boolean;
}

/**
 * Renders a stylized circular geofence boundary with telemetry radial aura and dashed perimeter.
 */
export const GeofenceCircle: React.FC<GeofenceCircleProps> = ({
  geofence,
  svgX,
  svgY,
  showLabel = true,
}) => {
  // Map radius in meters to SVG pixel units
  const pixelRadius = Math.max(30, Math.min(100, geofence.radiusMeters / 35));

  return (
    <g transform={`translate(${svgX}, ${svgY})`} className="cursor-pointer group">
      {/* Semi-transparent geofence aura */}
      <circle
        r={pixelRadius}
        fill={geofence.color}
        fillOpacity="0.08"
        stroke={geofence.color}
        strokeWidth="1.5"
        strokeDasharray="4 3"
        className="transition-all duration-300 group-hover:fill-opacity-15"
      />

      {/* Subtle outer pulsing ring */}
      <circle
        r={pixelRadius + 6}
        fill="none"
        stroke={geofence.color}
        strokeWidth="0.8"
        strokeOpacity="0.3"
      />

      {/* Geofence Center Landmark */}
      <circle r="4" fill={geofence.color} />
      <circle r="8" fill="none" stroke={geofence.color} strokeWidth="1" strokeOpacity="0.6" />

      {/* Geofence Label & Active Count Badge */}
      {showLabel && (
        <g transform={`translate(0, -${pixelRadius + 14})`} pointerEvents="none">
          <rect
            x="-70"
            y="-10"
            width="140"
            height="18"
            rx="4"
            fill="#090F1E"
            fillOpacity="0.9"
            stroke={geofence.color}
            strokeWidth="0.8"
          />
          <text
            x="0"
            y="2"
            textAnchor="middle"
            fill="#E2E8F0"
            fontSize="8.5"
            fontWeight="bold"
            fontFamily="sans-serif"
          >
            {geofence.name.split(' ')[0]} Zone ({geofence.currentVehicleCount} veh)
          </text>
        </g>
      )}
    </g>
  );
};

