import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  TrendingDown,
  Plus,
  FileText,
  Search,
  Loader2,
  Calendar,
  Building,
  Upload,
  Repeat
} from 'lucide-react';
import { Income, Expense, UserRole } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface IncomeExpenseProps {
  role: UserRole;
  initialType?: 'income' | 'expense';
}

export const IncomeExpense: React.FC<IncomeExpenseProps> = ({ role, initialType = 'income' }) => {
  const [activeTab, setActiveTab] = useState<'income' | 'expense'>(initialType);
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Expense Modal State
  const [showAddExpenseModal, setShowAddExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState<Partial<Expense>>({
    title: '',
    category: 'Asansör Bakım',
    amount: 1200,
    vendor: 'Otis Asansör A.Ş.',
    invoice_date: new Date().toISOString().split('T')[0],
    is_recurring: false,
    recurring_period: 'monthly',
    receipt_url: '',
    note: ''
  });
  const [addLoading, setAddLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const fetchData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'income') {
        const data = await api.getIncomes();
        setIncomes(data);
      } else {
        const data = await api.getExpenses();
        setExpenses(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await api.createExpense(expenseForm);
      setShowAddExpenseModal(false);
      fetchData();
    } catch (err: any) {
      alert(err.message || 'Gider kaydedilirken bir hata oluştu.');
    } finally {
      setAddLoading(false);
    }
  };

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Gelirler & Giderler Kataloğu</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Apartmanın tüm faturaları, fatura tedarikçileri ve aidat dışı gelir kalemleri.
          </p>
        </div>

        {isAdmin && activeTab === 'expense' && (
          <button
            onClick={() => setShowAddExpenseModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Yeni Gider / Fatura Ekle</span>
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="flex items-center space-x-2 border-b border-slate-200">
        <button
          onClick={() => setActiveTab('income')}
          className={`pb-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition-colors ${
            activeTab === 'income'
              ? 'border-emerald-500 text-emerald-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-4 h-4" />
          <span>Gelirler Kalemi</span>
        </button>

        <button
          onClick={() => setActiveTab('expense')}
          className={`pb-3 px-4 font-bold text-xs flex items-center space-x-2 border-b-2 transition-colors ${
            activeTab === 'expense'
              ? 'border-rose-500 text-rose-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingDown className="w-4 h-4" />
          <span>Giderler ve Faturalar</span>
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Veriler yükleniyor...</span>
        </div>
      ) : activeTab === 'income' ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Tarih</th>
                  <th className="p-3.5">Gelir Başlığı</th>
                  <th className="p-3.5">Kategori</th>
                  <th className="p-3.5">Ödeyen / Daire</th>
                  <th className="p-3.5">Tutar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incomes.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50/50">
                    <td className="p-3.5 font-medium text-slate-500">{inc.income_date}</td>
                    <td className="p-3.5 font-bold text-slate-800">{inc.title}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 bg-emerald-50 text-emerald-800 font-semibold rounded-full text-[10px]">
                        {inc.category}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium">
                      {inc.unit_number ? `Daire ${inc.unit_number}` : 'Genel Kasa'}
                    </td>
                    <td className="p-3.5 font-extrabold text-emerald-600">
                      +{(inc.amount ?? 0).toLocaleString('tr-TR')} TL
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left text-slate-700">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                <tr>
                  <th className="p-3.5">Fatura Tarihi</th>
                  <th className="p-3.5">Gider Açıklaması</th>
                  <th className="p-3.5">Kategori</th>
                  <th className="p-3.5">Tedarikçi Firma</th>
                  <th className="p-3.5">Tekrarlayan</th>
                  <th className="p-3.5">Tutar</th>
                  <th className="p-3.5 text-right">Belge / Fatura</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {expenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/50">
                    <td className="p-3.5 font-medium text-slate-500">{exp.invoice_date}</td>
                    <td className="p-3.5 font-bold text-slate-800">{exp.title}</td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 bg-rose-50 text-rose-800 font-semibold rounded-full text-[10px]">
                        {exp.category}
                      </span>
                    </td>
                    <td className="p-3.5 font-medium text-slate-700">{exp.vendor || '-'}</td>
                    <td className="p-3.5">
                      {exp.is_recurring ? (
                        <span className="inline-flex items-center space-x-1 px-2 py-0.5 bg-sky-50 text-sky-700 font-semibold rounded-full text-[10px]">
                          <Repeat className="w-3 h-3 mr-0.5" />
                          <span>Aylık Düzenli</span>
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Tek Seferlik</span>
                      )}
                    </td>
                    <td className="p-3.5 font-extrabold text-rose-600">
                      -{(exp.amount ?? 0).toLocaleString('tr-TR')} TL
                    </td>
                    <td className="p-3.5 text-right">
                      {exp.receipt_url ? (
                        <a
                          href={exp.receipt_url}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 text-[11px] font-semibold rounded-lg inline-flex items-center space-x-1"
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-600" />
                          <span>Fatura Gör</span>
                        </a>
                      ) : (
                        <span className="text-slate-400 text-[10px]">Belge Yok</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Expense Modal */}
      <Modal isOpen={showAddExpenseModal} onClose={() => setShowAddExpenseModal(false)} title="Yeni Gider / Fatura Kaydı">
        <form onSubmit={handleCreateExpense} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Gider Başlığı</label>
            <input
              type="text"
              required
              value={expenseForm.title}
              onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })}
              placeholder="Örn: Eylül Ayı Asansör Periyodik Bakımı"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={expenseForm.category}
                onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              >
                <option value="Asansör Bakım">Asansör Bakım</option>
                <option value="Elektrik Faturası">Elektrik Faturası</option>
                <option value="Su Faturası">Su Faturası</option>
                <option value="Temizlik / Hijyen">Temizlik / Hijyen</option>
                <option value="Bahçe ve Çevre">Bahçe ve Çevre</option>
                <option value="Yönetici Huzur Hakkı">Yönetici Huzur Hakkı</option>
                <option value="Yazılım / Aidat Sistem">Yazılım / Aidat Sistem</option>
                <option value="Küçük Onarım">Küçük Onarım</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tutar (TL)</label>
              <input
                type="number"
                required
                min={1}
                value={expenseForm.amount}
                onChange={(e) => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tedarikçi Firma / Yetkili</label>
              <input
                type="text"
                value={expenseForm.vendor}
                onChange={(e) => setExpenseForm({ ...expenseForm, vendor: e.target.value })}
                placeholder="Örn: BEDAŞ veya Firma Adı"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fatura Tarihi</label>
              <input
                type="date"
                required
                value={expenseForm.invoice_date}
                onChange={(e) => setExpenseForm({ ...expenseForm, invoice_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="is_recurring"
              checked={expenseForm.is_recurring}
              onChange={(e) => setExpenseForm({ ...expenseForm, is_recurring: e.target.checked })}
              className="rounded text-emerald-600 focus:ring-emerald-500"
            />
            <label htmlFor="is_recurring" className="text-xs font-semibold text-slate-700 cursor-pointer">
              Her ay düzenli tekrarlayan sabit gider (Otomatik hatırlatılır)
            </label>
          </div>

          <FileUpload
            label="Fatura Görseli veya PDF Belgesi Yükle"
            onUploadSuccess={(url) => setExpenseForm({ ...expenseForm, receipt_url: url })}
          />

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowAddExpenseModal(false)}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={addLoading}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {addLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Gideri Kaydet & Kasaya İşle</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
