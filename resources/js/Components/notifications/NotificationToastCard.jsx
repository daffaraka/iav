import React, { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { resolveNotificationMeta } from './notificationHelpers';

export default function NotificationToastCard({ toast, onRemove }) {
    const notification = toast.notification || {};
    const meta = resolveNotificationMeta(notification);
    const metaPairs = meta.metaPairs.slice(0, 4);

    const [isExiting, setIsExiting] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const [progress, setProgress] = useState(100);
    const elapsedRef = useRef(0);

    const handleClose = () => {
        setIsExiting(true);
        setTimeout(() => onRemove(toast.id), 200);
    };

    useEffect(() => {
        const duration = toast.duration || 8000;
        const interval = setInterval(() => {
            if (isPaused || isExiting) return;

            elapsedRef.current += 50;
            const remaining = Math.max(0, 100 - (elapsedRef.current / duration) * 100);
            setProgress(remaining);

            if (remaining <= 0) {
                clearInterval(interval);
                handleClose();
            }
        }, 50);

        return () => clearInterval(interval);
    }, [toast.duration, isPaused, isExiting]);

    const handleOpenDetail = () => {
        if (notification?.id && meta.isUnread) {
            router.post(
                `/notifications/${notification.id}/read`,
                { redirect_to: meta.url },
                { preserveScroll: true, onFinish: () => onRemove(toast.id) }
            );
            return;
        }

        onRemove(toast.id);
        router.visit(meta.url);
    };

    const handleMarkRead = () => {
        if (!notification?.id) {
            handleClose();
            return;
        }

        router.post(`/notifications/${notification.id}/read`, {}, {
            preserveScroll: true,
            onFinish: () => handleClose(),
        });
    };

    return (
        <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            className={`relative w-[calc(100vw-2rem)] sm:w-[400px] rounded-xl border border-surface-200 dark:border-surface-700 border-l-4 ${meta.accentBorder} bg-white dark:bg-surface-800 shadow-xl overflow-hidden transition-all duration-300 ${
                isExiting ? 'opacity-0 translate-x-8' : 'opacity-100 translate-x-0'
            }`}
        >
            <div className="p-4 space-y-2.5">
                {/* Header: Kategori + Tipe + Waktu + Tutup */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold ${meta.badgeClass}`}>
                            <i className={`${meta.icon} text-sm`}></i>
                            {meta.label}
                        </span>
                        {meta.typeLabel && (
                            <span className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${meta.typeBadgeClass}`}>
                                {meta.typeLabel}
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] text-slate-400 dark:text-slate-400">
                            {meta.createdAtHuman}
                        </span>
                        <button
                            type="button"
                            aria-label="Tutup notifikasi"
                            onClick={handleClose}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                        >
                            <i className="ph ph-x text-sm"></i>
                        </button>
                    </div>
                </div>

                {/* Judul & Pesan */}
                <div>
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white leading-snug">
                        {meta.title}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed line-clamp-2">
                        {meta.message}
                    </p>
                </div>

                {/* Ringkasan Detail Terstruktur */}
                {metaPairs.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1.5 p-2.5 rounded-lg bg-surface-50 dark:bg-surface-900/60 border border-surface-200/70 dark:border-surface-700/80 text-xs">
                        {metaPairs.map((pair) => (
                            <div key={pair.key} className="min-w-0">
                                <span className="block text-[10px] uppercase tracking-wider text-slate-400 dark:text-slate-400">
                                    {pair.key}
                                </span>
                                <span className="block font-medium text-slate-700 dark:text-slate-200 truncate" title={pair.value}>
                                    {pair.value}
                                </span>
                            </div>
                        ))}
                    </div>
                )}

                {/* Tombol Aksi */}
                <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                        type="button"
                        onClick={handleOpenDetail}
                        className="px-3 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
                    >
                        {meta.actionLabel} →
                    </button>
                    <button
                        type="button"
                        onClick={handleMarkRead}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                    >
                        Tandai dibaca
                    </button>
                </div>
            </div>

            <div className="h-0.5 w-full bg-surface-100 dark:bg-surface-700">
                <div
                    className="h-full bg-brand-500 transition-all duration-100 ease-linear"
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    );
}
