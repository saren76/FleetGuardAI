import React from 'react';
import {
  LayoutDashboard,
  Truck,
  ShieldAlert,
  TrendingUp,
  PieChart,
  Radio,
  Users,
  Settings,
} from 'lucide-react';

export type NavItemKey =
  | 'overview'
  | 'tracking'
  | 'alerts'
  | 'statistics'
  | 'reports'
  | 'geofences'
  | 'insights'
  | 'settings';

interface SidebarProps {
  activeTab: NavItemKey;
  onSelectTab: (tab: NavItemKey) => void;
  unresolvedAlertsCount?: number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const navItems = [
    {
      key: 'overview' as NavItemKey,
      label: 'Dashboard',
      icon: LayoutDashboard,
    },
    {
      key: 'tracking' as NavItemKey,
      label: 'Fleet',
      icon: Truck,
    },
    {
      key: 'alerts' as NavItemKey,
      label: 'Crash Reports',
      icon: ShieldAlert,
    },
    {
      key: 'statistics' as NavItemKey,
      label: 'Statistics',
      icon: TrendingUp,
    },
    {
      key: 'reports' as NavItemKey,
      label: 'Reports',
      icon: PieChart,
    },
    {
      key: 'geofences' as NavItemKey,
      label: 'Integrations',
      icon: Radio,
    },
    {
      key: 'insights' as NavItemKey,
      label: 'Staff',
      icon: Users,
    },
  ];

  return (
    <aside className="w-56 bg-[#2454EA] text-white flex flex-col justify-between select-none shrink-0 min-h-screen py-6 px-4">
      {/* Brand Header */}
      <div>
        <div className="px-3 mb-8">
          <div className="flex items-center gap-2">
            <span className="font-extrabold text-xl tracking-wider text-white uppercase font-sans">
              FleetGuardAI
            </span>
          </div>
        </div>

        {/* Navigation List */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;

            return (
              <button
                key={item.key}
                onClick={() => onSelectTab(item.key)}
                className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all duration-150 ${
                  isActive
                    ? 'bg-white text-[#2454EA] shadow-md shadow-black/10'
                    : 'text-white/80 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-[#2454EA]' : 'text-white/90'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Settings at bottom */}
      <div className="pt-4 border-t border-white/15">
        <button
          onClick={() => onSelectTab('settings')}
          className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all ${
            activeTab === 'settings'
              ? 'bg-white text-[#2454EA] shadow-md'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          }`}
        >
          <Settings className={`h-4 w-4 shrink-0 ${activeTab === 'settings' ? 'text-[#2454EA]' : 'text-white/90'}`} />
          <span>Settings</span>
        </button>
      </div>
    </aside>
  );
};
