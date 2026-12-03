import React, { useState, useEffect } from 'react';
import {
  MessageSquarePlus,
  Plus,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Building,
  FileText,
  MessageCircle,
  Paperclip,
  Loader2,
  Send,
  DollarSign
} from 'lucide-react';
import { RequestItem, RequestComment, RequestOffer, UserRole } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface RequestsProps {
  role: UserRole;
  activeUnitId?: string | null;
}

export const Requests: React.FC<RequestsProps> = ({ role, activeUnitId }) => {
  const [requests, setRequests] = useState<RequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Detail Modal
  const [selectedRequest, setSelectedRequest] = useState<RequestItem | null>(null);
  const [comments, setComments] = useState<RequestComment[]>([]);
  const [offers, setOffers] = useState<RequestOffer[]>([]);
  const [newComment, setNewComment] = useState('');
  const [commentLoading, setCommentLoading] = useState(false);

  // New Request Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<Partial<RequestItem>>({
    title: '',
    category: 'Arıza / Onarım',
    priority: 'medium',
    description: '',
    attachment_url: ''
  });
  const [addLoading, setAddLoading] = useState(false);

  // Add Offer Modal
  const [showAddOfferModal, setShowAddOfferModal] = useState(false);
  const [offerForm, setOfferForm] = useState<Partial<RequestOffer>>({
    vendor_name: '',
    amount: 2500,
    details: '',
    proposal_file_url: ''
  });
  const [offerLoading, setOfferLoading] = useState(false);

  useEffect(() => {
    fetchRequests();
  }, []);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const data = await api.getRequests();
      setRequests(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (reqItem: RequestItem) => {
    setSelectedRequest(reqItem);
    try {
      const data = await api.getRequestDetail(reqItem.id);
      setComments(data.comments || []);
      setOffers(data.offers || []);
    } catch (e) {
      console.error(e);
    }
  };

  const handleCreateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await api.createRequest(addForm);
      setShowAddModal(false);
      fetchRequests();
    } catch (err: any) {
      alert(err.message || 'Talep oluşturulurken hata oluştu.');
    } finally {
      setAddLoading(false);
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest || !newComment.trim()) return;

    setCommentLoading(true);
    try {
      await api.addRequestComment(selectedRequest.id, newComment);
      setNewComment('');
      // Refresh details
      const data = await api.getRequestDetail(selectedRequest.id);
      setComments(data.comments || []);
    } catch (err: any) {
      alert(err.message || 'Yorum eklenirken hata oluştu.');
    } finally {
      setCommentLoading(false);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRequest) return;

    setOfferLoading(true);
    try {
      await api.addRequestOffer(selectedRequest.id, offerForm);
      setShowAddOfferModal(false);
      // Refresh details
      const data = await api.getRequestDetail(selectedRequest.id);
      setOffers(data.offers || []);
    } catch (err: any) {
      alert(err.message || 'Teklif eklenirken hata oluştu.');
    } finally {
      setOfferLoading(false);
    }
  };

  const handleStatusChange = async (requestId: string, newStatus: string) => {
    try {
      await api.updateRequestStatus(requestId, newStatus);
      if (selectedRequest) {
        setSelectedRequest({ ...selectedRequest, status: newStatus as any });
      }
      fetchRequests();
    } catch (err: any) {
      alert(err.message || 'Durum güncellenemedi.');
    }
  };

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Talepler & Firma Teklifleri</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daire sakinlerinin arıza, onarım ve yenileme talepleri ile alınan firma teklifleri.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-emerald-400" />
          <span>Yeni Arıza / Talep Oluştur</span>
        </button>
      </div>

      {/* Requests List Grid */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Talepler yükleniyor...</span>
        </div>
      ) : requests.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <MessageSquarePlus className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Henüz açılmış bir talep bulunmuyor.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {requests.map((req) => {
            let priorityBadge = 'bg-slate-100 text-slate-700';
            if (req.priority === 'urgent') priorityBadge = 'bg-rose-100 text-rose-800 font-bold';
            else if (req.priority === 'high') priorityBadge = 'bg-amber-100 text-amber-800 font-bold';

            let statusBadge = 'bg-slate-100 text-slate-700';
            let statusText = 'Açık';
            if (req.status === 'under_review') {
              statusBadge = 'bg-amber-100 text-amber-800';
              statusText = 'İnceleniyor';
            } else if (req.status === 'collecting_offers') {
              statusBadge = 'bg-sky-100 text-sky-800';
              statusText = 'Teklif Toplanıyor';
            } else if (req.status === 'completed') {
              statusBadge = 'bg-emerald-100 text-emerald-800';
              statusText = 'Tamamlandı';
            }

            return (
              <div
                key={req.id}
                onClick={() => handleOpenDetail(req)}
                className="p-5 bg-white rounded-2xl border border-slate-100 hover:border-slate-300 shadow-xs transition-all cursor-pointer space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {req.category}
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadge}`}>
                      {statusText}
                    </span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900 mt-2">{req.title}</h3>
                  <p className="text-xs text-slate-600 line-clamp-2 mt-1">{req.description}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center space-x-1">
                    <Building className="w-3.5 h-3.5 text-slate-400" />
                    <span>Daire {req.unit_number}</span>
                  </div>

                  <span className={`px-2 py-0.5 rounded text-[10px] ${priorityBadge}`}>
                    {req.priority === 'urgent' ? 'Acil' : req.priority === 'high' ? 'Yüksek' : 'Normal'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Request Detail Modal */}
      <Modal
        isOpen={!!selectedRequest}
        onClose={() => setSelectedRequest(null)}
        title={selectedRequest?.title || 'Talep Detayı'}
      >
        {selectedRequest && (
          <div className="space-y-6 text-xs">
            {/* Status Bar */}
            <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-bold">Talep Eden Daire</span>
                <span className="font-bold text-slate-800 text-sm">
                  Daire {selectedRequest.unit_number} - {selectedRequest.requester_name}
                </span>
              </div>

              {/* Admin Status Updater */}
              {isAdmin ? (
                <div className="flex items-center space-x-2">
                  <span className="font-semibold text-slate-600">Durum Değiştir:</span>
                  <select
                    value={selectedRequest.status}
                    onChange={(e) => handleStatusChange(selectedRequest.id, e.target.value)}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold text-slate-800"
                  >
                    <option value="open">Açık</option>
                    <option value="under_review">İnceleniyor</option>
                    <option value="collecting_offers">Teklif Toplanıyor</option>
                    <option value="completed">Tamamlandı</option>
                  </select>
                </div>
              ) : (
                <span className="px-3 py-1 bg-emerald-100 text-emerald-800 font-bold rounded-full">
                  {selectedRequest.status}
                </span>
              )}
            </div>

            <p className="text-slate-700 leading-relaxed text-sm">{selectedRequest.description}</p>

            {/* Attachment link */}
            {selectedRequest.attachment_url && (
              <div className="p-3 bg-slate-100 rounded-xl inline-flex items-center space-x-2">
                <Paperclip className="w-4 h-4 text-slate-600" />
                <a
                  href={selectedRequest.attachment_url}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-slate-800 hover:underline"
                >
                  Eklenen Belgeyi / Fotoğrafı Gör
                </a>
              </div>
            )}

            {/* Offers Section */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-800 text-sm flex items-center space-x-1.5">
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                  <span>Alınan Firma Fiyat Teklifleri ({offers.length})</span>
                </h4>

                <button
                  onClick={() => setShowAddOfferModal(true)}
                  className="px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-xl text-xs hover:bg-slate-800"
                >
                  Teklif Ekle
                </button>
              </div>

              {offers.length === 0 ? (
                <p className="text-slate-400 italic">Henüz firma teklifi eklenmedi.</p>
              ) : (
                <div className="space-y-2">
                  {offers.map((off) => (
                    <div key={off.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="font-bold text-slate-800">{off.vendor_name}</p>
                        <p className="text-slate-500">{off.details || 'Açıklama yok'}</p>
                      </div>
                      <span className="font-extrabold text-emerald-600 text-sm">
                        {(off.amount ?? 0).toLocaleString('tr-TR')} TL
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Comments Thread */}
            <div className="space-y-3 pt-4 border-t border-slate-100">
              <h4 className="font-bold text-slate-800 text-sm flex items-center space-x-1.5">
                <MessageCircle className="w-4 h-4 text-sky-600" />
                <span>Yorumlar ve Tartışma ({comments.length})</span>
              </h4>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {comments.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-slate-800">{c.author_name}</span>
                      <span className="text-[10px] text-slate-400">{c.created_at}</span>
                    </div>
                    <p className="text-slate-600">{c.comment_text}</p>
                  </div>
                ))}
              </div>

              {/* Add Comment Form */}
              <form onSubmit={handleAddComment} className="flex space-x-2">
                <input
                  type="text"
                  required
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder="Bir yorum veya yanıt yazın..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={commentLoading}
                  className="px-4 py-2.5 bg-slate-900 text-white rounded-xl font-bold flex items-center space-x-1"
                >
                  {commentLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </form>
            </div>
          </div>
        )}
      </Modal>

      {/* Add New Request Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Yeni Arıza / Talep Kaydı">
        <form onSubmit={handleCreateRequest} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Talep Başlığı</label>
            <input
              type="text"
              required
              value={addForm.title}
              onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
              placeholder="Örn: 3. Kat Asansör Kapısı Kapanmıyor"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
              <select
                value={addForm.category}
                onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              >
                <option value="Arıza / Onarım">Arıza / Onarım</option>
                <option value="Hijyen / Temizlik">Hijyen / Temizlik</option>
                <option value="Güvenlik">Güvenlik</option>
                <option value="Peyzaj / Bahçe">Peyzaj / Bahçe</option>
                <option value="Öneri / İSTEK">Öneri / İSTEK</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Öncelik Derecesi</label>
              <select
                value={addForm.priority}
                onChange={(e) => setAddForm({ ...addForm, priority: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              >
                <option value="normal">Normal</option>
                <option value="high">Yüksek</option>
                <option value="urgent">Acil</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Açıklama & Detaylar</label>
            <textarea
              required
              rows={3}
              value={addForm.description}
              onChange={(e) => setAddForm({ ...addForm, description: e.target.value })}
              placeholder="Arızanın yeri ve detaylı tanımı..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <FileUpload
            label="Fotoğraf veya Ek Belge Yükle"
            onUploadSuccess={(url) => setAddForm({ ...addForm, attachment_url: url })}
          />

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
              {addLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Talebi Gönder</span>}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Offer Modal */}
      <Modal isOpen={showAddOfferModal} onClose={() => setShowAddOfferModal(false)} title="Firma Fiyat Teklifi Ekle">
        <form onSubmit={handleCreateOffer} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Firma / Usta Adı</label>
            <input
              type="text"
              required
              value={offerForm.vendor_name}
              onChange={(e) => setOfferForm({ ...offerForm, vendor_name: e.target.value })}
              placeholder="Örn: Mavi Asansör Ltd. Şti."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Teklif Tutarı (TL)</label>
            <input
              type="number"
              required
              min={1}
              value={offerForm.amount}
              onChange={(e) => setOfferForm({ ...offerForm, amount: Number(e.target.value) })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Teklif Detayları</label>
            <textarea
              rows={2}
              value={offerForm.details}
              onChange={(e) => setOfferForm({ ...offerForm, details: e.target.value })}
              placeholder="Parça değişimi, işçilik ve garanti şartları..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div className="pt-2 flex justify-end space-x-2">
            <button
              type="button"
              onClick={() => setShowAddOfferModal(false)}
              className="px-4 py-2.5 bg-slate-100 text-slate-700 text-xs font-semibold rounded-xl hover:bg-slate-200"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={offerLoading}
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-bold rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {offerLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Teklifi Kaydet</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
