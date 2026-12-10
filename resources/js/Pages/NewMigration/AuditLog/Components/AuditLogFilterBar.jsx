import React from 'react';

const inputClass =
    'w-full rounded-lg border border-surface-200 dark:border-slate-700 bg-surface-50 dark:bg-surface-900 text-xs sm:text-sm text-slate-800 dark:text-slate-200 focus:ring-brand-500 focus:border-brand-500';

export default function AuditLogFilterBar({
    localFilters,
    filterOptions,
    canViewAllUnits,
    onFieldChange,
    onSubmit,
    onReset,
}) {
    const hasActiveFilter = Boolean(
        localFilters.search ||
        localFilters.module ||
        localFilters.severity ||
        localFilters.device_type ||
        localFilters.ip_address ||
        localFilters.actor_unit ||
        localFilters.batch_key ||
        localFilters.date_from ||
        localFilters.date_to
    );

    return (
        <form
            onSubmit={onSubmit}
            className="bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700/70 rounded-xl p-4 shadow-softer space-y-3"
        >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Pencarian (Pelaku, Aktivitas, IP, Endpoint)
                    </label>
                    <input
                        type="text"
                        value={localFilters.search}
                        onChange={(e) => onFieldChange('search', e.target.value)}
                        placeholder="Cari nama user, deskripsi, 192.168..., atau /tiket..."
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Modul Sistem
                    </label>
                    <select
                        value={localFilters.module}
                        onChange={(e) => onFieldChange('module', e.target.value, true)}
                        className={inputClass}
                    >
                        <option value="">Semua Modul</option>
                        {(filterOptions?.modules || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Tingkat Kejadian
                    </label>
                    <select
                        value={localFilters.severity}
                        onChange={(e) => onFieldChange('severity', e.target.value, true)}
                        className={inputClass}
                    >
                        <option value="">Semua Tingkat</option>
                        {(filterOptions?.severities || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Tipe Perangkat
                    </label>
                    <select
                        value={localFilters.device_type}
                        onChange={(e) => onFieldChange('device_type', e.target.value, true)}
                        className={inputClass}
                    >
                        <option value="">Semua Perangkat</option>
                        {(filterOptions?.device_types || []).map((opt) => (
                            <option key={opt.value} value={opt.value}>
                                {opt.label}
                            </option>
                        ))}
                    </select>
                </div>

                {canViewAllUnits && (
                    <div>
                        <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                            Unit Sekolah
                        </label>
                        <select
                            value={localFilters.actor_unit}
                            onChange={(e) => onFieldChange('actor_unit', e.target.value, true)}
                            className={inputClass}
                        >
                            <option value="">Semua Unit</option>
                            {(filterOptions?.units || []).map((unit) => (
                                <option key={unit} value={unit}>
                                    {unit}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Alamat IP
                    </label>
                    <input
                        type="text"
                        value={localFilters.ip_address}
                        onChange={(e) => onFieldChange('ip_address', e.target.value)}
                        placeholder="Mis. 192.168.1.10"
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Dari Tanggal
                    </label>
                    <input
                        type="date"
                        value={localFilters.date_from}
                        onChange={(e) => onFieldChange('date_from', e.target.value, true)}
                        className={inputClass}
                    />
                </div>

                <div>
                    <label className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-1">
                        Sampai Tanggal
                    </label>
                    <input
                        type="date"
                        value={localFilters.date_to}
                        onChange={(e) => onFieldChange('date_to', e.target.value, true)}
                        className={inputClass}
                    />
                </div>

                <div className="sm:col-span-2 flex flex-wrap items-center gap-2 justify-end">
                    {localFilters.batch_key && (
                        <button
                            type="button"
                            onClick={() => onFieldChange('batch_key', '', true)}
                            className="px-3 py-2 rounded-lg text-xs font-medium bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300 border border-brand-200 dark:border-brand-500/30"
                        >
                            Batch: {localFilters.batch_key} ×
                        </button>
                    )}

                    {hasActiveFilter && (
                        <button
                            type="button"
                            onClick={onReset}
                            className="px-3.5 py-2 rounded-lg text-xs font-semibold border border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 hover:bg-surface-100 dark:hover:bg-surface-700 transition-colors"
                        >
                            Reset
                        </button>
                    )}

                    <button
                        type="submit"
                        className="px-4 py-2 rounded-lg text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white transition-colors"
                    >
                        Terapkan Filter
                    </button>
                </div>
            </div>
        </form>
    );
}
