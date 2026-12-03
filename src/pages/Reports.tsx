import React, { useState } from 'react';
import { FileSpreadsheet, Download, FileText, Calendar, Filter, Loader2, CheckCircle2 } from 'lucide-react';
import * as XLSX from 'xlsx';
import { api } from '../services/api';

export const Reports: React.FC = () => {
  const [startDate, setStartDate] = useState('2026-01-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [reportType, setReportType] = useState<'income_expense' | 'dues' | 'vault'>('income_expense');
  const [loading, setLoading] = useState(false);

  const handleExportExcel = async () => {
    setLoading(true);
    try {
      const vault = await api.getCashVault();
      const dues = await api.getDues('2026-09');

      let exportData: any[] = [];
      let fileName = 'apartman_rapor.xlsx';

      if (reportType === 'income_expense' || reportType === 'vault') {
        exportData = vault.transactions.map((t) => ({
          'Tarih': t.transaction_date,
          'İşlem Türü': t.transaction_type === 'income' ? 'Gelir' : 'Gider',
          'Kategori': t.category,
          'Açıklama': t.title,
          'Tutar (TL)': t.amount,
          'İşlem Sonrası Bakiye (TL)': t.balance_after || '-'
        }));
        fileName = 'kasa_gelir_gider_hareketleri.xlsx';
      } else {
        exportData = dues.map((d) => ({
          'Daire No': d.unit_number,
          'Sakin': d.tenant_name || d.owner_name,
          'Dönem': d.month_year,
          'Aidat Tutarı (TL)': d.amount,
          'Ödenen (TL)': d.paid_amount,
          'Kalan Borç (TL)': d.remaining_amount,
          'Durum': d.status === 'paid' ? 'Ödendi' : 'Borçlu'
        }));
        fileName = 'aidat_tahsilat_listesi.xlsx';
      }

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Rapor');
      XLSX.writeFile(workbook, fileName);
    } catch (e: any) {
      alert(e.message || 'Excel indirilirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handlePrintPDF = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h2 className="text-xl font-bold text-slate-900">Mali Raporlar & Excel / PDF Dışa Aktar</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Denetim kurulu ve kat malikleri kurulu toplantıları için resmi gelir-gider mizanı ve tahsilat listeleri.
        </p>
      </div>

      {/* Report Generator Controls */}
      <div className="p-6 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-6 max-w-2xl">
        <h3 className="text-sm font-bold text-slate-800">Rapor Parametreleri</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Rapor Türü</label>
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            >
              <option value="income_expense">Tüm Kasa Gelir - Gider Mizan Raporu</option>
              <option value="dues">Aylık Aidat Tahsilat ve Borçlu Daireler Raporu</option>
              <option value="vault">Resmi Kasa Defteri Hareketleri</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Başlangıç Tarihi</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bitiş Tarihi</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap gap-3">
          <button
            onClick={handleExportExcel}
            disabled={loading}
            className="px-5 py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-xl transition-colors shadow-sm flex items-center space-x-2"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileSpreadsheet className="w-4 h-4" />}
            <span>Excel Dosyası Olarak İndir (.xlsx)</span>
          </button>

          <button
            onClick={handlePrintPDF}
            className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl transition-colors shadow-sm flex items-center space-x-2"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Yazdır / PDF Olarak Kaydet</span>
          </button>
        </div>
      </div>
    </div>
  );
};
