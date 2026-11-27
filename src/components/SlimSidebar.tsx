import React from 'react';
import {
  Navigation,
  MessageSquare,
  Truck,
  Sparkles,
  Radio,
  UserCheck,
  LogOut,
  Sun,
  Moon,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { BrandMark } from './BrandMark';

export type SlimNavKey =
  | 'realtime'
  | 'dispatch'
  | 'messages'
  | 'vehicles'
  | 'finance'
  | 'drivers'
  | 'settings';

interface SlimSidebarProps {
  activeTab: SlimNavKey;
  onSelectTab: (tab: SlimNavKey) => void;
  onLogout?: () => void;
}

export const SlimSidebar: React.FC<SlimSidebarProps> = ({
  activeTab,
  onSelectTab,
  onLogout,
}) => {
  const { theme, toggleTheme } = useTheme();

  const navItems = [
    { key: 'realtime' as SlimNavKey, icon: Navigation, label: 'Real Time Cockpit' },
    { key: 'vehicles' as SlimNavKey, icon: Truck, label: 'Live Fleet Tracking' },
    { key: 'dispatch' as SlimNavKey, icon: Radio, label: 'Geofences & Zones' },
    { key: 'messages' as SlimNavKey, icon: MessageSquare, label: 'Alerts & Incidents' },
    { key: 'finance' as SlimNavKey, icon: Sparkles, label: 'AI Insights' },
    { key: 'drivers' as SlimNavKey, icon: UserCheck, label: 'Drivers & Units' },
  ];

  return (
    <aside className="w-16 bg-[#0D181B] dark:bg-[#091113] border-r border-[#1B2D32] flex flex-col justify-between items-center py-5 select-none shrink-0 z-30">
      {/* Top Brand Emblem */}
      <div className="flex flex-col items-center gap-6">
        <button
          type="button"
          onClick={() => onSelectTab('realtime')}
          title="FleetGuard AI Cockpit"
          className="h-10 w-10 rounded-xl bg-[#111D21] border border-[#25393F] flex items-center justify-center hover:border-[#FFB800] transition-colors cursor-pointer"
        >
          <BrandMark size={22} />
        </button>

        {/* Navigation Icons */}
        <nav className="flex flex-col items-center gap-2" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectTab(item.key)}
                title={item.label}
                aria-label={item.label}
                className={`h-10 w-10 rounded-xl flex items-center justify-center transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#FFB800] text-[#1A1300] shadow-sm shadow-[#FFB800]/25'
                    : 'text-[#97ACA6] hover:text-[#E8F0EC] hover:bg-[#172A2F]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Controls: Theme Toggle & Sign out */}
      <div className="flex flex-col items-center gap-2 pt-4 border-t border-[#1B2D32]">
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
          className="h-10 w-10 rounded-xl flex items-center justify-center text-[#97ACA6] hover:text-[#FFB800] hover:bg-[#172A2F] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? (
            <Sun className="h-4 w-4 text-[#FFB800]" />
          ) : (
            <Moon className="h-4 w-4 text-[#37D4C4]" />
          )}
        </button>

        {onLogout && (
          <button
            type="button"
            onClick={onLogout}
            title="Sign out to landing page"
            aria-label="Sign out"
            className="h-10 w-10 rounded-xl flex items-center justify-center text-[#97ACA6] hover:text-[#FF6A4D] hover:bg-[#172A2F] transition-colors cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        )}
      </div>
    </aside>
  );
};
