import React, { useState, useRef, useEffect } from 'react';

export default function JabatanFilterSelect({ options, value, onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const wrapperRef = useRef(null);

    const selectedOption = options.find((opt) => opt.value === value);
    const displayValue = isOpen ? query : (selectedOption ? selectedOption.label : '');

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setIsOpen(false);
                setQuery('');
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const filteredOptions = query === ''
        ? options
        : options.filter((opt) => opt.label.toLowerCase().includes(query.toLowerCase()));

    const handleSelect = (nextValue) => {
        onChange(nextValue);
        setIsOpen(false);
        setQuery('');
    };

    return (
        <div className="relative w-full" ref={wrapperRef}>
            <input
                type="text"
                value={displayValue}
                onChange={(e) => {
                    setQuery(e.target.value);
                    setIsOpen(true);
                    if (e.target.value === '') onChange('');
                }}
                onFocus={() => {
                    setIsOpen(true);
                    setQuery('');
                }}
                placeholder="Semua jabatan..."
                className="w-full pl-3 pr-9 py-2 rounded-lg border border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-sm text-slate-700 dark:text-slate-200 focus:border-brand-500 focus:ring-brand-500/20 shadow-sm truncate"
            />

            {value ? (
                <button
                    type="button"
                    onClick={() => handleSelect('')}
                    title="Hapus filter jabatan"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                    <i className="ph ph-x text-sm"></i>
                </button>
            ) : (
                <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                    <i className="ph ph-caret-down text-slate-400 text-sm"></i>
                </div>
            )}

            {isOpen && (
                <ul className="absolute z-50 left-0 right-0 mt-1 bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700 shadow-lg max-h-52 rounded-xl py-1 text-sm overflow-auto custom-scrollbar">
                    {query === '' && (
                        <li
                            onClick={() => handleSelect('')}
                            className={`cursor-pointer select-none px-3 py-1.5 flex items-center justify-between transition-colors ${
                                !value
                                    ? 'bg-brand-50 text-brand-700 dark:bg-slate-700 dark:text-brand-300 font-semibold'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-surface-50 dark:hover:bg-slate-700'
                            }`}
                        >
                            <span>Semua Jabatan</span>
                        </li>
                    )}

                    {filteredOptions.length === 0 ? (
                        <li className="px-3 py-2 text-xs text-slate-400 dark:text-slate-500">
                            Jabatan tidak ditemukan
                        </li>
                    ) : (
                        filteredOptions.map((opt) => (
                            <li
                                key={opt.value}
                                onClick={() => handleSelect(opt.value)}
                                className={`cursor-pointer select-none px-3 py-1.5 flex items-center justify-between gap-2 transition-colors ${
                                    value === opt.value
                                        ? 'bg-brand-50 text-brand-700 dark:bg-slate-700 dark:text-brand-300 font-semibold'
                                        : 'text-slate-700 dark:text-slate-300 hover:bg-surface-50 dark:hover:bg-slate-700'
                                }`}
                            >
                                <span className="truncate" title={opt.label}>{opt.label}</span>
                                <span className="shrink-0 text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-surface-100 dark:bg-surface-900 text-slate-500 dark:text-slate-400 tabular-nums">
                                    {opt.count}
                                </span>
                            </li>
                        ))
                    )}
                </ul>
            )}
        </div>
    );
}
