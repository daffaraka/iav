import React, { useState, useRef, useEffect } from 'react';

export default function PermissionFilterSelect({ options, value, onChange }) {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const wrapperRef = useRef(null);

    const selectedOption = options.find((opt) => String(opt.value) === String(value));
    const displayValue = isOpen ? query : (selectedOption ? selectedOption.name : '');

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
        : options.filter((opt) => opt.name.toLowerCase().includes(query.toLowerCase()));

    const handleSelect = (nextValue) => {
        onChange(nextValue);
        setIsOpen(false);
        setQuery('');
    };

    return (
        <div className="relative w-full sm:w-64" ref={wrapperRef}>
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <i className="ph ph-funnel text-slate-400"></i>
            </div>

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
                placeholder="Filter permission..."
                className="pl-9 pr-9 w-full border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-300 rounded-lg text-sm focus:ring-brand-500 focus:border-brand-500 transition-shadow shadow-sm truncate"
            />

            {value ? (
                <button
                    type="button"
                    onClick={() => handleSelect('')}
                    title="Reset filter permission"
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
                <ul className="absolute z-50 w-full sm:w-72 right-0 mt-1.5 bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700 shadow-lg max-h-64 rounded-xl py-1 text-sm overflow-auto custom-scrollbar">
                    {query === '' && (
                        <li
                            onClick={() => handleSelect('')}
                            className={`cursor-pointer select-none px-3.5 py-2 flex items-center justify-between transition-colors ${
                                !value
                                    ? 'bg-brand-50 text-brand-700 dark:bg-slate-700 dark:text-brand-300 font-semibold'
                                    : 'text-slate-600 dark:text-slate-300 hover:bg-surface-50 dark:hover:bg-slate-700'
                            }`}
                        >
                            <span>Semua Permission</span>
                        </li>
                    )}

                    {filteredOptions.length === 0 ? (
                        <li className="px-3.5 py-2.5 text-slate-400 dark:text-slate-500 text-xs">
                            Permission tidak ditemukan
                        </li>
                    ) : (
                        filteredOptions.map((opt) => {
                            const isSelected = String(value) === String(opt.value);
                            return (
                                <li
                                    key={opt.value}
                                    onClick={() => handleSelect(opt.value)}
                                    className={`cursor-pointer select-none px-3.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                                        isSelected
                                            ? 'bg-brand-50 text-brand-700 dark:bg-slate-700 dark:text-brand-300 font-semibold'
                                            : 'text-slate-700 dark:text-slate-300 hover:bg-surface-50 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    <span className="truncate">{opt.name}</span>
                                    <span className="shrink-0 text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-surface-100 dark:bg-surface-900 text-slate-500 dark:text-slate-400">
                                        {opt.roleCount}
                                    </span>
                                </li>
                            );
                        })
                    )}
                </ul>
            )}
        </div>
    );
}
