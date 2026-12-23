import React, { useState, useEffect, useRef, useCallback } from 'react';
import { router, usePage } from '@inertiajs/react';
import Sidebar from '../Components/Sidebar';
import Topbar from '../Components/Topbar';
import ToastContainer from '../Components/Toast';
import { useToast } from '../Contexts/ToastContext';
import { NotificationProvider } from '../Contexts/NotificationContext';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'iav_sidebar_collapsed';

function readSavedSidebarCollapsed() {
    if (typeof window === 'undefined') {
        return false;
    }

    try {
        return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === 'true';
    } catch {
        return false;
    }
}

function saveSidebarCollapsed(isCollapsed) {
    if (typeof window === 'undefined') {
        return;
    }

    try {
        window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, String(Boolean(isCollapsed)));
    } catch {
        // Ignore storage write errors (e.g. private browsing restrictions).
    }
}

export default function AuthenticatedLayout({ children }) {
    const [isMobile, setIsMobile] = useState(() =>
        typeof window !== 'undefined' ? window.innerWidth < 1024 : false
    );
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => readSavedSidebarCollapsed());
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const isSidebarOpen = isMobile ? isMobileMenuOpen : !isSidebarCollapsed;

    const handleSetSidebarOpen = useCallback((valueOrUpdater) => {
        if (typeof window !== 'undefined' && window.innerWidth < 1024) {
            setIsMobileMenuOpen((prev) =>
                typeof valueOrUpdater === 'function' ? valueOrUpdater(prev) : Boolean(valueOrUpdater)
            );
            return;
        }

        setIsSidebarCollapsed((prevCollapsed) => {
            const currentOpen = !prevCollapsed;
            const nextOpen =
                typeof valueOrUpdater === 'function' ? valueOrUpdater(currentOpen) : Boolean(valueOrUpdater);
            const nextCollapsed = !nextOpen;
            saveSidebarCollapsed(nextCollapsed);
            return nextCollapsed;
        });
    }, []);
    const { flash, notifications } = usePage().props;
    const { showToast, showNotificationToast } = useToast();
    const prevUnreadCountRef = useRef(notifications?.unread_count ?? null);

    useEffect(() => {
        if (flash?.success) showToast('success', flash.success);
        if (flash?.error) showToast('error', flash.error);
        if (flash?.warning) showToast('warning', flash.warning);
    }, [flash]);

    useEffect(() => {
        const currentUnread = notifications?.unread_count ?? 0;
        const prevUnread = prevUnreadCountRef.current;

        if (prevUnread !== null && currentUnread > prevUnread) {
            const latestUnread = notifications?.recent?.find((item) => !item.read_at) || notifications?.recent?.[0];
            if (latestUnread) {
                showNotificationToast(latestUnread);
            }
        }

        prevUnreadCountRef.current = currentUnread;
    }, [notifications?.unread_count]);

    useEffect(() => {
        const reloadNotifications = () => {
            if (document.visibilityState === 'visible') {
                router.reload({
                    only: ['notifications'],
                    preserveState: true,
                    preserveScroll: true,
                    showProgress: false,
                });
            }
        };

        const intervalId = setInterval(reloadNotifications, 45000);
        window.addEventListener('focus', reloadNotifications);

        return () => {
            clearInterval(intervalId);
            window.removeEventListener('focus', reloadNotifications);
        };
    }, []);

    useEffect(() => {
        const checkMobile = () => {
            const mobile = window.innerWidth < 1024;
            setIsMobile(mobile);
            if (mobile) {
                setIsMobileMenuOpen(false);
            }
        };

        window.addEventListener('resize', checkMobile);
        return () => window.removeEventListener('resize', checkMobile);
    }, []);

    const mainMargin = isMobile ? 'ml-0' : (isSidebarOpen ? 'ml-64' : 'ml-20');

    return (
        <NotificationProvider>
            <div className="flex h-screen overflow-hidden bg-surface-50 dark:bg-surface-950 text-slate-800 dark:text-slate-200 font-sans antialiased selection:bg-brand-100 selection:text-brand-900 transition-colors duration-300">
                <Sidebar 
                    isSidebarOpen={isSidebarOpen} 
                    isMobile={isMobile} 
                    setIsSidebarOpen={handleSetSidebarOpen} 
                />

                <div className={`flex-1 flex flex-col h-screen overflow-hidden transition-all duration-300 ${mainMargin}`}>
                    <Topbar 
                        isSidebarOpen={isSidebarOpen} 
                        setIsSidebarOpen={handleSetSidebarOpen} 
                    />

                    <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 lg:p-8 space-y-6">
                        {children}
                    </main>
                </div>
                
                <ToastContainer />
            </div>
        </NotificationProvider>
    );
}
