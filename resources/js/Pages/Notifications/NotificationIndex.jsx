import React, { useEffect, useState } from 'react';
import { Head, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import Pagination from '@/Components/Pagination';
import NotificationItem from '@/Components/notifications/NotificationItem';
import NotificationPreferenceCard from '@/Components/notifications/NotificationPreferenceCard';
import { useNotifications } from '@/Contexts/NotificationContext';

function NotificationCenterContent({ items, filters, categories, preferences }) {
    const { notifications } = usePage().props;
    const notifContext = useNotifications();
    const unreadCount = notifContext?.unreadCount ?? notifications?.unread_count ?? 0;
    const activeTab = filters?.tab === 'preferences' ? 'preferences' : 'list';

    const [localItems, setLocalItems] = useState(items?.data || []);

    useEffect(() => {
        setLocalItems(items?.data || []);
    }, [items?.data]);

    const updateQuery = (patch) => {
        router.get(
            '/notifications',
            {
                status: filters?.status || 'all',
                category: filters?.category || 'all',
                tab: activeTab,
                ...patch,
            },
            { preserveState: true, preserveScroll: true }
        );
    };

    const handleMarkAllRead = () => {
        const nowIso = new Date().toISOString();
        setLocalItems((prev) => prev.map((item) => (item.read_at ? item : { ...item, read_at: nowIso })));
        notifContext?.markAllAsRead?.();
    };

    const handleClearRead = () => {
        setLocalItems((prev) => prev.filter((item) => !item.read_at));
        notifContext?.clearReadNotifications?.();
    };

    const handleItemMarkedRead = (id) => {
        const nowIso = new Date().toISOString();
        setLocalItems((prev) =>
            prev.map((item) => (item.id === id && !item.read_at ? { ...item, read_at: nowIso } : item))
        );
    };

    const handleItemDeleted = (id) => {
        setLocalItems((prev) => prev.filter((item) => item.id !== id));
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">
                        Pusat Notifikasi
                    </h1>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                        {unreadCount > 0
                            ? `Anda memiliki ${unreadCount} notifikasi belum dibaca.`
                            : 'Semua notifikasi sudah terbaca.'}
                    </p>
                </div>

                {activeTab === 'list' && (
                    <div className="flex flex-wrap items-center gap-2">
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                className="px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold rounded-xl transition-colors"
                            >
                                Tandai Semua Dibaca
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={handleClearRead}
                            className="px-4 py-2.5 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 hover:bg-surface-50 dark:hover:bg-surface-700 text-sm font-medium rounded-xl transition-colors"
                        >
                            Bersihkan Sudah Dibaca
                        </button>
                    </div>
                )}
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-2 border-b border-surface-200 dark:border-surface-700 pb-1">
                <button
                    type="button"
                    onClick={() => updateQuery({ tab: 'list' })}
                    className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
                        activeTab === 'list'
                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                    }`}
                >
                    <i className="ph-duotone ph-bell text-lg"></i>
                    Semua Notifikasi
                </button>
                <button
                    type="button"
                    onClick={() => updateQuery({ tab: 'preferences' })}
                    className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center gap-2 ${
                        activeTab === 'preferences'
                            ? 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300'
                            : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white'
                    }`}
                >
                    <i className="ph-duotone ph-envelope-simple text-lg"></i>
                    Preferensi Email & In-App
                </button>
            </div>

            {activeTab === 'preferences' ? (
                <NotificationPreferenceCard initialPreferences={preferences} />
            ) : (
                <>
                    {/* Filter Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-surface-800 p-4 rounded-2xl border border-surface-200 dark:border-surface-700 shadow-softer">
                        <div className="flex items-center gap-2">
                            {['all', 'unread'].map((statusOption) => (
                                <button
                                    key={statusOption}
                                    type="button"
                                    onClick={() => updateQuery({ status: statusOption })}
                                    className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                                        (filters?.status || 'all') === statusOption
                                            ? 'bg-brand-600 text-white'
                                            : 'bg-surface-100 dark:bg-surface-700 text-slate-600 dark:text-slate-300 hover:bg-surface-200 dark:hover:bg-surface-600'
                                    }`}
                                >
                                    {statusOption === 'all' ? 'Semua' : 'Belum Dibaca'}
                                </button>
                            ))}
                        </div>

                        <select
                            value={filters?.category || 'all'}
                            onChange={(e) => updateQuery({ category: e.target.value })}
                            className="w-full sm:w-64 rounded-xl border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-sm text-slate-700 dark:text-slate-200 focus:ring-brand-500 focus:border-brand-500"
                        >
                            <option value="all">Semua Kategori</option>
                            {Object.entries(categories || {}).map(([key, meta]) => (
                                <option key={key} value={key}>
                                    {meta.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* List */}
                    <div className="space-y-3">
                        {localItems.length > 0 ? (
                            localItems.map((item) => (
                                <NotificationItem
                                    key={item.id}
                                    notification={item}
                                    showDelete
                                    onMarkedRead={handleItemMarkedRead}
                                    onDeleted={handleItemDeleted}
                                />
                            ))
                        ) : (
                            <div className="bg-white dark:bg-surface-800 rounded-2xl border border-surface-200 dark:border-surface-700 p-12 text-center">
                                <i className="ph-duotone ph-bell-slash text-4xl text-slate-300 dark:text-slate-600 mb-3"></i>
                                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                                    Tidak ada notifikasi yang sesuai dengan filter.
                                </p>
                            </div>
                        )}
                    </div>

                    {items?.links && <Pagination links={items.links} />}
                </>
            )}
        </div>
    );
}

export default function NotificationIndex(props) {
    return (
        <AuthenticatedLayout>
            <Head title="Pusat Notifikasi" />
            <NotificationCenterContent {...props} />
        </AuthenticatedLayout>
    );
}
