import React from 'react';

export const ESCALATION_STATUS_META = {
    pending_review: {
        label: 'Menunggu Tinjauan BPS',
        shortLabel: 'Menunggu BPS',
        badgeClass:
            'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
        dotClass: 'bg-amber-500',
    },
    accepted: {
        label: 'Ditangani BPS',
        shortLabel: 'Ditangani BPS',
        badgeClass:
            'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-500/15 dark:text-indigo-300 dark:border-indigo-500/30',
        dotClass: 'bg-indigo-500',
    },
    returned: {
        label: 'Dikembalikan ke Unit',
        shortLabel: 'Dikembalikan',
        badgeClass:
            'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
        dotClass: 'bg-rose-500',
    },
    resolved: {
        label: 'Solusi BPS Selesai',
        shortLabel: 'Selesai BPS',
        badgeClass:
            'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
        dotClass: 'bg-emerald-500',
    },
};

export function getEscalationStatusMeta(status) {
    return (
        ESCALATION_STATUS_META[status] || {
            label: status || '-',
            shortLabel: status || '-',
            badgeClass:
                'bg-slate-100 text-slate-700 border-slate-200 dark:bg-surface-700 dark:text-slate-300 dark:border-surface-600',
            dotClass: 'bg-slate-400',
        }
    );
}

export default function EscalationStatusBadge({ status, compact = false }) {
    const meta = getEscalationStatusMeta(status);

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold border ${meta.badgeClass}`}
        >
            <span className={`w-1.5 h-1.5 rounded-full ${meta.dotClass}`}></span>
            {compact ? meta.shortLabel : meta.label}
        </span>
    );
}
