import React, { useState, useRef, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  MapPin,
  Sun,
  Moon,
  LogOut,
  User as UserIcon,
  Globe2,
  Search,
  Loader2,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { AuthUser } from '../context/AuthContext';
import { useRegion } from '../context/RegionContext';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import { FleetRegion, searchLocations } from '../services/regionService';
import { GlobalSearch } from './GlobalSearch';
import { BrandMark } from './BrandMark';

interface HeaderProps {
  onRefresh?: () => void;
  unresolvedAlertsCount?: number;
  lastSyncTime?: Date;
  user?: AuthUser | null;
  onLogout?: () => void;
  onSelectTab?: (tab: string) => void;
  onSelectVehicle?: (vehicleId: string) => void;
  onSelectGeofence?: (geofenceId: string) => void;
  onSelectRoute?: (routeName: string) => void;
}

export const Header: React.FC<HeaderProps> = ({
  unresolvedAlertsCount,
  user,
  onLogout,
  onSelectTab,
  onSelectVehicle,
  onSelectGeofence,
  onSelectRoute,
}) => {
  const { theme, toggleTheme } = useTheme();
  const { region, presetRegions, selectRegion } = useRegion();
  const {
    isLiveCondenseStream,
    streamStatusLabel,
    isSandboxMode,
    overview,
    toggleSandboxFallback,
    reconnectStream,
  } = useRealtimeFleet();

  const alertBadgeCount = unresolvedAlertsCount ?? overview.openAlerts;

  const [menuOpen, setMenuOpen] = useState(false);
  const [regionMenuOpen, setRegionMenuOpen] = useState(false);
  const [locQuery, setLocQuery] = useState('');
  const [locResults, setLocResults] = useState<FleetRegion[]>(presetRegions);
  const [locLoading, setLocLoading] = useState(false);

  const menuRef = useRef<HTMLDivElement>(null);
  const regionMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
      if (regionMenuRef.current && !regionMenuRef.current.contains(e.target as Node)) {
        setRegionMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  useEffect(() => {
    if (!regionMenuOpen) return;
    if (!locQuery.trim()) {
      setLocResults(presetRegions);
      setLocLoading(false);
      return;
    }
    setLocLoading(true);
    const timer = window.setTimeout(async () => {
      const results = await searchLocations(locQuery);
      setLocResults(results);
      setLocLoading(false);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [locQuery, regionMenuOpen, presetRegions]);

  const handlePickRegion = (next: FleetRegion) => {
    selectRegion(next);
    setRegionMenuOpen(false);
    setLocQuery('');
  };

  const handleStreamBadgeClick = () => {
    if (isLiveCondenseStream || isSandboxMode) {
      toggleSandboxFallback();
    } else {
      reconnectStream();
    }
  };

  const displayName = user?.name || 'Fleet Operator';
  const displayCompany = user?.company || `${region.name} Operations Hub`;
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  return (
    <header className="h-16 px-4 sm:px-6 bg-[#EDF2EE]/90 dark:bg-[#091113]/90 backdrop-blur-md border-b border-[#BFCDC6] dark:border-[#1B2D32] flex items-center justify-between gap-3 select-none transition-colors relative z-40">
      {/* Brand & Interactive Location Analyzer Switcher */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2.5">
          <BrandMark size={30} />
          <div>
            <span className="font-display text-xl font-bold tracking-wider uppercase text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-2 leading-none">
              <span>
                FleetGuard <b className="text-[#855000] dark:text-[#FFC933]">AI</b>
              </span>
              {user?.mode === 'demo' && (
                <span className="text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-[#FFB800]/20 text-[#855000] dark:text-[#FFC933] border border-[#FFB800]/40">
                  DEMO
                </span>
              )}
            </span>

            <div className="relative" ref={regionMenuRef}>
              <button
                type="button"
                onClick={() => setRegionMenuOpen((o) => !o)}
                title="Switch city, state, or country to analyze"
                className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC] flex items-center gap-1 mt-0.5 cursor-pointer group"
              >
                <MapPin className="h-2.5 w-2.5 text-[#0A7F75] dark:text-[#37D4C4]" />
                <span className="font-semibold text-[#0A7F75] dark:text-[#37D4C4] group-hover:underline">
                  {region.name} Hub
                </span>
                <span className="text-[9px] uppercase px-1 rounded bg-[#E3EAE5] dark:bg-[#172A2F] border border-[#BFCDC6] dark:border-[#25393F]">
                  {region.scope}
                </span>
                <ChevronDown className="h-2.5 w-2.5 opacity-70" />
              </button>

              {regionMenuOpen && (
                <div className="absolute left-0 top-full mt-2 w-80 sm:w-96 rounded-2xl bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] shadow-2xl p-3 z-50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#4A5F5A] dark:text-[#97ACA6] flex items-center gap-1.5">
                      <Globe2 className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4]" />
                      Analyze City, State or Country
                    </span>
                    {locLoading && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-[#FFB800]" />
                    )}
                  </div>

                  <div className="relative">
                    <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#4A5F5A] dark:text-[#97ACA6]" />
                    <input
                      type="text"
                      value={locQuery}
                      onChange={(e) => setLocQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && locResults.length > 0) {
                          e.preventDefault();
                          handlePickRegion(locResults[0]);
                        }
                      }}
                      placeholder="Type city, state, or country (e.g. Tokyo, Texas, Germany)..."
                      autoFocus
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-xs text-[#0D1B1E] dark:text-[#E8F0EC] placeholder-[#4A5F5A] dark:placeholder-[#97ACA6] focus:outline-none focus:border-[#FFB800]"
                    />
                  </div>

                  <div className="max-h-64 overflow-y-auto space-y-1 pr-1">
                    {locResults.length === 0 ? (
                      <div className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] text-center py-4">
                        No matching locations found. Try another city, state, or country.
                      </div>
                    ) : (
                      locResults.map((loc) => {
                        const isActive = loc.id === region.id;
                        return (
                          <button
                            key={loc.id}
                            type="button"
                            onClick={() => handlePickRegion(loc)}
                            className={`w-full text-left p-2 rounded-xl border transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                              isActive
                                ? 'bg-[#E3EAE5] dark:bg-[#172A2F] border-[#FFB800]'
                                : 'border-transparent hover:bg-[#EDF2EE] dark:hover:bg-[#0D181B]'
                            }`}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">
                                {loc.name}
                              </div>
                              <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                                {loc.displayName}
                              </div>
                            </div>
                            <span
                              className={`text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded shrink-0 ${
                                loc.scope === 'country'
                                  ? 'bg-[#FFB800]/20 text-[#855000] dark:text-[#FFB800]'
                                  : loc.scope === 'state'
                                  ? 'bg-[#37D4C4]/20 text-[#0A7F75] dark:text-[#37D4C4]'
                                  : 'bg-[#5EE0A0]/20 text-[#0E8F55] dark:text-[#5EE0A0]'
                              }`}
                            >
                              {loc.scope}
                            </span>
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Center Interactive Global Search Bar */}
      <div className="flex-1 max-w-md mx-2 md:mx-4 hidden md:block">
        <GlobalSearch
          onSelectVehicle={onSelectVehicle}
          onSelectGeofence={onSelectGeofence}
          onSelectRoute={onSelectRoute}
          className="w-full"
        />
      </div>

      {/* Right Controls: Stream Connection Status Badge + Theme Toggle + Notifications + User Menu */}
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        {/* Stream Connection Status Indicator & Fallback Toggle */}
        <button
          type="button"
          onClick={handleStreamBadgeClick}
          title={
            isLiveCondenseStream
              ? 'Receiving live Kafka/Condense SSE events — click to switch to Simulated Sandbox Mode'
              : isSandboxMode
              ? 'Simulated Sandbox Mode active — click to reconnect to Live Condense Stream'
              : 'External stream disconnected (Simulated Sandbox Mode fallback) — click to retry Live Condense Stream'
          }
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] font-mono font-semibold transition-all cursor-pointer ${
            isLiveCondenseStream
              ? 'bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border-[#5EE0A0]/40 hover:bg-[#5EE0A0]/25'
              : 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFC933] border-[#FFB800]/45 hover:bg-[#FFB800]/25'
          }`}
        >
          <span
            className={`h-2 w-2 rounded-full shrink-0 ${
              isLiveCondenseStream ? 'bg-[#0E8F55] dark:bg-[#5EE0A0] animate-ping' : 'bg-[#FFB800]'
            }`}
          />
          <span className="hidden sm:inline">{streamStatusLabel}</span>
          <span className="sm:hidden">{isLiveCondenseStream ? 'Live' : 'Sandbox'}</span>
        </button>

        <button
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] text-xs text-[#0D1B1E] dark:text-[#E8F0EC] hover:border-[#855000] dark:hover:border-[#FFB800] transition-all cursor-pointer"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-[#FFB800]" />
              <span className="font-mono font-medium text-[11px] hidden lg:inline">Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-[#0A7F75]" />
              <span className="font-mono font-medium text-[11px] hidden lg:inline">Dark</span>
            </>
          )}
        </button>

        <button
          onClick={() => onSelectTab?.('alerts')}
          title="Open Alerts"
          className="relative p-2 rounded-full text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] transition-all cursor-pointer"
        >
          <Bell className="h-4 w-4" />
          {alertBadgeCount > 0 && (
            <span className="absolute top-1 right-1 h-4 w-4 rounded-full bg-[#C93216] dark:bg-[#FF6A4D] text-white text-[9px] font-mono font-bold flex items-center justify-center">
              {alertBadgeCount}
            </span>
          )}
        </button>

        <div className="relative pl-2 border-l border-[#BFCDC6] dark:border-[#25393F]" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="flex items-center gap-2 cursor-pointer group rounded-full py-1 px-1.5 hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] transition-colors"
          >
            <span className="h-8 w-8 rounded-full bg-[#FFB800] text-[#1A1300] font-display font-bold text-sm flex items-center justify-center tracking-wider">
              {initials || <UserIcon className="h-4 w-4" />}
            </span>
            <span className="text-xs font-semibold text-[#0D1B1E] dark:text-[#E8F0EC] hidden sm:inline">
              {displayName}
            </span>
            <ChevronDown className="h-3 w-3 text-[#4A5F5A] dark:text-[#97ACA6]" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 top-full mt-2 w-60 rounded-xl bg-[#F7FAF7] dark:bg-[#111D21] border border-[#BFCDC6] dark:border-[#25393F] shadow-xl p-2 z-50">
              <div className="px-3 py-2 border-b border-[#D3DED8] dark:border-[#1B2D32] mb-1">
                <div className="text-xs font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">
                  {displayName}
                </div>
                <div className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                  {user?.email || 'demo@fleetguard.ai'}
                </div>
                <div className="text-[10px] font-mono text-[#0A7F75] dark:text-[#37D4C4] mt-0.5 truncate">
                  {displayCompany}
                </div>
              </div>
              {onLogout && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onLogout();
                  }}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold text-[#C93216] dark:text-[#FF6A4D] hover:bg-[#E3EAE5] dark:hover:bg-[#172A2F] transition-colors cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Sign out to landing</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
