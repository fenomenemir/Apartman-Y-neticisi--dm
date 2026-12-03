import React, { useState, useEffect } from 'react';
import { Suggestion } from '../types';
import { api } from '../services/api';
import { Lightbulb, ThumbsUp, ThumbsDown, PlusCircle, CheckCircle2, MessageSquare, Send, Loader2 } from 'lucide-react';

export const SuggestionsSection: React.FC = () => {
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);

  // New suggestion form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('Ortak Alan');
  const [submitting, setSubmitting] = useState(false);
  const [votingId, setVotingId] = useState<string | null>(null);

  useEffect(() => {
    fetchSuggestions();
  }, []);

  const fetchSuggestions = async () => {
    try {
      setLoading(true);
      const data = await api.getSuggestions();
      setSuggestions(data || []);
    } catch (e) {
      console.error(e);
    } fontally: {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      alert('Lütfen öneri başlığını ve detaylı açıklamasını giriniz.');
      return;
    }

    try {
      setSubmitting(true);
      await api.createSuggestion({ title, content, category });
      setTitle('');
      setContent('');
      setShowAddForm(false);
      await fetchSuggestions();
    } catch (err: any) {
      alert(err.message || 'Öneri gönderilirken hata oluştu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVote = async (sugId: string, voteType: 'support' | 'reject') => {
    try {
      setVotingId(sugId);
      await api.voteSuggestion(sugId, voteType);
      await fetchSuggestions();
    } catch (err: any) {
      alert(err.message || 'Oy kaydedilirken hata oluştu.');
    } finally {
      setVotingId(null);
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Lightbulb className="w-5 h-5 text-amber-600" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h3 className="text-base font-extrabold text-slate-900">Apartman Önerileri & Fikir Kutusu</h3>
              <span className="px-2 py-0.5 bg-amber-50 text-amber-800 font-bold text-[11px] rounded-full border border-amber-200/60">
                {suggestions.length} Öneri
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Komşularınızın fikirlerini değerlendirin veya hemen yeni bir öneri yazın.
            </p>
          </div>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs rounded-xl transition-all shadow-md shadow-amber-500/10 flex items-center justify-center space-x-2 shrink-0"
        >
          <PlusCircle className="w-4 h-4" />
          <span>{showAddForm ? 'Kapat' : 'Öneri / Fikir Yaz'}</span>
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <form onSubmit={handleSubmit} className="p-5 bg-amber-50/60 border border-amber-200/80 rounded-2xl space-y-4">
          <h4 className="text-xs font-bold text-amber-950 uppercase tracking-wider flex items-center space-x-2">
            <MessageSquare className="w-4 h-4 text-amber-600" />
            <span>Yeni Öneri Gönder</span>
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Öneri Başlığı *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Örn: Bina girişine zaman ayarlı aydınlatma yapılması"
                className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                required
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-slate-700">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-2 bg-white border border-amber-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
              >
                <option value="Ortak Alan">Ortak Alan</option>
                <option value="Çevre & Temizlik">Çevre & Temizlik</option>
                <option value="Güvenlik">Güvenlik</option>
                <option value="Teknoloji">Teknoloji</option>
                <option value="Tadilat">Tadilat</option>
                <option value="Diğer">Diğer</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-bold text-slate-700">Öneri Açıklaması & Gerekçe *</label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              rows={3}
              placeholder="Fikrinizin detaylarını, maliyet düşüncenizi ve apartmana faydasını kısaca açıklayın..."
              className="w-full p-3 bg-white border border-amber-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
              required
            />
          </div>

          <div className="flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-xl"
            >
              Vazgeç
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-md flex items-center space-x-2"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>Öneriyi Panoya Ekle</span>
            </button>
          </div>
        </form>
      )}

      {/* Suggestion List */}
      {loading ? (
        <div className="flex items-center justify-center p-8 text-slate-400 space-x-2">
          <Loader2 className="w-4 h-4 animate-spin text-amber-500" />
          <span className="text-xs font-medium">Öneriler yükleniyor...</span>
        </div>
      ) : suggestions.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-xs font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200">
          Henüz kayıtlı öneri bulunmuyor. İlk öneriyi siz yazın!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {suggestions.map((sug) => {
            const isVotingThis = votingId === sug.id;
            const hasVoted = !!sug.user_vote;

            return (
              <div
                key={sug.id}
                className="p-5 bg-slate-50/80 rounded-2xl border border-slate-200/80 space-y-4 hover:border-slate-300 transition-all flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="px-2.5 py-0.5 bg-amber-100 text-amber-900 font-extrabold text-[10px] rounded-md">
                      {sug.category || 'Genel'}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {sug.user_name} {sug.unit_number ? `(Daire ${sug.unit_number})` : ''}
                    </span>
                  </div>

                  <h4 className="text-sm font-extrabold text-slate-900 leading-snug">{sug.title}</h4>
                  <p className="text-xs text-slate-600 leading-relaxed">{sug.content}</p>
                </div>

                {/* Results & Voting Controls */}
                <div className="space-y-3 pt-3 border-t border-slate-200/60">
                  {/* Results Progress Bar & Counts */}
                  <div className="space-y-1.5">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="text-emerald-700 flex items-center space-x-1">
                        <ThumbsUp className="w-3 h-3 text-emerald-600" />
                        <span>Öncelikli Öneri: {sug.support_count} Kişi (%{sug.support_percent})</span>
                      </span>
                      <span className="text-rose-600 flex items-center space-x-1">
                        <ThumbsDown className="w-3 h-3 text-rose-500" />
                        <span>Onaylama Düşünülmüyor: {sug.reject_count} Kişi (%{sug.reject_percent})</span>
                      </span>
                    </div>

                    <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full transition-all duration-300"
                        style={{ width: `${sug.support_percent}%` }}
                      />
                      <div
                        className="bg-rose-400 h-full transition-all duration-300"
                        style={{ width: `${sug.reject_percent}%` }}
                      />
                    </div>
                  </div>

                  {/* Immediate Action Buttons */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      onClick={() => handleVote(sug.id, 'support')}
                      disabled={isVotingThis}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 border ${
                        sug.user_vote === 'support'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white text-emerald-700 border-emerald-200 hover:bg-emerald-50'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{sug.user_vote === 'support' ? 'Destekliyorsunuz' : 'Öncelikli Öneri'}</span>
                    </button>

                    <button
                      onClick={() => handleVote(sug.id, 'reject')}
                      disabled={isVotingThis}
                      className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-1.5 border ${
                        sug.user_vote === 'reject'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white text-rose-700 border-rose-200 hover:bg-rose-50'
                      }`}
                    >
                      <ThumbsDown className="w-3.5 h-3.5" />
                      <span>{sug.user_vote === 'reject' ? 'Katılmıyorsunuz' : 'Onaylama Düşünülmüyor'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
