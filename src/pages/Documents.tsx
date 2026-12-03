import React, { useState, useEffect } from 'react';
import { FolderOpen, Plus, FileText, Download, Search, Filter, Loader2, Shield } from 'lucide-react';
import { DocumentItem, UserRole } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';
import { FileUpload } from '../components/FileUpload';

interface DocumentsProps {
  role: UserRole;
}

export const Documents: React.FC<DocumentsProps> = ({ role }) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Add Document Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<Partial<DocumentItem>>({
    title: '',
    category: 'Karar Defteri',
    file_url: '',
    is_public: true,
    file_size: '1.2 MB',
    file_type: 'pdf'
  });
  const [addLoading, setAddLoading] = useState(false);

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const data = await api.getDocuments();
      setDocuments(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addForm.file_url) {
      alert('Lütfen bir dosya yükleyiniz.');
      return;
    }

    setAddLoading(true);
    try {
      await api.createDocument(addForm);
      setShowAddModal(false);
      fetchDocuments();
    } catch (err: any) {
      alert(err.message || 'Belge kaydedilirken hata oluştu.');
    } finally {
      setAddLoading(false);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (selectedCategory === 'all') return true;
    return doc.category === selectedCategory;
  });

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Apartman Belgeleri & Resmi Arşiv</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Karar defterleri, asansör ruhsatları, muayene raporları ve sigorta poliçeleri.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Yeni Belge / Arşiv Ekle</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Belge adı veya başlık ile ara..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        <div className="flex items-center space-x-1 text-xs overflow-x-auto">
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'Karar Defteri', label: 'Karar Defteri' },
            { id: 'Sözleşmeler', label: 'Sözleşmeler' },
            { id: 'Ruhsat ve Muayene', label: 'Ruhsat & Muayene' },
            { id: 'Sigorta', label: 'Sigorta' }
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl font-semibold transition-colors ${
                selectedCategory === cat.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Belgeler yükleniyor...</span>
        </div>
      ) : filteredDocs.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <FolderOpen className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Aranan kriterlere uygun arşiv belgesi bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocs.map((doc) => (
            <div
              key={doc.id}
              className="p-5 bg-white rounded-2xl border border-slate-100 shadow-xs hover:border-slate-300 transition-all space-y-3 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="px-2.5 py-0.5 bg-slate-100 text-slate-700 font-bold text-[10px] rounded-full uppercase">
                    {doc.category}
                  </span>
                  <span className="text-[10px] text-slate-400 font-medium">{doc.created_at}</span>
                </div>

                <div className="flex items-start space-x-3 mt-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-slate-600" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{doc.title}</h3>
                    <p className="text-[10px] text-slate-400 mt-0.5">Boyut: {doc.file_size || '1.2 MB'}</p>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] text-emerald-600 font-semibold flex items-center">
                  <Shield className="w-3 h-3 mr-0.5" /> Tüm Sakinlere Açık
                </span>

                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors inline-flex items-center space-x-1"
                >
                  <Download className="w-3.5 h-3.5 text-emerald-400" />
                  <span>İndir / Gör</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Document Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Yeni Arşiv Belgesi Yükle">
        <form onSubmit={handleCreateDocument} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Belge Başlığı</label>
            <input
              type="text"
              required
              value={addForm.title}
              onChange={(e) => setAddForm({ ...addForm, title: e.target.value })}
              placeholder="Örn: 2026 Yılı Genel Kurul Karar Defteri Sayfaları"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori</label>
            <select
              value={addForm.category}
              onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
            >
              <option value="Karar Defteri">Karar Defteri</option>
              <option value="Sözleşmeler">Sözleşmeler</option>
              <option value="Ruhsat ve Muayene">Ruhsat ve Muayene</option>
              <option value="Sigorta">Sigorta</option>
              <option value="Tüzük / Kurallar">Tüzük / Kurallar</option>
            </select>
          </div>

          <FileUpload
            label="Belge / PDF Dosyası Yükle"
            onUploadSuccess={(url, name) => setAddForm({ ...addForm, file_url: url, title: addForm.title || name })}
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
              {addLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Belgeyi Arşive Ekle</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
