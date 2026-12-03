import React, { useState } from 'react';
import {
  Home,
  Building,
  PiggyBank,
  Clock,
  ShieldCheck,
  Building2,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Vault,
  TrendingUp,
  TrendingDown,
  Megaphone,
  FolderOpen,
  FileSpreadsheet,
  Settings as SettingsIcon,
  X,
  Menu,
  Upload
} from 'lucide-react';
import { UserRole } from '../types';

export type NavTab =
  | 'overview'
  | 'units'
  | 'savings'
  | 'pending_approvals'
  | 'rules'
  | 'dues'
  | 'vault'
  | 'income'
  | 'expenses'
  | 'requests'
  | 'polls'
  | 'announcements'
  | 'documents'
  | 'reports'
  | 'notifications'
  | 'settings';

interface SidebarProps {
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  role: UserRole;
  pendingCount?: number;
  unreadNotificationsCount?: number;
  isMobileMenuOpen?: boolean;
  onCloseMobileMenu?: () => void;
  onOpenMobileMenu?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  role,
  pendingCount = 5,
  unreadNotificationsCount = 0,
  isMobileMenuOpen = false,
  onCloseMobileMenu,
  onOpenMobileMenu
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [showAdminSubmenu, setShowAdminSubmenu] = useState(false);

  // Sakin için tam olarak istenen 5 menü maddesi
  const residentNavItems = [
    { id: 'overview' as NavTab, label: 'Ana Sayfa', icon: Home },
    { id: 'units' as NavTab, label: 'Daire Bilgileri', icon: Building },
    { id: 'savings' as NavTab, label: 'Talepler ve Birikim Planı', icon: PiggyBank },
    { id: 'pending_approvals' as NavTab, label: 'Onayda Bekleyenler', icon: Clock, badge: pendingCount },
    { id: 'rules' as NavTab, label: 'Apartman Kuralları', icon: ShieldCheck }
  ];

  // Yöneticiler için ekstra yönetim sekme seçenekleri
  const adminNavItems = [
    { id: 'dues' as NavTab, label: 'Aidat Yönetimi', icon: CreditCard },
    { id: 'vault' as NavTab, label: 'Apartman Kasası', icon: Vault },
    { id: 'income' as NavTab, label: 'Gelirler & Tahsilat', icon: TrendingUp },
    { id: 'expenses' as NavTab, label: 'Giderler & Harcamalar', icon: TrendingDown },
    { id: 'announcements' as NavTab, label: 'Duyurular', icon: Megaphone },
    { id: 'documents' as NavTab, label: 'Belgeler & Fatura', icon: FolderOpen },
    { id: 'reports' as NavTab, label: 'Mali Raporlar', icon: FileSpreadsheet },
    { id: 'settings' as NavTab, label: 'Sistem Ayarları', icon: SettingsIcon }
  ];

  // Mobile Bottom Navigation Bar Items (5 core tabs)
  const mobileBottomItems = [
    { id: 'overview' as NavTab, label: 'Ana Sayfa', icon: Home },
    { id: 'units' as NavTab, label: 'Dairem', icon: Building },
    { id: 'savings' as NavTab, label: 'Talepler', icon: PiggyBank },
    { id: 'pending_approvals' as NavTab, label: 'Onaylar', icon: Clock, badge: pendingCount }
  ];

  const handleTabClick = (tab: NavTab) => {
    setActiveTab(tab);
    if (onCloseMobileMenu) onCloseMobileMenu();
  };

  return (
    <>
      {/* 1. DESKTOP SIDEBAR (hidden on mobile, flex on desktop) */}
      <aside
        className={`hidden lg:flex bg-[#0B1A30] text-slate-200 shrink-0 flex-col transition-all duration-300 border-r border-slate-800/80 select-none ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Top Logo Container */}
        <div className="p-5 flex items-center justify-between border-b border-slate-800/60">
          <div className="flex items-center space-x-3.5 overflow-hidden">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-amber-400 p-0.5 shadow-lg shadow-amber-500/20 shrink-0 flex items-center justify-center">
              <div className="w-full h-full bg-[#0B1A30] rounded-[14px] flex items-center justify-center">
                <Building2 className="w-5 h-5 text-amber-400" />
              </div>
            </div>

            {!collapsed && (
              <div>
                <h1 className="font-extrabold text-sm tracking-wider text-white uppercase leading-tight flex items-center">
                  <span>EMİR APARTMANI</span>
                </h1>
                <p className="text-[10px] text-amber-400/90 font-medium tracking-wide">
                  ŞEFFAF YÖNETİM SİSTEMİ
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Primary Navigation List */}
        <nav className="p-3 space-y-1.5 flex-1 overflow-y-auto">
          <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-slate-400/80">
            {!collapsed && 'Ana Menü'}
          </div>

          {residentNavItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                onClick={() => handleTabClick(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-medium text-xs sm:text-sm transition-all group relative ${
                  isActive
                    ? 'bg-[#142847] text-amber-400 font-bold border-l-4 border-amber-500 shadow-sm'
                    : 'text-slate-300 hover:bg-[#11223B] hover:text-white'
                }`}
              >
                <div className="flex items-center space-x-3">
                  <Icon
                    className={`w-4 h-4 shrink-0 transition-transform group-hover:scale-110 ${
                      isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-200'
                    }`}
                  />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span className="text-[11px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950 shrink-0">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          {/* Extra Admin Section for Admin role */}
          {role === 'admin' && (
            <div className="pt-4 border-t border-slate-800/60 mt-3 space-y-1.5">
              <button
                onClick={() => setShowAdminSubmenu(!showAdminSubmenu)}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-widest text-amber-400/90 hover:text-amber-300 transition-colors"
              >
                {!collapsed && <span>Yönetim Araçları</span>}
                <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded font-bold">
                  YÖNETİCİ
                </span>
              </button>

              {showAdminSubmenu &&
                adminNavItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;

                  return (
                    <button
                      key={item.id}
                      onClick={() => handleTabClick(item.id)}
                      className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isActive
                          ? 'bg-[#142847] text-amber-400 font-bold border-l-4 border-amber-500'
                          : 'text-slate-400 hover:bg-[#11223B] hover:text-slate-200'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      {!collapsed && <span className="truncate">{item.label}</span>}
                    </button>
                  );
                })}
            </div>
          )}
        </nav>

        {/* Collapse Toggle Footer Button */}
        <div className="p-3 border-t border-slate-800/60 flex items-center justify-between">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="w-9 h-9 rounded-full bg-[#11223B] hover:bg-[#182E4E] border border-slate-700/60 flex items-center justify-center text-slate-300 hover:text-white transition-colors"
            title={collapsed ? 'Menüyü Genişlet' : 'Menüyü Daralt'}
          >
            {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          </button>

          {!collapsed && (
            <div className="text-[10px] text-slate-500 font-medium">
              Sürüm 2.4 (2026)
            </div>
          )}
        </div>
      </aside>

      {/* 2. MOBILE SLIDE-OVER DRAWER (Visible when isMobileMenuOpen is true) */}
      {isMobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobileMenu}
          />

          {/* Slide-out Drawer */}
          <div className="relative w-80 max-w-[85vw] bg-[#0B1A30] text-slate-200 shadow-2xl flex flex-col h-full z-10 animate-in slide-in-from-left duration-300">
            {/* Header */}
            <div className="p-4 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center shrink-0">
                  <Building2 className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h2 className="font-extrabold text-xs tracking-wider text-white uppercase">
                    EMİR APARTMANI
                  </h2>
                  <p className="text-[9px] text-amber-400 font-medium">ŞEFFAF YÖNETİM SİSTEMİ</p>
                </div>
              </div>

              <button
                onClick={onCloseMobileMenu}
                className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800/80 transition-colors"
                aria-label="Menüyü Kapat"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Menu Items */}
            <div className="p-3 space-y-4 flex-1 overflow-y-auto">
              {/* Sakin Ana Menü */}
              <div>
                <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-slate-400/80">
                  Ana Menü
                </p>
                <div className="space-y-1 mt-1">
                  {residentNavItems.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.id;

                    return (
                      <button
                        key={item.id}
                        onClick={() => handleTabClick(item.id)}
                        className={`w-full flex items-center justify-between px-3.5 py-3 rounded-xl font-bold text-xs transition-all ${
                          isActive
                            ? 'bg-[#142847] text-amber-400 border-l-4 border-amber-500 shadow-xs'
                            : 'text-slate-300 hover:bg-[#11223B]'
                        }`}
                      >
                        <div className="flex items-center space-x-3">
                          <Icon className={`w-4 h-4 ${isActive ? 'text-amber-400' : 'text-slate-400'}`} />
                          <span>{item.label}</span>
                        </div>

                        {item.badge !== undefined && item.badge > 0 && (
                          <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-amber-500 text-slate-950">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Admin Menu for Admin Role */}
              {role === 'admin' && (
                <div className="pt-3 border-t border-slate-800">
                  <p className="px-3 py-1 text-[10px] font-extrabold uppercase tracking-widest text-amber-400">
                    Yönetim Araçları
                  </p>
                  <div className="space-y-1 mt-1">
                    {adminNavItems.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeTab === item.id;

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleTabClick(item.id)}
                          className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-xl font-bold text-xs transition-all ${
                            isActive
                              ? 'bg-[#142847] text-amber-400 border-l-4 border-amber-500'
                              : 'text-slate-400 hover:bg-[#11223B]'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {/* Quick Mobile Action Footer */}
            <div className="p-3 border-t border-slate-800/80 bg-[#081323]">
              <button
                onClick={() => handleTabClick('pending_approvals')}
                className="w-full py-2.5 px-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl flex items-center justify-center space-x-2 transition-colors shadow-xs"
              >
                <Upload className="w-4 h-4" />
                <span>Yeni Dekont Yükle</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3. MOBILE FIXED BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B1A30]/95 backdrop-blur-md border-t border-slate-800 shadow-2xl flex items-center justify-around py-1.5 px-1">
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => handleTabClick(item.id)}
              className={`flex flex-col items-center justify-center py-1 px-2.5 rounded-xl transition-all relative ${
                isActive ? 'text-amber-400 font-extrabold' : 'text-slate-400 hover:text-slate-200 font-medium'
              }`}
            >
              <div className="relative">
                <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-110 text-amber-400' : ''}`} />
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute -top-1 -right-2 text-[9px] font-black w-4 h-4 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center border border-[#0B1A30]">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight">{item.label}</span>
              {isActive && (
                <div className="w-1 h-1 rounded-full bg-amber-400 mt-0.5" />
              )}
            </button>
          );
        })}

        {/* 5th Mobile Item: Menu Toggle Button */}
        <button
          onClick={() => {
            if (isMobileMenuOpen) {
              if (onCloseMobileMenu) onCloseMobileMenu();
            } else {
              if (onOpenMobileMenu) onOpenMobileMenu();
            }
          }}
          className="flex flex-col items-center justify-center py-1 px-2.5 rounded-xl text-slate-400 hover:text-slate-200 font-medium transition-all"
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] mt-0.5 tracking-tight">Menü</span>
        </button>
      </div>
    </>
  );
};
