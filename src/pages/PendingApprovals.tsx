import React, { useState, useEffect } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  ThumbsUp,
  ThumbsDown,
  ShieldCheck,
  AlertCircle,
  Loader2,
  ExternalLink,
  Users,
  CreditCard,
  MessageSquare,
  Upload,
  PlusCircle
} from 'lucide-react';
import { User, Unit } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface PendingApprovalsProps {
  user: User;
  activeUnit: Unit | null;
  onNavigateToTab: (tab: any) => void;
}

export const PendingApprovals: React.FC<PendingApprovalsProps> = ({
  user,
  activeUnit,
  onNavigateToTab
}) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'receipts' | 'suggestions' | 'rules'>('all');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  // New Receipt Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [payAmount, setPayAmount] = useState<number>(350);
  const [payNote, setPayNote] = useState<string>('');
  const [payReceiptUrl, setPayReceiptUrl] = useState<string>('');
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    fetchPendingApprovals();
  }, []);

  const fetchPendingApprovals = async () => {
    setLoading(true);
    try {
      const res = await api.getPendingApprovals();
      setData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payReceiptUrl) {
      setUploadError('Lütfen dekont fotoğrafını veya dosyasını yükleyiniz.');
      return;
    }

    setUploadLoading(true);
    setUploadError(null);
    try {
      await api.request('/payments', {
        method: 'POST',
        body: JSON.stringify({
          due_id: `due-${Date.now()}`,
          unit_id: activeUnit?.id || 'unit-1',
          amount: Number(payAmount),
          payment_type: 'banka_transferi',
          payment_date: new Date().toISOString().split('T')[0],
          note: payNote || 'Aidat Ödemesi Dekontu',
          receipt_url: payReceiptUrl
        })
      });

      setMsg('Dekontunuz başarıyla yüklendi ve yönetici onayına gönderildi.');
      setShowUploadModal(false);
      setPayNote('');
      setPayReceiptUrl('');
      fetchPendingApprovals();
    } catch (err: any) {
      setUploadError(err.message || 'Dekont gönderilirken bir hata oluştu.');
    } finally {
      setUploadLoading(false);
    }
  };

  const handleApproveReceipt = async (paymentId: string) => {
    setActionLoadingId(paymentId);
    try {
      await api.request(`/payments/${paymentId}/approve`, { method: 'PUT' });
      setMsg('Dekont ödemesi onaylandı ve apartman kasasına işlendi.');
      fetchPendingApprovals();
    } catch (e: any) {
      alert(e.message || 'Onay hatası.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectReceipt = async (paymentId: string) => {
    const reason = prompt('Lütfen reddetme sebebini giriniz:');
    if (!reason) return;

    setActionLoadingId(paymentId);
    try {
      await api.request(`/payments/${paymentId}/reject`, {
        method: 'PUT',
        body: JSON.stringify({ rejection_reason: reason })
      });
      setMsg('Dekont reddedildi.');
      fetchPendingApprovals();
    } catch (e: any) {
      alert(e.message || 'Reddetme hatası.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleVoteSuggestion = async (id: string, type: 'support' | 'reject') => {
    setActionLoadingId(id);
    try {
      await api.voteSuggestion(id, type);
      setMsg('Öneri için oyunuz kaydedildi.');
      fetchPendingApprovals();
    } catch (e: any) {
      alert(e.message || 'Oylama hatası.');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAgreeRule = async () => {
    setActionLoadingId('rule-agree');
    try {
      await api.agreeRuleDocument();
      setMsg('Apartman kuralları taahhüdü imzalandı.');
      fetchPendingApprovals();
    } catch (e: any) {
      alert(e.message || 'Onay hatası.');
    } finally {
      setActionLoadingId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
        <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
        <span className="text-sm font-medium">Onayda bekleyenler yükleniyor...</span>
      </div>
    );
  }

  const receiptsList = data?.pending_receipts || [];
  const suggestionsList = data?.pending_suggestions || [];
  const isRuleAgreed = data?.user_rule_agreed;

  const isAdmin = user.role === 'admin';

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      {/* Title Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center space-x-2">
            <Clock className="w-6 h-6 text-amber-500" />
            <span>Onayda Bekleyenler</span>
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Ödeme dekontları, ortak alan önerileri ve kural taahhütleri tek listede
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowUploadModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-2xl text-xs transition-colors shadow-xs shrink-0"
          >
            <Upload className="w-4 h-4" />
            <span>Yeni Dekont Yükle</span>
          </button>

          {msg && (
            <div className="p-3 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-200 text-xs font-bold flex items-center space-x-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{msg}</span>
            </div>
          )}
        </div>
      </div>

      {/* TOP SUMMARY BADGES */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5">
        <div
          onClick={() => setFilter('all')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filter === 'all'
              ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
          }`}
        >
          <p className="text-[11px] uppercase tracking-wider font-extrabold opacity-80">
            Tüm Bekleyenler
          </p>
          <p className="text-2xl font-black mt-1">5 Onay</p>
        </div>

        <div
          onClick={() => setFilter('receipts')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filter === 'receipts'
              ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
          }`}
        >
          <p className="text-[11px] uppercase tracking-wider font-extrabold opacity-80">
            Ödeme / Dekont
          </p>
          <p className="text-2xl font-black mt-1">{receiptsList.length} Dekont</p>
        </div>

        <div
          onClick={() => setFilter('suggestions')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filter === 'suggestions'
              ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
          }`}
        >
          <p className="text-[11px] uppercase tracking-wider font-extrabold opacity-80">
            Ortak Alan Önerileri
          </p>
          <p className="text-2xl font-black mt-1">{suggestionsList.length} Öneri</p>
        </div>

        <div
          onClick={() => setFilter('rules')}
          className={`p-4 rounded-2xl border transition-all cursor-pointer ${
            filter === 'rules'
              ? 'bg-amber-500 text-slate-950 border-amber-500 font-bold shadow-xs'
              : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
          }`}
        >
          <p className="text-[11px] uppercase tracking-wider font-extrabold opacity-80">
            Kural Taahhüdü
          </p>
          <p className="text-2xl font-black mt-1">
            {isRuleAgreed ? 'İmzalandı ✓' : '1 İmza Bekliyor'}
          </p>
        </div>
      </div>

      {/* SECTION 1: DEKONT / ÖDEME ONAYLARI */}
      {(filter === 'all' || filter === 'receipts') && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-slate-100 pb-3 gap-2">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <CreditCard className="w-5 h-5 text-amber-500" />
              <span>Ödeme Dekont Onayları ({receiptsList.length})</span>
            </h2>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowUploadModal(true)}
                className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs rounded-xl flex items-center space-x-1 transition-colors"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                <span>Dekont Yükle</span>
              </button>
              <span className="text-xs font-bold text-amber-600 bg-amber-50 px-2.5 py-1 rounded-full">
                {isAdmin ? 'Yönetici İncelemesi Bekliyor' : 'Onay Aşamasında'}
              </span>
            </div>
          </div>

          {receiptsList.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 font-medium bg-slate-50 rounded-2xl">
              Bekleyen ödeme dekontu bulunmuyor.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {receiptsList.map((r: any) => (
                <div
                  key={r.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs font-black text-slate-900">
                        Daire {r.unit_number || 1} • {r.owner_name || r.user_name || 'Kat Sakini'}
                      </span>
                      <span className="text-[10px] bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded-full">
                        Yönetici Onayı Bekliyor
                      </span>
                    </div>

                    <p className="text-xs font-bold text-emerald-600">
                      Tutar: {(r.amount || 350).toLocaleString('tr-TR')} TL
                      {r.month_year ? ` (${r.month_year} Aidatı)` : ''}
                    </p>

                    {r.note && (
                      <p className="text-xs text-slate-500 italic">Not: "{r.note}"</p>
                    )}

                    <p className="text-[10px] text-slate-400">
                      Yüklenme Tarihi: {new Date(r.created_at || Date.now()).toLocaleDateString('tr-TR')}
                    </p>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    {r.receipt_url && (
                      <a
                        href={r.receipt_url}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl flex items-center space-x-1"
                      >
                        <FileText className="w-3.5 h-3.5 text-slate-600" />
                        <span>Dekontu İncele</span>
                      </a>
                    )}

                    {isAdmin ? (
                      <>
                        <button
                          onClick={() => handleApproveReceipt(r.id)}
                          disabled={actionLoadingId === r.id}
                          className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold rounded-xl flex items-center space-x-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Kasaya Onayla</span>
                        </button>

                        <button
                          onClick={() => handleRejectReceipt(r.id)}
                          disabled={actionLoadingId === r.id}
                          className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl flex items-center space-x-1"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          <span>Reddet</span>
                        </button>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-slate-400 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
                        Siz Yüklediniz (Onay Bekliyor)
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SECTION 2: ORTAK ALAN ÖNERİLERİ */}
      {(filter === 'all' || filter === 'suggestions') && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <MessageSquare className="w-5 h-5 text-amber-500" />
              <span>Ortak Alan Önerileri ({suggestionsList.length})</span>
            </h2>
            <span className="text-xs font-bold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full">
              Sakin Oylamasına Açık
            </span>
          </div>

          {suggestionsList.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400 font-medium bg-slate-50 rounded-2xl">
              Henüz onay bekleyen ortak alan önerisi yok.
            </div>
          ) : (
            <div className="space-y-4">
              {suggestionsList.map((s: any) => {
                const total = (s.support_count || 0) + (s.reject_count || 0);
                const supportPct = total > 0 ? Math.round(((s.support_count || 0) / total) * 100) : 50;
                const rejectPct = 100 - supportPct;

                return (
                  <div
                    key={s.id}
                    className="p-4 bg-slate-50/60 rounded-2xl border border-slate-200/80 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-sm font-extrabold text-slate-900">{s.title}</h3>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{s.content}</p>
                        <p className="text-[10px] text-slate-400 mt-1 font-medium">
                          Öneren: {s.user_name || 'Kat Sakini'} • Toplam Oy: {total} Sakin
                        </p>
                      </div>

                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-blue-100 text-blue-800">
                        Öneri Akanı
                      </span>
                    </div>

                    {/* Progress Bar */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px] font-extrabold">
                        <span className="text-emerald-700">Öncelikli Öneri (Katılıyorum): %{supportPct} ({s.support_count || 0} Kişi)</span>
                        <span className="text-rose-700">Onaylama Düşünülmüyor: %{rejectPct} ({s.reject_count || 0} Kişi)</span>
                      </div>
                      <div className="w-full h-2.5 bg-rose-100 rounded-full overflow-hidden flex">
                        <div
                          className="bg-emerald-500 h-full transition-all duration-300"
                          style={{ width: `${supportPct}%` }}
                        />
                      </div>
                    </div>

                    {/* Voting Buttons Directly Here */}
                    <div className="flex items-center space-x-2 pt-1">
                      <button
                        onClick={() => handleVoteSuggestion(s.id, 'support')}
                        disabled={actionLoadingId === s.id}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-1.5 ${
                          s.user_vote === 'support'
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                        }`}
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                        <span>Öncelikli Öneri (Katılıyorum)</span>
                      </button>

                      <button
                        onClick={() => handleVoteSuggestion(s.id, 'reject')}
                        disabled={actionLoadingId === s.id}
                        className={`px-4 py-2 rounded-xl text-xs font-black transition-all flex items-center space-x-1.5 ${
                          s.user_vote === 'reject'
                            ? 'bg-rose-600 text-white shadow-xs'
                            : 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                        }`}
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                        <span>Onaylama Düşünülmüyor</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SECTION 3: APARTMAN KURAL TAAHHÜDÜ */}
      {(filter === 'all' || filter === 'rules') && (
        <div className="bg-white rounded-3xl p-6 border border-slate-200/80 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-extrabold text-slate-900 flex items-center space-x-2">
              <ShieldCheck className="w-5 h-5 text-amber-500" />
              <span>Apartman Kuralları Tüzük Onayı</span>
            </h2>
            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              Taahhütname
            </span>
          </div>

          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xs font-extrabold text-slate-900">
                Emir Apartmanı Genel Kuralları ve İç Tüzük Taahhütnamesi
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Kapı önü temizliği, sessizlik saatleri, otopark düzeni ve ortak alan kullanımı şartları.
              </p>
              <p className="text-[10px] text-amber-600 font-bold mt-1">
                {isRuleAgreed
                  ? '✓ Tüzük taahhüdünü başarıyla onayladınız.'
                  : '⚠️ Henüz tüzük taahhüdünü onaylamadınız.'}
              </p>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => onNavigateToTab('rules')}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800"
              >
                Kuralları Oku
              </button>

              {!isRuleAgreed && (
                <button
                  onClick={handleAgreeRule}
                  disabled={actionLoadingId === 'rule-agree'}
                  className="px-4 py-2 bg-amber-500 text-slate-950 text-xs font-black rounded-xl hover:bg-amber-400 flex items-center space-x-1"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Taahhüdü Onayla & İmzala</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* YENİ DEKONT YÜKLE MODALI */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => {
          setShowUploadModal(false);
          setUploadError(null);
        }}
        title="Yeni Ödeme Dekontu Yükle"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div className="p-3 bg-amber-50 text-amber-900 rounded-xl border border-amber-200 text-xs space-y-1">
            <p className="font-extrabold">📱 Mobil / Kamera ile Hızlı Dekont Yükleme</p>
            <p className="text-slate-600">
              Aşağıdaki formu doldurup banka transferi dekont fotoğrafınızı veya dosyanızı yükleyerek yöneticinin onayına sunabilirsiniz.
            </p>
          </div>

          {uploadError && (
            <div className="p-3 bg-rose-50 text-rose-800 rounded-xl border border-rose-200 text-xs font-bold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{uploadError}</span>
            </div>
          )}

          <div>
            <label className="block text-xs font-extrabold text-slate-800 mb-1">
              Ödenen Tutar (TL):
            </label>
            <div className="relative">
              <input
                type="number"
                value={payAmount}
                onChange={(e) => setPayAmount(Number(e.target.value))}
                className="w-full p-3 pl-4 pr-12 rounded-xl border border-slate-300 text-sm font-extrabold text-slate-900 focus:outline-none focus:border-amber-500"
                required
                min={1}
              />
              <span className="absolute right-3 top-3 text-xs font-extrabold text-slate-400">TL</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-800 mb-1">
              Açıklama / Ödeme Notu:
            </label>
            <input
              type="text"
              placeholder="Örn: Eylül 2026 Aidat Ödemesi (Daire 3)"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-800 mb-1">
              Dekont Fotoğrafı veya Belgesi Yükle:
            </label>
            <FileUpload
              onUploadSuccess={(url) => setPayReceiptUrl(url)}
              accept="image/*,.pdf"
              label="Kamera ile çekin veya galeri/dosyalardan seçin (JPG, PNG, PDF)"
            />
            {payReceiptUrl && (
              <p className="text-xs font-bold text-emerald-600 mt-2 flex items-center">
                <CheckCircle2 className="w-4 h-4 mr-1 text-emerald-600" /> Dekont fotoğrafı başarıyla yüklendi.
              </p>
            )}
          </div>

          <div className="pt-3 flex justify-end space-x-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                setShowUploadModal(false);
                setUploadError(null);
              }}
              className="px-4 py-2.5 text-xs font-bold text-slate-600 bg-slate-100 rounded-xl hover:bg-slate-200 transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={uploadLoading}
              className="px-5 py-2.5 text-xs font-extrabold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-xl transition-all flex items-center space-x-1.5 shadow-xs"
            >
              {uploadLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Gönderiliyor...</span>
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  <span>Yöneticinin Onayına Gönder</span>
                </>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
