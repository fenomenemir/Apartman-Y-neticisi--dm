import React, { useState, useEffect } from 'react';
import {
  Building,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User,
  Phone,
  Eye,
  Edit2,
  Loader2,
  FileText,
  Vote,
  MessageSquare,
  DollarSign
} from 'lucide-react';
import { Unit, MonthlyDue, Payment, RequestItem, UserRole } from '../types';
import { api } from '../services/api';
import { Modal } from '../components/Modal';

interface UnitsProps {
  role: UserRole;
}

export const Units: React.FC<UnitsProps> = ({ role }) => {
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [unitDetailData, setUnitDetailData] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [addFormData, setAddFormData] = useState<Partial<Unit>>({
    unit_number: 13,
    floor: 7,
    resident_type: 'owner',
    owner_name: '',
    owner_phone: '',
    tenant_name: '',
    tenant_phone: '',
    resident_count: 2,
    custom_due: undefined,
    notes: ''
  });
  const [addLoading, setAddLoading] = useState(false);

  useEffect(() => {
    fetchUnits();
  }, []);

  const fetchUnits = async () => {
    setLoading(true);
    try {
      const data = await api.getUnits();
      setUnits(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenDetail = async (unitId: string) => {
    setSelectedUnitId(unitId);
    setDetailLoading(true);
    try {
      const data = await api.getUnitDetail(unitId);
      setUnitDetailData(data);
    } catch (e) {
      console.error(e);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true);
    try {
      await api.createUnit(addFormData);
      setShowAddModal(false);
      fetchUnits();
    } catch (err: any) {
      alert(err.message || 'Daire eklenirken bir hata oluştu.');
    } finally {
      setAddLoading(false);
    }
  };

  // Filter Logic
  const filteredUnits = units.filter((u) => {
    const matchesSearch =
      u.unit_number.toString().includes(searchQuery) ||
      u.owner_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (u.tenant_name && u.tenant_name.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    if (filterStatus === 'all') return true;
    if (filterStatus === 'paid') return u.current_due_status === 'paid';
    if (filterStatus === 'unpaid') return u.current_due_status === 'unpaid';
    if (filterStatus === 'overdue') return u.current_due_status === 'overdue';
    if (filterStatus === 'pending') return u.current_due_status === 'pending';
    if (filterStatus === 'empty') return u.resident_type === 'empty';
    if (filterStatus === 'tenant') return u.resident_type === 'tenant';
    if (filterStatus === 'owner') return u.resident_type === 'owner';

    return true;
  });

  const isAdmin = role === 'admin';

  return (
    <div className="space-y-6">
      {/* Top Title & Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Apartman Daireleri</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Daire sakinleri, mülkiyet durumu ve güncel aidat borç durumları.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center space-x-2 px-4 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            <span>Yeni Daire Ekle</span>
          </button>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="p-4 bg-white rounded-2xl border border-slate-100 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Daire No, Malik veya Kiracı Adı ile ara..."
            className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
        </div>

        {/* Status Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto text-xs">
          {[
            { id: 'all', label: 'Tümü' },
            { id: 'paid', label: 'Ödedi' },
            { id: 'unpaid', label: 'Ödemedi' },
            { id: 'overdue', label: 'Gecikmiş Borç' },
            { id: 'pending', label: 'Dekont Onayı Bekliyor' },
            { id: 'owner', label: 'Ev Sahibi' },
            { id: 'tenant', label: 'Kiracı' },
            { id: 'empty', label: 'Boş' }
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => setFilterStatus(f.id)}
              className={`px-3 py-1.5 rounded-xl font-medium transition-colors ${
                filterStatus === f.id
                  ? 'bg-slate-900 text-white font-semibold'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Units Grid */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Daire kartları yükleniyor...</span>
        </div>
      ) : filteredUnits.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <Building className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Aranan kriterlere uygun daire bulunamadı.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredUnits.map((u) => {
            let badgeClass = 'bg-slate-100 text-slate-600';
            let statusLabel = 'Ödenmedi';

            if (u.current_due_status === 'paid') {
              badgeClass = 'bg-emerald-100 text-emerald-800 border border-emerald-200';
              statusLabel = 'Aidat Ödendi';
            } else if (u.current_due_status === 'pending') {
              badgeClass = 'bg-amber-100 text-amber-800 border border-amber-200';
              statusLabel = 'Onay Bekliyor';
            } else if (u.current_due_status === 'overdue') {
              badgeClass = 'bg-rose-100 text-rose-800 border border-rose-200';
              statusLabel = 'Gecikmiş Borç';
            }

            const activeResidentName = u.tenant_name || u.owner_name || 'Boş Daire';
            const activePhone = u.tenant_phone || u.owner_phone;

            return (
              <div
                key={u.id}
                className="p-5 bg-white rounded-2xl border border-slate-100 shadow-xs hover:border-slate-300 transition-all space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <div className="flex items-center space-x-2">
                      <div className="w-8 h-8 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center">
                        {u.unit_number}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900">Daire {u.unit_number}</h4>
                        <p className="text-[10px] text-slate-400">Kat: {u.floor}</p>
                      </div>
                    </div>

                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${badgeClass}`}>
                      {statusLabel}
                    </span>
                  </div>

                  <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center space-x-2">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800 truncate">{activeResidentName}</span>
                      <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                        {u.resident_type === 'tenant' ? 'Kiracı' : u.resident_type === 'owner' ? 'Malik' : 'Boş'}
                      </span>
                    </div>

                    {activePhone && (
                      <div className="flex items-center space-x-2 text-slate-500">
                        <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{activePhone}</span>
                      </div>
                    )}

                    {u.emergency_contact_name && (
                      <div className="pt-1.5 border-t border-dashed border-slate-100 flex items-start space-x-2 text-[11px] text-amber-800 bg-amber-50/60 p-2 rounded-xl">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold block">Acil Durum İrtibatı:</span>
                          <span>{u.emergency_contact_name} {u.emergency_contact_relation ? `(${u.emergency_contact_relation})` : ''}</span>
                          <span className="block font-mono text-[10px] text-amber-900">{u.emergency_contact_phone}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 block">Toplam Borç</span>
                    <span className={`text-xs font-bold ${u.total_debt && u.total_debt > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {u.total_debt ? `${(u.total_debt ?? 0).toLocaleString('tr-TR')} TL` : '0 TL'}
                    </span>
                  </div>

                  <button
                    onClick={() => handleOpenDetail(u.id)}
                    className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl text-xs font-semibold transition-colors flex items-center space-x-1"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                    <span>Detay</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Unit Detail Modal */}
      <Modal
        isOpen={!!selectedUnitId}
        onClose={() => {
          setSelectedUnitId(null);
          setUnitDetailData(null);
        }}
        title={`Daire ${unitDetailData?.unit?.unit_number || ''} Detay Kartı`}
      >
        {detailLoading || !unitDetailData ? (
          <div className="flex items-center justify-center p-8 text-slate-500 space-x-2">
            <Loader2 className="w-5 h-5 animate-spin text-slate-800" />
            <span className="text-xs">Daire detayları yükleniyor...</span>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Resident Info Block */}
            <div className="grid grid-cols-2 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs">
              <div>
                <span className="text-slate-400 block font-medium">Kat Malik Adı</span>
                <span className="font-bold text-slate-800">{unitDetailData.unit.owner_name}</span>
                <span className="block text-[11px] text-slate-500">{unitDetailData.unit.owner_phone}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-medium">Kiracı Adı</span>
                <span className="font-bold text-slate-800">{unitDetailData.unit.tenant_name || 'Yok (Malik Oturuyor)'}</span>
                <span className="block text-[11px] text-slate-500">{unitDetailData.unit.tenant_phone || ''}</span>
              </div>
            </div>

            {/* Emergency Contact Block */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl text-xs space-y-1">
              <span className="text-amber-800 font-extrabold uppercase tracking-wider flex items-center space-x-1.5">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Acil Durumda Ulaşılacak İrtibat Bilgileri</span>
              </span>
              {unitDetailData.unit.emergency_contact_name ? (
                <div className="grid grid-cols-3 gap-2 pt-1 text-slate-800">
                  <div>
                    <span className="text-slate-400 text-[10px] block">İrtibat Kişisi:</span>
                    <span className="font-bold">{unitDetailData.unit.emergency_contact_name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Telefon:</span>
                    <span className="font-mono font-bold">{unitDetailData.unit.emergency_contact_phone}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 text-[10px] block">Yakınlık Derecesi:</span>
                    <span className="font-bold">{unitDetailData.unit.emergency_contact_relation || 'Yakını'}</span>
                  </div>
                </div>
              ) : (
                <p className="text-slate-500 italic text-[11px]">Acil durum irtibat bilgisi girilmemiştir.</p>
              )}
            </div>

            {/* Dues History Table */}
            <div className="space-y-2">
              <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center space-x-1.5">
                <FileText className="w-4 h-4 text-emerald-600" />
                <span>Aylık Aidat Ödeme Geçmişi</span>
              </h4>

              <div className="overflow-x-auto rounded-xl border border-slate-100">
                <table className="w-full text-xs text-left text-slate-700">
                  <thead className="bg-slate-50 font-semibold text-slate-600 border-b border-slate-100">
                    <tr>
                      <th className="p-2.5">Dönem</th>
                      <th className="p-2.5">Tutar</th>
                      <th className="p-2.5">Ödenen</th>
                      <th className="p-2.5">Kalan</th>
                      <th className="p-2.5">Durum</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {unitDetailData.dues.map((d: MonthlyDue) => (
                      <tr key={d.id}>
                        <td className="p-2.5 font-bold">{d.month_year}</td>
                        <td className="p-2.5">{d.amount} TL</td>
                        <td className="p-2.5 text-emerald-600 font-semibold">{d.paid_amount} TL</td>
                        <td className="p-2.5 text-rose-600 font-semibold">{d.remaining_amount} TL</td>
                        <td className="p-2.5">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              d.status === 'paid'
                                ? 'bg-emerald-100 text-emerald-800'
                                : d.status === 'pending'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
                            }`}
                          >
                            {d.status === 'paid' ? 'Ödendi' : d.status === 'pending' ? 'Onay Bekliyor' : 'Borçlu'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Add New Unit Modal */}
      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Yeni Daire Ekle">
        <form onSubmit={handleCreateUnit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Daire Numarası</label>
              <input
                type="number"
                required
                value={addFormData.unit_number}
                onChange={(e) => setAddFormData({ ...addFormData, unit_number: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bulunduğu Kat</label>
              <input
                type="number"
                required
                value={addFormData.floor}
                onChange={(e) => setAddFormData({ ...addFormData, floor: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kullanım Durumu</label>
              <select
                value={addFormData.resident_type}
                onChange={(e) => setAddFormData({ ...addFormData, resident_type: e.target.value as any })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              >
                <option value="owner">Ev Sahibi (Malik) Oturuyor</option>
                <option value="tenant">Kiracı Oturuyor</option>
                <option value="empty">Boş Daire</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Ev Sahibi (Malik) Adı</label>
              <input
                type="text"
                required
                value={addFormData.owner_name}
                onChange={(e) => setAddFormData({ ...addFormData, owner_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Malik Telefon</label>
              <input
                type="text"
                required
                value={addFormData.owner_phone}
                onChange={(e) => setAddFormData({ ...addFormData, owner_phone: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-slate-900 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Kiracı Adı (Varsa)</label>
              <input
                type="text"
                value={addFormData.tenant_name}
                onChange={(e) => setAddFormData({ ...addFormData, tenant_name: e.target.value })}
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
              className="px-5 py-2.5 bg-slate-900 text-white text-xs font-semibold rounded-xl hover:bg-slate-800 transition-colors flex items-center space-x-1.5"
            >
              {addLoading ? <Loader2 className="w-4 h-4 animate-spin text-emerald-400" /> : <span>Daire Kaydet</span>}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
