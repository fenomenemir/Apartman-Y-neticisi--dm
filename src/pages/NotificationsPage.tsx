import React, { useState, useEffect } from 'react';
import { Bell, CheckCheck, Trash2, Loader2, Shield } from 'lucide-react';
import { NotificationItem } from '../types';
import { api } from '../services/api';

export const NotificationsPage: React.FC = () => {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    setLoading(true);
    try {
      const data = await api.getNotifications();
      setNotifications(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markNotificationsRead();
      setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Bildirim Merkezi</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Aidat hatırlatmaları, dekont onay/ret bilgileri ve duyuru bildirimleri.
          </p>
        </div>

        <button
          onClick={handleMarkAllRead}
          className="inline-flex items-center space-x-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-xl transition-colors"
        >
          <CheckCheck className="w-4 h-4 text-emerald-600" />
          <span>Tümünü Okundu İşaretle</span>
        </button>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center p-12 text-slate-500 space-x-2">
          <Loader2 className="w-6 h-6 animate-spin text-slate-800" />
          <span className="text-sm font-medium">Bildirimler yükleniyor...</span>
        </div>
      ) : notifications.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-2xl border border-slate-100 text-slate-400 space-y-2">
          <Bell className="w-8 h-8 mx-auto text-slate-300" />
          <p className="text-sm font-semibold">Henüz bir bildiriminiz yok.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 text-xs transition-colors flex items-start justify-between space-x-4 ${
                !n.is_read ? 'bg-emerald-50/40' : 'hover:bg-slate-50'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center space-x-2">
                  {!n.is_read && <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />}
                  <span className="font-bold text-slate-900 text-sm">{n.title}</span>
                </div>
                <p className="text-slate-600 leading-relaxed">{n.message}</p>
              </div>
              <span className="text-[10px] text-slate-400 shrink-0">{n.created_at}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
