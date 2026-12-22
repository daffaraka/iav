import React, { useState, useMemo } from 'react';
import { router } from '@inertiajs/react';

const EMPTY_FILTERS = {
    unit: '',
    sekolah_id: '',
    jenjang: '',
    kelas: '',
    sub_kelas: '',
    jenis_kelamin: '',
    status: '',
    tahun_ajaran: '',
};

const COMPACT_SELECT_CLASS =
    'px-2.5 py-1.5 rounded-lg border border-surface-200 dark:border-surface-700 bg-surface-50 dark:bg-surface-900 text-slate-700 dark:text-slate-200 text-xs font-medium focus:ring-2 focus:ring-brand-500/30 focus:border-brand-500 w-auto min-w-[125px] max-w-full';

export default function SiswaFilterBar({ initialFilters = {}, filterOptions = {} }) {
    const [values, setValues] = useState(() => {
        const picked = { ...EMPTY_FILTERS };
        Object.keys(EMPTY_FILTERS).forEach((key) => {
            if (initialFilters[key] !== undefined && initialFilters[key] !== null) {
                picked[key] = initialFilters[key];
            }
        });
        return picked;
    });

    const activeCount = useMemo(
        () => Object.values(values).filter((v) => v !== '' && v !== null && v !== undefined).length,
        [values]
    );

    const filteredSekolahs = useMemo(() => {
        const list = filterOptions.sekolahs || [];
        if (!values.unit) return list;
        return list.filter((s) => s.unit === values.unit);
    }, [filterOptions.sekolahs, values.unit]);

    const applyFilters = (nextValues) => {
        const payload = {
            page: 1,
        };
        if (initialFilters.search) payload.search = initialFilters.search;
        if (initialFilters.sort) payload.sort = initialFilters.sort;
        if (initialFilters.direction) payload.direction = initialFilters.direction;
        if (initialFilters.per_page) payload.per_page = initialFilters.per_page;

        Object.entries(nextValues).forEach(([key, val]) => {
            if (val !== '' && val !== null && val !== undefined) {
                payload[key] = val;
            }
        });

        router.get('/siswa', payload, {
            only: ['siswa', 'filters'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            showProgress: false,
        });
    };

    const handleChange = (field, value) => {
        const next = { ...values, [field]: value };
        if (field === 'unit') {
            next.sekolah_id = '';
        }
        setValues(next);
        applyFilters(next);
    };

    const handleReset = () => {
        setValues({ ...EMPTY_FILTERS });
        const payload = { page: 1 };
        if (initialFilters.per_page) payload.per_page = initialFilters.per_page;
        router.get('/siswa', payload, {
            only: ['siswa', 'filters'],
            preserveState: true,
            preserveScroll: true,
            replace: true,
            showProgress: false,
        });
    };

    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700 shadow-sm px-3.5 py-2.5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-600 dark:text-slate-300 mr-1 inline-flex items-center gap-1.5">
                <i className="ph-duotone ph-funnel text-sm text-brand-500"></i>
                Filter:
                {activeCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300">
                        {activeCount}
                    </span>
                )}
            </span>

            <select
                value={values.unit}
                onChange={(e) => handleChange('unit', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Unit"
                title="Filter berdasarkan Unit"
            >
                <option value="">Unit: Semua</option>
                {(filterOptions.units || []).map((u) => (
                    <option key={u} value={u}>{u}</option>
                ))}
            </select>

            <select
                value={values.sekolah_id}
                onChange={(e) => handleChange('sekolah_id', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Sekolah"
                title="Filter berdasarkan Sekolah"
            >
                <option value="">Sekolah: Semua</option>
                {filteredSekolahs.map((s) => (
                    <option key={s.id} value={s.id}>{s.nama_sekolah}</option>
                ))}
            </select>

            <select
                value={values.jenjang}
                onChange={(e) => handleChange('jenjang', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Jenjang"
                title="Filter berdasarkan Jenjang"
            >
                <option value="">Jenjang: Semua</option>
                {(filterOptions.jenjang || []).map((j) => (
                    <option key={j} value={j}>{j}</option>
                ))}
            </select>

            <select
                value={values.kelas}
                onChange={(e) => handleChange('kelas', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Kelas"
                title="Filter berdasarkan Kelas"
            >
                <option value="">Kelas: Semua</option>
                {(filterOptions.kelas || []).map((k) => (
                    <option key={k} value={k}>Kelas {k}</option>
                ))}
            </select>

            <select
                value={values.sub_kelas}
                onChange={(e) => handleChange('sub_kelas', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Sub Kelas"
                title="Filter berdasarkan Sub Kelas"
            >
                <option value="">Sub: Semua</option>
                {(filterOptions.sub_kelas || []).map((sk) => (
                    <option key={sk} value={sk}>{sk}</option>
                ))}
            </select>

            <select
                value={values.jenis_kelamin}
                onChange={(e) => handleChange('jenis_kelamin', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Jenis Kelamin"
                title="Filter berdasarkan Gender"
            >
                <option value="">Gender: Semua</option>
                {(filterOptions.jenis_kelamin || []).map((g) => (
                    <option key={g} value={g}>{g}</option>
                ))}
            </select>

            <select
                value={values.status}
                onChange={(e) => handleChange('status', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Status"
                title="Filter berdasarkan Status"
            >
                <option value="">Status: Semua</option>
                {(filterOptions.status || []).map((st) => (
                    <option key={st} value={st}>{st}</option>
                ))}
            </select>

            <select
                value={values.tahun_ajaran}
                onChange={(e) => handleChange('tahun_ajaran', e.target.value)}
                className={COMPACT_SELECT_CLASS}
                aria-label="Filter Tahun Ajaran"
                title="Filter berdasarkan Tahun Ajaran"
            >
                <option value="">TA: Semua</option>
                {(filterOptions.tahun_ajaran || []).map((ta) => (
                    <option key={ta} value={ta}>{ta}</option>
                ))}
            </select>

            {activeCount > 0 && (
                <button
                    type="button"
                    onClick={handleReset}
                    className="ml-auto px-2.5 py-1.5 rounded-lg text-xs font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors"
                >
                    Reset
                </button>
            )}
        </div>
    );
}
