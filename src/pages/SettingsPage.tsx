import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Building2, CreditCard, Lock, RotateCcw, Loader2, CheckCircle2, Shield } from 'lucide-react';
import { Settings, User, UserRole } from '../types';
import { api } from '../services/api';

interface SettingsPageProps {
  user: User;
  role: UserRole;
  settings: Settings | null;
  onRefreshSettings: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  user,
  role,
  settings,
  onRefreshSettings
}) => {
  const [formData, setFormData] = useState<Partial<Settings>>({
    building_name: settings?.building_name || 'Aydınlık Apartmanı',
    address: settings?.address || 'Atatürk Cad. No: 42, Kadıköy / İstanbul',
    total_units: settings?.total_units || 12,
    monthly_due_amount: settings?.monthly_due_amount || 350,
    due_day: settings?.due_day || 5,
    bank_iban: settings?.bank_iban || 'TR33 0006 1000 0000 1234 5678 90',
    bank_account_holder: settings?.bank_account_holder || 'Aydınlık Apartmanı Yönetimi'
  });

  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [seedLoading, setSeedLoading] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData(settings);
    }
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updateSettings(formData);
      setSaveSuccess(true);
      onRefreshSettings();
      setTimeout(() => setSaveSuccess(false), 2000);
    } catch (err: any) {
      alert(err.message || 'Ayarlar kaydedilirken hata oluştu.');
    } finally {
      setSaving(false);
    }
  };

  const handleResetSampleData = async () => {
    if (!confirm('Tüm verileri varsayılan örnek verilerle yenilemek istediğinize emin misiniz?')) {
      return;
    }
    setSeedLoading(true);
    try {
      await api.seedData();
      alert('Sistem örnek verileri başarıyla yeniden yüklendi.');
      window.location.reload();
    } catch (err: any) {
      alert(err.message || 'Sıfırlama sırasında hata oluştu.');
    } finally {
      setSeedLoading(false);
    }
  };

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">Apartman & Sistem Ayarları</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Bina genel bilgileri, aidat toplama banka IBAN bilgisi ve hesap ayarları.
        </p>
      </div>

      {saveSuccess && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs rounded-xl font-medium flex items-center space-x-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>Ayarlar başarıyla güncellendi.</span>
        </div>
      )}

      {/* Building Settings Form (Admin Only) */}
      {isAdmin ? (
        <form onSubmit={handleSaveSettings} className="p-6 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-6">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
            <Building2 className="w-4 h-4 text-emerald-600" />
            <span>Apartman ve Banka IBAN Bilgileri</span>
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Apartman / Site Adı</label>
              <input
                type="text"
                required
                value={formData.building_name}
                onChange={(e) => setFormData({ ...formData, building_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Adres</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Varsayılan Aylık Aidat (TL)</label>
                <input
                  type="number"
                  value={formData.monthly_due_amount}
                  onChange={(e) => setFormData({ ...formData, monthly_due_amount: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Son Ödeme Günü (Ayın Kaçı)</label>
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={formData.due_day}
                  onChange={(e) => setFormData({ ...formData, due_day: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Banka Hesap Sahibi (Alıcı)</label>
                <input
                  type="text"
                  value={formData.bank_account_holder}
                  onChange={(e) => setFormData({ ...formData, bank_account_holder: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Banka IBAN Numarası</label>
                <input
                  type="text"
                  value={formData.bank_iban}
                  onChange={(e) => setFormData({ ...formData, bank_iban: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none font-mono"
                />
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Ayarları Kaydet</span>}
            </button>
          </div>
        </form>
      ) : (
        /* Resident Bank Account View */
        <div className="p-6 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-800 flex items-center space-x-2">
            <CreditCard className="w-4 h-4 text-emerald-600" />
            <span>Aidat Ödeme Banka IBAN Bilgileri</span>
          </h3>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2 text-xs">
            <div>
              <span className="text-slate-400 block font-medium">Banka Hesap Sahibi</span>
              <span className="font-bold text-slate-900 text-sm">{settings?.bank_account_holder}</span>
            </div>
            <div>
              <span className="text-slate-400 block font-medium">IBAN Numarası</span>
              <span className="font-mono font-bold text-slate-900 text-sm">{settings?.bank_iban}</span>
            </div>
          </div>
        </div>
      )}

      {/* Admin Reset Sample Data Option */}
      {isAdmin && (
        <div className="p-6 bg-rose-50/60 border border-rose-200 rounded-2xl space-y-3">
          <h3 className="text-sm font-bold text-rose-900 flex items-center space-x-2">
            <RotateCcw className="w-4 h-4 text-rose-600" />
            <span>Sistemi Örnek Verilerle Sıfırla</span>
          </h3>
          <p className="text-xs text-rose-700 leading-relaxed">
            Test amaçlı olarak örnek daireleri, aidat borçlarını, duyuruları ve kasa hareketlerini sıfırlayıp ilk haline getirebilirsiniz.
          </p>
          <button
            onClick={handleResetSampleData}
            disabled={seedLoading}
            className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl transition-colors flex items-center space-x-1.5"
          >
            {seedLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Örnek Verileri Yeniden Yükle</span>}
          </button>
        </div>
      )}
    </div>
  );
};
