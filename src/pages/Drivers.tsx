import React, { useMemo } from 'react';
import { DriverInfo, Vehicle } from '../types';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import {
  UserCheck,
  ShieldAlert,
  Gauge,
  Navigation,
  Fuel,
  Award,
  AlertTriangle,
  Clock,
} from 'lucide-react';

interface DriversProps {
  onLocateVehicle?: (vehicleId: string) => void;
}

interface DriverScoreRow {
  vehicle: Vehicle;
  driver: DriverInfo;
  openIncidents: number;
  criticalIncidents: number;
  rollingAvgSpeedKmh: number;
  peakSpeedKmh: number;
  dwellSeconds: number;
  safetyScore: number;
}

export const Drivers: React.FC<DriversProps> = ({ onLocateVehicle }) => {
  const {
    vehicles,
    alerts,
    overview,
    metrics,
    windowMetrics,
    isLiveCondenseStream,
    streamStatusLabel,
  } = useRealtimeFleet();
  const [filter, setFilter] = React.useState<'all' | 'flagged' | 'top'>('all');

  const rows = useMemo<DriverScoreRow[]>(() => {
    const unresolved = alerts.filter((a) => !a.resolved);
    return vehicles
      .map((v) => {
        const unitAlerts = unresolved.filter((a) => a.vehicleId === v.id);
        const criticalCount = unitAlerts.filter((a) => a.severity === 'critical').length;
        const wm = windowMetrics[v.id];
        const rollingAvgSpeedKmh = wm ? wm.rollingAvgSpeedKmh : Math.round(v.speedKmh);
        const peakSpeedKmh = wm ? wm.peakSpeedKmh : Math.round(v.speedKmh);
        const dwellSeconds = wm ? wm.dwellSeconds : 0;
        const overspeedPenalty = v.speedKmh > 90 || peakSpeedKmh > 95 ? 14 : 0;
        const dwellPenalty = dwellSeconds >= 15 ? 6 : 0;
        const sohPenalty = v.batteryHealthPercent < 85 ? 5 : 0;
        const rawScore =
          100 -
          criticalCount * 15 -
          (unitAlerts.length - criticalCount) * 7 -
          overspeedPenalty -
          dwellPenalty -
          sohPenalty;
        const safetyScore = Math.max(38, Math.min(100, rawScore));
        return {
          vehicle: v,
          driver: v.driver,
          openIncidents: unitAlerts.length,
          criticalIncidents: criticalCount,
          rollingAvgSpeedKmh,
          peakSpeedKmh,
          dwellSeconds,
          safetyScore,
        };
      })
      .sort((a, b) => a.safetyScore - b.safetyScore);
  }, [vehicles, alerts, windowMetrics]);

  const filteredRows = rows.filter((row) => {
    if (filter === 'flagged') {
      return row.openIncidents > 0 || row.vehicle.speedKmh > 90 || row.safetyScore < 85;
    }
    if (filter === 'top') {
      return row.safetyScore >= 90 && row.openIncidents === 0;
    }
    return true;
  });

  const flaggedCount = rows.filter(
    (r) => r.openIncidents > 0 || r.vehicle.speedKmh > 90 || r.safetyScore < 85
  ).length;
  const compliantCount = rows.length - flaggedCount;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-5 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-[#FFB800] text-[#1A1300] flex items-center justify-center shadow-sm">
            <UserCheck className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                Driver Safety Scorecard &amp; Compliance
              </h2>
              <span
                className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border ${
                  isLiveCondenseStream
                    ? 'bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border-[#5EE0A0]/35'
                    : 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFC933] border-[#FFB800]/40'
                }`}
              >
                {streamStatusLabel}
              </span>
            </div>
            <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
              Live operator risk rankings computed from Condense overspeed (&gt;90 km/h), sudden braking, and geofence breach events
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'flagged', 'top'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono font-bold capitalize transition-colors cursor-pointer ${
                filter === tab
                  ? 'bg-[#FFB800] text-[#1A1300]'
                  : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#4A5F5A] dark:text-[#97ACA6] border border-[#BFCDC6] dark:border-[#25393F]'
              }`}
            >
              {tab === 'all'
                ? `All Drivers (${rows.length})`
                : tab === 'flagged'
                ? `Needs Review (${flaggedCount})`
                : `Compliant (${compliantCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold">
              Fleet Safety Index
            </span>
            <div className="text-2xl font-extrabold font-mono text-[#0E8F55] dark:text-[#5EE0A0] mt-1">
              {overview.fleetSafetyScore}%
            </div>
          </div>
          <Award className="h-6 w-6 text-[#0E8F55] dark:text-[#5EE0A0]" />
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold">
              Flagged Operators
            </span>
            <div className="text-2xl font-extrabold font-mono text-[#C93216] dark:text-[#FF6A4D] mt-1">
              {flaggedCount}
            </div>
          </div>
          <AlertTriangle className="h-6 w-6 text-[#C93216] dark:text-[#FF6A4D]" />
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#37D4C4]/35 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold">
              CEP Window Avg / Peak
            </span>
            <div className="text-2xl font-extrabold font-mono text-[#0A7F75] dark:text-[#37D4C4] mt-1">
              {metrics.rollingAvgSpeedKmh ?? overview.avgFleetSpeedKmh} / {metrics.peakSpeedKmh ?? overview.avgFleetSpeedKmh}{' '}
              <span className="text-xs font-normal">km/h</span>
            </div>
          </div>
          <Gauge className="h-6 w-6 text-[#0A7F75] dark:text-[#37D4C4]" />
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#FFB800]/35 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold">
              Max Yard Dwell
            </span>
            <div className="text-2xl font-extrabold font-mono text-[#855000] dark:text-[#FFB800] mt-1">
              {metrics.maxDwellSeconds ?? 0}s
            </div>
          </div>
          <Clock className="h-6 w-6 text-[#855000] dark:text-[#FFB800]" />
        </div>
      </div>

      {/* Driver Leaderboard Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {filteredRows.map(
          ({
            vehicle,
            driver,
            openIncidents,
            rollingAvgSpeedKmh,
            peakSpeedKmh,
            dwellSeconds,
            safetyScore,
          }) => {
            const isSpeeding = vehicle.speedKmh > 90;
            const badgeColor =
              safetyScore >= 90
                ? 'text-[#0E8F55] dark:text-[#5EE0A0] bg-[#5EE0A0]/15 border-[#5EE0A0]/35'
                : safetyScore >= 75
                ? 'text-[#855000] dark:text-[#FFC933] bg-[#FFB800]/15 border-[#FFB800]/40'
                : 'text-[#C93216] dark:text-[#FF6A4D] bg-[#FF6A4D]/15 border-[#FF6A4D]/40';

            return (
              <div
                key={vehicle.id}
                className="bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl p-4 border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#37D4C4] transition-all flex flex-col justify-between gap-3 shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                        {driver.name}
                      </div>
                      <div className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
                        {vehicle.plateNumber} · Rating {driver.rating}★
                      </div>
                    </div>
                    <span className={`text-xs font-mono font-extrabold px-2 py-0.5 rounded-lg border ${badgeColor}`}>
                      {safetyScore}%
                    </span>
                  </div>

                  <div className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] truncate">
                    {vehicle.name}
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] font-mono bg-[#EDF2EE] dark:bg-[#0D181B] p-2.5 rounded-xl border border-[#BFCDC6] dark:border-[#1B2D32]">
                    <div>
                      <span className="text-[#4A5F5A] dark:text-[#97ACA6] block text-[10px]">Live Speed</span>
                      <b className={isSpeeding ? 'text-[#C93216] dark:text-[#FF6A4D]' : 'text-[#0D1B1E] dark:text-[#E8F0EC]'}>
                        {Math.round(vehicle.speedKmh)} km/h
                      </b>
                    </div>
                    <div>
                      <span className="text-[#4A5F5A] dark:text-[#97ACA6] block text-[10px]">10-Evt Avg / Peak</span>
                      <b className="text-[#0A7F75] dark:text-[#37D4C4]">
                        {Math.round(rollingAvgSpeedKmh)} / {Math.round(peakSpeedKmh)}
                      </b>
                    </div>
                    <div>
                      <span className="text-[#4A5F5A] dark:text-[#97ACA6] block text-[10px] flex items-center gap-0.5">
                        <Fuel className="h-2.5 w-2.5" /> Energy · Dwell
                      </span>
                      <b className={dwellSeconds >= 15 ? 'text-[#855000] dark:text-[#FFB800]' : 'text-[#0D1B1E] dark:text-[#E8F0EC]'}>
                        {Math.round(vehicle.fuelLevelPercent)}% · {dwellSeconds}s
                      </b>
                    </div>
                    <div>
                      <span className="text-[#4A5F5A] dark:text-[#97ACA6] block text-[10px] flex items-center gap-0.5">
                        <ShieldAlert className="h-2.5 w-2.5" /> Open Alerts
                      </span>
                      <b className={openIncidents > 0 ? 'text-[#C93216] dark:text-[#FF6A4D]' : 'text-[#0E8F55] dark:text-[#5EE0A0]'}>
                        {openIncidents}
                      </b>
                    </div>
                  </div>
                </div>

              <div className="flex items-center justify-between pt-2 border-t border-[#D3DED8] dark:border-[#1B2D32] text-xs">
                <span className="font-mono text-[10px] uppercase text-[#4A5F5A] dark:text-[#97ACA6]">
                  Status: <b className="text-[#0D1B1E] dark:text-[#E8F0EC]">{vehicle.status}</b>
                </span>
                {onLocateVehicle && (
                  <button
                    type="button"
                    onClick={() => onLocateVehicle(vehicle.id)}
                    className="px-2.5 py-1 rounded-lg bg-[#FFB800] text-[#1A1300] font-mono text-[11px] font-bold hover:brightness-105 flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="h-3 w-3" />
                    <span>Locate</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

