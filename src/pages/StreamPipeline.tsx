import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  Filter,
  Pause,
  Play,
  Radio,
  Server,
  ShieldAlert,
  Zap,
  ArrowRight,
  Layers,
  AlertTriangle,
} from 'lucide-react';
import { KafkaTopic } from '../context/StreamContext';
import { useRealtimeFleet } from '../hooks/useRealtimeFleet';
import { useRegion } from '../context/RegionContext';

const TOPIC_LIST: { id: KafkaTopic; label: string; desc: string; badge: string }[] = [
  {
    id: 'alexa_vehicle_telemetry',
    label: 'alexa_vehicle_telemetry',
    desc: 'Kafka Input Topic (SASL_PLAINTEXT / SCRAM-SHA-512) — Synthetic GPS Telemetry',
    badge: '#FFB800',
  },
  {
    id: 'alexa_geofence_alerts',
    label: 'alexa_geofence_alerts',
    desc: 'Condense Output Sink Topic — Sanitized States, Geofence Crossings & >90 km/h Anomalies',
    badge: '#37D4C4',
  },
];

export const StreamPipeline: React.FC = () => {
  const { region } = useRegion();
  const {
    isLiveCondenseStream,
    streamStatusLabel,
    streamRunning,
    emitHz,
    condenseDedupEnabled,
    topicOffsets,
    messages,
    metrics,
    overview,
    toggleSandboxFallback,
    toggleStream,
    setStreamHz,
    toggleCondenseDedup,
    injectAnomaly,
  } = useRealtimeFleet();

  const [topicFilter, setTopicFilter] = useState<'all' | KafkaTopic>('all');

  const visibleMessages = messages
    .filter((m) => topicFilter === 'all' || m.topic === topicFilter)
    .slice(0, 30);

  return (
    <div className="space-y-5">
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-5 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-2xl bg-[#FFB800] text-[#1A1300] flex items-center justify-center shadow-sm">
            <Layers className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-2xl uppercase tracking-wide font-bold text-[#0D1B1E] dark:text-[#E8F0EC]">
                Condense &amp; Kafka Stream Pipeline
              </h2>
              <button
                type="button"
                onClick={toggleSandboxFallback}
                className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1.5 cursor-pointer ${
                  isLiveCondenseStream
                    ? 'bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border-[#5EE0A0]/40'
                    : 'bg-[#FFB800]/15 text-[#855000] dark:text-[#FFC933] border-[#FFB800]/40'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current animate-ping" />
                {streamStatusLabel}
              </button>
            </div>
            <p className="text-xs text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
              Region: <b>{region.displayName}</b> · Topics: <code>alexa_vehicle_telemetry</code> → Condense Pipeline → <code>alexa_geofence_alerts</code>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => void toggleStream()}
            className={`px-3.5 py-2 rounded-xl font-display text-sm tracking-wider uppercase font-bold flex items-center gap-2 cursor-pointer ${
              streamRunning ? 'bg-[#37D4C4] text-[#091113]' : 'bg-[#FFB800] text-[#1A1300]'
            }`}
          >
            {streamRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            <span>{streamRunning ? 'Pause Stream' : 'Resume Stream'}</span>
          </button>

          <div className="flex items-center gap-1 bg-[#EDF2EE] dark:bg-[#0D181B] p-1 rounded-xl border border-[#BFCDC6] dark:border-[#25393F]">
            <span className="font-mono text-[10px] text-[#4A5F5A] dark:text-[#97ACA6] px-2">Rate</span>
            {[1, 2, 5].map((hz) => (
              <button
                key={hz}
                type="button"
                onClick={() => void setStreamHz(hz)}
                className={`px-2.5 py-1 rounded-lg font-mono font-bold cursor-pointer ${
                  emitHz === hz
                    ? 'bg-[#FFB800] text-[#1A1300]'
                    : 'text-[#4A5F5A] dark:text-[#97ACA6]'
                }`}
              >
                {hz} Hz
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void toggleCondenseDedup()}
            className={`px-3 py-2 rounded-xl font-mono font-semibold border cursor-pointer flex items-center gap-1.5 ${
              condenseDedupEnabled
                ? 'bg-[#5EE0A0]/15 text-[#0E8F55] dark:text-[#5EE0A0] border-[#5EE0A0]/40'
                : 'bg-[#EDF2EE] dark:bg-[#0D181B] text-[#4A5F5A] dark:text-[#97ACA6] border-[#BFCDC6] dark:border-[#25393F]'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            <span>Condense Dedup: {condenseDedupEnabled ? 'ON' : 'OFF'}</span>
          </button>

          <button
            type="button"
            onClick={() => void injectAnomaly('overspeed')}
            className="px-3 py-2 rounded-xl font-mono font-semibold bg-[#FF6A4D]/15 text-[#C93216] dark:text-[#FF6A4D] border border-[#FF6A4D]/35 hover:bg-[#FF6A4D] hover:text-[#091113] transition-colors cursor-pointer flex items-center gap-1.5"
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Trigger &gt;90 km/h Breach</span>
          </button>
        </div>
      </div>

      {/* Fleet Metrics Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F]">
          <div className="flex items-center justify-between text-xs font-mono text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span className="flex items-center gap-1.5">
              <Radio className="h-3.5 w-3.5 text-[#5EE0A0]" />
              Active Vehicles
            </span>
            <ArrowRight className="h-3.5 w-3.5 opacity-60" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#0E8F55] dark:text-[#5EE0A0]">
            {overview.activeVehicles}
          </div>
          <div className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
            {metrics.rawPublished.toLocaleString()} raw packets → alexa_vehicle_telemetry
          </div>
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F]">
          <div className="flex items-center justify-between text-xs font-mono text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span className="flex items-center gap-1.5">
              <Cpu className="h-3.5 w-3.5 text-[#37D4C4]" />
              Condense Output
            </span>
            <ArrowRight className="h-3.5 w-3.5 opacity-60" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#0A7F75] dark:text-[#37D4C4]">
            {metrics.condensedPublished.toLocaleString()}
          </div>
          <div className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
            Deduped {metrics.dedupedDropped} ({metrics.compressionRatioPct}% saved) · {metrics.lastBatchLatencyMs} ms
          </div>
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F]">
          <div className="flex items-center justify-between text-xs font-mono text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span className="flex items-center gap-1.5">
              <AlertTriangle className="h-3.5 w-3.5 text-[#FFB800]" />
              Speed Anomalies
            </span>
            <Activity className="h-3.5 w-3.5 opacity-60" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#855000] dark:text-[#FFB800]">
            {overview.speedAnomalies}
          </div>
          <div className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
            Threshold &gt; 90 km/h · {metrics.geofenceEvents} zone crossings
          </div>
        </div>

        <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F]">
          <div className="flex items-center justify-between text-xs font-mono text-[#4A5F5A] dark:text-[#97ACA6] mb-1">
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-[#FF6A4D]" />
              Open Alerts
            </span>
          </div>
          <div className="text-2xl font-extrabold font-mono text-[#C93216] dark:text-[#FF6A4D]">
            {overview.openAlerts}
          </div>
          <div className="text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] mt-0.5">
            Topic: alexa_geofence_alerts · Safety {overview.fleetSafetyScore}%
          </div>
        </div>
      </div>

      {/* End-to-End Condense Cloud Pipeline Architecture Strip */}
      <div className="bg-[#F7FAF7] dark:bg-[#111D21] p-4 rounded-2xl border border-[#BFCDC6] dark:border-[#25393F]">
        <div className="text-[11px] font-mono uppercase font-bold text-[#4A5F5A] dark:text-[#97ACA6] mb-3 flex items-center justify-between">
          <span>Active Streaming Topology (No Batch / No CSV)</span>
          <span className="text-[#0E8F55] dark:text-[#5EE0A0]">
            Condense App: alexa-fleetguard-stream v1.0.0 · Avg {overview.avgFleetSpeedKmh} km/h
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-mono">
          <div className="p-2.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32]">
            <div className="text-[10px] text-[#855000] dark:text-[#FFB800] font-bold">1. PRODUCER</div>
            <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">telemetry_producer.py</div>
            <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
              1 Hz SASL SCRAM-SHA-512
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32]">
            <div className="text-[10px] text-[#855000] dark:text-[#FFB800] font-bold">2. KAFKA INGRESS</div>
            <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">alexa_vehicle_telemetry</div>
            <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
              Offset #{topicOffsets.alexa_vehicle_telemetry}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#37D4C4]/10 border border-[#37D4C4]/40">
            <div className="text-[10px] text-[#0A7F75] dark:text-[#37D4C4] font-bold">3. CONDENSE TRANSFORM</div>
            <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">alexa-fleetguard-stream</div>
            <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
              Win Avg {metrics.rollingAvgSpeedKmh ?? overview.avgFleetSpeedKmh} km/h · Dwell {metrics.maxDwellSeconds ?? 0}s
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-[#5EE0A0]/10 border border-[#5EE0A0]/40">
            <div className="text-[10px] text-[#0E8F55] dark:text-[#5EE0A0] font-bold">4. SINK → UI</div>
            <div className="font-bold text-[#0D1B1E] dark:text-[#E8F0EC] truncate">alexa_geofence_alerts</div>
            <div className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
              Offset #{topicOffsets.alexa_geofence_alerts} → SSE Live
            </div>
          </div>
        </div>
      </div>

      {/* Topics + Live Tail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-[#D3DED8] dark:border-[#1B2D32]">
            <span className="font-mono text-xs font-bold uppercase text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
              <Server className="h-3.5 w-3.5 text-[#0A7F75] dark:text-[#37D4C4]" />
              ACL-Prefixed Kafka Topics
            </span>
            <button
              type="button"
              onClick={() => setTopicFilter('all')}
              className={`text-[10px] font-mono px-2 py-0.5 rounded cursor-pointer ${
                topicFilter === 'all'
                  ? 'bg-[#FFB800] text-[#1A1300] font-bold'
                  : 'text-[#4A5F5A] dark:text-[#97ACA6]'
              }`}
            >
              All
            </button>
          </div>

          <div className="space-y-2">
            {TOPIC_LIST.map((t) => {
              const active = topicFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTopicFilter(active ? 'all' : t.id)}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                    active
                      ? 'bg-[#E3EAE5] dark:bg-[#172A2F] border-[#FFB800]'
                      : 'bg-[#EDF2EE] dark:bg-[#0D181B] border-[#BFCDC6] dark:border-[#1B2D32] hover:border-[#37D4C4]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-[#0D1B1E] dark:text-[#E8F0EC] flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: t.badge }}
                      />
                      {t.label}
                    </span>
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#111D21] text-[#37D4C4]">
                      offset {topicOffsets[t.id]}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#4A5F5A] dark:text-[#97ACA6]">{t.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="p-3 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32] text-[11px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] space-y-1">
            <div>Bootstrap: <b>20.219.168.118:9093</b></div>
            <div>Protocol: <b>SASL_PLAINTEXT / SCRAM-SHA-512</b></div>
            <div>Principal: <b>alexa</b> · Prefix: <b>alexa_</b></div>
          </div>
        </div>

        <div className="lg:col-span-8 bg-[#F7FAF7] dark:bg-[#111D21] rounded-2xl border border-[#BFCDC6] dark:border-[#25393F] p-4 flex flex-col h-[520px]">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#D3DED8] dark:border-[#1B2D32]">
            <span className="font-mono text-xs font-bold uppercase text-[#0D1B1E] dark:text-[#E8F0EC]">
              Live Event Stream ({topicFilter === 'all' ? 'All alexa_* Topics' : topicFilter})
            </span>
            <span className="font-mono text-[11px] text-[#4A5F5A] dark:text-[#97ACA6]">
              Showing latest {visibleMessages.length} frames
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-[11px]">
            {visibleMessages.length === 0 ? (
              <div className="text-center py-12 text-[#4A5F5A] dark:text-[#97ACA6]">
                Waiting for telemetry frames...
              </div>
            ) : (
              visibleMessages.map((msg) => {
                const topicMeta = TOPIC_LIST.find((t) => t.id === msg.topic);
                return (
                  <div
                    key={msg.id}
                    className="p-2.5 rounded-xl bg-[#EDF2EE] dark:bg-[#0D181B] border border-[#BFCDC6] dark:border-[#1B2D32] space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-bold text-[#091113]"
                          style={{ backgroundColor: topicMeta?.badge || '#37D4C4' }}
                        >
                          {msg.topic}
                        </span>
                        <span className="text-[#4A5F5A] dark:text-[#97ACA6]">
                          P{msg.partition} · #{msg.offset} · key=<b>{msg.key}</b>
                        </span>
                      </div>
                      <span className="text-[10px] text-[#4A5F5A] dark:text-[#97ACA6]">
                        {new Date(msg.timestamp).toLocaleTimeString('en-GB')}
                      </span>
                    </div>
                    <div className="text-[#0D1B1E] dark:text-[#E8F0EC] break-all text-[10.5px] opacity-90">
                      {JSON.stringify(msg.payload)}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
