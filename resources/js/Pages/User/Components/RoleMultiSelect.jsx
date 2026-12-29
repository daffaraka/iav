import React, { useState, useMemo } from 'react';

export default function RoleMultiSelect({ roles = [], value = [], onChange, error = null }) {
    const [query, setQuery] = useState('');

    const selectedSet = useMemo(() => new Set(value), [value]);

    const filteredRoles = useMemo(() => {
        const keyword = query.trim().toLowerCase();
        if (!keyword) return roles;
        return roles.filter((role) => role.name.toLowerCase().includes(keyword));
    }, [roles, query]);

    const toggleRole = (roleName) => {
        if (selectedSet.has(roleName)) {
            onChange(value.filter((item) => item !== roleName));
        } else {
            onChange([...value, roleName]);
        }
    };

    const removeRole = (roleName) => {
        onChange(value.filter((item) => item !== roleName));
    };

    return (
        <div
            className={`rounded-lg border bg-white dark:bg-surface-900 overflow-hidden transition-colors ${
                error
                    ? 'border-rose-500'
                    : 'border-surface-200 dark:border-slate-700 focus-within:border-brand-500 focus-within:ring-2 focus-within:ring-brand-500/20'
            }`}
        >
            <div className="p-2.5 border-b border-surface-100 dark:border-slate-700/70 bg-surface-50/70 dark:bg-slate-800/50 space-y-2">
                <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                        {value.length} role dipilih
                    </span>
                    {value.length > 0 && (
                        <button
                            type="button"
                            onClick={() => onChange([])}
                            className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 transition-colors"
                        >
                            Hapus semua
                        </button>
                    )}
                </div>

                {value.length > 0 ? (
                    <div className="flex flex-wrap gap-1.5">
                        {value.map((roleName) => (
                            <button
                                key={roleName}
                                type="button"
                                onClick={() => removeRole(roleName)}
                                title={`Hapus role ${roleName}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium bg-brand-50 text-brand-700 border border-brand-200 hover:bg-brand-100 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-500/30 transition-colors"
                            >
                                <span>{roleName}</span>
                                <i className="ph ph-x text-[10px]"></i>
                            </button>
                        ))}
                    </div>
                ) : (
                    <p className="text-xs text-slate-400 dark:text-slate-500">
                        Pilih minimal satu role di bawah.
                    </p>
                )}
            </div>

            <div className="relative border-b border-surface-100 dark:border-slate-700/70">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <i className="ph ph-magnifying-glass text-slate-400 text-sm"></i>
                </div>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari role..."
                    className="w-full pl-9 pr-8 py-2 border-0 bg-transparent text-sm text-slate-800 dark:text-white placeholder-slate-400 focus:ring-0"
                />
                {query && (
                    <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="Hapus pencarian role"
                        className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    >
                        <i className="ph ph-x text-xs"></i>
                    </button>
                )}
            </div>

            <div className="max-h-56 overflow-y-auto divide-y divide-surface-100 dark:divide-slate-700/60 custom-scrollbar">
                {filteredRoles.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-400 dark:text-slate-500">
                        Role tidak ditemukan
                    </div>
                ) : (
                    filteredRoles.map((role) => {
                        const checked = selectedSet.has(role.name);
                        return (
                            <label
                                key={role.id}
                                className={`flex items-center gap-2.5 px-3 py-2 cursor-pointer transition-colors ${
                                    checked
                                        ? 'bg-brand-50/60 text-slate-900 dark:bg-brand-500/10 dark:text-white'
                                        : 'text-slate-700 hover:bg-surface-50 dark:text-slate-300 dark:hover:bg-slate-800/70'
                                }`}
                            >
                                <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleRole(role.name)}
                                    className="w-4 h-4 rounded-md border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-brand-600 focus:ring-brand-500 cursor-pointer shrink-0"
                                />
                                <span className={`text-sm truncate ${checked ? 'font-semibold' : 'font-normal'}`}>
                                    {role.name}
                                </span>
                            </label>
                        );
                    })
                )}
            </div>
        </div>
    );
}
