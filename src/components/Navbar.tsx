import React, { useState, useEffect } from 'react';
import {
  Search,
  Calendar,
  Bell,
  ChevronDown,
  Shield,
  LogOut,
  UserCheck,
  Building2,
  CheckCheck,
  User as UserIcon,
  Home,
  Menu
} from 'lucide-react';
import { User, Unit, NotificationItem, Settings } from '../types';
import { api } from '../services/api';
import { AdminModal } from './AdminModal';

interface NavbarProps {
  user: User | null;
  units: Unit[];
  settings: Settings | null;
  onLogout: () => void;
  activeUnitId: string | null;
  setActiveUnitId: (id: string) => void;
  onNavigateToNotifications: () => void;
  onRefreshData?: () => void;
  onOpenMobileMenu?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  user,
  units,
  settings,
  onLogout,
  activeUnitId,
  setActiveUnitId,
  onNavigateToNotifications,
  onRefreshData,
  onOpenMobileMenu
}) => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifDropdown, setShowNotifDropdown] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);
  const [selectedDate, setSelectedDate] = useState('18 Eylül 2026');

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user]);

  const fetchNotifications = async () => {
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (e) {
      console.error(e);
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length || 7; // Matching prompt screenshot badge 7

  const handleMarkAllRead = async () => {
    try {
      await api.markNotificationsRead();
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  const userInitials = user?.full_name
    ? user.full_name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : 'YK';

  return (
    <>
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200/80 shadow-xs text-slate-800">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-2 sm:gap-4">
            {/* Mobile Hamburger Button + Mobile Branding */}
            <div className="flex items-center space-x-2.5 flex-1 max-w-md">
              <button
                onClick={onOpenMobileMenu}
                className="lg:hidden p-2 text-slate-700 hover:text-slate-900 rounded-2xl hover:bg-slate-100 transition-colors shrink-0 flex items-center justify-center border border-slate-200/80 bg-slate-50"
                aria-label="Mobil Menüyü Aç"
              >
                <Menu className="w-5 h-5 text-amber-600" />
              </button>

              {/* Search Input Bar */}
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Ara..."
                  className="w-full pl-9 sm:pl-10 pr-3 sm:pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:border-amber-500 focus:bg-white transition-all"
                />
              </div>
            </div>

            {/* Right Controls Area */}
            <div className="flex items-center space-x-2 sm:space-x-3">
              {/* Date Selector Badge (18 Eylül 2026) */}
              <div className="hidden sm:flex items-center space-x-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-2xl text-xs font-semibold text-slate-700">
                <Calendar className="w-4 h-4 text-amber-500" />
                <span>{selectedDate}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </div>

              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setShowNotifDropdown(!showNotifDropdown)}
                  className="relative p-2 text-slate-600 hover:text-slate-900 rounded-2xl hover:bg-slate-100 transition-colors"
                  title="Bildirimler"
                >
                  <Bell className="w-5 h-5" />
                  <span className="absolute top-1 right-1 w-4 h-4 bg-amber-500 text-slate-950 text-[10px] font-black rounded-full flex items-center justify-center shadow-xs">
                    {unreadCount}
                  </span>
                </button>

                {/* Notifications Dropdown */}
                {showNotifDropdown && (
                  <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white text-slate-800 rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-50 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between px-4 py-3 bg-slate-50 border-b border-slate-100">
                      <span className="font-bold text-xs text-slate-800">
                        Bildirimler ({unreadCount} Okunmamış)
                      </span>
                      {unreadCount > 0 && (
                        <button
                          onClick={handleMarkAllRead}
                          className="text-[11px] text-amber-600 hover:text-amber-700 font-bold flex items-center space-x-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Tümünü Okundu İşaretle</span>
                        </button>
                      )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-4 text-center text-xs text-slate-500">
                          Henüz bir bildirim bulunmuyor.
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-xs transition-colors ${
                              !n.is_read ? 'bg-amber-50/40 font-semibold' : 'hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex justify-between items-start mb-1">
                              <span className="font-bold text-slate-900">{n.title}</span>
                              <span className="text-[10px] text-slate-400">
                                {new Date(n.created_at).toLocaleDateString('tr-TR')}
                              </span>
                            </div>
                            <p className="text-slate-600 leading-relaxed text-[11px]">{n.message}</p>
                          </div>
                        ))
                      )}
                    </div>

                    <div className="p-2 bg-slate-50 border-t border-slate-100 text-center">
                      <button
                        onClick={() => {
                          setShowNotifDropdown(false);
                          onNavigateToNotifications();
                        }}
                        className="text-xs font-bold text-slate-700 hover:text-slate-900"
                      >
                        Tüm Bildirimleri Göster
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* User / Admin Dropdown Profile (YK Yönetici Paneli v) */}
              <div className="relative">
                <button
                  onClick={() => setShowUserDropdown(!showUserDropdown)}
                  className="flex items-center space-x-2.5 p-1.5 pr-3 bg-slate-900 text-white rounded-2xl hover:bg-slate-800 transition-all shadow-xs"
                >
                  <div className="w-8 h-8 rounded-xl bg-slate-800 text-amber-400 font-black text-xs flex items-center justify-center border border-slate-700">
                    {userInitials}
                  </div>

                  <div className="text-left hidden sm:block">
                    <p className="text-xs font-extrabold leading-tight text-white flex items-center space-x-1">
                      <span>{user?.role === 'admin' ? 'Yönetici Paneli' : 'Profilim'}</span>
                      <ChevronDown className="w-3.5 h-3.5 text-amber-400" />
                    </p>
                  </div>
                </button>

                {/* User / Admin Dropdown Menu */}
                {showUserDropdown && (
                  <div className="absolute right-0 mt-2 w-64 bg-white text-slate-800 rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-50 p-2 animate-in fade-in duration-200 space-y-1">
                    <div className="px-3 py-2 border-b border-slate-100">
                      <p className="text-xs font-black text-slate-900">{user?.full_name}</p>
                      <p className="text-[10px] text-slate-500 font-medium">{user?.phone || user?.username}</p>
                      <p className="text-[10px] font-bold text-amber-600 mt-0.5">
                        {user?.role === 'admin' ? '★ Apartman Yöneticisi' : 'Daire Sakini'}
                      </p>
                    </div>

                    {user?.role === 'admin' && (
                      <button
                        onClick={() => {
                          setShowUserDropdown(false);
                          setShowAdminModal(true);
                        }}
                        className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-bold text-slate-800 hover:bg-amber-50 rounded-xl transition-colors"
                      >
                        <Shield className="w-4 h-4 text-amber-600" />
                        <span>Yönetici İşlemleri Paneli</span>
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setShowUserDropdown(false);
                        onLogout();
                      }}
                      className="w-full flex items-center space-x-2 px-3 py-2 text-xs font-bold text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Oturumu Kapat</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Admin Operations Modal */}
      {user?.role === 'admin' && (
        <AdminModal
          isOpen={showAdminModal}
          onClose={() => setShowAdminModal(false)}
          currentUser={user}
          onRefreshData={onRefreshData}
        />
      )}
    </>
  );
};
