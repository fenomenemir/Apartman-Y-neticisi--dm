import React, { useState } from 'react';
import { Building2, ShieldCheck, KeyRound, UserCheck, ArrowRight, Loader2, Sparkles, Home, CheckCircle2 } from 'lucide-react';
import { api, setAuthToken } from '../services/api';
import { User, Unit } from '../types';

interface LoginProps {
  onLoginSuccess: (user: User, units: Unit[]) => void;
}

export const Login: React.FC<LoginProps> = ({ onLoginSuccess }) => {
  const [usernameOrPhone, setUsernameOrPhone] = useState('yonetici');
  const [password, setPassword] = useState('admin123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await api.login(usernameOrPhone, password);
      setAuthToken(res.token);

      const me = await api.getMe();
      onLoginSuccess(me.user, me.units);
    } catch (err: any) {
      setError(err.message || 'Giriş yapılamadı. Bilgilerinizi kontrol ediniz.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (userType: 'admin' | 'resident') => {
    if (userType === 'admin') {
      setUsernameOrPhone('yonetici');
      setPassword('admin123');
    } else {
      setUsernameOrPhone('daire1');
      setPassword('123456');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Subtle Gradient Blobs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-4xl w-full grid grid-cols-1 md:grid-cols-2 rounded-3xl bg-white shadow-2xl overflow-hidden border border-slate-100 z-10">
        {/* Left Side: Living Space Identity Banner */}
        <div className="bg-slate-900 p-8 sm:p-12 text-white flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-500/10 rounded-full blur-2xl" />

          <div>
            <div className="flex items-center space-x-3 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
                <Building2 className="w-7 h-7 text-slate-950" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight">Apartman Yönetimi</h1>
                <p className="text-xs text-slate-400">Şeffaf & Modern Yaşam Alanı Paneli</p>
              </div>
            </div>

            <div className="space-y-4 my-8">
              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-200">Canlı Kasa & Şeffaf Giderler</h4>
                  <p className="text-xs text-slate-400">Tüm aidat ve faturaları belgesiyle görün.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-200">Kolay Dekont Yükleme</h4>
                  <p className="text-xs text-slate-400">Ödeme dekontlarını saniyeler içinde iletin.</p>
                </div>
              </div>

              <div className="flex items-start space-x-3">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-200">Demokratik Oylama & Talepler</h4>
                  <p className="text-xs text-slate-400">Siteniz için teklif verin ve oy kullanın.</p>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Demo Shortcuts */}
          <div className="pt-6 border-t border-slate-800 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Hızlı Test Girişi</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo('admin')}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors text-left flex items-center justify-between"
              >
                <span>Yönetici</span>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo('resident')}
                className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl transition-colors text-left flex items-center justify-between"
              >
                <span>Daire 1 Sakini</span>
                <Home className="w-3.5 h-3.5 text-cyan-400" />
              </button>
            </div>
          </div>
        </div>

        {/* Right Side: Login Form */}
        <div className="p-8 sm:p-12 flex flex-col justify-center bg-white">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Giriş Yap</h2>
            <p className="text-xs text-slate-500 mt-1">
              Telefon numaranız veya kullanıcı adınız ile hesabınıza erişin.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kullanıcı Adı veya Telefon
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={usernameOrPhone}
                  onChange={(e) => setUsernameOrPhone(e.target.value)}
                  placeholder="Örn: yonetici veya 05321000001"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
                <UserCheck className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Şifre</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 text-xs text-slate-800 font-medium focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors shadow-lg shadow-slate-900/10 flex items-center justify-center space-x-2 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
                  <span>Oturum Açılıyor...</span>
                </>
              ) : (
                <>
                  <span>Panele Giriş Yap</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-100 text-center">
            <p className="text-[11px] text-slate-400">
              Yönetim Paneli Güvenli Giriş Sistemi &bull; TR 2026
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
