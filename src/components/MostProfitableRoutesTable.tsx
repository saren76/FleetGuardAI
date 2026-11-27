import React from 'react';
import { ArrowUp, ArrowDown } from 'lucide-react';

export const MostProfitableRoutesTable: React.FC = () => {
  const routes = [
    {
      id: 1,
      route: 'Mumbai - Pune',
      cargo: 'Auto Components',
      timelyPercent: 96,
      timelyPositive: true,
      avgProfit: '₹14,500',
      profitPositive: true,
    },
    {
      id: 2,
      route: 'Delhi - Jaipur',
      cargo: 'FMCG & Apparel',
      timelyPercent: 94,
      timelyPositive: true,
      avgProfit: '₹18,200',
      profitPositive: true,
    },
    {
      id: 3,
      route: 'Bengaluru - Chennai',
      cargo: 'Electronics & Hardware',
      timelyPercent: 92,
      timelyPositive: true,
      avgProfit: '₹16,400',
      profitPositive: true,
    },
    {
      id: 4,
      route: 'Ahmedabad - Mumbai',
      cargo: 'Textiles & Chemicals',
      timelyPercent: 88,
      timelyPositive: false,
      avgProfit: '₹21,800',
      profitPositive: true,
    },
  ];

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-slate-100 flex flex-col justify-between">
      <div className="text-[11px] font-bold text-slate-400 tracking-wider uppercase mb-3">
        MOST PROFITABLE ROUTES (INDIA)
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="text-slate-400 text-[10px] font-bold border-b border-slate-100 pb-2">
              <th className="font-semibold pb-2 pl-1">Route</th>
              <th className="font-semibold pb-2">Cargo</th>
              <th className="font-semibold pb-2">Timely Deliveries</th>
              <th className="font-semibold pb-2 text-right pr-1">Average profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 text-slate-700">
            {routes.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/60 transition-colors">
                <td className="py-2.5 pl-1 font-semibold flex items-center gap-2">
                  <span className="text-slate-400 text-[11px] font-mono">{r.id}</span>
                  <span className="text-slate-800">{r.route}</span>
                </td>
                <td className="py-2.5 text-slate-500">{r.cargo}</td>
                <td className="py-2.5">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      r.timelyPositive ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {r.timelyPercent}%
                    {r.timelyPositive ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )}
                  </span>
                </td>
                <td className="py-2.5 text-right pr-1 font-mono font-semibold">
                  <span
                    className={`inline-flex items-center gap-1 justify-end ${
                      r.profitPositive ? 'text-emerald-500' : 'text-red-500'
                    }`}
                  >
                    {r.avgProfit}
                    {r.profitPositive ? (
                      <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowDown className="h-3 w-3" />
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
