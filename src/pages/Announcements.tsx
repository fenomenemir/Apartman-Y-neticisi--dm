import React, { useState, useEffect } from 'react';
import { Megaphone, Plus, AlertTriangle, FileText, Loader2, Calendar, Users, Paperclip } from 'lucide-react';
import { Announcement, UserRole } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface AnnouncementsProps {
  role: UserRole;
}

export const Announcements: React.FC<AnnouncementsProps> = ({ role }) => {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Modal State
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<Partial<Announcement>>({
    title: '',
    category: 'Genel',
    is_urgent: false,
    content: '',
    target_audience: 'all',
    attachment_url: ''
  });
  const [addLoading, setAddLoading] = useState(false);

  useEffect(() => {
    fetchAnnouncements();
  }, []);

  const fetchAnnouncements = async () => {
    setLoading(true);
    try {
      const data = await api.getAnnouncements();
      setAnnouncements(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await api.createAnnouncement(addForm);
      setShowAddModal(false);
      fetchAnnouncements();
    } catch (err: any) {
      alert(err.message || 'Duyuru yayınlanırken hata oluştu.');
    } finally {
      setAddLoading(false);
    }
  };

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Yönetim Duyuruları & Bildirimler</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Apartman genel kuralları, periyodik bakımlar, su/elektrik kesintileri ve toplantı çağrıları.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Yeni Duyuru Yayınla</span>
          </button>
        )}
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Duyurular yükleniyor...</span>
        </div>
      ) : announcements.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <Megaphone className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Yayınlanmış duyuru bulunmuyor.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((ann) => (
            <div
              key={ann.id}
              className={`p-6 rounded-2xl border transition-all space-y-3 ${
                ann.is_urgent
                  ? 'bg-rose-50/60 border-rose-200 shadow-sm'
                  : 'bg-white border-slate-100 shadow-xs'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {ann.is_urgent && (
                    <span className="px-2.5 py-0.5 bg-rose-600 text-white font-bold text-[10px] rounded-full flex items-center space-x-1">
                      <AlertTriangle className="w-3 h-3 mr-0.5" /> Acil / Önemli
                    </span>
                  )}
                  <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 font-bold text-[10px] rounded-full uppercase">
                    {ann.category}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-slate-400">{ann.publish_date}</span>
              </div>

              <h3 className="text-base font-bold text-slate-900">{ann.title}</h3>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">{ann.content}</p>

              {ann.attachment_url && (
                <div className="pt-2">
                  <a
                    href={ann.attachment_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center space-x-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors"
                  >
                    <Paperclip className="w-3.5 h-3.5 text-slate-600" />
                    <span>Ekli Belgeyi / PDF İndir</span>
                  </a>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Add Announcement Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Yeni Duyuru Yayınla">
        <form onSubmit={handleCreateAnnouncement} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Duyuru Başlığı</label>
            <input
              type="text"
              required
              value={addForm.title}
              onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
              placeholder="Örn: 15 Eylül Salı Günü Asansör Periyodik Bakımı"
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
                <option value="Genel">Genel</option>
                <option value="Bakım / Onarım">Bakım / Onarım</option>
                <option value="Toplantı">Toplantı</option>
                <option value="Aidat / Finans">Aidat / Finans</option>
                <option value="Kesinti (Su/Elektrik)">Kesinti (Su/Elektrik)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Hedef Kitle</label>
              <select
                value={addForm.target_audience}
                onChange={(e) => setAddForm({ ...addForm, target_audience: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              >
                <option value="all">Tüm Daire Sakinleri</option>
                <option value="owners">Sadece Ev Sahipleri (Malikler)</option>
                <option value="tenants">Sadece Kiracılar</option>
              </select>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="is_urgent"
              checked={addForm.is_urgent}
              onChange={(e) => setAddForm({ ...addForm, is_urgent: e.target.checked })}
              className="rounded text-rose-600 focus:ring-rose-500"
            />
            <label htmlFor="is_urgent" className="text-xs font-semibold text-slate-800 cursor-pointer">
              Acil / Yüksek Öncelikli Duyuru (Özel Kırmızı Banner ile Gösterilir)
            </label>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Duyuru Metni</label>
            <textarea
              required
              rows={4}
              value={addForm.content}
              onChange={(e) => setAddForm({ ...addForm, content: e.target.value })}
              placeholder="Duyurunun detaylı metni..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <FileUpload
            label="Ek Belge veya Fotoğraf Yükle (Varsa)"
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
              {addLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Duyuruyu Yayınla</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
