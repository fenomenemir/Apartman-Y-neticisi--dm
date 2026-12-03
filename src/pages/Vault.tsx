import React, { useState, useEffect } from 'react';
import {
  Vault,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  Search,
  Filter,
  Loader2,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Calendar
} from 'lucide-react';
import { CashTransaction, UserRole } from '../types';
import { api } from '../services/api';

interface VaultProps {
  role: UserRole;
}

export const VaultPage: React.FC<VaultProps> = ({ role }) => {
  const [data, setData] = useState<{
    current_balance: number;
    total_income: number;
    total_expense: number;
    pending_receipts_total: number;
    upcoming_expenses_total: number;
    estimated_month_end_balance: number;
    transactions: CashTransaction[];
  } | null>(null);

  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<'all' | 'income' | 'expense'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    fetchVaultData();
  }, []);

  const fetchVaultData = async () => {
    setLoading(true);
    try {
      const res = await api.getCashVault();
      setData(res);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const filteredTransactions = (data?.transactions || []).filter((t) => {
    const matchesSearch =
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.category.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (filterType === 'all') return true;
    return t.transaction_type === filterType;
  });

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Apartman Kasası & Finans Merkezi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tüm daire sakinlerine açık şeffaf kasa bakiyesi, gelir ve gider hareketleri.
          </p>
        </div>

        <div className="flex items-center space-x-2 text-xs font-semibold px-3 py-1.5 bg-emerald-50 text-emerald-800 rounded-xl border border-emerald-200">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Şeffaf & Denetlenebilir Kayıtlar</span>
        </div>
      </div>

      {/* Financial Summary Cards */}
      {loading || !data ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Kasa verileri yükleniyor...</span>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Güncel Kasa Bakiyesi */}
            <div className="p-5 bg-slate-900 text-white rounded-2xl shadow-lg space-y-2 relative overflow-hidden">
              <div className="absolute right-0 top-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-xl" />
              <span className="text-xs font-semibold text-slate-400">Net Güncel Kasa Bakiyesi</span>
              <div className="text-3xl font-extrabold text-white">
                {(data?.current_balance ?? 0).toLocaleString('tr-TR')} TL
              </div>
              <p className="text-[11px] text-emerald-400 font-medium">
                Formül: Onaylanan Toplam Gelir - Toplam Gider
              </p>
            </div>

            {/* Bu Ay Toplam Gelir & Gider */}
            <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-slate-500">Toplam Tahsil Edilen Gelir</span>
                <span className="font-bold text-emerald-600">+{(data?.total_income ?? 0).toLocaleString('tr-TR')} TL</span>
              </div>
              <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-100">
                <span className="font-semibold text-slate-500">Toplam Yapılan Gider</span>
                <span className="font-bold text-rose-600">-{(data?.total_expense ?? 0).toLocaleString('tr-TR')} TL</span>
              </div>
            </div>

            {/* Bekleyen Dekontlar & Tahmini Ay Sonu */}
            <div className="p-5 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-2">
              <span className="text-xs font-semibold text-slate-500">Tahmini Ay Sonu Kasa Bakiyesi</span>
              <div className="text-2xl font-bold text-slate-900">
                {(data?.estimated_month_end_balance ?? 0).toLocaleString('tr-TR')} TL
              </div>
              <p className="text-[11px] text-slate-400">
                Bekleyen Onaylı Dekont: <span className="font-semibold text-amber-600">+{data?.pending_receipts_total ?? 0} TL</span>
              </p>
            </div>
          </div>

          {/* Transaction Filters & Search */}
          <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Açıklama veya kategori ile ara..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            </div>

            <div className="flex items-center space-x-1 text-xs">
              {[
                { id: 'all', label: 'Tüm Hareketler' },
                { id: 'income', label: 'Sadece Gelirler' },
                { id: 'expense', label: 'Sadece Giderler' }
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setFilterType(f.id as any)}
                  className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                    filterType === f.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Transaction Table */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left text-slate-700">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-100">
                  <tr>
                    <th className="p-3.5">Tarih</th>
                    <th className="p-3.5">İşlem Türü</th>
                    <th className="p-3.5">Kategori</th>
                    <th className="p-3.5">Açıklama</th>
                    <th className="p-3.5">Tutar</th>
                    <th className="p-3.5">İşlem Sonrası Bakiye</th>
                    <th className="p-3.5">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-slate-50/50">
                      <td className="p-3.5 font-medium text-slate-500">{tx.transaction_date}</td>
                      <td className="p-3.5">
                        <span
                          className={`inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                            tx.transaction_type === 'income'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {tx.transaction_type === 'income' ? (
                            <ArrowUpRight className="w-3 h-3 mr-0.5" />
                          ) : (
                            <ArrowDownRight className="w-3 h-3 mr-0.5" />
                          )}
                          <span>{tx.transaction_type === 'income' ? 'Gelir' : 'Gider'}</span>
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-800">{tx.category}</td>
                      <td className="p-3.5 font-medium text-slate-700">{tx.title}</td>
                      <td
                        className={`p-3.5 font-extrabold ${
                          tx.transaction_type === 'income' ? 'text-emerald-600' : 'text-rose-600'
                        }`}
                      >
                        {tx.transaction_type === 'income' ? '+' : '-'}
                        {(tx.amount ?? 0).toLocaleString('tr-TR')} TL
                      </td>
                      <td className="p-3.5 font-bold text-slate-900">
                        {tx.balance_after != null ? `${Number(tx.balance_after).toLocaleString('tr-TR')} TL` : '-'}
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-[10px] font-semibold rounded-full">
                          Onaylı Kayıt
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
