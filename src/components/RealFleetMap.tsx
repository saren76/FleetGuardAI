import React, { useEffect, useRef, useState, useCallback } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Vehicle, Geofence, Coordinates } from '../types';
import { Maximize2, Navigation2, Radio, Crosshair } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useRegion } from '../context/RegionContext';

interface RealFleetMapProps {
  vehicles: Vehicle[];
  geofences?: Geofence[];
  breadcrumbs?: Record<string, Coordinates[]>;
  selectedVehicleId?: string;
  focusTimestamp?: number;
  highlightedCorridor?: {
    name: string;
    waypoints: { lat: number; lng: number; address: string }[];
  } | null;
  onSelectVehicle?: (vehicle: Vehicle) => void;
  className?: string;
}

export const RealFleetMap: React.FC<RealFleetMapProps> = ({
  vehicles,
  geofences = [],
  breadcrumbs = {},
  selectedVehicleId,
  focusTimestamp,
  highlightedCorridor,
  onSelectVehicle,
  className = '',
}) => {
  const { theme } = useTheme();
  const { region, regionVersion } = useRegion();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const breadcrumbLinesRef = useRef<Map<string, L.Polyline>>(new Map());
  const corridorLineRef = useRef<L.Polyline | null>(null);
  const geofenceCirclesRef = useRef<L.Circle[]>([]);
  const baseTileLayerRef = useRef<L.TileLayer | null>(null);
  const hasFitInitialBounds = useRef<boolean>(false);
  const lastRegionVersionRef = useRef<number>(regionVersion);
  const pendingPopupIdRef = useRef<string | null>(selectedVehicleId || 'veh-001');

  const [activeLayer, setActiveLayer] = useState<'theme' | 'osm' | 'satellite'>('theme');
  const [showGeofences, setShowGeofences] = useState<boolean>(true);
  const [showBreadcrumbs, setShowBreadcrumbs] = useState<boolean>(true);

  const getTileUrl = useCallback(() => {
    if (activeLayer === 'satellite') {
      return 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}';
    }
    if (activeLayer === 'osm') {
      return 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    }
    return theme === 'dark'
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}'
      : 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';
  }, [activeLayer, theme]);

  const selectedVehicle =
    vehicles.find((v) => v.id === selectedVehicleId) || vehicles[0];

  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapInstanceRef.current) {
      const initialLat = selectedVehicle?.location.lat || region.lat;
      const initialLng = selectedVehicle?.location.lng || region.lng;

      const map = L.map(mapContainerRef.current, {
        center: [initialLat, initialLng],
        zoom: region.maxZoom,
        zoomControl: false,
        attributionControl: false,
      });

      const tileLayer = L.tileLayer(getTileUrl(), { maxZoom: 19 }).addTo(map);
      baseTileLayerRef.current = tileLayer;
      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current) return;
    if (baseTileLayerRef.current) {
      mapInstanceRef.current.removeLayer(baseTileLayerRef.current);
    }
    const newLayer = L.tileLayer(getTileUrl(), { maxZoom: 19 }).addTo(mapInstanceRef.current);
    baseTileLayerRef.current = newLayer;
  }, [getTileUrl]);

  const fitFleetBounds = useCallback(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const maxSpan = Math.max(0.8, region.spanDeg * 2.5);
    const inRegionVehicles = vehicles.filter(
      (v) =>
        Math.abs(v.location.lat - region.lat) <= maxSpan &&
        Math.abs(v.location.lng - region.lng) <= maxSpan
    );

    if (inRegionVehicles.length > 0) {
      const latLngs = inRegionVehicles.map(
        (v) => [v.location.lat, v.location.lng] as [number, number]
      );
      const bounds = L.latLngBounds(latLngs);
      map.fitBounds(bounds.pad(0.18), { maxZoom: region.maxZoom, animate: true });
    } else {
      map.flyTo([region.lat, region.lng], region.maxZoom, { animate: true, duration: 0.9 });
    }
  }, [vehicles, region]);

  useEffect(() => {
    if (!hasFitInitialBounds.current && vehicles.length > 0 && mapInstanceRef.current) {
      fitFleetBounds();
      hasFitInitialBounds.current = true;
    }
  }, [vehicles, fitFleetBounds]);

  // Refit map directly to the chosen region center whenever switching cities / states / countries
  useEffect(() => {
    if (lastRegionVersionRef.current !== regionVersion) {
      lastRegionVersionRef.current = regionVersion;
      const map = mapInstanceRef.current;
      if (!map) return;
      breadcrumbLinesRef.current.forEach((line) => map.removeLayer(line));
      breadcrumbLinesRef.current.clear();
      const targetPopupId = selectedVehicle?.id || 'veh-001';
      pendingPopupIdRef.current = targetPopupId;
      map.flyTo([region.lat, region.lng], region.maxZoom, { animate: true, duration: 0.9 });
      map.once('moveend', () => {
        const m = markersRef.current.get(targetPopupId);
        if (m) {
          m.setZIndexOffset(1000);
          m.openPopup();
          pendingPopupIdRef.current = null;
        }
      });
    }
  }, [regionVersion, region.lat, region.lng, region.maxZoom, selectedVehicle?.id]);

  const flyToVehicle = useCallback(
    (targetVehicle: Vehicle) => {
      const map = mapInstanceRef.current;
      if (!map) return;

      pendingPopupIdRef.current = targetVehicle.id;
      const targetZoom = Math.max(region.maxZoom + 1, 13);
      map.flyTo([targetVehicle.location.lat, targetVehicle.location.lng], targetZoom, {
        animate: true,
        duration: 0.9,
      });

      const openTargetPopup = () => {
        const marker = markersRef.current.get(targetVehicle.id);
        if (marker) {
          marker.setZIndexOffset(1000);
          marker.openPopup();
          pendingPopupIdRef.current = null;
        }
      };

      openTargetPopup();
      map.once('moveend', openTargetPopup);
    },
    [region.maxZoom]
  );

  useEffect(() => {
    if (selectedVehicle && lastRegionVersionRef.current === regionVersion) {
      flyToVehicle(selectedVehicle);
    }
  }, [selectedVehicleId, focusTimestamp]);

  // Markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentMarkerIds = new Set<string>();

    vehicles.forEach((vehicle, idx) => {
      currentMarkerIds.add(vehicle.id);
      const isSelected = selectedVehicle?.id === vehicle.id;
      const isMoving = vehicle.status === 'active';

      const pinColors = ['#5EE0A0', '#37D4C4', '#FF6A4D', '#FFB800', '#A78BFA', '#5CC8FF'];
      const pinColor = isSelected
        ? '#5EE0A0'
        : vehicle.status === 'idle'
        ? '#FFB800'
        : vehicle.status === 'maintenance'
        ? '#FF6A4D'
        : pinColors[idx % pinColors.length];

      const markerHtml = `
        <div style="position: relative; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; pointer-events: auto;">
          ${
            isSelected
              ? `<div style="position: absolute; width: 62px; height: 62px; border-radius: 50%; background: #5EE0A0; opacity: 0.4; animation: radar-pulse 1.4s infinite; pointer-events: none;"></div>
                 <div style="position: absolute; width: 50px; height: 50px; border-radius: 50%; border: 3px solid #5EE0A0; animation: ping 2s cubic-bezier(0, 0, 0.2, 1) infinite; pointer-events: none;"></div>`
              : isMoving
              ? `<div style="position: absolute; width: 44px; height: 44px; border-radius: 50%; background: ${pinColor}; opacity: 0.35; animation: radar-pulse 2s infinite; pointer-events: none;"></div>`
              : ''
          }
          <div style="position: relative; width: ${isSelected ? '36px' : '28px'}; height: ${isSelected ? '36px' : '28px'}; border-radius: 50%; background: ${pinColor}; border: ${isSelected ? '3.5px solid #FFFFFF' : '2.5px solid #FFFFFF'}; box-shadow: 0 4px 16px rgba(0,0,0,0.7); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all 0.25s ease;">
            <svg width="${isSelected ? '18' : '14'}" height="${isSelected ? '18' : '14'}" viewBox="0 0 24 24" fill="#FFFFFF" stroke="#000000" stroke-width="0.5" style="transform: rotate(${vehicle.headingDeg}deg); transform-origin: center;">
              <polygon points="12 2 20 21 12 17 4 21 12 2" />
            </svg>
          </div>
          <div style="position: absolute; bottom: -24px; left: 50%; transform: translateX(-50%); background: #091113; color: #E8F0EC; font-weight: 700; font-size: ${isSelected ? '11px' : '9.5px'}; padding: 2px 8px; border-radius: 6px; white-space: nowrap; box-shadow: 0 4px 12px rgba(0,0,0,0.8); pointer-events: none; z-index: 999; border: 1.5px solid ${isSelected ? '#37D4C4' : '#25393F'};">
            ${vehicle.name.split(' ')[0]} • ${vehicle.speedKmh} km/h
          </div>
        </div>
      `;

      const popupHtml = `
        <div style="font-family: inherit; min-width: 210px; padding: 2px;">
          <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 4px;">
            <span style="display: flex; align-items: center; gap: 5px; font-size: 10px; font-weight: 800; color: #37D4C4; letter-spacing: 0.5px;">
              <span style="display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #5EE0A0;"></span>
              LIVE VEHICLE TARGET
            </span>
            <span style="font-size: 10px; font-weight: 700; color: #5EE0A0; background: rgba(94,224,160,0.15); padding: 1px 6px; border-radius: 4px;">
              ${vehicle.speedKmh} km/h
            </span>
          </div>
          <div style="font-size: 13px; font-weight: 800; color: #FFFFFF; margin-bottom: 2px;">
            ${vehicle.name}
          </div>
          <div style="font-size: 11px; color: #97ACA6; margin-bottom: 6px;">
            ${vehicle.plateNumber} • Driver: ${vehicle.driver.name}
          </div>
          <div style="font-size: 10.5px; color: #E8F0EC; padding: 5px 8px; background: rgba(255,255,255,0.06); border-radius: 6px; border: 1px solid rgba(255,255,255,0.1);">
            <div style="margin-bottom: 2px;">📍 ${vehicle.location.address || `${region.name} Corridor`}</div>
            <div style="display: flex; justify-content: space-between; margin-top: 3px; font-family: monospace; font-size: 10px;">
              <span>Fuel: <b>${vehicle.fuelLevelPercent}%</b></span>
              <span>Bat: <b>${vehicle.batteryHealthPercent}%</b></span>
            </div>
          </div>
        </div>
      `;

      const divIcon = L.divIcon({
        className: 'fleet-marker-container',
        html: markerHtml,
        iconSize: [50, 50],
        iconAnchor: [25, 25],
      });

      let marker = markersRef.current.get(vehicle.id);
      if (marker) {
        const wasPopupOpen = marker.isPopupOpen();
        marker.setLatLng([vehicle.location.lat, vehicle.location.lng]);
        marker.setIcon(divIcon);
        marker.setPopupContent(popupHtml);
        if (isSelected || wasPopupOpen) {
          marker.setZIndexOffset(1000);
        }
        if (wasPopupOpen || pendingPopupIdRef.current === vehicle.id) {
          if (!marker.isPopupOpen()) {
            marker.openPopup();
          }
          if (pendingPopupIdRef.current === vehicle.id) {
            pendingPopupIdRef.current = null;
          }
        }
      } else {
        marker = L.marker([vehicle.location.lat, vehicle.location.lng], { icon: divIcon })
          .bindPopup(popupHtml, {
            offset: [0, -20],
            closeButton: false,
            className: 'custom-fleet-popup',
          })
          .addTo(map)
          .on('click', () => {
            pendingPopupIdRef.current = vehicle.id;
            onSelectVehicle?.(vehicle);
          });
        if (isSelected || pendingPopupIdRef.current === vehicle.id) {
          marker.setZIndexOffset(1000);
          marker.openPopup();
          if (pendingPopupIdRef.current === vehicle.id) {
            pendingPopupIdRef.current = null;
          }
        }
        markersRef.current.set(vehicle.id, marker);
      }
    });

    markersRef.current.forEach((marker, id) => {
      if (!currentMarkerIds.has(id)) {
        map.removeLayer(marker);
        markersRef.current.delete(id);
      }
    });
  }, [vehicles, selectedVehicleId, onSelectVehicle, region.name]);

  // Breadcrumbs
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (!showBreadcrumbs) {
      breadcrumbLinesRef.current.forEach((line) => map.removeLayer(line));
      breadcrumbLinesRef.current.clear();
      return;
    }

    const trailColors = ['#5EE0A0', '#37D4C4', '#FF6A4D', '#FFB800', '#A78BFA'];

    breadcrumbLinesRef.current.forEach((line, id) => {
      const coords = breadcrumbs[id];
      if (!coords || coords.length < 2) {
        map.removeLayer(line);
        breadcrumbLinesRef.current.delete(id);
      }
    });

    Object.entries(breadcrumbs).forEach(([vehicleId, coords], index) => {
      if (coords.length < 2) return;
      const latLngs = coords.map((c) => [c.lat, c.lng] as [number, number]);
      const isSelected = selectedVehicle?.id === vehicleId;

      const color = isSelected ? '#5EE0A0' : trailColors[index % trailColors.length];

      let line = breadcrumbLinesRef.current.get(vehicleId);
      if (line) {
        line.setLatLngs(latLngs);
        line.setStyle({
          color,
          weight: isSelected ? 5.0 : 3.5,
          opacity: isSelected ? 1.0 : 0.85,
        });
      } else {
        line = L.polyline(latLngs, {
          color,
          weight: isSelected ? 5.0 : 3.5,
          opacity: isSelected ? 1.0 : 0.85,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(map);
        breadcrumbLinesRef.current.set(vehicleId, line);
      }
    });
  }, [breadcrumbs, showBreadcrumbs, selectedVehicleId]);

  // Highlighted Corridor Polyline
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (corridorLineRef.current) {
      map.removeLayer(corridorLineRef.current);
      corridorLineRef.current = null;
    }

    if (highlightedCorridor && highlightedCorridor.waypoints.length >= 2) {
      const latLngs = highlightedCorridor.waypoints.map(
        (wp) => [wp.lat, wp.lng] as [number, number]
      );
      const line = L.polyline(latLngs, {
        color: '#FFB800',
        weight: 5,
        opacity: 0.92,
        dashArray: '10, 8',
        lineCap: 'round',
      }).addTo(map);
      line.bindTooltip(`<b>Corridor:</b> ${highlightedCorridor.name}`, {
        sticky: true,
      });
      corridorLineRef.current = line;
      map.fitBounds(L.latLngBounds(latLngs).pad(0.22), {
        maxZoom: Math.max(region.maxZoom, 12),
        animate: true,
      });
    }
  }, [highlightedCorridor, region.maxZoom]);

  // Geofences
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    geofenceCirclesRef.current.forEach((circle) => map.removeLayer(circle));
    geofenceCirclesRef.current = [];

    if (showGeofences && geofences.length > 0) {
      geofences.forEach((geo) => {
        const circle = L.circle([geo.center.lat, geo.center.lng], {
          radius: geo.radiusMeters,
          color: geo.color || '#37D4C4',
          fillColor: geo.color || '#37D4C4',
          fillOpacity: theme === 'dark' ? 0.2 : 0.15,
          weight: 2.5,
          dashArray: '6, 6',
        }).addTo(map);

        circle.bindTooltip(`<b>${geo.name}</b><br/>${geo.currentVehicleCount} ${region.name} units`, {
          permanent: false,
          direction: 'top',
        });

        geofenceCirclesRef.current.push(circle);
      });
    }
  }, [geofences, showGeofences, theme, region.name]);

  const handleZoom = (delta: number) => {
    if (!mapInstanceRef.current) return;
    mapInstanceRef.current.setZoom(mapInstanceRef.current.getZoom() + delta);
  };

  return (
    <div
      className={`relative w-full h-[400px] lg:h-[430px] rounded-2xl overflow-hidden shadow-lg border border-[#BFCDC6] dark:border-[#25393F] select-none bg-[#091113] ${className}`}
    >
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      <div className="absolute top-3 left-3 right-3 z-[400] flex items-center justify-between pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 bg-[#F7FAF7]/95 dark:bg-[#111D21]/95 backdrop-blur-md p-1 rounded-xl shadow-md border border-[#BFCDC6] dark:border-[#25393F] text-xs">
          <button
            onClick={() => setActiveLayer('theme')}
            className={`px-2.5 py-1 rounded-lg font-mono font-semibold transition-all cursor-pointer ${
              activeLayer === 'theme'
                ? 'bg-[#FFB800] text-[#1A1300] font-bold'
                : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
            }`}
          >
            {theme === 'dark' ? 'Dark Canvas' : 'Clean Street'}
          </button>
          <button
            onClick={() => setActiveLayer('osm')}
            className={`px-2.5 py-1 rounded-lg font-mono font-semibold transition-all cursor-pointer ${
              activeLayer === 'osm'
                ? 'bg-[#FFB800] text-[#1A1300] font-bold'
                : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
            }`}
          >
            OpenStreetMap
          </button>
          <button
            onClick={() => setActiveLayer('satellite')}
            className={`px-2.5 py-1 rounded-lg font-mono font-semibold transition-all cursor-pointer ${
              activeLayer === 'satellite'
                ? 'bg-[#FFB800] text-[#1A1300] font-bold'
                : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
            }`}
          >
            Satellite
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 bg-[#F7FAF7]/95 dark:bg-[#111D21]/95 backdrop-blur-md p-1 rounded-xl shadow-md border border-[#BFCDC6] dark:border-[#25393F] text-xs">
          <button
            onClick={() => setShowGeofences(!showGeofences)}
            title="Toggle Geofence Zones"
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1 font-mono font-semibold transition-all cursor-pointer ${
              showGeofences
                ? 'bg-[#37D4C4]/20 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/35'
                : 'text-[#4A5F5A] dark:text-[#97ACA6]'
            }`}
          >
            <Radio className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Zones</span>
          </button>

          <button
            onClick={() => setShowBreadcrumbs(!showBreadcrumbs)}
            title="Toggle Breadcrumb Trails"
            className={`px-2.5 py-1 rounded-lg flex items-center gap-1 font-mono font-semibold transition-all cursor-pointer ${
              showBreadcrumbs
                ? 'bg-[#5EE0A0]/20 text-[#0E8F55] dark:text-[#5EE0A0] border border-[#5EE0A0]/35'
                : 'text-[#4A5F5A] dark:text-[#97ACA6]'
            }`}
          >
            <Navigation2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Trails</span>
          </button>

          <button
            onClick={fitFleetBounds}
            title={`Center and Fit ${region.name} Fleet`}
            className="p-1.5 rounded-lg text-[#4A5F5A] dark:text-[#97ACA6] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] transition-colors cursor-pointer"
          >
            <Maximize2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="absolute bottom-4 left-4 z-[400] flex flex-col bg-[#F7FAF7]/95 dark:bg-[#111D21]/95 backdrop-blur-md rounded-xl shadow-md border border-[#BFCDC6] dark:border-[#25393F] overflow-hidden text-[#0D1B1E] dark:text-[#E8F0EC]">
        <button
          onClick={() => handleZoom(1)}
          className="p-2 hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] border-b border-[#BFCDC6] dark:border-[#25393F] font-bold cursor-pointer"
          title="Zoom In"
        >
          +
        </button>
        <button
          onClick={() => handleZoom(-1)}
          className="p-2 hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] font-bold cursor-pointer"
          title="Zoom Out"
        >
          &minus;
        </button>
      </div>

      <div className="absolute bottom-4 left-16 z-[400] pointer-events-none hidden sm:flex items-center gap-2">
        <div className="bg-[#091113]/90 backdrop-blur-md border border-[#37D4C4]/40 text-[#E8F0EC] px-3 py-1.5 rounded-xl shadow-lg flex items-center gap-2 text-xs">
          <span className="h-2 w-2 rounded-full bg-[#37D4C4] animate-ping" />
          <span className="font-semibold">{region.name} Freight Network</span>
          <span className="text-[10px] text-[#37D4C4] font-mono font-bold bg-[#37D4C4]/15 px-1.5 py-0.5 rounded uppercase">
            {region.scope} &bull; {region.countryCode}
          </span>
        </div>
      </div>

      {selectedVehicle && (
        <div
          onClick={() => flyToVehicle(selectedVehicle)}
          title="Click to center map on vehicle"
          className="absolute bottom-4 right-4 z-[400] bg-[#F7FAF7]/95 dark:bg-[#111D21]/95 backdrop-blur-md rounded-xl px-3.5 py-2.5 shadow-xl border border-[#BFCDC6] dark:border-[#25393F] text-xs flex items-center gap-3 cursor-pointer hover:border-[#FFB800] hover:scale-[1.02] transition-all group"
        >
          <div className="p-2 rounded-lg bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border border-[#5EE0A0]/30 group-hover:bg-[#FFB800]/20 group-hover:text-[#FFB800] transition-colors">
            <Crosshair className="h-4 w-4" />
          </div>
          <div>
            <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] leading-tight flex items-center gap-1.5">
              <span>{selectedVehicle.name}</span>
              <span className="text-[10px] text-[#0E8F55] dark:text-[#5EE0A0] font-mono font-bold">
                {selectedVehicle.speedKmh} km/h
              </span>
            </div>
            <div className="text-[11px] text-[#4A5F5A] dark:text-[#97ACA6] truncate max-w-[210px] flex items-center gap-1 mt-0.5">
              <span>📍</span>
              <span>{selectedVehicle.location.address || `${region.name} Active Route`}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
