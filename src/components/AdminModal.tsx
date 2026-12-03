import React, { useState, useEffect } from 'react';
import {
  Shield,
  X,
  UserCheck,
  Building,
  CreditCard,
  Vault,
  PlusCircle,
  FileText,
  Megaphone,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  User,
  Send
} from 'lucide-react';
import { User as UserType, Unit } from '../types';
import { api } from '../services/api';

interface AdminModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserType | null;
  onRefreshData?: () => void;
}

export const AdminModal: React.FC<AdminModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onRefreshData
}) => {
  const [activeTab, setActiveTab] = useState<'delegate' | 'due' | 'expense' | 'announcement'>('delegate');
  const [users, setUsers] = useState<UserType[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  // Delegation state
  const [selectedUserId, setSelectedUserId] = useState<string>('');

  // Due generation state
  const [dueMonth, setDueMonth] = useState('2026-10');
  const [dueAmount, setDueAmount] = useState(350);
  const [dueDate, setDueDate] = useState('2026-10-05');

  // Expense state
  const [expCategory, setExpCategory] = useState('Elektrik faturası');
  const [expTitle, setExpTitle] = useState('');
  const [expAmount, setExpAmount] = useState<number | ''>('');
  const [expVendor, setExpVendor] = useState('');

  // Announcement state
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [uList, unitList] = await Promise.all([
        api.getUsers().catch(() => []),
        api.getUnits().catch(() => [])
      ]);
      setUsers(uList);
      setUnits(unitList);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const handleDelegate = async () => {
    if (!selectedUserId) {
      setErr('Lütfen yetki devredilecek kullanıcıyı seçiniz.');
      return;
    }
    try {
      setLoading(true);
      setErr(null);
      const res = await api.delegateAuthority(selectedUserId);
      setMsg(res.message);
      if (onRefreshData) onRefreshData();
    } catch (e: any) {
      setErr(e.message || 'Yetki devri başarısız.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDue = async () => {
    try {
      setLoading(true);
      setErr(null);
      const res = await api.request('/dues/generate', {
        method: 'POST',
        body: JSON.stringify({
          month_year: dueMonth,
          amount: Number(dueAmount),
          due_date: dueDate
        })
      });
      setMsg(res.message);
      if (onRefreshData) onRefreshData();
    } catch (e: any) {
      setErr(e.message || 'Aidat tahakkuk hatası.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async () => {
    if (!expTitle || !expAmount) {
      setErr('Lütfen harcama başlığı ve tutarı giriniz.');
      return;
    }
    try {
      setLoading(true);
      setErr(null);
      const res = await api.request('/expenses', {
        method: 'POST',
        body: JSON.stringify({
          category: expCategory,
          title: expTitle,
          amount: Number(expAmount),
          vendor: expVendor,
          transaction_date: new Date().toISOString().split('T')[0]
        })
      });
      setMsg(res.message);
      setExpTitle('');
      setExpAmount('');
      if (onRefreshData) onRefreshData();
    } catch (e: any) {
      setErr(e.message || 'Gider ekleme hatası.');
    } finally {
      setLoading(false);
    }
  };

  const handlePublishAnn = async () => {
    if (!annTitle || !annContent) {
      setErr('Başlık ve içerik doldurulmalıdır.');
      return;
    }
    try {
      setLoading(true);
      setErr(null);
      const res = await api.createAnnouncement({
        title: annTitle,
        content: annContent,
        priority: 'normal'
      });
      setMsg(res.message);
      setAnnTitle('');
      setAnnContent('');
      if (onRefreshData) onRefreshData();
    } catch (e: any) {
      setErr(e.message || 'Duyuru yayınlama hatası.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-extrabold text-white">Yönetici İşlemleri Paneli</h3>
              <p className="text-xs text-slate-400">Tekil yönetici yetkili yönetim merkezi</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Tabs */}
        <div className="flex border-b border-slate-100 bg-slate-50 p-2 gap-1 overflow-x-auto text-xs font-bold">
          <button
            onClick={() => { setActiveTab('delegate'); setMsg(null); setErr(null); }}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-1.5 shrink-0 ${
              activeTab === 'delegate' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Yönetici Yetkisini Devret</span>
          </button>
          <button
            onClick={() => { setActiveTab('due'); setMsg(null); setErr(null); }}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-1.5 shrink-0 ${
              activeTab === 'due' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <CreditCard className="w-4 h-4" />
            <span>Aidat Tahakkuk Et</span>
          </button>
          <button
            onClick={() => { setActiveTab('expense'); setMsg(null); setErr(null); }}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-1.5 shrink-0 ${
              activeTab === 'expense' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Vault className="w-4 h-4" />
            <span>Gider / Harcama Gir</span>
          </button>
          <button
            onClick={() => { setActiveTab('announcement'); setMsg(null); setErr(null); }}
            className={`px-4 py-2.5 rounded-xl transition-all flex items-center space-x-1.5 shrink-0 ${
              activeTab === 'announcement' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-600 hover:bg-slate-200'
            }`}
          >
            <Megaphone className="w-4 h-4" />
            <span>Duyuru Yayınla</span>
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {msg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{msg}</span>
            </div>
          )}

          {err && (
            <div className="p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-xs font-bold flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{err}</span>
            </div>
          )}

          {/* Delegate Tab */}
          {activeTab === 'delegate' && (
            <div className="space-y-4">
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-1">
                <span className="text-amber-800 font-extrabold flex items-center space-x-1">
                  <Shield className="w-4 h-4 text-amber-600" />
                  <span>Tekil Yönetici Yetkisi Devri</span>
                </span>
                <p className="text-slate-600">
                  Apartman yöneticiliği sorumluluğunu seçtiğiniz kat sakinine aktarabilirsiniz. Atama tamamlandığında yeni yönetici tam yönetim yetkisi kazanır.
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-700 block">Devredilecek Sakin / Kullanıcı Seçin:</label>
                <select
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-300 text-xs font-semibold text-slate-800 focus:outline-none focus:border-amber-500"
                >
                  <option value="">-- Kullanıcı Seçiniz --</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name} ({u.phone || u.username}) {u.role === 'admin' ? '[Mevcut Yönetici]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <button
                onClick={handleDelegate}
                disabled={loading}
                className="w-full py-3 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> : <UserCheck className="w-4 h-4 text-amber-400" />}
                <span>Yönetici Yetkisini Devret</span>
              </button>
            </div>
          )}

          {/* Dues Generation Tab */}
          {activeTab === 'due' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Aidat Dönemi (Yıl-Ay):</label>
                  <input
                    type="month"
                    value={dueMonth}
                    onChange={(e) => setDueMonth(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Daire Başı Standart Tutarı (TL):</label>
                  <input
                    type="number"
                    value={dueAmount}
                    onChange={(e) => setDueAmount(Number(e.target.value))}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Son Ödeme Tarihi:</label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>

              <button
                onClick={handleGenerateDue}
                disabled={loading}
                className="w-full py-3 px-4 bg-amber-500 text-slate-950 rounded-xl text-xs font-extrabold hover:bg-amber-400 transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <CreditCard className="w-4 h-4" />}
                <span>Tüm Dairelere {dueMonth} Aidatı Tahakkuk Ettir</span>
              </button>
            </div>
          )}

          {/* Expense Tab */}
          {activeTab === 'expense' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Gider Kategorisi:</label>
                <select
                  value={expCategory}
                  onChange={(e) => setExpCategory(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-semibold"
                >
                  <option value="Elektrik faturası">Elektrik Faturası</option>
                  <option value="Su faturası">Su Faturası</option>
                  <option value="Temizlik malzemesi">Temizlik Malzemesi & Hizmet</option>
                  <option value="Asansör bakım">Asansör Bakım & Mavi Etiket</option>
                  <option value="Tamirat">Tamirat & Boya</option>
                  <option value="Diğer">Diğer Ortak Gider</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Harcama Başlığı:</label>
                <input
                  type="text"
                  placeholder="Örn: Merdiven Elektrik Faturası Ödemesi"
                  value={expTitle}
                  onChange={(e) => setExpTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Tutar (TL):</label>
                  <input
                    type="number"
                    placeholder="0"
                    value={expAmount}
                    onChange={(e) => setExpAmount(e.target.value ? Number(e.target.value) : '')}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Firma / Sağlayıcı:</label>
                  <input
                    type="text"
                    placeholder="Örn: CK Boğaziçi Elektrik"
                    value={expVendor}
                    onChange={(e) => setExpVendor(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                  />
                </div>
              </div>

              <button
                onClick={handleAddExpense}
                disabled={loading}
                className="w-full py-3 px-4 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin text-amber-400" /> : <Vault className="w-4 h-4 text-amber-400" />}
                <span>Gideri Kasadan Düş ve Kaydet</span>
              </button>
            </div>
          )}

          {/* Announcement Tab */}
          {activeTab === 'announcement' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Duyuru Başlığı:</label>
                <input
                  type="text"
                  placeholder="Örn: Asansör Bakımı ve Kazan Dairesi Kontrolü Bildirimi"
                  value={annTitle}
                  onChange={(e) => setAnnTitle(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs font-bold"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">Duyuru Metni / İçerik:</label>
                <textarea
                  rows={4}
                  placeholder="Kat sakinlerinin dikkatine..."
                  value={annContent}
                  onChange={(e) => setAnnContent(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <button
                onClick={handlePublishAnn}
                disabled={loading}
                className="w-full py-3 px-4 bg-amber-500 text-slate-950 rounded-xl text-xs font-extrabold hover:bg-amber-400 transition-colors flex items-center justify-center space-x-2"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Duyuruyu Anında Tüm Sakinlere Yayınla</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
