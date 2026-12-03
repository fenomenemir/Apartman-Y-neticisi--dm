import React, { useState, useEffect } from 'react';
import { User, Unit, Settings } from './types';
import { api, getAuthToken, removeAuthToken } from './services/api';
import { Login } from './pages/Login';
import { Navbar } from './components/Navbar';
import { Sidebar, NavTab } from './components/Sidebar';
import { Overview } from './pages/Overview';
import { Units } from './pages/Units';
import { Dues } from './pages/Dues';
import { VaultPage } from './pages/Vault';
import { IncomeExpense } from './pages/IncomeExpense';
import { Requests } from './pages/Requests';
import { Polls } from './pages/Polls';
import { Announcements } from './pages/Announcements';
import { Documents } from './pages/Documents';
import { Savings } from './pages/Savings';
import { Reports } from './pages/Reports';
import { Rules } from './pages/Rules';
import { PendingApprovals } from './pages/PendingApprovals';
import { NotificationsPage } from './pages/NotificationsPage';
import { SettingsPage } from './pages/SettingsPage';
import { Loader2 } from 'lucide-react';

export function App() {
  const [user, setUser] = useState<User | null>(null);
  const [units, setUnits] = useState<Unit[]>([]);
  const [activeUnitId, setActiveUnitId] = useState<string | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    checkInitialAuth();
  }, []);

  const checkInitialAuth = async () => {
    const token = getAuthToken();
    if (!token) {
      setLoading(false);
      return;
    }

    try {
      const me = await api.getMe();
      setUser(me.user);
      setUnits(me.units || []);
      if (me.units && me.units.length > 0) {
        setActiveUnitId(me.units[0].id);
      }

      const st = await api.getSettings();
      setSettings(st);
    } catch (e) {
      console.error(e);
      removeAuthToken();
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSuccess = async (loggedUser: User, loggedUnits: Unit[]) => {
    setUser(loggedUser);
    setUnits(loggedUnits);
    if (loggedUnits && loggedUnits.length > 0) {
      setActiveUnitId(loggedUnits[0].id);
    }

    try {
      const st = await api.getSettings();
      setSettings(st);
    } catch (e) {
      console.error(e);
    }
  };

  const handleLogout = () => {
    removeAuthToken();
    setUser(null);
    setUnits([]);
    setActiveUnitId(null);
  };

  const refreshSettings = async () => {
    try {
      const st = await api.getSettings();
      setSettings(st);
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 space-x-3">
        <Loader2 className="w-6 h-6 animate-spin text-emerald-400" />
        <span className="text-sm font-semibold">Sistem Yükleniyor...</span>
      </div>
    );
  }

  if (!user) {
    return <Login onLoginSuccess={handleLoginSuccess} />;
  }

  const activeUnit = units.find((u) => u.id === activeUnitId) || units[0] || null;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans antialiased text-slate-800">
      {/* Top Header Navbar */}
      <Navbar
        user={user}
        units={units}
        settings={settings}
        onLogout={handleLogout}
        activeUnitId={activeUnitId}
        setActiveUnitId={setActiveUnitId}
        onNavigateToNotifications={() => setActiveTab('notifications')}
        onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* Main Content Layout */}
      <div className="flex-1 max-w-7xl w-full mx-auto flex flex-col lg:flex-row">
        {/* Sidebar (Desktop Sidebar + Mobile Drawer + Mobile Bottom Navigation) */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setIsMobileMenuOpen(false);
          }}
          role={user.role}
          isMobileMenuOpen={isMobileMenuOpen}
          onCloseMobileMenu={() => setIsMobileMenuOpen(false)}
          onOpenMobileMenu={() => setIsMobileMenuOpen(true)}
        />

        {/* Dynamic Page Viewer */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 pb-24 sm:pb-24 lg:pb-8 overflow-x-hidden">
          {activeTab === 'overview' && (
            <Overview user={user} activeUnit={activeUnit} onNavigateToTab={(tab) => setActiveTab(tab)} />
          )}

          {activeTab === 'units' && <Units role={user.role} />}

          {activeTab === 'dues' && <Dues role={user.role} activeUnitId={activeUnitId} />}

          {activeTab === 'vault' && <VaultPage role={user.role} />}

          {activeTab === 'income' && <IncomeExpense role={user.role} initialType="income" />}

          {activeTab === 'expenses' && <IncomeExpense role={user.role} initialType="expense" />}

          {activeTab === 'requests' && <Requests role={user.role} activeUnitId={activeUnitId} />}

          {activeTab === 'polls' && <Polls role={user.role} activeUnit={activeUnit} />}

          {activeTab === 'announcements' && <Announcements role={user.role} />}

          {activeTab === 'documents' && <Documents role={user.role} />}

          {activeTab === 'savings' && <Savings />}

          {activeTab === 'pending_approvals' && (
            <PendingApprovals user={user} activeUnit={activeUnit} onNavigateToTab={(tab) => setActiveTab(tab)} />
          )}

          {activeTab === 'rules' && <Rules />}

          {activeTab === 'reports' && <Reports />}

          {activeTab === 'notifications' && <NotificationsPage />}

          {activeTab === 'settings' && (
            <SettingsPage
              user={user}
              role={user.role}
              settings={settings}
              onRefreshSettings={refreshSettings}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
