import React, { useState } from 'react';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import {
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Filter,
  Clock,
  MapPin,
  Check,
  Flame,
  Download,
  Navigation,
} from 'lucide-react';

interface AlertsProps {
  onLocateVehicle?: (vehicleId: string) => void;
}

const ALERT_TYPE_FILTERS: { id: string; label: string }[] = [
  { id: 'all', label: 'All Types' },
  { id: 'geofence_breach', label: 'Geofence' },
  { id: 'overspeed', label: 'Overspeed' },
  { id: 'sudden_braking', label: 'Sudden Stop' },
  { id: 'idle_extended', label: 'Yard Dwell' },
  { id: 'battery_low', label: 'Energy Drop' },
];

const DISPATCH_ACTIONS = [
  'Speed Governor Warning Sent',
  'Rerouted via Safe Corridor',
  'Authorized Terminal Entry Verified',
  'Maintenance Inspection Scheduled',
];

function downloadBlob(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const Alerts: React.FC<AlertsProps> = ({ onLocateVehicle }) => {
  const { alerts, resolveAlert, isLiveCondenseStream, streamStatusLabel } = useRealtimeFleet();
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const [selectedActions, setSelectedActions] = useState<Record<string, string>>({});

  const exportAuditCsv = () => {
    const header = 'id,vehicle_id,vehicle_name,plate,type,severity,status,dispatch_action,resolved_at,location,message';
    const rows = alerts.map((a) =>
      [
        a.id,
        a.vehicleId,
        a.vehicleName,
        a.plateNumber,
        a.type,
        a.severity,
        a.resolved ? 'resolved' : 'open',
        a.resolutionAction || '',
        a.resolvedAt || '',
        a.location.address,
        a.message,
      ]
        .map((val) => `"${String(val).replace(/"/g, '""')}"`)
        .join(',')
    );
    downloadBlob('fleetguard-incident-audit.csv', [header, ...rows].join('\n'), 'text/csv;charset=utf-8;');
  };

  const exportAuditJson = () => {
    downloadBlob(
      'fleetguard-incident-audit.json',
      JSON.stringify({ exportedAt: new Date().toISOString(), count: alerts.length, alerts }, null, 2),
      'application/json'
    );
  };

  const filtered = alerts.filter((a) => {
    const matchesSeverity = severityFilter === 'all' || a.severity === severityFilter;
    const matchesType = typeFilter === 'all' || a.type === typeFilter;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'open' && !a.resolved) ||
      (statusFilter === 'resolved' && a.resolved);
    return matchesSeverity && matchesType && matchesStatus;
  });

  const criticalCount = alerts.filter((a) => a.severity === 'critical' && !a.resolved).length;
  const openCount = alerts.filter((a) => !a.resolved).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#C93216]/35 dark:border-[#FF6A4D]/35 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] font-semibold uppercase">
              Critical Threats
            </span>
            <div className="text-2xl font-extrabold text-[#C93216] dark:text-[#FF6A4D] font-mono mt-1">
              {criticalCount}
            </div>
            <span className="text-[11px] text-[#C93216] dark:text-[#FF6A4D]">
              Requires immediate dispatch
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#FF6A4D]/15 text-[#C93216] dark:text-[#FF6A4D] border border-[#FF6A4D]/30">
            <Flame className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#FFB800]/45 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] font-semibold uppercase">
              Open Incidents
            </span>
            <div className="text-2xl font-extrabold text-[#855000] dark:text-[#FFB800] font-mono mt-1">
              {openCount}
            </div>
            <span className="text-[11px] text-[#855000] dark:text-[#FFC933]">
              Under dispatcher review
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#FFB800]/15 text-[#855000] dark:text-[#FFB800] border border-[#FFB800]/30">
            <AlertTriangle className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#5EE0A0]/40 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] font-semibold uppercase">
              Resolved Today
            </span>
            <div className="text-2xl font-extrabold text-[#0E8F55] dark:text-[#5EE0A0] font-mono mt-1">
              {alerts.filter((a) => a.resolved).length}
            </div>
            <span className="text-[11px] text-[#0E8F55] dark:text-[#5EE0A0]">
              Acknowledged &amp; cleared
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border border-[#5EE0A0]/30">
            <CheckCircle2 className="h-6 w-6" />
          </div>
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#37D4C4]/40 flex items-center justify-between">
          <div>
            <span className="font-mono text-xs text-[#4A5F5A] dark:text-[#97ACA6] font-semibold uppercase">
              Stream Source
            </span>
            <div className="text-sm font-extrabold text-[#0A7F75] dark:text-[#37D4C4] font-mono mt-1">
              {isLiveCondenseStream ? 'alexa_geofence_alerts' : 'Local Fallback'}
            </div>
            <span className="text-[11px] text-[#4A5F5A] dark:text-[#97ACA6]">
              {streamStatusLabel}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30">
            <Clock className="h-6 w-6" />
          </div>
        </div>
      </div>

      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-5 w-5 text-[#0A7F75] dark:text-[#37D4C4]" />
          <span className="font-display text-xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
            Incident Queue &amp; Breach Logs
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 bg-[#EDF2EE] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            {(['all', 'open', 'resolved'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-lg text-xs font-mono font-semibold capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#37D4C4] text-[#091113]'
                    : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-[#EDF2EE] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            <Filter className="h-3.5 w-3.5 text-[#4A5F5A] dark:text-[#97ACA6] ml-2 mr-1" />
            {['all', 'critical', 'high', 'medium', 'low'].map((sev) => (
              <button
                key={sev}
                onClick={() => setSeverityFilter(sev)}
                className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold capitalize transition-colors cursor-pointer ${
                  severityFilter === sev
                    ? 'bg-[#FFB800] text-[#1A1300]'
                    : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1 bg-[#EDF2EE] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            {ALERT_TYPE_FILTERS.map((tf) => (
              <button
                key={tf.id}
                onClick={() => setTypeFilter(tf.id)}
                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                  typeFilter === tf.id
                    ? 'bg-[#5EE0A0] text-[#091113]'
                    : 'text-[#4A5F5A] dark:text-[#97ACA6] hover:text-[#0D1B1E] dark:hover:text-[#E8F0EC]'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={exportAuditCsv}
              className="px-2.5 py-1.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#37D4C4] text-[11px] font-mono font-semibold text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1 cursor-pointer"
            >
              <Download className="h-3 w-3 text-[#0A7F75] dark:text-[#37D4C4]" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={exportAuditJson}
              className="px-2.5 py-1.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#FFB800] text-[11px] font-mono font-semibold text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1 cursor-pointer"
            >
              <Download className="h-3 w-3 text-[#855000] dark:text-[#FFB800]" />
              <span>JSON</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] overflow-hidden shadow-sm">
        <div className="divide-y divide-[#D3DED8] dark:divide-[#1B2D32]">
          {filtered.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#4A5F5A] dark:text-[#97ACA6]">
              No alerts match the selected criteria.
            </div>
          ) : (
            filtered.map((alert) => (
              <div
                key={alert.id}
                className={`p-4 md:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                  alert.resolved
                    ? 'opacity-65 bg-[#EDF2EE]/60 dark:bg-[#0D181B]/60'
                    : 'hover:bg-[#E3EAE5]/60 dark:hover:bg-[#172A2F]/60'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
                      alert.severity === 'critical'
                        ? 'bg-[#FF6A4D]/15 text-[#C93216] dark:text-[#FF6A4D] border border-[#FF6A4D]/30'
                        : alert.severity === 'high'
                        ? 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFB800] border border-[#FFB800]/30'
                        : 'bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30'
                    }`}
                  >
                    <AlertTriangle className="h-5 w-5" />
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                        {alert.vehicleName}
                      </span>
                      <span className="text-xs font-mono text-[#0A7F75] dark:text-[#37D4C4] bg-[#37D4C4]/10 px-2 py-0.5 rounded border border-[#37D4C4]/25">
                        {alert.plateNumber}
                      </span>
                      <span
                        className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full uppercase ${
                          alert.severity === 'critical'
                            ? 'bg-[#FF6A4D]/20 text-[#C93216] dark:text-[#FF6A4D] border border-[#FF6A4D]/30'
                            : alert.severity === 'high'
                            ? 'bg-[#FFB800]/20 text-[#855000] dark:text-[#FFB800] border border-[#FFB800]/30'
                            : 'bg-[#37D4C4]/20 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30'
                        }`}
                      >
                        {alert.severity}
                      </span>
                      <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-[#4A5F5A] dark:text-[#97ACA6]">
                        {alert.type.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] mb-1.5 leading-relaxed">
                      {alert.message}
                    </p>

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#4A5F5A] dark:text-[#97ACA6] font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {alert.timestamp}
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3" />
                        {alert.location.address}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0 md:self-center pl-12 md:pl-0">
                  {onLocateVehicle && (
                    <button
                      type="button"
                      onClick={() => onLocateVehicle(alert.vehicleId)}
                      className="px-2.5 py-2 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#37D4C4] text-[11px] font-mono font-bold text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1 cursor-pointer"
                    >
                      <Navigation className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4]" />
                      <span>Locate</span>
                    </button>
                  )}
                  {alert.resolved ? (
                    <div className="flex flex-col items-end gap-1">
                      <span className="text-xs text-[#0E8F55] dark:text-[#5EE0A0] flex items-center gap-1 font-mono font-semibold px-3 py-1.5 rounded-xl bg-[#5EE0A0]/15 border border-[#5EE0A0]/30">
                        <Check className="h-4 w-4" />
                        <span>{alert.resolutionAction || 'Cleared'}</span>
                      </span>
                      {alert.resolvedAt && (
                        <span className="text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
                          Logged at {alert.resolvedAt}
                        </span>
                      )}
                    </div>
                  ) : (
                    <>
                      <select
                        value={selectedActions[alert.id] || DISPATCH_ACTIONS[0]}
                        onChange={(e) =>
                          setSelectedActions((prev) => ({ ...prev, [alert.id]: e.target.value }))
                        }
                        aria-label="Dispatch resolution action"
                        className="px-2.5 py-2 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#25393F] text-xs font-mono text-[#0D1B1E] dark:text-[#E8F0EC] max-w-[210px]"
                      >
                        {DISPATCH_ACTIONS.map((act) => (
                          <option key={act} value={act}>
                            {act}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          void resolveAlert(
                            alert.id,
                            selectedActions[alert.id] || DISPATCH_ACTIONS[0]
                          )
                        }
                        className="px-4 py-2 rounded-xl bg-[#FFB800] text-[#1A1300] hover:brightness-105 font-display text-sm tracking-wider uppercase font-bold transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <Check className="h-4 w-4" />
                        <span>Dispatch &amp; Resolve</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
