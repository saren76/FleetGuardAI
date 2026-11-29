import React, { useState, useEffect, useMemo } from 'react';
import { AIInsight } from '../types';
import { aiService } from '../services/aiService';
import { useRegion } from '../context/RegionContext';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import {
  Cpu,
  Sparkles,
  TrendingUp,
  AlertCircle,
  Gauge,
  Lightbulb,
} from 'lucide-react';

export const AIInsights: React.FC = () => {
  const { region, regionVersion } = useRegion();
  const {
    vehicles,
    alerts,
    metrics,
    overview,
    windowMetrics,
    isLiveCondenseStream,
    streamStatusLabel,
  } = useRealtimeFleet();
  const [regionalInsights, setRegionalInsights] = useState<AIInsight[]>([]);

  useEffect(() => {
    aiService.getInsights().then((res) => setRegionalInsights(res));
  }, [regionVersion]);

  const insights = useMemo<AIInsight[]>(() => {
    const unresolved = alerts.filter((a) => !a.resolved);
    const fastestUnit = [...vehicles].sort((a, b) => b.speedKmh - a.speedKmh)[0];
    const lowestHealthUnit = [...vehicles].sort(
      (a, b) => a.batteryHealthPercent - b.batteryHealthPercent
    )[0];
    const lowestFuelUnit = [...vehicles].sort(
      (a, b) => a.fuelLevelPercent - b.fuelLevelPercent
    )[0];
    const criticalAlert = unresolved.find(
      (a) => a.severity === 'critical' || a.severity === 'high'
    );

    const dynamicInsights: AIInsight[] = [];

    if (fastestUnit) {
      const speeding = fastestUnit.speedKmh > 90;
      dynamicInsights.push({
        id: 'live-speed-telemetry',
        title: speeding
          ? `Overspeed Intervention Required (${Math.round(fastestUnit.speedKmh)} km/h)`
          : 'Highway Velocity & Safety Corridor Nominal',
        type: 'driver_safety',
        confidenceScore: Number(Math.min(98.5, 91 + Math.min(metrics.condensedPublished, 75) * 0.1).toFixed(1)),
        impact: speeding ? 'high' : 'low',
        vehicleId: fastestUnit.id,
        vehicleName: `${fastestUnit.name} (${fastestUnit.plateNumber})`,
        summary: speeding
          ? `Condense telemetry flagged ${fastestUnit.name} exceeding the 90 km/h safety governor at ${Math.round(fastestUnit.speedKmh)} km/h near ${fastestUnit.location.address || region.name}.`
          : `Fleet average velocity is ${overview.avgFleetSpeedKmh} km/h across ${overview.activeVehicles} active units with ${overview.speedAnomalies} logged speed anomalies.`,
        recommendation: speeding
          ? `Contact driver ${fastestUnit.driver.name} immediately and throttle corridor dispatch until speed drops below 80 km/h.`
          : 'Maintain green-wave corridor pacing along primary expressways to protect Fleet Safety Score.',
        estimatedSavings: `Fleet Safety Score: ${overview.fleetSafetyScore}%`,
        generatedAt: isLiveCondenseStream ? 'Live Condense Stream' : 'Sandbox Telemetry',
      });
    }

    if (criticalAlert) {
      dynamicInsights.push({
        id: 'live-breach-risk',
        title: `Active Incident Hotspot: ${criticalAlert.type.replace('_', ' ').toUpperCase()}`,
        type: 'route_optimization',
        confidenceScore: 96.4,
        impact: 'high',
        vehicleId: criticalAlert.vehicleId,
        vehicleName: `${criticalAlert.vehicleName} (${criticalAlert.plateNumber})`,
        summary: criticalAlert.message,
        recommendation: `Verify perimeter clearance at ${criticalAlert.location.address} and acknowledge the alert once driver status is confirmed.`,
        estimatedSavings: `${unresolved.length} unresolved alerts (${metrics.geofenceEvents} zone crossings)`,
        generatedAt: criticalAlert.timestamp,
      });
    }

    if (lowestHealthUnit && lowestFuelUnit) {
      const target =
        lowestFuelUnit.fuelLevelPercent < 25 ? lowestFuelUnit : lowestHealthUnit;
      const isFuel = target.id === lowestFuelUnit.id && lowestFuelUnit.fuelLevelPercent < 25;
      dynamicInsights.push({
        id: 'live-ev-maintenance',
        title: isFuel
          ? `Low Energy Dispatch Warning (${Math.round(target.fuelLevelPercent)}%)`
          : `Predictive Battery / SOH Check (${target.batteryHealthPercent}% SOH)`,
        type: isFuel ? 'fuel_anomaly' : 'predictive_maintenance',
        confidenceScore: 94.2,
        impact: isFuel || target.batteryHealthPercent < 85 ? 'high' : 'medium',
        vehicleId: target.id,
        vehicleName: `${target.name} (${target.plateNumber})`,
        summary: `Live telemetry reports ${target.name} at ${Math.round(target.fuelLevelPercent)}% energy reserve and ${target.batteryHealthPercent}% battery state-of-health.`,
        recommendation: `Schedule replenishment or preventative inspection at ${region.hubNames[0]} after current corridor completion.`,
        estimatedSavings: region.analysis.estimatedMonthlySavings,
        generatedAt: streamStatusLabel,
      });
    }

    const dwellEntries = Object.entries(windowMetrics).sort(
      (a, b) => b[1].dwellSeconds - a[1].dwellSeconds
    );
    const highestDwell = dwellEntries[0];
    const rollingAvg = metrics.rollingAvgSpeedKmh ?? overview.avgFleetSpeedKmh;
    const peakSpeed = metrics.peakSpeedKmh ?? Math.round(fastestUnit?.speedKmh || rollingAvg);
    const speedSpikeDelta = Math.max(0, Math.round(peakSpeed - rollingAvg));
    const maxDwell = highestDwell ? highestDwell[1].dwellSeconds : metrics.maxDwellSeconds ?? 0;
    const dwellUnit = highestDwell
      ? vehicles.find((v) => v.id === highestDwell[0])
      : undefined;

    dynamicInsights.push({
      id: 'live-condense-window-cep',
      title:
        maxDwell >= 15
          ? `Condense Yard Dwell Optimization (${maxDwell}s Stationary)`
          : speedSpikeDelta >= 20
          ? `Windowed Speed Variance Alert (+${speedSpikeDelta} km/h Burst)`
          : 'Condense 10-Event Sliding Window Stability',
      type: 'fuel_anomaly',
      confidenceScore: 95.8,
      impact: maxDwell >= 15 || speedSpikeDelta >= 20 ? 'high' : 'low',
      vehicleId: dwellUnit?.id || fastestUnit?.id || 'veh-001',
      vehicleName: dwellUnit
        ? `${dwellUnit.name} (${dwellUnit.plateNumber})`
        : fastestUnit
        ? `${fastestUnit.name} (${fastestUnit.plateNumber})`
        : 'Fleet CEP Window',
      summary:
        maxDwell >= 15
          ? `Stateful Condense CEP detected ${maxDwell}s idling inside a staging yard. Cutting unnecessary idle dwell recovers up to 1.8 L/hr fuel or 6% EV battery range.`
          : `Condense 10-event sliding window measures rolling avg ${rollingAvg} km/h against ${peakSpeed} km/h peak speed (variance ${speedSpikeDelta} km/h).`,
      recommendation:
        maxDwell >= 15
          ? 'Trigger automated dock-turnaround reminder to yard supervisor and clear bay congestion.'
          : speedSpikeDelta >= 20
          ? 'Enforce corridor cruise smoothing to trim peak braking torque and stabilize ETA variance.'
          : 'Windowed kinematics remain stable across corridors with low aggressive acceleration wear.',
      estimatedSavings: `Rolling Avg ${rollingAvg} · Peak ${peakSpeed} km/h · Dwell ${maxDwell}s`,
      generatedAt: isLiveCondenseStream ? 'Condense CEP Window' : streamStatusLabel,
    });

    return [...dynamicInsights, ...regionalInsights].slice(0, 6);
  }, [vehicles, alerts, metrics, overview, windowMetrics, region, regionalInsights, isLiveCondenseStream, streamStatusLabel]);

  const liveConfidence = useMemo(
    () => Number(Math.min(98.4, 91.5 + Math.min(metrics.condensedPublished, 69) * 0.1).toFixed(1)),
    [metrics.condensedPublished]
  );

  return (
    <div className="space-y-6">
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-6 rounded-2xl border border-[#37D4C4]/40 shadow-sm relative overflow-hidden transition-colors">
        <div className="absolute right-0 top-0 w-80 h-80 bg-[#37D4C4]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="h-12 w-12 rounded-2xl bg-[#FFB800] flex items-center justify-center text-[#1A1300] shadow-md">
              <Cpu className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-2xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                  FleetGuard Predictive AI · {region.name}
                </h2>
                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30 flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> {isLiveCondenseStream ? 'LIVE CONDENSE STREAM' : 'STREAM DIAGNOSTICS'}
                </span>
              </div>
              <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
                {region.analysis.summary}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 bg-[#EDF2EE] dark:bg-[#0D181B] px-4 py-3 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            <div>
              <span className="text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold block">
                Safety / Savings
              </span>
              <span className="text-lg font-extrabold text-[#0E8F55] dark:text-[#5EE0A0] font-mono">
                {overview.fleetSafetyScore}% · {region.analysis.estimatedMonthlySavings}
              </span>
            </div>
            <div className="h-8 w-px bg-[#BFCDC6] dark:bg-[#25393F]" />
            <div>
              <span className="text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold block">
                Model Confidence
              </span>
              <span className="text-lg font-extrabold text-[#0A7F75] dark:text-[#37D4C4] font-mono">
                {liveConfidence}%
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {insights.map((item) => (
          <div
            key={item.id}
            className="bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl p-5 border border-[#BFCDC6] dark:border-[#25393F] hover:border-[#FFB800] transition-all flex flex-col justify-between shadow-sm relative overflow-hidden group"
          >
            <div>
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`p-2 rounded-xl ${
                      item.type === 'predictive_maintenance'
                        ? 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFB800] border border-[#FFB800]/30'
                        : item.type === 'route_optimization'
                        ? 'bg-[#37D4C4]/15 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/30'
                        : item.type === 'fuel_anomaly'
                        ? 'bg-[#FF6A4D]/15 text-[#C93216] dark:text-[#FF6A4D] border border-[#FF6A4D]/30'
                        : 'bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border border-[#5EE0A0]/30'
                    }`}
                  >
                    {item.type === 'predictive_maintenance' ? (
                      <AlertCircle className="h-5 w-5" />
                    ) : item.type === 'route_optimization' ? (
                      <TrendingUp className="h-5 w-5" />
                    ) : (
                      <Gauge className="h-5 w-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[#0D1B1E] dark:text-[#E8F0EC] group-hover:text-[#855000] dark:group-hover:text-[#FFC933] transition-colors">
                      {item.title}
                    </h3>
                    {item.vehicleName && (
                      <span className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] font-mono">
                        {item.vehicleName}
                      </span>
                    )}
                  </div>
                </div>

                <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#37D4C4]/10 text-[#0A7F75] dark:text-[#37D4C4] border border-[#37D4C4]/25">
                  {item.confidenceScore}% Confidence
                </span>
              </div>

              <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] leading-relaxed mb-4">
                {item.summary}
              </p>

              <div className="p-3.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32] mb-4 space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-[#0A7F75] dark:text-[#37D4C4]">
                  <Lightbulb className="h-3.5 w-3.5 text-[#855000] dark:text-[#FFB800]" />
                  Prescribed Action
                </div>
                <p className="text-xs text-[#0D1B1E] dark:text-[#E8F0EC] leading-relaxed">
                  {item.recommendation}
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#D3DED8] dark:border-[#1B2D32] flex items-center justify-between text-xs">
              <span className="text-[#0E8F55] dark:text-[#5EE0A0] font-semibold font-mono">
                {item.estimatedSavings}
              </span>
              <span className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6]">
                {item.generatedAt}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
