import React, { useEffect, useRef, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import clsx from 'clsx';
import NotificationItem from './NotificationItem';
import { isDevEnvironment } from '../../utils/env';

export default function NotificationBellDropdown() {
    const { props } = usePage();
    const { notifications } = props;
    const isDev = isDevEnvironment(props);
    const unreadCount = notifications?.unread_count ?? 0;
    const recentItems = notifications?.recent ?? [];

    const [isOpen, setIsOpen] = useState(false);
    const [activeFilter, setActiveFilter] = useState('all');
    const dropdownRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        }
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    const filteredItems = activeFilter === 'unread'
        ? recentItems.filter((item) => !item.read_at)
        : recentItems;

    const badgeText = unreadCount > 99 ? '99+' : unreadCount;

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                aria-label="Buka Notifikasi"
                onClick={() => setIsOpen((prev) => !prev)}
                className={clsx(
                    'relative p-2.5 text-slate-500 hover:text-brand-600 dark:text-slate-400 dark:hover:text-brand-400 transition-colors rounded-xl border min-h-[42px] min-w-[42px] flex items-center justify-center',
                    isDev
                        ? 'bg-white/80 dark:bg-indigo-900/70 hover:bg-white dark:hover:bg-indigo-900 border-indigo-300 dark:border-indigo-700'
                        : 'bg-surface-50 dark:bg-surface-800 hover:bg-surface-100 dark:hover:bg-surface-700 border-surface-200 dark:border-surface-600'
                )}
            >
                <i className="ph-duotone ph-bell text-xl"></i>
                {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1.5 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-surface-800">
                        {badgeText}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="fixed sm:absolute left-4 right-4 sm:left-auto sm:right-0 top-[4.5rem] sm:top-auto sm:mt-3 sm:w-[440px] bg-white dark:bg-surface-800 rounded-xl shadow-xl border border-surface-200 dark:border-surface-700 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-surface-100 dark:border-surface-700 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <h3 className="text-sm font-bold text-slate-800 dark:text-white">Notifikasi</h3>
                                {unreadCount > 0 ? (
                                    <span className="px-2 py-0.5 rounded-md bg-brand-100 text-brand-700 dark:bg-brand-500/20 dark:text-brand-300 text-xs font-semibold">
                                        {unreadCount} belum dibaca
                                    </span>
                                ) : (
                                    <span className="text-xs text-slate-400 dark:text-slate-400">Semua terbaca</span>
                                )}
                            </div>
                            {unreadCount > 0 && (
                                <button
                                    type="button"
                                    onClick={handleMarkAllRead}
                                    className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline py-1"
                                >
                                    Tandai semua dibaca
                                </button>
                            )}
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => setActiveFilter('all')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                                    activeFilter === 'all'
                                        ? 'bg-brand-600 text-white'
                                        : 'bg-surface-100 dark:bg-surface-700 text-slate-600 dark:text-slate-300 hover:bg-surface-200 dark:hover:bg-surface-600'
                                }`}
                            >
                                Semua ({recentItems.length})
                            </button>
                            <button
                                type="button"
                                onClick={() => setActiveFilter('unread')}
                                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                                    activeFilter === 'unread'
                                        ? 'bg-brand-600 text-white'
                                        : 'bg-surface-100 dark:bg-surface-700 text-slate-600 dark:text-slate-300 hover:bg-surface-200 dark:hover:bg-surface-600'
                                }`}
                            >
                                Belum Dibaca ({unreadCount})
                            </button>
                        </div>
                    </div>

                    <div className="max-h-[65vh] sm:max-h-[420px] overflow-y-auto divide-y divide-surface-100 dark:divide-surface-700">
                        {filteredItems.length > 0 ? (
                            filteredItems.map((item) => (
                                <NotificationItem
                                    key={item.id}
                                    notification={item}
                                    compact
                                    onAfterNavigate={() => setIsOpen(false)}
                                />
                            ))
                        ) : (
                            <div className="px-6 py-10 text-center">
                                <i className="ph-duotone ph-bell-slash text-3xl text-slate-300 dark:text-slate-600 mb-2"></i>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    {activeFilter === 'unread'
                                        ? 'Tidak ada notifikasi yang belum dibaca.'
                                        : 'Belum ada notifikasi.'}
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="px-4 py-2.5 bg-surface-50 dark:bg-surface-900/60 border-t border-surface-100 dark:border-surface-700 flex items-center justify-between gap-3">
                        <Link
                            href="/notifications"
                            onClick={() => setIsOpen(false)}
                            className="text-xs font-semibold text-brand-600 dark:text-brand-400 hover:underline py-1"
                        >
                            Lihat Semua Notifikasi
                        </Link>
                        <Link
                            href="/notifications?tab=preferences"
                            onClick={() => setIsOpen(false)}
                            className="text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 py-1"
                        >
                            Pengaturan Kanal
                        </Link>
                    </div>
                </div>
            )}
        </div>
    );
}
