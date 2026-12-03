import React, { useState, useEffect } from 'react';
import {
  CreditCard,
  Plus,
  CheckCircle2,
  XCircle,
  Clock,
  AlertCircle,
  FileCheck,
  FileText,
  Search,
  Filter,
  Loader2,
  Upload,
  Calendar,
  Send
} from 'lucide-react';
import { MonthlyDue, Payment, UserRole } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface DuesProps {
  role: UserRole;
  activeUnitId?: string | null;
}

export const Dues: React.FC<DuesProps> = ({ role, activeUnitId }) => {
  const [dues, setDues] = useState<MonthlyDue[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedMonth, setSelectedMonth] = useState<string>('2026-09');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Generate Dues Wizard Modal
  const [showGenModal, setShowGenModal] = useState(false);
  const [genMonth, setGenMonth] = useState('2026-09');
  const [genAmount, setGenAmount] = useState(350);
  const [genDueDate, setGenDueDate] = useState('2026-09-05');
  const [genLoading, setGenLoading] = useState(false);

  // Receipt Approval Modal
  const [selectedDue, setSelectedDue] = useState<MonthlyDue | null>(null);
  const [pendingPayment, setPendingPayment] = useState<Payment | null>(null);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  // Resident Record Payment Modal
  const [showPayModal, setShowPayModal] = useState(false);
  const [payDue, setPayDue] = useState<MonthlyDue | null>(null);
  const [payAmount, setPayAmount] = useState(350);
  const [payType, setPayType] = useState('banka_transferi');
  const [payNote, setPayNote] = useState('');
  const [payReceiptUrl, setPayReceiptUrl] = useState('');
  const [payLoading, setPayLoading] = useState(false);

  useEffect(() => {
    fetchDues();
  }, [selectedMonth, statusFilter]);

  const fetchDues = async () => {
    setLoading(true);
    try {
      const data = await api.getDues(selectedMonth, statusFilter === 'all' ? undefined : statusFilter);
      setDues(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateDues = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenLoading(true);
    try {
      const res = await api.generateDues(genMonth, genAmount, genDueDate);
      alert(res.message);
      setShowGenModal(false);
      fetchDues();
    } catch (err: any) {
      alert(err.message || 'Tahakkuk oluşturulurken hata oluştu.');
    } finally {
      setGenLoading(false);
    }
  };

  const handleOpenReceiptReview = async (due: MonthlyDue) => {
    setSelectedDue(due);
    setReviewLoading(true);
    try {
      // Find pending payment
      const res = await api.getOverview(); // or get from dues payments
      // We will fetch payment for this due
      const unitDetail = await api.getUnitDetail(due.unit_id);
      const pay = unitDetail.payments.find((p: Payment) => p.due_id === due.id && p.status === 'pending');
      setPendingPayment(pay || null);
    } catch (e) {
      console.error(e);
    } finally {
      setReviewLoading(false);
    }
  };

  const handleApprove = async () => {
    if (!pendingPayment) return;
    setReviewLoading(true);
    try {
      await api.approveReceipt(pendingPayment.id);
      alert('Dekont başarıyla onaylandı ve kasaya işlendi.');
      setSelectedDue(null);
      setPendingPayment(null);
      fetchDues();
    } catch (err: any) {
      alert(err.message || 'Onaylanırken hata oluştu.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleReject = async () => {
    if (!pendingPayment) return;
    if (!rejectReason.trim()) {
      alert('Lütfen bir ret gerekçesi belirtiniz.');
      return;
    }
    setReviewLoading(true);
    try {
      await api.rejectReceipt(pendingPayment.id, rejectReason);
      alert('Dekont reddedildi ve sakine bildirim gönderildi.');
      setSelectedDue(null);
      setPendingPayment(null);
      fetchDues();
    } catch (err: any) {
      alert(err.message || 'Reddedilirken hata oluştu.');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleResidentSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payDue || !payReceiptUrl) {
      alert('Lütfen dekont belgesi yükleyiniz.');
      return;
    }

    setPayLoading(true);
    try {
      await api.recordPayment({
        due_id: payDue.id,
        unit_id: payDue.unit_id,
        amount: payAmount,
        payment_type: payType,
        payment_date: new Date().toISOString().split('T')[0],
        note: payNote,
        receipt_url: payReceiptUrl
      });
      alert('Dekontunuz başarıyla iletildi.');
      setShowPayModal(false);
      setPayReceiptUrl('');
      fetchDues();
    } catch (err: any) {
      alert(err.message || 'Hata oluştu.');
    } finally {
      setPayLoading(false);
    }
  };

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Aidat Yönetimi & Tahakkuklar</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Aylık aidat tahakkukları, dekont onayları ve ödeme durumları.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowGenModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Aylık Otomatik Tahakkuk Oluştur</span>
          </button>
        )}
      </div>

      {/* Filter Header */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center space-x-3">
          <label className="text-xs font-bold text-slate-700">Ait Olduğu Dönem:</label>
          <input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none"
          />
        </div>

        <div className="flex items-center space-x-1 text-xs">
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'paid', label: 'Ödendi' },
            { id: 'pending', label: 'Onay Bekliyor' },
            { id: 'overdue', label: 'Gecikmiş' },
            { id: 'unpaid', label: 'Ödenmedi' }
          ].map((s) => (
            <button
              key={s.id}
              onClick={() => setStatusFilter(s.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                statusFilter === s.id ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dues Table */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Aidat kayıtları yükleniyor...</span>
        </div>
      ) : dues.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <CreditCard className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Bu döneme ait aidat kaydı bulunamadı.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Daire</th>
                  <th className="p-3.5">Sakin / Malik</th>
                  <th className="p-3.5">Aidat Tutarı</th>
                  <th className="p-3.5">Son Ödeme Günü</th>
                  <th className="p-3.5">Ödenen Tutar</th>
                  <th className="p-3.5">Durum</th>
                  <th className="p-3.5 text-right">İşlem</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dues.map((d) => {
                  let badgeClass = 'bg-slate-100 text-slate-700';
                  let statusText = 'Ödenmedi';

                  if (d.status === 'paid') {
                    badgeClass = 'bg-emerald-100 text-emerald-800';
                    statusText = 'Ödendi';
                  } else if (d.status === 'pending') {
                    badgeClass = 'bg-amber-100 text-amber-800';
                    statusText = 'Onay Bekliyor';
                  } else if (d.status === 'overdue') {
                    badgeClass = 'bg-rose-100 text-rose-800 font-bold';
                    statusText = 'Gecikmiş';
                  }

                  return (
                    <tr key={d.id} className="hover:bg-slate-50/50">
                      <td className="p-3.5 font-bold text-slate-900">Daire {d.unit_number}</td>
                      <td className="p-3.5 font-medium">{d.tenant_name || d.owner_name}</td>
                      <td className="p-3.5 font-bold text-slate-800">{d.amount} TL</td>
                      <td className="p-3.5 text-slate-500">{d.due_date}</td>
                      <td className="p-3.5 text-emerald-600 font-semibold">{d.paid_amount} TL</td>
                      <td className="p-3.5">
                        <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${badgeClass}`}>
                          {statusText}
                        </span>
                      </td>
                      <td className="p-3.5 text-right space-x-2">
                        {isAdmin && d.status === 'pending' && (
                          <button
                            onClick={() => handleOpenReceiptReview(d)}
                            className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white font-bold rounded-xl text-[11px] transition-colors shadow-xs"
                          >
                            Dekontu İncele
                          </button>
                        )}

                        {d.status !== 'paid' && d.status !== 'pending' && (
                          <button
                            onClick={() => {
                              setPayDue(d);
                              setPayAmount(d.remaining_amount);
                              setShowPayModal(true);
                            }}
                            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl text-[11px] transition-colors"
                          >
                            Ödeme Yaptım / Dekont
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Admin Generate Dues Modal */}
      <Modal isOpen={showGenModal} onClose={() => setShowGenModal(false)} title="Aylık Toplu Aidat Tahakkuku Oluştur">
        <form onSubmit={handleGenerateDues} className="space-y-4">
          <p className="text-xs text-slate-500">
            Tüm dairelere seçilen dönem için aidat kaydı ve sistem bildirimleri otomatik oluşturulur.
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Tahakkuk Dönemi (Yıl-Ay)</label>
            <input
              type="month"
              required
              value={genMonth}
              onChange={(e) => {
                setGenMonth(e.target.value);
                setGenDueDate(`${e.target.value}-05`);
              }}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Aylık Aidat Tutarı (TL)</label>
              <input
                type="number"
                required
                min={1}
                value={genAmount}
                onChange={(e) => setGenAmount(Number(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Son Ödeme Tarihi</label>
              <input
                type="date"
                required
                value={genDueDate}
                onChange={(e) => setGenDueDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowGenModal(false)}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={genLoading}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {genLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Tahakkukları Oluştur</span>}
            </button>
          </div>
        </form>
      </Modal>

      {/* Admin Receipt Review Modal */}
      <Modal
        isOpen={!!selectedDue}
        onClose={() => {
          setSelectedDue(null);
          setPendingPayment(null);
        }}
        title={`Dekont İnceleme - Daire ${selectedDue?.unit_number}`}
      >
        {reviewLoading ? (
          <div className="p-8 text-center text-slate-500">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-slate-800" />
            <p className="text-xs mt-2">Dekont bilgileri yükleniyor...</p>
          </div>
        ) : pendingPayment ? (
          <div className="space-y-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Ödeme Tutarı:</span>
                <span className="font-bold text-slate-900">{pendingPayment.amount} TL</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Ödeme Tarihi:</span>
                <span className="font-semibold text-slate-800">{pendingPayment.payment_date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Açıklama:</span>
                <span className="font-medium text-slate-700">{pendingPayment.note || 'Açıklama yok'}</span>
              </div>
            </div>

            {/* Document Link */}
            {pendingPayment.receipt_url && (
              <div className="p-4 border border-slate-200 rounded-2xl flex items-center justify-between bg-emerald-50/50">
                <div className="flex items-center space-x-2">
                  <FileText className="w-5 h-5 text-emerald-600" />
                  <span className="font-semibold text-slate-800">Yüklenen Dekont Belgesi</span>
                </div>
                <a
                  href={pendingPayment.receipt_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700"
                >
                  Belgeyi Aç
                </a>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reddedilecekse Gerekçe Belirtiniz:
              </label>
              <input
                type="text"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Örn: Dekont üzerindeki tutar veya açıklama uyumsuz"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end space-x-2">
              <button
                type="button"
                onClick={handleReject}
                className="px-4 py-2.5 bg-rose-600 text-white font-bold rounded-xl hover:bg-rose-700 transition-colors"
              >
                Reddet
              </button>
              <button
                type="button"
                onClick={handleApprove}
                className="px-5 py-2.5 bg-emerald-600 text-white font-bold rounded-xl hover:bg-emerald-700 transition-colors flex items-center space-x-1"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Onayla ve Kasaya İşle</span>
              </button>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 p-4">Bekleyen ödeme kaydı bulunamadı.</p>
        )}
      </Modal>

      {/* Resident Pay Modal */}
      <Modal isOpen={showPayModal} onClose={() => setShowPayModal(false)} title="Ödeme Bildirimi / Dekont Yükle">
        <form onSubmit={handleResidentSubmitPayment} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ödeme Tutarı (TL)</label>
            <input
              type="number"
              required
              min={1}
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Ödeme Yöntemi</label>
            <select
              value={payType}
              onChange={(e) => setPayType(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            >
              <option value="banka_transferi">Banka Havale / EFT</option>
              <option value="nakit">Elden Nakit</option>
              <option value="kart">Kredi Kartı</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Açıklama / Not</label>
            <input
              type="text"
              value={payNote}
              onChange={(e) => setPayNote(e.target.value)}
              placeholder="Açıklama veya dekont referans no"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <FileUpload
            label="Banka Dekont Görseli / PDF Yükle"
            onUploadSuccess={(url) => setPayReceiptUrl(url)}
          />

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowPayModal(false)}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={payLoading}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {payLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Dekontu Gönder</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
