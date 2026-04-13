import { create } from 'zustand';
import { api } from '../lib/api';
import { endpoints } from '../lib/endpoints';
import type { Notification } from '../types';
import { useAuthStore } from './auth';
import { fetchEventSource } from '@microsoft/fetch-event-source';
import { toast } from 'sonner';

interface NotificationStore {
  notifications: Notification[];
  unreadCount: number;
  isLoading: boolean;
  isConnected: boolean;
  fetchNotifications: () => Promise<void>;
  fetchUnreadCount: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  initStream: () => void;
  stopStream: () => void;
}

const eventSourceUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000') + endpoints.notifications.stream;
let pollInterval: number | null = null;
let abortController: AbortController | null = null;
let reconnectAttempts = 0;

export const useNotificationStore = create<NotificationStore>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  isConnected: false,

  fetchNotifications: async () => {
    set({ isLoading: true });
    try {
      const res = await api.get(endpoints.notifications.list);
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || []);
      set({ notifications: data });
    } catch (err: any) {
      if (err?.statusCode === 404) {
        if (import.meta.env.DEV) console.error('[DEV] 404 on /notifications/me. Backend path mismatch!');
        toast.error('Unable to load notifications.');
      } else {
        console.error('Failed to fetch notifications', err);
      }
    } finally {
      set({ isLoading: false });
    }
  },

  fetchUnreadCount: async () => {
    try {
      const res = await api.get(endpoints.notifications.unreadCount);
      const count = typeof res.data === 'number' ? res.data : (res.data?.count || 0);
      set({ unreadCount: count });
    } catch (err: any) {
      if (err?.statusCode === 404) {
        if (import.meta.env.DEV) console.error('[DEV] 404 on unread-count. Backend path mismatch!');
      } else {
        console.error('Failed to fetch unread count', err);
      }
    }
  },

  markAsRead: async (id: string) => {
    try {
      set((state) => ({
        notifications: state.notifications.map((n) =>
          n.id === id ? { ...n, isRead: true } : n
        ),
        unreadCount: Math.max(0, state.unreadCount - 1),
      }));
      await api.patch(endpoints.notifications.markRead(id));
    } catch (err) {
      get().fetchNotifications();
      get().fetchUnreadCount();
      console.error('Failed to mark as read', err);
    }
  },

  markAllAsRead: async () => {
    try {
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, isRead: true })),
        unreadCount: 0,
      }));
      await api.patch(endpoints.notifications.markAllRead);
      get().fetchNotifications();
      get().fetchUnreadCount();
    } catch (err) {
      get().fetchNotifications();
      get().fetchUnreadCount();
      console.error('Failed to mark all as read', err);
    }
  },

  initStream: () => {
    get().stopStream();

    const token = localStorage.getItem('auth_token');
    if (!token) return;

    abortController = new AbortController();

    const connectSSE = () => {
      fetchEventSource(eventSourceUrl, {
        method: 'GET',
        fetch: window.fetch, // Explicitly separate from Axios 30s timeout logic
        headers: {
          Authorization: `Bearer ${token}`
        },
        signal: abortController!.signal,
        async onopen(res) {
          if (import.meta.env.DEV) console.log('[DEV] SSE connected successfully.');
          if (res.status === 401 || res.status === 403) {
            useAuthStore.getState().logout();
            throw new Error('Unauthorized');
          }
          if (res.status === 404) {
            if (import.meta.env.DEV) console.error('[DEV] 404 on SSE stream. Path mismatch!');
            throw new Error('Not found');
          }
          if (res.ok && res.status === 200) {
            set({ isConnected: true });
            reconnectAttempts = 0;
            get().fetchNotifications();
            get().fetchUnreadCount();
          } else {
            throw new Error('Connection failed');
          }
        },
        onmessage(ev) {
          if (!ev.data) return;
          try {
            const newNotif = JSON.parse(ev.data) as Notification;
            set((state) => {
              if (state.notifications.find((n) => n.id === newNotif.id)) return state;
              return {
                notifications: [newNotif, ...state.notifications],
                unreadCount: state.unreadCount + 1,
              };
            });
          } catch (err) {
            console.error('Error parsing SSE message', err);
          }
        },
        onclose() {
          if (import.meta.env.DEV) console.log('[DEV] SSE disconnected by server.');
          throw new Error('Connection closed by server');
        },
        onerror(err) {
          if (err?.message === 'Unauthorized') throw err; // Stop retrying
          
          if (import.meta.env.DEV) console.error('[DEV] SSE Error/Disconnect', err);
          set({ isConnected: false });
          
          if (!pollInterval) {
            pollInterval = window.setInterval(() => {
              get().fetchNotifications();
              get().fetchUnreadCount();
            }, 30000);
          }
          
          const delay = Math.min(1000 * 2 ** reconnectAttempts, 30000);
          reconnectAttempts++;
          if (import.meta.env.DEV) console.log(`[DEV] Delaying SSE reconnect by ${delay}ms (Attempt ${reconnectAttempts})`);
          return delay; // fetchEventSource automatically retries after this timeout
        }
      }).catch((err) => {
         // Silently caught, auto-retry manages this unless aborted
      });
    };

    connectSSE();
  },

  stopStream: () => {
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
    if (pollInterval) {
      clearInterval(pollInterval);
      pollInterval = null;
    }
    set({ isConnected: false });
  },
}));
