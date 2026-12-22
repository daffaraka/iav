import React from 'react';
import { usePage, Link, Head } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import SiswaFilterBar from './Components/SiswaFilterBar';
import SiswaServerTable from './Components/SiswaServerTable';
import { Toaster } from 'react-hot-toast';

export default function Index() {
    const { siswa = { data: [], total: 0, links: [] }, filters = {}, filterOptions = {}, canManage = false } = usePage().props;

    return (
        <AuthenticatedLayout>
            <Head title="Master Siswa" />
            <Toaster />
            <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
                            Data Master Siswa
                        </h1>
                        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                            Manajemen data siswa ({siswa.total ?? 0} total data) dan cetak QR Code Penjemputan
                        </p>
                    </div>
                    <Link
                        href="/siswa/sql-generator"
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-sm font-semibold shadow-sm transition-colors shrink-0"
                    >
                        <i className="ph-duotone ph-database text-lg"></i>
                        Generator SQL (CSV/XLSX)
                    </Link>
                </div>

                <SiswaFilterBar initialFilters={filters} filterOptions={filterOptions} />

                <SiswaServerTable siswa={siswa} filters={filters} canManage={canManage} />
            </div>
        </AuthenticatedLayout>
    );
}
