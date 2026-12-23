import React from 'react';
import { Link } from '@inertiajs/react';

export default function SiswaTableRow({ item, rowNumber, canManage }) {
    const status = item.status || 'Aktif';
    const isActive = status.toLowerCase() === 'aktif';

    return (
        <tr className="hover:bg-surface-50/70 dark:hover:bg-surface-900/40">
            <td className="py-3 px-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                {rowNumber}
            </td>
            <td className="py-3 px-3">
                <div className="font-semibold text-slate-800 dark:text-slate-100 text-xs sm:text-sm">
                    {item.nis || '-'}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                    NISN: {item.nisn || '-'}
                </div>
            </td>
            <td className="py-3 px-3">
                <div className="font-semibold text-slate-800 dark:text-slate-100">
                    {item.nama}
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                        {item.sekolah?.nama_sekolah || '-'}
                    </span>
                    {item.email && (
                        <span
                            className="inline-flex max-w-[220px] truncate rounded-md border border-surface-200 bg-surface-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:border-surface-600 dark:bg-surface-700/70 dark:text-slate-300"
                            title={item.email}
                        >
                            {item.email}
                        </span>
                    )}
                </div>
            </td>
            <td className="py-3 px-3">
                <span className="inline-flex px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">
                    {item.jenjang || '-'}
                </span>
            </td>
            <td className="py-3 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {`${item.kelas || '-'} ${item.sub_kelas || ''}`.trim()}
            </td>
            <td className="py-3 px-3 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                {item.jenis_kelamin || '-'}
            </td>
            <td className="py-3 px-3">
                <span
                    className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${
                        isActive
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-surface-700 dark:text-slate-300'
                    }`}
                >
                    {status}
                </span>
            </td>
            <td className="py-3 px-3">
                <div className="flex items-center gap-1.5">
                    {canManage && (
                        <>
                            <Link
                                href={`/siswa/${item.id}`}
                                className="inline-flex items-center px-2.5 py-1.5 text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-surface-700 dark:hover:bg-surface-600 text-slate-700 dark:text-slate-200 rounded-md transition-colors"
                                title="Lihat Detail"
                            >
                                Detail
                            </Link>
                            <Link
                                href={`/siswa/${item.id}/edit`}
                                className="inline-flex items-center px-2.5 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 dark:bg-amber-500/15 dark:hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 rounded-md transition-colors"
                                title="Edit Data"
                            >
                                Edit
                            </Link>
                        </>
                    )}
                    <a
                        href={`/siswa/${item.id}/qrcode`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-brand-600 hover:bg-brand-700 text-white rounded-md transition-colors"
                        title="Download QR Code"
                    >
                        QR
                    </a>
                </div>
            </td>
        </tr>
    );
}
