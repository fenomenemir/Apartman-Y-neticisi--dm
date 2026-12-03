import React, { useState, useEffect } from 'react';
import { RuleDocument } from '../types';
import { api } from '../services/api';
import { ShieldCheck, CheckCircle2, AlertCircle, Clock, FileText, Users, ChevronRight, Loader2 } from 'lucide-react';

export const Rules: React.FC = () => {
  const [doc, setDoc] = useState<RuleDocument | null>(null);
  const [loading, setLoading] = useState(true);
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchDoc();
  }, []);

  const fetchDoc = async () => {
    try {
      setLoading(true);
      const data = await api.getRuleDocument();
      setDoc(data);
    } catch (e: any) {
      setErrorMsg(e.message || 'Kurallar yüklenirken hata oluştu.');
    } finally {
      setLoading(false);
    }
  };

  const handleAgree = async () => {
    if (!checked) {
      setErrorMsg('Lütfen önce kuralları okuduğunuzu onaylayan kutucuğu işaretleyin.');
      return;
    }
    try {
      setSubmitting(true);
      setErrorMsg('');
      const res = await api.agreeRuleDocument();
      setSuccessMsg(res.message || 'Apartman tüzük ve kuralları başarıyla kabul edildi.');
      await fetchDoc();
    } catch (e: any) {
      setErrorMsg(e.message || 'Onaylama sırasında bir hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
        <span className="text-sm font-medium">Apartman kuralları yükleniyor...</span>
      </div>
    );
  }

  if (!doc) {
    return (
      <div className="p-6 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl text-sm">
        Belge bulunamadı veya yüklenirken bir hata oluştu.
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="p-6 bg-gradient-to-r from-slate-900 via-slate-800 to-indigo-950 text-white rounded-3xl shadow-xl space-y-3 relative overflow-hidden">
        <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none" />
        <div className="flex items-center space-x-3 text-emerald-400">
          <ShieldCheck className="w-6 h-6" />
          <span className="text-xs uppercase font-extrabold tracking-wider">{doc.building_name} YÖNETİMİ</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{doc.title}</h1>
        <p className="text-slate-300 text-xs sm:text-sm max-w-3xl leading-relaxed">
          {doc.description}
        </p>

        {/* Stats Summary Bar */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-700/60">
          <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/70">
            <span className="text-[11px] font-medium text-slate-400 block">Kabul & Onay Durumu</span>
            <span className="text-xl font-black text-emerald-400">{doc.agreed_units_count} / {doc.total_units_count} Daire</span>
            <span className="text-[10px] text-slate-400 block mt-0.5">Taahhüt Veren Sakin Sayısı</span>
          </div>
          <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/70">
            <span className="text-[11px] font-medium text-slate-400 block">Genel Onay Oranı</span>
            <span className="text-xl font-black text-amber-400">%{doc.agreed_percent}</span>
            <div className="w-full bg-slate-700 h-1.5 rounded-full mt-1.5 overflow-hidden">
              <div className="bg-amber-400 h-full rounded-full" style={{ width: `${doc.agreed_percent}%` }} />
            </div>
          </div>
          <div className="p-3.5 bg-slate-800/80 rounded-2xl border border-slate-700/70 flex items-center justify-between">
            <div>
              <span className="text-[11px] font-medium text-slate-400 block">Kişisel Durumunuz</span>
              <span className={`text-sm font-bold mt-0.5 block ${doc.user_agreed ? 'text-emerald-400' : 'text-rose-400'}`}>
                {doc.user_agreed ? '✓ Onaylandı (Taahhüt Edildi)' : '⚠️ Henüz Onaylanmadı'}
              </span>
            </div>
            {doc.user_agreed ? (
              <CheckCircle2 className="w-8 h-8 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-8 h-8 text-rose-400 shrink-0" />
            )}
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-semibold flex items-center space-x-2">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-2xl text-xs font-semibold flex items-center space-x-2">
          <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Rules List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-6">
        <div className="flex items-center space-x-3 pb-4 border-b border-slate-100">
          <FileText className="w-5 h-5 text-slate-700" />
          <h2 className="text-lg font-extrabold text-slate-900">Apartman Genel Kuralları Maddeleri</h2>
        </div>

        <div className="space-y-4">
          {doc.items.map((item, idx) => (
            <div key={item.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 hover:border-slate-300 transition-colors">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center space-x-2">
                <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-black flex items-center justify-center shrink-0">
                  {idx + 1}
                </span>
                <span>{item.title}</span>
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed pl-8">
                {item.content}
              </p>
            </div>
          ))}
        </div>

        {/* Digital Signature / Agreement Box */}
        <div className="pt-6 border-t border-slate-200">
          {doc.user_agreed ? (
            <div className="p-5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <ShieldCheck className="w-6 h-6 text-emerald-600" />
                <div>
                  <h4 className="text-sm font-extrabold text-emerald-950">Bu Tüzük ve Kuralları Dijital Olarak Onayladınız</h4>
                  <p className="text-xs text-emerald-800 mt-0.5">Daireniz adına verilen taahhüt sistem veritabanında kayıtlıdır.</p>
                </div>
              </div>
              <span className="px-3 py-1 bg-emerald-200 text-emerald-900 text-xs font-bold rounded-full">
                Dijital İmzalı
              </span>
            </div>
          ) : (
            <div className="p-5 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-4">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="text-sm font-extrabold text-amber-950">Dijital Onay ve Taahhüt</h4>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    Yukarıda belirtilen 5 maddelik apartman genel kurallarını okuyup kabul ederek, kapı önüne eşya/ayakkabı bırakmayacağınızı, kural ihlallerini yöneticiye bildirme mükellefiyetini ve genel huzur kurallarını onaylamış olursunuz.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pt-2 border-t border-amber-200/60">
                <label className="flex items-center space-x-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => setChecked(e.target.checked)}
                    className="w-4 h-4 text-emerald-600 rounded border-amber-300 focus:ring-emerald-500"
                  />
                  <span className="text-xs font-bold text-slate-800">
                    Genel kuralları okudum, kabul ve taahhüt ediyorum.
                  </span>
                </label>

                <button
                  onClick={handleAgree}
                  disabled={!checked || submitting}
                  className="w-full sm:w-auto px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-emerald-600/10 flex items-center justify-center space-x-2 shrink-0"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
                  <span>Kuralları Onayla ve Taahhüt Et</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Agreed & Unagreed Lists */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Agreed list */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Taahhüt Veren Daireler ({doc.agreed_units_count})</span>
            </h3>
            <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
              %{doc.agreed_percent} Tamamlandı
            </span>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {doc.agreed_list.length === 0 ? (
              <p className="text-xs text-slate-400 italic">Henüz onay veren daire bulunmuyor.</p>
            ) : (
              doc.agreed_list.map((ag) => (
                <div key={ag.unit_id} className="p-2.5 bg-emerald-50/50 rounded-xl border border-emerald-100 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-md bg-emerald-200 text-emerald-900 font-bold text-[10px] flex items-center justify-center">
                      D{ag.unit_number}
                    </span>
                    <span className="font-semibold text-slate-800">{ag.user_name}</span>
                  </div>
                  <span className="text-[10px] font-medium text-emerald-700">✓ Onaylı</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Unagreed list */}
        <div className="bg-white rounded-3xl border border-slate-200 p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <span>Henüz Onaylamayan Daireler ({doc.unagreed_list.length})</span>
            </h3>
          </div>

          <div className="space-y-2 max-h-60 overflow-y-auto">
            {doc.unagreed_list.length === 0 ? (
              <p className="text-xs text-emerald-600 font-bold italic">Tüm daireler kuralları onaylamıştır! 🎉</p>
            ) : (
              doc.unagreed_list.map((u) => (
                <div key={u.id} className="p-2.5 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="w-5 h-5 rounded-md bg-slate-200 text-slate-700 font-bold text-[10px] flex items-center justify-center">
                      D{u.unit_number}
                    </span>
                    <span className="font-semibold text-slate-700">{u.resident_name}</span>
                  </div>
                  <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full">
                    Bekliyor
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
