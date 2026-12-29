import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { usePage } from '@inertiajs/react';
import { useToast } from './ToastContext';

const NotificationContext = createContext(null);
const POLL_INTERVAL_MS = 60000;

export function useNotifications() {
    return useContext(NotificationContext);
}

export function NotificationProvider({ children }) {
    const { notifications } = usePage().props;
    const { showNotificationToast } = useToast();
    const [unreadCount, setUnreadCount] = useState(notifications?.unread_count ?? 0);
    const [recentItems, setRecentItems] = useState(notifications?.recent ?? []);
    const pendingSyncRef = useRef(0);
    const prevUnreadCountRef = useRef(notifications?.unread_count ?? null);

    const applySummary = useCallback((summary) => {
        if (!summary || pendingSyncRef.current > 0) {
            return;
        }

        const nextUnread = summary.unread_count ?? 0;
        const nextRecent = Array.isArray(summary.recent) ? summary.recent : [];
        const prevUnread = prevUnreadCountRef.current;

        if (prevUnread !== null && nextUnread > prevUnread) {
            const latestUnread = nextRecent.find((item) => !item.read_at) || nextRecent[0];
            if (latestUnread) {
                showNotificationToast(latestUnread);
            }
        }

        prevUnreadCountRef.current = nextUnread;
        setUnreadCount(nextUnread);
        setRecentItems(nextRecent);
    }, [showNotificationToast]);

    useEffect(() => {
        applySummary(notifications);
    }, [notifications, applySummary]);

    useEffect(() => {
        if (typeof window === 'undefined' || !window.axios) {
            return undefined;
        }

        let isMounted = true;
        let inFlight = false;

        const fetchSummary = async () => {
            if (!isMounted || inFlight || pendingSyncRef.current > 0 || document.visibilityState !== 'visible') {
                return;
            }

            inFlight = true;
            try {
                const response = await window.axios.get('/notifications/summary');
                if (isMounted && response?.data) {
                    applySummary(response.data);
                }
            } catch {
                // Abaikan error jaringan sementara saat polling notifikasi
            } finally {
                inFlight = false;
            }
        };

        const intervalId = setInterval(fetchSummary, POLL_INTERVAL_MS);

        return () => {
            isMounted = false;
            clearInterval(intervalId);
        };
    }, [applySummary]);

    const markAsRead = useCallback(async (id) => {
        if (!id) return false;

        const nowIso = new Date().toISOString();
        let wasUnread = false;

        setRecentItems((prev) =>
            prev.map((item) => {
                if (item.id === id && !item.read_at) {
                    wasUnread = true;
                    return { ...item, read_at: nowIso };
                }
                return item;
            })
        );

        if (wasUnread) {
            setUnreadCount((prev) => Math.max(0, prev - 1));
        }

        pendingSyncRef.current += 1;
        try {
            const response = await window.axios.post(`/notifications/${id}/read`);
            if (typeof response?.data?.unread_count === 'number') {
                setUnreadCount(response.data.unread_count);
            }
            return true;
        } catch {
            if (wasUnread) {
                setUnreadCount((prev) => prev + 1);
                setRecentItems((prev) =>
                    prev.map((item) => (item.id === id ? { ...item, read_at: null } : item))
                );
            }
            return false;
        } finally {
            pendingSyncRef.current = Math.max(0, pendingSyncRef.current - 1);
        }
    }, []);

    const markAllAsRead = useCallback(async () => {
        const nowIso = new Date().toISOString();
        const prevUnread = unreadCount;
        const prevItems = recentItems;

        setUnreadCount(0);
        setRecentItems((prev) => prev.map((item) => (item.read_at ? item : { ...item, read_at: nowIso })));

        pendingSyncRef.current += 1;
        try {
            await window.axios.post('/notifications/read-all');
            return true;
        } catch {
            setUnreadCount(prevUnread);
            setRecentItems(prevItems);
            return false;
        } finally {
            pendingSyncRef.current = Math.max(0, pendingSyncRef.current - 1);
        }
    }, [unreadCount, recentItems]);

    const deleteNotification = useCallback(async (id) => {
        if (!id) return false;

        const target = recentItems.find((item) => item.id === id);
        const prevItems = recentItems;
        const prevUnread = unreadCount;

        setRecentItems((prev) => prev.filter((item) => item.id !== id));
        if (target && !target.read_at) {
            setUnreadCount((prev) => Math.max(0, prev - 1));
        }

        pendingSyncRef.current += 1;
        try {
            const response = await window.axios.delete(`/notifications/${id}`);
            if (typeof response?.data?.unread_count === 'number') {
                setUnreadCount(response.data.unread_count);
            }
            return true;
        } catch {
            setRecentItems(prevItems);
            setUnreadCount(prevUnread);
            return false;
        } finally {
            pendingSyncRef.current = Math.max(0, pendingSyncRef.current - 1);
        }
    }, [recentItems, unreadCount]);

    const clearReadNotifications = useCallback(async () => {
        const prevItems = recentItems;
        setRecentItems((prev) => prev.filter((item) => !item.read_at));

        pendingSyncRef.current += 1;
        try {
            const response = await window.axios.delete('/notifications/read');
            if (typeof response?.data?.unread_count === 'number') {
                setUnreadCount(response.data.unread_count);
            }
            return true;
        } catch {
            setRecentItems(prevItems);
            return false;
        } finally {
            pendingSyncRef.current = Math.max(0, pendingSyncRef.current - 1);
        }
    }, [recentItems]);

    return (
        <NotificationContext.Provider
            value={{
                unreadCount,
                recentItems,
                markAsRead,
                markAllAsRead,
                deleteNotification,
                clearReadNotifications,
            }}
        >
            {children}
        </NotificationContext.Provider>
    );
}
