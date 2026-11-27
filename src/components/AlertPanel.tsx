import React from 'react';
import { Alert, AlertSeverity } from '../types';
import { AlertTriangle, Clock, CheckCircle2, ShieldAlert, ArrowRight } from 'lucide-react';

interface AlertPanelProps {
  alerts: Alert[];
  onResolveAlert?: (alertId: string) => void;
  onViewAll?: () => void;
  maxDisplay?: number;
}

export const AlertPanel: React.FC<AlertPanelProps> = ({
  alerts,
  onResolveAlert,
  onViewAll,
  maxDisplay = 4,
}) => {
  const displayAlerts = alerts.slice(0, maxDisplay);

  const getSeverityBadge = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 border border-red-500/30">
            CRITICAL
          </span>
        );
      case 'high':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
            HIGH
          </span>
        );
      case 'medium':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-300 border border-yellow-500/30">
            MEDIUM
          </span>
        );
      case 'low':
        return (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
            INFO
          </span>
        );
    }
  };

  return (
    <div className="bg-[#11192C] rounded-2xl p-5 border border-[#1C2945] flex flex-col h-full shadow-lg">
      <div className="flex items-center justify-between pb-3.5 border-b border-[#1C2945]">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-red-500/10 text-red-400 border border-red-500/20">
            <ShieldAlert className="h-4 w-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white tracking-wide">Recent Alerts & Incidents</h3>
            <p className="text-xs text-slate-400">Live safety breaches & perimeter logs</p>
          </div>
        </div>

        {onViewAll && (
          <button
            onClick={onViewAll}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 transition-colors"
          >
            <span>View All</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      <div className="divide-y divide-[#1A2640] flex-1 overflow-y-auto mt-1">
        {displayAlerts.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">
            <CheckCircle2 className="h-8 w-8 text-emerald-400 mx-auto mb-2 opacity-80" />
            No active incidents detected. All units nominal.
          </div>
        ) : (
          displayAlerts.map((alert) => (
            <div key={alert.id} className="py-3 group transition-colors">
              <div className="flex items-start justify-between gap-2 mb-1.5">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`h-4 w-4 shrink-0 ${
                      alert.severity === 'critical'
                        ? 'text-red-400'
                        : alert.severity === 'high'
                        ? 'text-amber-400'
                        : 'text-yellow-400'
                    }`}
                  />
                  <span className="text-xs font-bold text-slate-200 group-hover:text-cyan-300 transition-colors">
                    {alert.vehicleName}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">({alert.plateNumber})</span>
                </div>
                <div>{getSeverityBadge(alert.severity)}</div>
              </div>

              <p className="text-xs text-slate-300 pl-6 leading-relaxed mb-2">{alert.message}</p>

              <div className="flex items-center justify-between text-[11px] text-slate-400 pl-6">
                <span className="flex items-center gap-1">
                  <Clock className="h-3 w-3 text-slate-400" />
                  {alert.timestamp} • {alert.location.address}
                </span>

                {!alert.resolved && onResolveAlert && (
                  <button
                    onClick={() => onResolveAlert(alert.id)}
                    className="text-[10px] font-medium text-slate-400 hover:text-emerald-400 hover:bg-emerald-500/10 px-2 py-0.5 rounded transition-colors"
                  >
                    Acknowledge
                  </button>
                )}
                {alert.resolved && (
                  <span className="text-[10px] text-emerald-400 font-medium">Resolved</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

