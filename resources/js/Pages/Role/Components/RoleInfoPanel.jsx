import React from 'react';

export default function RoleInfoPanel({
    name,
    error,
    selectedCount,
    totalCount,
    processing,
    submitLabel,
    onNameChange,
}) {
    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-softer p-5 lg:sticky lg:top-6 space-y-5">
            <div>
                <h2 className="text-base font-semibold text-slate-800 dark:text-white">
                    Informasi Role
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Identitas role dan ringkasan hak akses terpilih.
                </p>
            </div>

            <div>
                <label
                    htmlFor="role-name"
                    className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300 mb-1.5"
                >
                    Nama Role <span className="text-rose-500">*</span>
                </label>
                <input
                    id="role-name"
                    type="text"
                    value={name}
                    onChange={(e) => onNameChange(e.target.value)}
                    placeholder="Contoh: admin-keuangan"
                    required
                    className={`w-full px-3.5 py-2.5 rounded-lg border text-sm bg-surface-50 dark:bg-surface-900 text-slate-800 dark:text-white focus:outline-none focus:ring-2 transition-colors ${
                        error
                            ? 'border-rose-500 focus:ring-rose-500/30'
                            : 'border-surface-200 dark:border-slate-700 focus:border-brand-500 focus:ring-brand-500/20'
                    }`}
                />
                {error && (
                    <p className="mt-1.5 text-xs text-rose-600 dark:text-rose-400">{error}</p>
                )}
                <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                    Gunakan huruf kecil dan tanda hubung (-).
                </p>
            </div>

            <div className="rounded-lg bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700 px-3.5 py-3 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Permission Aktif
                </span>
                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-500/30">
                    {selectedCount} / {totalCount}
                </span>
            </div>

            <button
                type="submit"
                disabled={processing}
                className="w-full inline-flex items-center justify-center px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
            >
                {processing ? 'Menyimpan...' : submitLabel}
            </button>
        </div>
    );
}
