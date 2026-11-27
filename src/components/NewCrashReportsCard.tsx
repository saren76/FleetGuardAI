import React from 'react';
import { Alert } from '../types';

interface NewCrashReportsCardProps {
  alerts?: Alert[];
  onOpenReport?: (id: string) => void;
}

export const NewCrashReportsCard: React.FC<NewCrashReportsCardProps> = ({
  onOpenReport,
}) => {
  const reports = [
    {
      id: 'rep-01',
      time: '9:30 AM',
      date: '21/02/2026',
      title: 'Cooling System Failure',
    },
    {
      id: 'rep-02',
      time: '11:30 AM',
      date: '21/02/2026',
      title: 'Low Oil Level',
    },
  ];

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
      <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-3">
        NEW CRASH REPORTS
      </div>

      <div className="space-y-3.5">
        {reports.map((r) => (
          <div key={r.id} className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-800 leading-tight">{r.time}</div>
              <div className="text-[10px] text-slate-400">{r.date}</div>
            </div>

            <div className="text-xs font-semibold text-slate-700 truncate flex-1 px-2">
              {r.title}
            </div>

            <button
              onClick={() => onOpenReport?.(r.id)}
              className="px-4 py-1.5 rounded-full bg-[#2454EA] hover:bg-[#1A42C5] text-white text-[10px] font-bold tracking-wide uppercase transition-colors shadow-sm"
            >
              OPEN
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

