import React from 'react';
import { Link } from '@inertiajs/react';
import { cn } from '../../../lib/cn';
import AqrEmptyState from './AqrEmptyState';

function isUmumLocation(lokasi) {
    return typeof lokasi === 'string' && lokasi.trim().toLowerCase() === 'umum';
}

export default function AqrTicketColumnCard({
    title,
    statusLabel,
    href,
    headerClass,
    dotClass = 'bg-white',
    linkClass,
    badgeClass,
    emptyIcon,
    emptyMessage,
    tickets,
    formatDate
}) {
    const hasTickets = Array.isArray(tickets) && tickets.length > 0;

    return (
        <div
            className={`bg-white dark:bg-surface-800 rounded-2xl border border-surface-100 dark:border-surface-700/80 shadow-soft overflow-hidden flex flex-col ${
                hasTickets ? 'max-h-[500px]' : ''
            }`}
        >
            <div className={`p-4 border-b border-surface-100 dark:border-surface-700/80 ${headerClass} flex items-center justify-between sticky top-0 z-10`}>
                <h2 className="text-base font-bold text-white flex items-center">
                    <span className={`w-2 h-2 rounded-full ${dotClass} mr-2`}></span>
                    {title}
                </h2>
                <Link href={href} className={`text-xs ${linkClass} hover:text-white font-medium`}>
                    Lihat Semua
                </Link>
            </div>

            {hasTickets ? (
                <div className="p-4 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="space-y-3">
                        {tickets.map((tiket) => (
                            <div
                                key={tiket.id}
                                className="p-3 rounded-xl border border-surface-100 dark:border-surface-700 hover:border-brand-300 dark:hover:border-brand-700 hover:bg-surface-50 dark:hover:bg-surface-700/50 transition-colors group"
                            >
                                <div className="flex justify-between items-start mb-2">
                                    <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        {tiket.no_tiket || tiket.kode_tiket ? `#${tiket.no_tiket || tiket.kode_tiket}` : '-'}
                                    </span>
                                    <span className="text-[10px] text-slate-500">{formatDate(tiket.created_at)}</span>
                                </div>
                                <Link href={`/dashboard/aqr/tiket/${tiket.id}`} className="block">
                                    <h4 className="text-sm font-semibold text-brand-600 dark:text-brand-400 hover:underline line-clamp-2 mb-1">
                                        {tiket.judul_kendala}
                                    </h4>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                                        {tiket.nama || tiket.pengirim}
                                    </p>
                                </Link>
                                <div className="mt-2 pt-2 border-t border-surface-100 dark:border-surface-700 flex justify-between items-center">
                                    <span
                                        className={cn(
                                            'text-[10px] font-medium px-1.5 py-0.5 rounded-md',
                                            isUmumLocation(tiket.lokasi_kendala)
                                                ? 'bg-slate-800 text-white dark:bg-surface-950 dark:text-slate-100 dark:ring-1 dark:ring-inset dark:ring-surface-700'
                                                : 'bg-surface-100 dark:bg-surface-700 text-slate-600 dark:text-slate-300'
                                        )}
                                    >
                                        {tiket.lokasi_kendala}
                                    </span>
                                    <span className={cn('text-[10px] font-medium px-1.5 py-0.5 rounded-md', badgeClass)}>
                                        {statusLabel}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="p-2">
                    <AqrEmptyState icon={emptyIcon} title={emptyMessage} />
                </div>
            )}
        </div>
    );
}
