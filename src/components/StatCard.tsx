import React from 'react';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
    isNeutral?: boolean;
    label?: string;
  };
  accentColor?: 'cyan' | 'blue' | 'emerald' | 'amber' | 'red' | 'indigo';
  onClick?: () => void;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentColor = 'cyan',
  onClick,
}) => {
  const colorSchemes = {
    cyan: {
      border: 'border-cyan-500/20 hover:border-cyan-500/40',
      glow: 'hover:shadow-[0_0_20px_-5px_rgba(6,182,212,0.25)]',
      iconBg: 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20',
      badgeBg: 'bg-cyan-500/10 text-cyan-300',
    },
    blue: {
      border: 'border-blue-500/20 hover:border-blue-500/40',
      glow: 'hover:shadow-[0_0_20px_-5px_rgba(59,130,246,0.25)]',
      iconBg: 'bg-blue-500/10 text-blue-400 border border-blue-500/20',
      badgeBg: 'bg-blue-500/10 text-blue-300',
    },
    emerald: {
      border: 'border-emerald-500/20 hover:border-emerald-500/40',
      glow: 'hover:shadow-[0_0_20px_-5px_rgba(16,185,129,0.25)]',
      iconBg: 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20',
      badgeBg: 'bg-emerald-500/10 text-emerald-300',
    },
    amber: {
      border: 'border-amber-500/20 hover:border-amber-500/40',
      glow: 'hover:shadow-[0_0_20px_-5px_rgba(245,158,11,0.25)]',
      iconBg: 'bg-amber-500/10 text-amber-400 border border-amber-500/20',
      badgeBg: 'bg-amber-500/10 text-amber-300',
    },
    red: {
      border: 'border-red-500/20 hover:border-red-500/40',
      glow: 'hover:shadow-[0_0_20px_-5px_rgba(239,68,68,0.25)]',
      iconBg: 'bg-red-500/10 text-red-400 border border-red-500/20',
      badgeBg: 'bg-red-500/10 text-red-300',
    },
    indigo: {
      border: 'border-indigo-500/20 hover:border-indigo-500/40',
      glow: 'hover:shadow-[0_0_20px_-5px_rgba(99,102,241,0.25)]',
      iconBg: 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20',
      badgeBg: 'bg-indigo-500/10 text-indigo-300',
    },
  };

  const scheme = colorSchemes[accentColor];

  return (
    <div
      onClick={onClick}
      className={`bg-[#11192C] rounded-2xl p-4 md:p-5 border ${scheme.border} ${scheme.glow} transition-all duration-200 relative overflow-hidden group ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Background soft ambient gradient */}
      <div className="absolute top-0 right-0 -mt-4 -mr-4 w-24 h-24 rounded-full bg-white/[0.02] blur-xl pointer-events-none" />

      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">{title}</p>
          <div className="flex items-baseline gap-2">
            <span className="text-2xl md:text-3xl font-extrabold tracking-tight text-white font-mono">
              {value}
            </span>
            {subtitle && <span className="text-xs text-slate-400 font-normal">{subtitle}</span>}
          </div>
        </div>

        <div className={`p-2.5 rounded-xl ${scheme.iconBg} transition-transform group-hover:scale-105`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>

      {trend && (
        <div className="mt-3.5 pt-3 border-t border-[#1C2945] flex items-center justify-between text-xs">
          <div className="flex items-center gap-1.5">
            {trend.isNeutral ? (
              <Minus className="h-3.5 w-3.5 text-slate-400" />
            ) : trend.isPositive ? (
              <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-red-400" />
            )}
            <span
              className={`font-semibold ${
                trend.isNeutral
                  ? 'text-slate-400'
                  : trend.isPositive
                  ? 'text-emerald-400'
                  : 'text-red-400'
              }`}
            >
              {trend.value}
            </span>
          </div>
          {trend.label && <span className="text-slate-400 text-[11px]">{trend.label}</span>}
        </div>
      )}
    </div>
  );
};

