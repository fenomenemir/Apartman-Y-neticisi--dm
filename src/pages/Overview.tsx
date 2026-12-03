import React, { useState, useEffect } from 'react';
import {
  Vault,
  CreditCard,
  Users,
  FileCheck,
  TrendingDown,
  ChevronRight,
  Info,
  Calendar,
  PiggyBank,
  CheckCircle2,
  Clock,
  ThumbsUp,
  ThumbsDown,
  MessageSquarePlus,
  ArrowRight,
  ShieldAlert,
  Loader2,
  PlusCircle,
  FileText
} from 'lucide-react';
import { User, Unit, DashboardStats, ResidentDashboardData } from '../types';
import { api } from '../services/api';
import { SuggestionsSection } from '../components/SuggestionsSection';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface OverviewProps {
  user: User;
  activeUnit: Unit | null;
  onNavigateToTab: (tab: any) => void;
}

export const Overview: React.FC<OverviewProps> = ({ user, activeUnit, onNavigateToTab }) => {
  const [data, setData] = useState<DashboardStats | ResidentDashboardData | null>(null);
  const [pendingInfo, setPendingInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Pay Modal State for Sakin
  const [showPayModal, setShowPayModal] = useState(false);
  const [payAmount, setPayAmount] = useState(350);
  const [payNote, setPayNote] = useState('');
  const [payReceiptUrl, setPayReceiptUrl] = useState('');
  const [payLoading, setPayLoading] = useState(false);
  const [paySuccess, setPaySuccess] = useState<string | null>(null);

  useEffect(() => {
    fetchOverviewData();
  }, [user, activeUnit]);

  const fetchOverviewData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [overviewRes, pendingRes] = await Promise.all([
        api.getOverview().catch(() => null),
        api.getPendingApprovals().catch(() => null)
      ]);
      setData(overviewRes);
      setPendingInfo(pendingRes);
    } catch (err: any) {
      setError(err.message || 'Özet verileri alınırken bir hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payReceiptUrl) {
      alert('Lütfen ödeme dekontu dosyasını yükleyiniz.');
      return;
    }

    setPayLoading(true);
    try {
      const residentData = data as ResidentDashboardData;
      const dueId = residentData?.current_due?.id || `due-${Date.now()}`;

      await api.request('/payments', {
        method: 'POST',
        body: JSON.stringify({
          due_id: dueId,
          unit_id: activeUnit?.id || 'unit-1',
          amount: payAmount,
          payment_type: 'banka_transferi',
          payment_date: new Date().toISOString().split('T')[0],
          note: payNote,
          receipt_url: payReceiptUrl
        })
      });

      setPaySuccess('Dekontunuz başarıyla yüklendi ve yönetici onayına gönderildi.');
      setTimeout(() => {
        setShowPayModal(false);
        setPaySuccess(null);
        fetchOverviewData();
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Ödeme kaydı oluşturulurken hata oluştu.');
    } finally {
      setPayLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        <span className="text-sm font-medium">Ana Sayfa verileri yükleniyor...</span>
      </div>
    );
  }

  // Savings 6 Scenarios Data
  const scenarios = [
    { title: '350 TL: 10 ay', months: 10, total: 3500, color: 'text-emerald-600 bg-emerald-50 border-emerald-200', desc: 'Aylık 350 TL katkı ile 10 ayda ulaşılır.' },
    { title: '400 TL: 8 ay', months: 8, total: 3200, color: 'text-amber-600 bg-amber-50 border-amber-200', desc: 'Aylık 400 TL katkı ile 8 ayda ulaşılır.' },
    { title: '450 TL: 7 ay', months: 7, total: 3150, color: 'text-blue-600 bg-blue-50 border-blue-200', desc: 'Aylık 450 TL katkı ile 7 ayda ulaşılır.' },
    { title: '550 TL: 5 ay', months: 5, total: 2750, color: 'text-purple-600 bg-purple-50 border-purple-200', desc: 'Aylık 550 TL katkı ile 5 ayda ulaşılır.' },
    { title: '2 ay toplu destek', months: 2, total: 2800, color: 'text-teal-600 bg-teal-50 border-teal-200', desc: '2 ayda bir toplu destek ile ulaşılır.' },
    { title: 'Peşinat + ek katkı', months: 1, total: 1950, color: 'text-rose-600 bg-rose-50 border-rose-200', desc: 'Peşinat ve ek katkılarla daha hızlı.' }
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Ana Sayfa</h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Apartman kasası güncel durumu, onay bekleyen işlemler ve genel özet
          </p>
        </div>

        {user.role === 'resident' && (
          <button
            onClick={() => setShowPayModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-2xl text-xs transition-colors shadow-sm"
          >
            <CreditCard className="w-4 h-4" />
            <span>Aidat Öde / Dekont Yükle</span>
          </button>
        )}
      </div>

      {/* TOP 5 CARDS ROW */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-3.5">
        {/* Card 1: Apartman Kasası */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Apartman Kasası</p>
            <p className="text-lg font-black text-emerald-600 mt-0.5">24.850 TL</p>
            <p className="text-[10px] text-slate-400 font-medium">Kasa Bakiyesi</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
            <Vault className="w-5 h-5" />
          </div>
        </div>

        {/* Card 2: Bu Ay Toplanan Aidat */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Bu Ay Toplanan Aidat</p>
            <p className="text-lg font-black text-emerald-600 mt-0.5">18.200 TL</p>
            <p className="text-[10px] text-emerald-600 font-bold">%72 tahsilat oranı</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
            <CreditCard className="w-5 h-5" />
          </div>
        </div>

        {/* Card 3: Ödeme Bekleyen Daireler */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Ödeme Bekleyen Daireler</p>
            <p className="text-lg font-black text-rose-600 mt-0.5">5 Daire</p>
            <p className="text-[10px] text-slate-500 font-medium">Toplam 1.750 TL</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
            <Users className="w-5 h-5" />
          </div>
        </div>

        {/* Card 4: Onay Bekleyen Dekontlar */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Onay Bekleyen Dekontlar</p>
            <p className="text-lg font-black text-amber-600 mt-0.5">3 Dekont</p>
            <p className="text-[10px] text-slate-500 font-medium">Toplam 1.050 TL</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
            <FileCheck className="w-5 h-5" />
          </div>
        </div>

        {/* Card 5: Bu Aylık Giderler */}
        <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Bu Aylık Giderler</p>
            <p className="text-lg font-black text-rose-600 mt-0.5">7.450 TL</p>
            <p className="text-[10px] text-slate-500 font-medium">9 işlem</p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0 border border-amber-200/60">
            <TrendingDown className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION (2 COLUMNS) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Güncel Durum ve Bekleyen Onaylar */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <Clock className="w-5 h-5 text-amber-500" />
              <span>Güncel Durum ve Bekleyen Onaylar</span>
            </h2>
            <span className="text-xs font-bold text-slate-400">Canlı Durum</span>
          </div>

          <div className="space-y-3">
            {/* Row 1 */}
            <div
              onClick={() => onNavigateToTab('units')}
              className="p-3.5 bg-slate-50 hover:bg-amber-50/50 rounded-2xl border border-slate-100 transition-colors cursor-pointer flex items-center justify-between group"
            >
              <div>
                <p className="text-xs font-bold text-slate-800">
                  <span className="text-slate-900">Eylül Aidatı</span> •{' '}
                  <span className="text-rose-600 font-extrabold">5 daire</span> ödeme bekliyor
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Toplam 1.750 TL ödeme bekleniyor</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-transform group-hover:translate-x-1" />
            </div>

            {/* Row 2 */}
            <div
              onClick={() => onNavigateToTab('pending_approvals')}
              className="p-3.5 bg-slate-50 hover:bg-amber-50/50 rounded-2xl border border-slate-100 transition-colors cursor-pointer flex items-center justify-between group"
            >
              <div>
                <p className="text-xs font-bold text-slate-800">
                  <span className="text-amber-600 font-extrabold">3 dekont</span> yönetici onayı bekliyor
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Toplam 1.050 TL tutarında ödeme dekontu</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-transform group-hover:translate-x-1" />
            </div>

            {/* Row 3 */}
            <div
              onClick={() => onNavigateToTab('pending_approvals')}
              className="p-3.5 bg-slate-50 hover:bg-amber-50/50 rounded-2xl border border-slate-100 transition-colors cursor-pointer flex items-center justify-between group"
            >
              <div>
                <p className="text-xs font-bold text-slate-800">
                  <span className="text-blue-600 font-extrabold">2</span> ortak alan önerisi oylamaya sunuldu
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Katılımınızı ve görüşünüzü bekliyor</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-transform group-hover:translate-x-1" />
            </div>

            {/* Row 4 */}
            <div
              onClick={() => onNavigateToTab('rules')}
              className="p-3.5 bg-slate-50 hover:bg-amber-50/50 rounded-2xl border border-slate-100 transition-colors cursor-pointer flex items-center justify-between group"
            >
              <div>
                <p className="text-xs font-bold text-slate-800">
                  <span className="text-emerald-600 font-extrabold">1</span> apartman kuralı onayı bekliyor
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">Kat sakinlerinin imzalaması gereken tüzük taahhüdü</p>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 transition-transform group-hover:translate-x-1" />
            </div>
          </div>
        </div>

        {/* Right Card: Onayda Bekleyenler */}
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <FileCheck className="w-5 h-5 text-amber-500" />
              <span>Onayda Bekleyenler</span>
            </h2>

            <button
              onClick={() => onNavigateToTab('pending_approvals')}
              className="px-3.5 py-1.5 border border-amber-500 text-amber-700 hover:bg-amber-50 font-extrabold rounded-xl text-xs transition-colors"
            >
              Tüm Onayları Gör &gt;
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center my-auto">
            {/* Big Orange Number Column */}
            <div className="sm:col-span-5 text-center sm:text-left bg-amber-50/60 p-5 rounded-2xl border border-amber-100">
              <p className="text-5xl font-black text-amber-500 tracking-tight">5</p>
              <p className="text-sm font-black text-slate-900 mt-1">Onay Bekliyor</p>
              <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                Tüm başvuru türleri tek listede
              </p>
            </div>

            {/* List Column */}
            <div className="sm:col-span-7 space-y-2.5">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs">
                <span className="font-bold text-slate-700">Ödeme Onayı Bekleyenler:</span>
                <span className="bg-amber-100 text-amber-800 text-xs font-black px-2.5 py-0.5 rounded-full">
                  3
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs">
                <span className="font-bold text-slate-700">Ortak Alan Önerisi Onayları:</span>
                <span className="bg-blue-100 text-blue-800 text-xs font-black px-2.5 py-0.5 rounded-full">
                  1
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl text-xs">
                <span className="font-bold text-slate-700">Apartman Kural Değişikliği Onayları:</span>
                <span className="bg-emerald-100 text-emerald-800 text-xs font-black px-2.5 py-0.5 rounded-full">
                  1
                </span>
              </div>
            </div>
          </div>

          {/* Bottom Info Banner */}
          <div className="p-3 bg-sky-50 border border-sky-200/80 rounded-2xl text-xs text-sky-800 font-medium flex items-center space-x-2">
            <Info className="w-4 h-4 text-sky-600 shrink-0" />
            <span>Daire sakinlerinin yaptığı tüm onay başvuruları burada listelenir.</span>
          </div>
        </div>
      </div>

      {/* INTERACTIVE SUGGESTIONS & PROPOSALS SECTION */}
      <SuggestionsSection user={user} activeUnit={activeUnit} />

      {/* BOTTOM SECTION: TALEPLER VE BİRİKİM PLANI (6 SCENARIOS PREVIEW) */}
      <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <PiggyBank className="w-5 h-5 text-amber-500" />
              <span>Talepler ve Birikim Planı</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              68.000 TL hedefe ulaşmak için 6 alternatif birikim senaryosu
            </p>
          </div>

          <button
            onClick={() => onNavigateToTab('savings')}
            className="text-xs font-extrabold text-amber-600 hover:text-amber-700 flex items-center space-x-1"
          >
            <span>Planı Detaylandır</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* 6 Scenario Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3.5">
          {scenarios.map((sc, idx) => (
            <div
              key={idx}
              onClick={() => onNavigateToTab('savings')}
              className="p-4 rounded-2xl border border-slate-200/80 hover:border-amber-400 bg-slate-50/50 hover:bg-amber-50/30 transition-all cursor-pointer space-y-2 group"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-slate-900 group-hover:text-amber-600 transition-colors">
                  {sc.title}
                </span>
                <Calendar className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-[11px] text-slate-600 leading-snug">{sc.desc}</p>
              <div className="pt-1 flex items-center justify-between text-[11px] font-extrabold text-slate-800 border-t border-slate-200/60">
                <span>Hedef Katkı:</span>
                <span className="text-amber-600">{sc.total.toLocaleString('tr-TR')} TL</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SAKIN PAYMENT MODAL */}
      <Modal
        isOpen={showPayModal}
        onClose={() => setShowPayModal(false)}
        title="Aidat Ödemesi ve Dekont Yükleme"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4">
          {paySuccess && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200 text-xs font-bold flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{paySuccess}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Ödenecek Tutar (TL):</label>
            <input
              type="number"
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="w-full p-3 rounded-xl border border-slate-300 text-xs font-bold"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">Açıklama / Not:</label>
            <input
              type="text"
              placeholder="Örn: Eylül ayı aidat ödemesi"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              Banka Dekontu Yükle (Görsel veya PDF):
            </label>
            <FileUpload
              onFileUploaded={(url) => setPayReceiptUrl(url)}
              accept="image/*,.pdf"
            />
            {payReceiptUrl && (
              <p className="text-[11px] font-bold text-emerald-600 mt-1 flex items-center">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Dekont dosyası başarıyla yüklendi.
              </p>
            )}
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowPayModal(false)}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={payLoading}
              className="px-5 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-500 rounded-xl hover:bg-amber-400 flex items-center space-x-1.5"
            >
              {payLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <span>Dekontu Yöneticiye Gönder</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
