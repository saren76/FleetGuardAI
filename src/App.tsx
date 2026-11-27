import React, { useEffect, useState } from 'react';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { RegionProvider, useRegion } from './context/RegionContext';
import { SlimSidebar, SlimNavKey } from './components/SlimSidebar';
import { Header } from './components/Header';
import { Dashboard } from './pages/Dashboard';
import { Tracking } from './pages/Tracking';
import { Geofences } from './pages/Geofences';
import { Alerts } from './pages/Alerts';
import { AIInsights } from './pages/AIInsights';
import { LandingAuth } from './pages/LandingAuth';
import { useRealtime } from './hooks/useRealtime';
import { alertService } from './services/alertService';

const AppWorkspace: React.FC = () => {
  const { user, logout } = useAuth();
  const { regionVersion } = useRegion();
  const [activeTab, setActiveTab] = useState<SlimNavKey>('realtime');
  const [selectedVehicleId, setSelectedVehicleId] = useState<string>('veh-001');
  const [focusTimestamp, setFocusTimestamp] = useState<number>(() => Date.now());
  const [unresolvedAlertsCount, setUnresolvedAlertsCount] = useState<number>(4);
  const { lastSync, refresh } = useRealtime('fleet-telemetry');

  useEffect(() => {
    alertService.getUnresolvedAlertsCount().then(setUnresolvedAlertsCount);
  }, [activeTab, regionVersion]);

  if (!user) {
    return <LandingAuth />;
  }

  const handleSelectVehicle = (vehId: string) => {
    setSelectedVehicleId(vehId);
    setFocusTimestamp(Date.now());
    setActiveTab('realtime');
  };

  const renderActivePage = () => {
    switch (activeTab) {
      case 'realtime':
        return (
          <Dashboard
            selectedVehicleId={selectedVehicleId}
            focusTimestamp={focusTimestamp}
            onSelectVehicleId={(id) => {
              setSelectedVehicleId(id);
              setFocusTimestamp(Date.now());
            }}
            onNavigateTab={(tab) => {
              if (tab === 'alerts') setActiveTab('messages');
              else if (tab === 'geofences') setActiveTab('dispatch');
              else if (tab === 'tracking') setActiveTab('vehicles');
              else if (tab === 'insights') setActiveTab('finance');
            }}
          />
        );
      case 'vehicles':
      case 'drivers':
        return <Tracking />;
      case 'dispatch':
        return <Geofences />;
      case 'messages':
        return <Alerts />;
      case 'finance':
        return <AIInsights />;
      case 'settings':
      default:
        return (
          <Dashboard
            selectedVehicleId={selectedVehicleId}
            focusTimestamp={focusTimestamp}
            onSelectVehicleId={(id) => {
              setSelectedVehicleId(id);
              setFocusTimestamp(Date.now());
            }}
            onNavigateTab={(tab) => {
              if (tab === 'alerts') setActiveTab('messages');
              else if (tab === 'geofences') setActiveTab('dispatch');
              else if (tab === 'tracking') setActiveTab('vehicles');
              else if (tab === 'insights') setActiveTab('finance');
            }}
          />
        );
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#EDF2EE] dark:bg-[#091113] text-[#0D1B1E] dark:text-[#E8F0EC] font-sans antialiased transition-colors">
      <SlimSidebar
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        onLogout={logout}
      />

      <div className="flex-1 flex flex-col h-screen min-w-0 overflow-hidden">
        <Header
          onRefresh={refresh}
          lastSyncTime={lastSync}
          unresolvedAlertsCount={unresolvedAlertsCount}
          user={user}
          onLogout={logout}
          onSelectTab={(tab) => {
            if (tab === 'alerts') setActiveTab('messages');
          }}
          onSelectVehicle={handleSelectVehicle}
          onSelectGeofence={() => setActiveTab('dispatch')}
          onSelectRoute={() => setActiveTab('realtime')}
        />

        <main className="flex-1 overflow-y-auto px-4 py-4 xl:px-6 xl:py-5 max-w-[1850px] w-full mx-auto">
          {renderActivePage()}
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <RegionProvider>
          <AppWorkspace />
        </RegionProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;
