import React from 'react';
import { router } from '@inertiajs/react';
import { resolveNotificationMeta } from './notificationHelpers';

export default function NotificationItem({
    notification,
    compact = false,
    onAfterNavigate,
    showDelete = false,
}) {
    const meta = resolveNotificationMeta(notification);
    const displayPairs = compact ? meta.metaPairs.slice(0, 3) : meta.allMetaPairs;

    const handleOpen = () => {
        if (meta.isUnread) {
            router.post(
                `/notifications/${notification.id}/read`,
                { redirect_to: meta.url },
                { preserveScroll: true, onFinish: () => onAfterNavigate?.() }
            );
            return;
        }

        onAfterNavigate?.();
        router.visit(meta.url);
    };

    const handleMarkRead = (e) => {
        e.stopPropagation();
        router.post(`/notifications/${notification.id}/read`, {}, { preserveScroll: true });
    };

    const handleDelete = (e) => {
        e.stopPropagation();
        router.delete(`/notifications/${notification.id}`, { preserveScroll: true });
    };

    return (
        <div
            role="button"
            tabIndex={0}
            onClick={handleOpen}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpen();
                }
            }}
            className={`group flex items-start gap-3 transition-colors cursor-pointer ${
                compact ? 'px-4 py-3.5' : 'p-4 sm:p-5 rounded-xl border'
            } ${
                meta.isUnread
                    ? compact
                        ? 'bg-brand-50/45 dark:bg-brand-500/10 hover:bg-brand-50/80 dark:hover:bg-brand-500/15'
                        : 'bg-brand-50/35 dark:bg-surface-800 border-brand-200/80 dark:border-brand-500/30 hover:bg-brand-50/60 dark:hover:bg-surface-700/60'
                    : compact
                        ? 'hover:bg-surface-50 dark:hover:bg-surface-700/50'
                        : 'bg-white dark:bg-surface-800 border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-700/40'
            }`}
        >
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${meta.badgeClass}`}>
                <i className={`${meta.icon} text-xl`}></i>
            </div>

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <p className={`text-sm leading-snug ${meta.isUnread ? 'font-semibold text-slate-900 dark:text-white' : 'font-medium text-slate-700 dark:text-slate-200'}`}>
                        {meta.title}
                    </p>
                    {meta.isUnread && (
                        <span className="mt-1.5 w-2 h-2 rounded-full bg-brand-500 shrink-0" title="Belum dibaca" />
                    )}
                </div>

                <p className={`text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed ${compact ? 'line-clamp-2' : ''}`}>
                    {meta.message}
                </p>

                {displayPairs.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                        {displayPairs.map((pair) => (
                            <span
                                key={pair.key}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-surface-100/90 dark:bg-surface-900/70 border border-surface-200/80 dark:border-surface-700 text-[11px] text-slate-600 dark:text-slate-300 max-w-full"
                            >
                                <span className="text-slate-400 dark:text-slate-400 shrink-0">{pair.key}:</span>
                                <span className="font-medium text-slate-700 dark:text-slate-200 truncate max-w-[175px]">
                                    {pair.value}
                                </span>
                            </span>
                        ))}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 mt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-400">
                        <span className={`px-2 py-0.5 rounded-md font-medium ${meta.badgeClass}`}>
                            {meta.label}
                        </span>
                        {meta.typeLabel && (
                            <span className={`px-2 py-0.5 rounded-md font-medium ${meta.typeBadgeClass}`}>
                                {meta.typeLabel}
                            </span>
                        )}
                        <span title={meta.createdAt || meta.createdAtHuman}>{meta.createdAtHuman}</span>
                    </div>

                    <div className="flex items-center gap-2">
                        {meta.isUnread && (
                            <button
                                type="button"
                                onClick={handleMarkRead}
                                className="text-[11px] font-semibold text-brand-600 dark:text-brand-400 hover:underline px-1.5 py-0.5 rounded-md"
                            >
                                Tandai dibaca
                            </button>
                        )}
                        {showDelete && (
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 px-2 py-1 rounded-md transition-colors"
                            >
                                Hapus
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
