import React, { useEffect, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import Pagination from '@/Components/Pagination';
import SiswaTableToolbar from './SiswaTableToolbar';
import SiswaTableRow from './SiswaTableRow';

const HEADERS = [
    { key: null, label: '#' },
    { key: 'nis', label: 'NIS / NISN' },
    { key: 'nama', label: 'Nama & Sekolah' },
    { key: 'jenjang', label: 'Jenjang' },
    { key: 'kelas', label: 'Kelas' },
    { key: 'jenis_kelamin', label: 'Gender' },
    { key: 'status', label: 'Status' },
    { key: null, label: 'Aksi' },
];

function getSortMeta(columnKey, activeSort, activeDirection) {
    if (activeSort !== columnKey) {
        return {
            ariaSort: 'none',
            icon: 'ph-duotone ph-arrows-down-up text-slate-400',
            title: 'Klik untuk mengurutkan kolom ini (Naik / A–Z)',
        };
    }
    if (activeDirection === 'asc') {
        return {
            ariaSort: 'ascending',
            icon: 'ph-duotone ph-sort-ascending text-brand-600 dark:text-brand-400',
            title: 'Sedang diurutkan Naik (A–Z) • Klik untuk Urutkan Turun (Z–A)',
        };
    }
    return {
        ariaSort: 'descending',
        icon: 'ph-duotone ph-sort-descending text-brand-600 dark:text-brand-400',
        title: 'Sedang diurutkan Turun (Z–A) • Klik untuk Urutkan Naik (A–Z)',
    };
}

export default function SiswaServerTable({ siswa, filters = {}, canManage = false }) {
    const rows = siswa?.data || [];
    const [searchText, setSearchText] = useState(filters.search || '');
    const [isSearching, setIsSearching] = useState(false);
    const debounceRef = useRef(null);
    const cancelTokenRef = useRef(null);
    const requestIdRef = useRef(0);
    const lastSentSearchRef = useRef(filters.search || '');
    const isFirstRender = useRef(true);

    useEffect(() => {
        const incoming = filters.search || '';
        if (incoming !== lastSentSearchRef.current) {
            lastSentSearchRef.current = incoming;
            setSearchText(incoming);
        }
    }, [filters.search]);

    useEffect(() => {
        return () => {
            clearTimeout(debounceRef.current);
            if (cancelTokenRef.current) {
                cancelTokenRef.current.cancel();
            }
        };
    }, []);

    const navigate = (overrides = {}) => {
        if (cancelTokenRef.current) {
            cancelTokenRef.current.cancel();
            cancelTokenRef.current = null;
        }

        const merged = { ...filters, ...overrides };
        const payload = {};
        Object.entries(merged).forEach(([key, val]) => {
            if (val !== '' && val !== null && val !== undefined) {
                payload[key] = val;
            }
        });

        const reqId = ++requestIdRef.current;

        router.get('/siswa', payload, {
            only: ['siswa', 'filters'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            showProgress: false,
            onCancelToken: (token) => {
                if (reqId === requestIdRef.current) {
                    cancelTokenRef.current = token;
                }
            },
            onStart: () => {
                if (reqId === requestIdRef.current) {
                    setIsSearching(true);
                }
            },
            onFinish: () => {
                if (reqId === requestIdRef.current) {
                    cancelTokenRef.current = null;
                    setIsSearching(false);
                }
            },
        });
    };

    useEffect(() => {
        if (isFirstRender.current) {
            isFirstRender.current = false;
            return undefined;
        }

        const trimmed = searchText.trim();
        if (trimmed === lastSentSearchRef.current) {
            return undefined;
        }

        clearTimeout(debounceRef.current);
        debounceRef.current = setTimeout(() => {
            lastSentSearchRef.current = trimmed;
            navigate({ search: trimmed, page: 1 });
        }, 200);

        return () => clearTimeout(debounceRef.current);
    }, [searchText]);

    const handleSort = (columnKey) => {
        if (!columnKey) return;
        const isActive = filters.sort === columnKey;
        const nextDir = isActive && filters.direction === 'asc' ? 'desc' : 'asc';
        navigate({ sort: columnKey, direction: nextDir, page: 1 });
    };

    const startIndex = siswa?.from ?? 1;
    const activeDirection = filters.direction === 'desc' ? 'desc' : 'asc';

    return (
        <div className="bg-white dark:bg-surface-800 p-4 sm:p-6 rounded-xl shadow-sm border border-surface-200 dark:border-surface-700 space-y-4">
            <SiswaTableToolbar
                perPage={filters.per_page || 20}
                onPerPageChange={(size) => navigate({ per_page: size, page: 1 })}
                searchText={searchText}
                onSearchChange={setSearchText}
                onSearchClear={() => setSearchText('')}
                isSearching={isSearching}
            />

            <div className="overflow-x-auto w-full rounded-lg border border-surface-200 dark:border-surface-700">
                <table className="w-full text-left border-collapse min-w-[780px]">
                    <thead>
                        <tr className="bg-surface-50 dark:bg-surface-900/70 border-b border-surface-200 dark:border-surface-700 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            {HEADERS.map((col) => {
                                if (!col.key) {
                                    return (
                                        <th key={col.label} className="py-3 px-3 whitespace-nowrap">
                                            {col.label}
                                        </th>
                                    );
                                }
                                const sortMeta = getSortMeta(col.key, filters.sort, activeDirection);
                                return (
                                    <th
                                        key={col.key}
                                        aria-sort={sortMeta.ariaSort}
                                        title={sortMeta.title}
                                        onClick={() => handleSort(col.key)}
                                        className="py-3 px-3 whitespace-nowrap cursor-pointer select-none hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
                                    >
                                        <span className="inline-flex items-center gap-1.5">
                                            <span>{col.label}</span>
                                            <i className={`${sortMeta.icon} text-sm`}></i>
                                        </span>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody className={`divide-y divide-surface-100 dark:divide-surface-700/60 text-sm transition-opacity duration-150 ${isSearching ? 'opacity-60' : 'opacity-100'}`}>
                        {rows.length === 0 ? (
                            <tr>
                                <td colSpan={HEADERS.length} className="py-10 text-center text-slate-500 dark:text-slate-400">
                                    Tidak ada data siswa yang cocok dengan filter atau pencarian.
                                </td>
                            </tr>
                        ) : (
                            rows.map((item, idx) => (
                                <SiswaTableRow
                                    key={item.id}
                                    item={item}
                                    rowNumber={startIndex + idx}
                                    canManage={canManage}
                                />
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1">
                <p className="text-xs text-slate-500 dark:text-slate-400">
                    {siswa?.total > 0
                        ? `Menampilkan ${siswa.from}–${siswa.to} dari ${siswa.total} siswa`
                        : '0 siswa'}
                </p>
                <Pagination
                    links={siswa?.links || []}
                    only={['siswa', 'filters']}
                    preserveState={true}
                    preserveScroll={true}
                />
            </div>
        </div>
    );
}
