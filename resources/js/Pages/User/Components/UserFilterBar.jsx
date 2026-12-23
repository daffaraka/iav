import React from 'react';
import JabatanFilterSelect from './JabatanFilterSelect';

const selectClass =
    'w-full px-3 py-2 rounded-lg border border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-sm text-slate-700 dark:text-slate-200 focus:border-brand-500 focus:ring-brand-500/20 shadow-sm';

export default function UserFilterBar({
    filters,
    options,
    statusFilter,
    onChange,
    onReset,
}) {
    const hasActiveFilter =
        statusFilter !== 'all' || Boolean(filters.unit || filters.jenjang || filters.jabatan);

    return (
        <div className="mb-4 flex flex-col md:flex-row md:items-center gap-2.5">
            <div className="w-full md:w-48 shrink-0">
                <select
                    aria-label="Filter Unit"
                    value={filters.unit}
                    onChange={(e) => onChange('unit', e.target.value)}
                    className={selectClass}
                >
                    <option value="">Semua Unit</option>
                    {options.unit.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label} ({opt.count})
                        </option>
                    ))}
                </select>
            </div>

            <div className="w-full md:w-48 shrink-0">
                <select
                    aria-label="Filter Jenjang"
                    value={filters.jenjang}
                    onChange={(e) => onChange('jenjang', e.target.value)}
                    className={selectClass}
                >
                    <option value="">Semua Jenjang</option>
                    {options.jenjang.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label} ({opt.count})
                        </option>
                    ))}
                </select>
            </div>

            <div className="w-full md:flex-1 md:max-w-sm min-w-0">
                <JabatanFilterSelect
                    options={options.jabatan}
                    value={filters.jabatan}
                    onChange={(val) => onChange('jabatan', val)}
                />
            </div>

            {hasActiveFilter && (
                <button
                    type="button"
                    onClick={onReset}
                    className="w-full md:w-auto inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-surface-200 dark:border-slate-700 bg-white hover:bg-surface-100 dark:bg-surface-800 dark:hover:bg-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 transition-colors shrink-0"
                >
                    <i className="ph ph-x text-xs"></i>
                    <span>Reset</span>
                </button>
            )}
        </div>
    );
}
