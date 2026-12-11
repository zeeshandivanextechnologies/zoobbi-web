import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../context/AppContext';
import { API_BASE_URL } from '../utils/imageUtils';
import {
  ArrowLeft, Bell, BellOff, ShoppingBag, Star, Tag, Megaphone,
  Check, CheckCheck, Trash2, Gift, Heart,
} from 'lucide-react';

type NotifCategory = 'all' | 'orders' | 'offers' | 'system';

interface AppNotification {
  id: string;
  type: 'order' | 'offer' | 'review' | 'promo' | 'system' | 'follow';
  title: string;
  body: string;
  time: string;
  read: boolean;
  icon: 'bag' | 'star' | 'tag' | 'bell' | 'megaphone' | 'gift' | 'heart';
  businessId?: string;
  action?: { label: string; view: string };
}

function formatRelativeTime(dateStr?: string): string {
  if (!dateStr) return 'Recently';
  const parsed = Date.parse(dateStr);
  if (isNaN(parsed)) return dateStr;
  const diffSec = Math.max(0, Math.floor((Date.now() - parsed) / 1000));
  if (diffSec < 60) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} hr ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function mapApiNotification(raw: any): AppNotification {
  const rawType = String(raw.type || '').toLowerCase();
  const title = raw.title || 'Zoobbi Update';
  const body = raw.message || raw.body || '';
  const combined = `${title} ${body} ${rawType}`.toLowerCase();

  let type: AppNotification['type'] = 'system';
  let icon: AppNotification['icon'] = 'bell';
  let action: AppNotification['action'] | undefined;

  if (combined.includes('order') || combined.includes('pickup') || combined.includes('refund')) {
    type = 'order';
    icon = 'bag';
  } else if (combined.includes('lto') || combined.includes('exclusive') || combined.includes('deal') || combined.includes('offer')) {
    type = 'offer';
    icon = 'tag';
    action = { label: 'View Deals', view: 'lto' };
  } else if (combined.includes('review') || combined.includes('rating')) {
    type = 'review';
    icon = 'star';
  } else if (combined.includes('cashback') || combined.includes('promo') || combined.includes('gift') || combined.includes('birthday')) {
    type = 'promo';
    icon = 'gift';
  } else if (combined.includes('follow') || raw.business) {
    type = 'follow';
    icon = 'heart';
    action = { label: 'View Business', view: 'restaurant-profile' };
  }

  return {
    id: raw._id || raw.id || `notif-${Math.random()}`,
    type,
    title,
    body,
    time: formatRelativeTime(raw.createdAt),
    read: Boolean(raw.isRead ?? raw.read),
    icon,
    businessId: typeof raw.business === 'string' ? raw.business : (raw.business?._id || raw.business?.id),
    action,
  };
}

const ICON_MAP: Record<AppNotification['icon'], React.FC<{ className?: string }>> = {
  bag: ShoppingBag,
  star: Star,
  tag: Tag,
  bell: Bell,
  megaphone: Megaphone,
  gift: Gift,
  heart: Heart,
};

const ICON_COLOR: Record<AppNotification['type'], string> = {
  order: 'bg-blue-100 text-blue-600',
  offer: 'bg-amber-100 text-amber-600',
  review: 'bg-purple-100 text-purple-600',
  promo: 'bg-rose-100 text-rose-500',
  system: 'bg-gray-100 text-gray-500',
  follow: 'bg-emerald-100 text-emerald-600',
};

const CATEGORY_FILTER: Record<NotifCategory, AppNotification['type'][]> = {
  all: ['order', 'offer', 'review', 'promo', 'system', 'follow'],
  orders: ['order'],
  offers: ['offer', 'promo'],
  system: ['system', 'review', 'follow'],
};

export const NotificationsView: React.FC = () => {
  const { setCurrentView, setSelectedRestaurantId, token, isLoggedIn, showToast } = useApp();
  const [notifs, setNotifs] = useState<AppNotification[]>([]);
  const [, setLoading] = useState<boolean>(false);
  const [category, setCategory] = useState<NotifCategory>('all');
  const [notifEnabled, setNotifEnabled] = useState(true);

  const fetchNotifications = useCallback(async () => {
    const activeToken = token || localStorage.getItem('zoobbi_token');
    if (!activeToken) {
      setNotifs([]);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/users/notifications`, {
        headers: { 'Authorization': `Bearer ${activeToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data) ? data : (data.notifications || []);
        setNotifs(list.map(mapApiNotification));
      }
    } catch (e) {
      console.warn('Error fetching notifications:', e);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications, isLoggedIn]);

  const unreadCount = notifs.filter(n => !n.read).length;
  const filtered = notifs.filter(n => CATEGORY_FILTER[category].includes(n.type));

  const markRead = async (id: string) => {
    setNotifs(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    const activeToken = token || localStorage.getItem('zoobbi_token');
    if (activeToken) {
      try {
        await fetch(`${API_BASE_URL}/users/notifications/${id}/read`, {
          method: 'PUT',
          headers: { 'Authorization': `Bearer ${activeToken}` }
        });
      } catch (e) {
        console.warn('Failed to mark notification read:', e);
      }
    }
  };

  const markAllRead = async () => {
    const unreadIds = notifs.filter(n => !n.read).map(n => n.id);
    setNotifs(prev => prev.map(n => ({ ...n, read: true })));
    const activeToken = token || localStorage.getItem('zoobbi_token');
    if (activeToken && unreadIds.length > 0) {
      await Promise.all(
        unreadIds.map(id =>
          fetch(`${API_BASE_URL}/users/notifications/${id}/read`, {
            method: 'PUT',
            headers: { 'Authorization': `Bearer ${activeToken}` }
          }).catch(() => null)
        )
      );
    }
    showToast('All notifications marked as read');
  };

  const deleteNotif = (id: string) =>
    setNotifs(prev => prev.filter(n => n.id !== id));

  const clearAll = () => {
    setNotifs([]);
    showToast('All notifications cleared');
  };

  const categories: { id: NotifCategory; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'orders', label: 'Orders' },
    { id: 'offers', label: 'Offers' },
    { id: 'system', label: 'Activity' },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 text-gray-800">
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 bg-[#f8fafb] px-5 pt-5 pb-3 border-b border-gray-100 shadow-[0_2px_8px_rgba(0,0,0,0.04)]">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setCurrentView('profile')}
              className="w-9 h-9 rounded-full bg-white border border-gray-100 text-gray-700 flex items-center justify-center shadow-sm cursor-pointer hover:bg-gray-50 active:scale-95 transition-all"
              aria-label="Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div>
              <h1 className="text-xl font-extrabold text-[#002124] tracking-tight leading-none">
                Notifications
              </h1>
              {unreadCount > 0 && (
                <p className="text-[11px] text-[#0e373b] font-bold mt-0.5">
                  {unreadCount} unread
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                className="flex items-center gap-1.5 text-[11px] font-bold text-[#0e373b] bg-[#0e373b]/8 hover:bg-[#0e373b]/15 px-3 py-1.5 rounded-full cursor-pointer transition-all"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
            {notifs.length > 0 && (
              <button
                onClick={clearAll}
                className="w-8 h-8 rounded-full bg-red-50 text-red-400 hover:bg-red-100 hover:text-red-500 flex items-center justify-center cursor-pointer transition-all active:scale-95"
                title="Clear all"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Category Pills */}
        <div className="flex gap-2 overflow-x-auto no-scrollbar">
          {categories.map(c => (
            <button
              key={c.id}
              onClick={() => setCategory(c.id)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-all shrink-0 ${
                category === c.id
                  ? 'bg-[#0e373b] text-white shadow-sm'
                  : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
              }`}
            >
              {c.label}
              {c.id === 'all' && unreadCount > 0 && (
                <span className="ml-1.5 bg-red-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Push Notifications Toggle */}
      <div className="mx-5 mt-4 mb-3 bg-white rounded-2xl border border-gray-100 shadow-sm px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {notifEnabled
            ? <Bell className="w-4 h-4 text-[#0e373b]" />
            : <BellOff className="w-4 h-4 text-gray-400" />}
          <div>
            <p className="text-xs font-extrabold text-gray-900">Push Notifications</p>
            <p className="text-[10px] text-gray-400 font-medium">
              {notifEnabled ? 'You\'ll receive real-time alerts' : 'Notifications are paused'}
            </p>
          </div>
        </div>
        <button
          onClick={() => setNotifEnabled(v => !v)}
          className={`relative w-11 h-6 rounded-full transition-colors duration-300 cursor-pointer ${
            notifEnabled ? 'bg-[#0e373b]' : 'bg-gray-300'
          }`}
        >
          <span
            className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform duration-300 ${
              notifEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>

      {/* Notifications List */}
      <div className="px-5 space-y-2.5">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
              <BellOff className="w-7 h-7 text-gray-400" />
            </div>
            <p className="text-sm font-extrabold text-gray-700">No notifications yet</p>
            <p className="text-xs text-gray-400 mt-1 max-w-[200px]">
              We'll let you know about orders, deals, and activity here.
            </p>
          </div>
        ) : (
          filtered.map(notif => {
            const Icon = ICON_MAP[notif.icon];
            return (
              <div
                key={notif.id}
                onClick={() => markRead(notif.id)}
                className={`relative bg-white rounded-2xl border shadow-sm px-4 py-3.5 cursor-pointer transition-all hover:shadow-md active:scale-[0.99] ${
                  notif.read ? 'border-gray-100' : 'border-[#0e373b]/20 ring-1 ring-[#0e373b]/10'
                }`}
              >
                {/* Unread dot */}
                {!notif.read && (
                  <span className="absolute top-3.5 right-3.5 w-2 h-2 rounded-full bg-[#0e373b] animate-pulse" />
                )}

                <div className="flex items-start gap-3">
                  {/* Icon bubble */}
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${ICON_COLOR[notif.type]}`}>
                    <Icon className="w-5 h-5" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <p className={`text-xs leading-snug ${notif.read ? 'font-semibold text-gray-800' : 'font-extrabold text-gray-900'}`}>
                        {notif.title}
                      </p>
                      <span className="text-[10px] text-gray-400 font-medium whitespace-nowrap shrink-0">{notif.time}</span>
                    </div>

                    <p className="text-[11px] text-gray-500 font-medium mt-0.5 leading-relaxed line-clamp-2">
                      {notif.body}
                    </p>

                    {notif.action && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          markRead(notif.id);
                          if (notif.businessId) {
                            setSelectedRestaurantId(notif.businessId);
                          }
                          setCurrentView(notif.action!.view as any);
                        }}
                        className="mt-2 text-[11px] font-bold text-[#0e373b] bg-[#0e373b]/8 hover:bg-[#0e373b]/15 px-3 py-1 rounded-full cursor-pointer transition-all"
                      >
                        {notif.action.label} →
                      </button>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-1.5 shrink-0">
                    {!notif.read && (
                      <button
                        onClick={e => { e.stopPropagation(); markRead(notif.id); }}
                        className="w-7 h-7 rounded-full bg-[#0e373b]/8 text-[#0e373b] hover:bg-[#0e373b]/20 flex items-center justify-center cursor-pointer transition-all"
                        title="Mark as read"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={e => { e.stopPropagation(); deleteNotif(notif.id); }}
                      className="w-7 h-7 rounded-full bg-red-50 text-red-400 hover:bg-red-100 flex items-center justify-center cursor-pointer transition-all"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
