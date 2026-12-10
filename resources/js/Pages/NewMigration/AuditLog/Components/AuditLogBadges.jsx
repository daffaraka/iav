import React from 'react';
import { cn } from '@/lib/cn';

const SEVERITY_STYLES = {
    info: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-700/60 dark:text-slate-200 dark:border-slate-600',
    warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
    critical: 'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
};

const DEVICE_LABELS = {
    desktop: 'Komputer',
    mobile: 'HP',
    tablet: 'Tablet',
    bot: 'Bot',
    cli: 'CLI',
    unknown: 'Lainnya',
};

export function SeverityBadge({ severity, humanLabel, viewMode = 'combined' }) {
    const label = viewMode === 'developer'
        ? severity
        : viewMode === 'human'
            ? humanLabel
            : `${humanLabel} (${severity})`;

    return (
        <span
            className={cn(
                'inline-flex items-center px-2 py-0.5 text-[11px] font-semibold border rounded-md whitespace-nowrap',
                SEVERITY_STYLES[severity] || SEVERITY_STYLES.info
            )}
        >
            {label}
        </span>
    );
}

export function DeviceTypeBadge({ deviceType }) {
    const label = DEVICE_LABELS[deviceType] || deviceType || '-';

    return (
        <span className="inline-flex items-center px-1.5 py-0.5 text-[11px] font-medium rounded-md bg-slate-100 text-slate-700 dark:bg-surface-700 dark:text-slate-200">
            {label}
        </span>
    );
}

export function AnomalyBadge({ label }) {
    return (
        <span className="inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold rounded-md bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
            {label}
        </span>
    );
}
