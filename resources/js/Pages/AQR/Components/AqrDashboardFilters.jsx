import React from 'react';
import clsx from 'clsx';

const SOURCE_OPTIONS = [
    { value: 'semua', label: 'Semua' },
    { value: 'Warga Sekolah', label: 'Warga Sekolah' },
    { value: 'Masyarakat Umum', label: 'Masyarakat Umum' },
];

export const PERIOD_OPTIONS = [
    { value: 'all', label: 'Semua Waktu' },
    { value: '4_weeks', label: '4 Minggu Terakhir' },
    { value: 'month', label: 'Bulan Ini' },
    { value: 'year', label: 'Tahun Ini' },
];

export function getPeriodLabel(periode) {
    return PERIOD_OPTIONS.find((opt) => opt.value === periode)?.label || 'Semua Waktu';
}

export default function AqrDashboardFilters({
    filters,
    isAdmin = false,
    onChange,
    disabled = false,
}) {
    const activeSumber = filters?.sumber || 'semua';
    const activePeriode = filters?.periode || 'all';

    return (
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full sm:w-auto">
            {isAdmin && (
                <div
                    role="group"
                    aria-label="Filter sumber pengirim tiket"
                    className="inline-flex items-center p-1 rounded-lg bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700/80 shadow-softer overflow-x-auto"
                >
                    {SOURCE_OPTIONS.map((option) => {
                        const isActive = activeSumber === option.value;
                        return (
                            <button
                                key={option.value}
                                type="button"
                                disabled={disabled}
                                onClick={() => onChange({ sumber: option.value })}
                                className={clsx(
                                    'px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap transition-colors',
                                    isActive
                                        ? 'bg-brand-600 text-white shadow-sm'
                                        : 'text-slate-600 dark:text-slate-300 hover:bg-surface-100 dark:hover:bg-surface-700/70'
                                )}
                            >
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            )}

            <div className="relative shrink-0">
                <label htmlFor="aqr-periode-filter" className="sr-only">
                    Filter Periode
                </label>
                <select
                    id="aqr-periode-filter"
                    value={activePeriode}
                    disabled={disabled}
                    onChange={(e) => onChange({ periode: e.target.value })}
                    className="w-full sm:w-44 py-2 pl-3 pr-9 rounded-lg text-xs font-semibold bg-white dark:bg-surface-800 text-slate-700 dark:text-slate-200 border border-surface-200 dark:border-surface-700/80 shadow-softer focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500 transition-colors"
                >
                    {PERIOD_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
        </div>
    );
}
