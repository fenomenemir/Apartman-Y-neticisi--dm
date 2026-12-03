import React, { useState, useEffect } from 'react';
import { Vote, Plus, CheckCircle2, Clock, AlertCircle, Building, Loader2, Users } from 'lucide-react';
import { Poll, UserRole, Unit } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';

interface PollsProps {
  role: UserRole;
  activeUnit?: Unit | null;
}

export const Polls: React.FC<PollsProps> = ({ role, activeUnit }) => {
  const [polls, setPolls] = useState<Poll[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected Poll
  const [selectedPoll, setSelectedPoll] = useState<Poll | null>(null);
  const [voteChoice, setVoteChoice] = useState<'yes' | 'no' | 'abstain'>('yes');
  const [voteLoading, setVoteLoading] = useState(false);

  // Create Poll Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<Partial<Poll>>({
    title: '',
    description: '',
    category: 'Karar',
    estimated_total_cost: 0,
    per_unit_cost: 0,
    end_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });
  const [addLoading, setAddLoading] = useState(false);

  useEffect(() => {
    fetchPolls();
  }, []);

  const fetchPolls = async () => {
    setLoading(true);
    try {
      const data = await api.getPolls();
      setPolls(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCastVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPoll || !activeUnit) {
      alert('Lütfen oy kullanacak dairenizi seçiniz.');
      return;
    }

    setVoteLoading(true);
    try {
      await api.castVote(selectedPoll.id, activeUnit.id, voteChoice);
      alert('Oyunuz başarıyla kaydedildi.');
      setSelectedPoll(null);
      fetchPolls();
    } catch (err: any) {
      alert(err.message || 'Oy kullanılırken bir hata oluştu.');
    } finally {
      setVoteLoading(false);
    }
  };

  const handleCreatePoll = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await api.createPoll(addForm);
      setShowAddModal(false);
      fetchPolls();
    } catch (err: any) {
      alert(err.message || 'Oylama oluşturulurken hata oluştu.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleClosePoll = async (pollId: string, decision: string) => {
    try {
      await api.closePoll(pollId, decision);
      fetchPolls();
    } catch (err: any) {
      alert(err.message || 'Oylama kapatılamadı.');
    }
  };

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Apartman Oylamaları & Kararlar</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daire başına 1 oy hakkı ile site kararları ve maliyet paylaşımlı anketler.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Yeni Oylama Başlat</span>
          </button>
        )}
      </div>

      {/* Polls List */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Oylamalar yükleniyor...</span>
        </div>
      ) : polls.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <Vote className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Aktif veya geçmiş oylama bulunmuyor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {polls.map((poll) => {
            const totalVotes = (poll.votes_yes || 0) + (poll.votes_no || 0) + (poll.votes_abstain || 0);
            const yesPercent = totalVotes > 0 ? Math.round(((poll.votes_yes || 0) / totalVotes) * 100) : 0;
            const noPercent = totalVotes > 0 ? Math.round(((poll.votes_no || 0) / totalVotes) * 100) : 0;

            return (
              <div key={poll.id} className="p-6 bg-white rounded-2xl border border-slate-100 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 font-bold text-[10px] rounded-full uppercase">
                    {poll.category}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full font-bold text-[10px] ${
                      poll.status === 'active' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {poll.status === 'active' ? 'Aktif Oylama' : 'Sonuçlandı'}
                  </span>
                </div>

                <div>
                  <h3 className="text-base font-bold text-slate-900">{poll.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1">{poll.description}</p>
                </div>

                {poll.estimated_total_cost ? (
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-medium">Tahmini Toplam Bütçe:</span>
                    <span className="font-bold text-slate-900">{(poll.estimated_total_cost ?? 0).toLocaleString('tr-TR')} TL</span>
                    <span className="text-slate-500 font-medium ml-2">Daire Başı:</span>
                    <span className="font-extrabold text-emerald-600">
                      {poll.per_unit_cost != null ? (poll.per_unit_cost).toLocaleString('tr-TR') : '0'} TL
                    </span>
                  </div>
                ) : null}

                {/* Live Votes Progress Bar */}
                <div className="space-y-2">
                  <div className="flex justify-between text-xs font-bold text-slate-700">
                    <span>Evet: %{yesPercent} ({poll.votes_yes || 0})</span>
                    <span>Hayır: %{noPercent} ({poll.votes_no || 0})</span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                    <div className="bg-emerald-500 h-full" style={{ width: `${yesPercent}%` }} />
                    <div className="bg-rose-500 h-full" style={{ width: `${noPercent}%` }} />
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                  <span className="text-[11px] text-slate-400">Son Tarih: {poll.end_date}</span>

                  {poll.status === 'active' && (
                    <button
                      onClick={() => setSelectedPoll(poll)}
                      className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-xl hover:bg-slate-800 transition-colors"
                    >
                      Oy Kullan (Daire {activeUnit?.unit_number || '1'})
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Vote Modal */}
      <Modal isOpen={!!selectedPoll} onClose={() => setSelectedPoll(null)} title={selectedPoll?.title || 'Oy Kullan'}>
        {selectedPoll && (
          <form onSubmit={handleCastVote} className="space-y-4 text-xs">
            <p className="text-slate-600 leading-relaxed">{selectedPoll.description}</p>

            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 space-y-2">
              <label className="block font-bold text-slate-800">Kararınız (Daire {activeUnit?.unit_number}):</label>
              <div className="space-y-2">
                {[
                  { id: 'yes', label: 'Evet / Kabul Ediyorum', color: 'text-emerald-700' },
                  { id: 'no', label: 'Hayır / Reddediyorum', color: 'text-rose-700' },
                  { id: 'abstain', label: 'Çekimser', color: 'text-slate-600' }
                ].map((opt) => (
                  <label
                    key={opt.id}
                    className="flex items-center space-x-3 p-3 bg-white rounded-xl border border-slate-200 cursor-pointer hover:border-slate-400"
                  >
                    <input
                      type="radio"
                      name="vote"
                      value={opt.id}
                      checked={voteChoice === opt.id}
                      onChange={() => setVoteChoice(opt.id as any)}
                      className="text-slate-900 focus:ring-slate-900"
                    />
                    <span className={`font-bold ${opt.color}`}>{opt.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-end space-x-2">
              <button
                type="button"
                onClick={() => setSelectedPoll(null)}
                className="px-4 py-2.5 bg-slate-100 text-slate-700 font-semibold rounded-xl"
              >
                İptal
              </button>
              <button
                type="submit"
                disabled={voteLoading}
                className="px-5 py-2.5 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 transition-colors"
              >
                {voteLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Oyu Onayla ve Kaydet</span>}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Poll Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Yeni Oylama / Anketi Başlat">
        <form onSubmit={handleCreatePoll} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Oylama Konusu / Başlık</label>
            <input
              type="text"
              required
              value={addForm.title}
              onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
              placeholder="Örn: Güneş Enerjisi Çatı Santrali Kurulumu"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Açıklama</label>
            <textarea
              required
              rows={3}
              value={addForm.description}
              onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
              placeholder="Projenin amacı, ayrıntıları ve beklenen faydaları..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tahmini Toplam Maliyet (TL)</label>
              <input
                type="number"
                value={addForm.estimated_total_cost}
                onChange={(e) =>
                  setAddForm({
                    ...addForm,
                    estimated_total_cost: Number(e.target.value),
                    per_unit_cost: Math.round(Number(e.target.value) / 12)
                  })
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Son Bitiş Tarihi</label>
              <input
                type="date"
                required
                value={addForm.end_date}
                onChange={(e) => setAddForm({ ...addForm, end_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowAddModal(false)}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={addLoading}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {addLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Oylamayı Başlat</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
