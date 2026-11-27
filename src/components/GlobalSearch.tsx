import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  X,
  Truck,
  Compass,
  Navigation,
  ArrowRight,
  CornerDownLeft,
  Globe2,
  Loader2,
} from 'lucide-react';
import { geofenceService } from '../services/geofenceService';
import { FleetRegion, searchLocations } from '../services/regionService';
import { useRegion } from '../context/RegionContext';
import { gpsSimulator } from '../simulation/gpsSimulator';
import { Vehicle, Geofence } from '../types';

interface GlobalSearchProps {
  onSelectVehicle?: (vehicleId: string) => void;
  onSelectGeofence?: (geofenceId: string) => void;
  onSelectRoute?: (routeName: string) => void;
  className?: string;
}

export const GlobalSearch: React.FC<GlobalSearchProps> = ({
  onSelectVehicle,
  onSelectGeofence,
  onSelectRoute,
  className = '',
}) => {
  const { region, presetRegions, selectRegion, regionVersion } = useRegion();
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [matchedRegions, setMatchedRegions] = useState<FleetRegion[]>([]);
  const [locLoading, setLocLoading] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setVehicles(gpsSimulator.getVehicles());
    geofenceService.getGeofences().then(setGeofences);
  }, [regionVersion]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        setIsOpen(true);
      } else if (e.key === 'Escape') {
        setIsOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmed = query.trim().toLowerCase();

  // Live location search (city / state / country)
  useEffect(() => {
    if (!trimmed) {
      setMatchedRegions([]);
      setLocLoading(false);
      return;
    }
    setLocLoading(true);
    const timer = window.setTimeout(async () => {
      const results = await searchLocations(trimmed);
      setMatchedRegions(results);
      setLocLoading(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [trimmed]);

  const matchedVehicles = trimmed
    ? vehicles.filter(
        (v) =>
          v.name.toLowerCase().includes(trimmed) ||
          v.plateNumber.toLowerCase().includes(trimmed) ||
          v.driver.name.toLowerCase().includes(trimmed) ||
          v.location.address?.toLowerCase().includes(trimmed) ||
          v.status.toLowerCase().includes(trimmed) ||
          v.type.toLowerCase().includes(trimmed)
      )
    : [];

  const matchedGeofences = trimmed
    ? geofences.filter(
        (g) =>
          g.name.toLowerCase().includes(trimmed) ||
          g.category.toLowerCase().includes(trimmed)
      )
    : [];

  const corridors = region.corridors.map((name, idx) => ({
    name,
    route: `${region.hubNames[idx % region.hubNames.length]} ↔ ${region.hubNames[(idx + 1) % region.hubNames.length]}`,
  }));

  const matchedCorridors = trimmed
    ? corridors.filter(
        (c) =>
          c.name.toLowerCase().includes(trimmed) ||
          c.route.toLowerCase().includes(trimmed)
      )
    : [];

  const totalResults =
    matchedRegions.length +
    matchedVehicles.length +
    matchedGeofences.length +
    matchedCorridors.length;

  const handleSelectRegionItem = (loc: FleetRegion) => {
    selectRegion(loc);
    setQuery('');
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleSelectVehicleItem = (vehicle: Vehicle) => {
    onSelectVehicle?.(vehicle.id);
    setQuery(vehicle.name);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleSelectGeofenceItem = (geofence: Geofence) => {
    onSelectGeofence?.(geofence.id);
    setQuery(geofence.name);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleSelectCorridorItem = (corridorName: string) => {
    onSelectRoute?.(corridorName);
    setQuery(corridorName);
    setIsOpen(false);
    inputRef.current?.blur();
  };

  const handleClear = () => {
    setQuery('');
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (matchedRegions.length > 0 && matchedVehicles.length === 0) {
        handleSelectRegionItem(matchedRegions[0]);
      } else if (matchedVehicles.length > 0) {
        handleSelectVehicleItem(matchedVehicles[highlightedIndex] || matchedVehicles[0]);
      } else if (matchedRegions.length > 0) {
        handleSelectRegionItem(matchedRegions[0]);
      } else if (matchedGeofences.length > 0) {
        handleSelectGeofenceItem(matchedGeofences[0]);
      } else if (matchedCorridors.length > 0) {
        handleSelectCorridorItem(matchedCorridors[0].name);
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % Math.max(1, totalResults));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev - 1 + totalResults) % Math.max(1, totalResults));
    }
  };

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <div className="relative w-72 sm:w-80 md:w-96">
        <Search className="h-4 w-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#4A5F5A] dark:text-[#97ACA6] pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleInputKeyDown}
          onFocus={() => setIsOpen(true)}
          placeholder="Search city, state, country or vehicle..."
          className="w-full bg-[#F7FAF7] dark:bg-[#111D21] text-xs text-[#0D1B1E] dark:text-[#E8F0EC] placeholder-[#4A5F5A] dark:placeholder-[#97ACA6] rounded-full pl-10 pr-20 py-2 border border-[#BFCDC6] dark:border-[#25393F] shadow-xs focus:outline-none focus:ring-2 focus:ring-[#FFB800]/25 focus:border-[#FFB800] transition-all font-sans"
        />

        <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
          {query ? (
            <div className="flex items-center gap-1">
              {locLoading && (
                <Loader2 className="h-3 w-3 animate-spin text-[#FFB800]" />
              )}
              <button
                type="button"
                onClick={() => {
                  if (matchedVehicles.length > 0) {
                    handleSelectVehicleItem(matchedVehicles[0]);
                  } else if (matchedRegions.length > 0) {
                    handleSelectRegionItem(matchedRegions[0]);
                  }
                }}
                title="Locate or analyze"
                className="p-1 rounded-full text-[#0A7F75] dark:text-[#37D4C4] hover:bg-[#37D4C4]/15 transition-colors"
              >
                <CornerDownLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={handleClear}
                className="p-1 rounded-full text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] transition-colors"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-1.5 py-0.5 text-[9px] font-mono font-medium text-[#4A5F5A] dark:text-[#97ACA6] bg-[#E3EAE5] dark:bg-[#172A2F] border border-[#BFCDC6] dark:border-[#25393F] rounded">
              <span className="text-[10px]">⌘</span>K
            </kbd>
          )}
        </div>
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 mt-2 z-50 bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] rounded-2xl shadow-2xl overflow-hidden text-xs max-h-[480px] overflow-y-auto">
          {!trimmed && (
            <div className="p-3.5 space-y-3">
              <div>
                <div className="text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
                  <Globe2 className="h-3 w-3 text-[#0A7F75] dark:text-[#37D4C4]" />
                  Analyze City, State or Country
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {presetRegions.slice(0, 8).map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectRegionItem(loc);
                      }}
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium transition-all cursor-pointer ${
                        loc.id === region.id
                          ? 'bg-[#FFB800] text-[#1A1300] border-[#FFB800] font-bold'
                          : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#0D1B1E] dark:text-[#E8F0EC] border-[#BFCDC6] dark:border-[#25393F] hover:border-[#37D4C4]'
                      }`}
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-[#D3DED8] dark:border-[#1B2D32]">
                <div className="text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider mb-2">
                  Active Units in {region.name} ({vehicles.length})
                </div>
                <div className="space-y-1">
                  {vehicles.slice(0, 3).map((v) => (
                    <div
                      key={v.id}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        handleSelectVehicleItem(v);
                      }}
                      className="p-2 rounded-xl hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] cursor-pointer flex items-center justify-between transition-colors group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="p-1.5 rounded-lg bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4]">
                          <Truck className="h-3.5 w-3.5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">
                            {v.name}
                          </div>
                          <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                            {v.plateNumber} • {v.driver.name}
                          </div>
                        </div>
                      </div>
                      <span className="text-[10px] font-mono text-[#0E8F55] dark:text-[#5EE0A0] font-bold px-2 py-0.5 rounded bg-[#5EE0A0]/15">
                        {v.speedKmh} km/h
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {trimmed && (
            <div>
              {totalResults === 0 && !locLoading ? (
                <div className="p-6 text-center text-[#4A5F5A] dark:text-[#97ACA6]">
                  <Search className="h-6 w-6 mx-auto mb-2 opacity-40" />
                  <p className="font-semibold text-[#0D1B1E] dark:text-[#E8F0EC]">
                    No results found for "{query}"
                  </p>
                  <p className="text-[11px] mt-1">
                    Try a city, state, country (e.g. Mumbai, Texas, Germany) or vehicle plate
                  </p>
                </div>
              ) : (
                <div className="p-2 divide-y divide-[#D3DED8] dark:divide-[#1B2D32]">
                  {/* Category 0: Global Locations (City / State / Country) */}
                  {matchedRegions.length > 0 && (
                    <div className="py-2 first:pt-1 last:pb-1">
                      <div className="px-2.5 pb-1.5 text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider flex items-center justify-between">
                        <span>Locations to Analyze ({matchedRegions.length})</span>
                        <span className="text-[#0A7F75] dark:text-[#37D4C4]">
                          City / State / Country
                        </span>
                      </div>
                      <div className="space-y-1">
                        {matchedRegions.map((loc) => (
                          <div
                            key={loc.id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectRegionItem(loc);
                            }}
                            className="p-2 rounded-xl hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] cursor-pointer flex items-center justify-between transition-colors group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-1.5 rounded-lg bg-[#FFB800]/20 text-[#855000] dark:text-[#FFB800]">
                                <Globe2 className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate flex items-center gap-1.5">
                                  <span>{loc.name}</span>
                                  <span className="text-[9px] font-mono uppercase px-1.5 py-0.5 rounded bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4]">
                                    {loc.scope}
                                  </span>
                                </div>
                                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                                  {loc.displayName}
                                </div>
                              </div>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-[#855000] dark:text-[#FFB800] flex items-center gap-1 shrink-0">
                              <span>Analyze</span>
                              <ArrowRight className="h-3 w-3" />
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Category 1: Vehicles */}
                  {matchedVehicles.length > 0 && (
                    <div className="py-2 first:pt-1 last:pb-1">
                      <div className="px-2.5 pb-1.5 text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider flex items-center justify-between">
                        <span>Vehicles ({matchedVehicles.length})</span>
                        <span className="text-[#0A7F75] dark:text-[#37D4C4]">
                          {region.name}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {matchedVehicles.map((v, idx) => (
                          <div
                            key={v.id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectVehicleItem(v);
                            }}
                            className={`p-2 rounded-xl cursor-pointer flex items-center justify-between transition-colors ${
                              idx === highlightedIndex
                                ? 'bg-[#E3EAE5] dark:bg-[#172A2F] border border-[#FFB800]/50'
                                : 'hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] border border-transparent'
                            }`}
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-1.5 rounded-lg bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4]">
                                <Truck className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">
                                  {v.name}
                                </div>
                                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate flex items-center gap-1.5">
                                  <span className="font-mono font-medium">{v.plateNumber}</span>
                                  <span>•</span>
                                  <span>{v.driver.name}</span>
                                </div>
                              </div>
                            </div>

                            <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0]">
                              {v.speedKmh} km/h
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Category 2: Geofences */}
                  {matchedGeofences.length > 0 && (
                    <div className="py-2 first:pt-1 last:pb-1">
                      <div className="px-2.5 pb-1.5 text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider flex items-center justify-between">
                        <span>Geofences ({matchedGeofences.length})</span>
                        <span className="text-[#0A7F75] dark:text-[#37D4C4]">
                          {region.name} Zones
                        </span>
                      </div>
                      <div className="space-y-1">
                        {matchedGeofences.map((g) => (
                          <div
                            key={g.id}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectGeofenceItem(g);
                            }}
                            className="p-2 rounded-xl hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] cursor-pointer flex items-center justify-between transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-1.5 rounded-lg bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4]">
                                <Compass className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">
                                  {g.name}
                                </div>
                                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                                  {g.category} • Radius {(g.radiusMeters / 1000).toFixed(1)} km
                                </div>
                              </div>
                            </div>
                            <ArrowRight className="h-3 w-3 text-[#4A5F5A] dark:text-[#97ACA6]" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Category 3: Corridors */}
                  {matchedCorridors.length > 0 && (
                    <div className="py-2 first:pt-1 last:pb-1">
                      <div className="px-2.5 pb-1.5 text-[10px] font-mono font-bold text-[#4A5F5A] dark:text-[#97ACA6] uppercase tracking-wider">
                        Route Corridors ({matchedCorridors.length})
                      </div>
                      <div className="space-y-1">
                        {matchedCorridors.map((c) => (
                          <div
                            key={c.name}
                            onMouseDown={(e) => {
                              e.preventDefault();
                              handleSelectCorridorItem(c.name);
                            }}
                            className="p-2 rounded-xl hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] cursor-pointer flex items-center justify-between transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="p-1.5 rounded-lg bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0]">
                                <Navigation className="h-3.5 w-3.5" />
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">
                                  {c.name}
                                </div>
                                <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                                  {c.route}
                                </div>
                              </div>
                            </div>
                            <ArrowRight className="h-3 w-3 text-[#4A5F5A] dark:text-[#97ACA6]" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="px-3 py-2 bg-[#EDF2EE] dark:bg-[#0D181B] border-t border-[#D3DED8] dark:border-[#1B2D32] flex items-center justify-between text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
            <span>
              <kbd className="px-1 py-0.5 rounded bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F]">
                ↵ Enter
              </kbd>{' '}
              analyze / select
            </span>
            <span className="font-semibold text-[#0A7F75] dark:text-[#37D4C4]">
              Global Fleet Search
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
