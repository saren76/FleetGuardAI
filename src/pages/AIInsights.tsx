import React, { useState, useEffect } from 'react';
import { AIInsight } from '../types';
import { aiService } from '../services/aiService';
import { useRegion } from '../context/RegionContext';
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
  const [insights, setInsights] = useState<AIInsight[]>([]);

  useEffect(() => {
    aiService.getInsights().then((res) => setInsights(res));
  }, [regionVersion]);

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
                  <Sparkles className="h-3 w-3" /> NEURAL ACTIVE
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
                Estimated Fleet Savings
              </span>
              <span className="text-lg font-extrabold text-[#0E8F55] dark:text-[#5EE0A0] font-mono">
                {region.analysis.estimatedMonthlySavings}
              </span>
            </div>
            <div className="h-8 w-px bg-[#BFCDC6] dark:bg-[#25393F]" />
            <div>
              <span className="text-[10px] font-mono text-[#4A5F5A] dark:text-[#97ACA6] uppercase font-semibold block">
                Model Confidence
              </span>
              <span className="text-lg font-extrabold text-[#0A7F75] dark:text-[#37D4C4] font-mono">
                93.8%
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
