import React from 'react';
import { RoleBadge } from '../../../Components/TableBadges';

function getInitials(name = '') {
    return name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() || '')
        .join('') || 'U';
}

function InfoRow({ label, value }) {
    return (
        <div className="flex items-start justify-between gap-3 py-2.5 text-sm">
            <span className="text-slate-500 dark:text-slate-400 shrink-0">{label}</span>
            <span className="font-medium text-slate-800 dark:text-slate-200 text-right break-words">
                {value || '-'}
            </span>
        </div>
    );
}

export default function ProfileSummaryCard({ user }) {
    const waliKelas = user.kelas ? `${user.kelas}${user.sub_kelas || ''}` : null;

    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-softer p-5 lg:sticky lg:top-6 space-y-5">
            <div className="flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-xl bg-brand-50 text-brand-700 border border-brand-200 dark:bg-brand-500/15 dark:text-brand-300 dark:border-brand-500/30 flex items-center justify-center text-xl font-bold">
                    {getInitials(user.name)}
                </div>
                <h2 className="mt-3 text-base font-bold text-slate-800 dark:text-white">
                    {user.name}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 break-all">
                    {user.email}
                </p>
                {Array.isArray(user.roles) && user.roles.length > 0 && (
                    <div className="mt-3 flex justify-center">
                        <RoleBadge roles={user.roles} />
                    </div>
                )}
            </div>

            <div className="border-t border-surface-100 dark:border-slate-700/70 pt-2 divide-y divide-surface-100 dark:divide-slate-700/60">
                <InfoRow label="Kode Karyawan" value={user.kode_karyawan} />
                <InfoRow label="NIP" value={user.nip} />
                <InfoRow label="Unit" value={user.unit} />
                <InfoRow label="Jenjang" value={user.jenjang} />
                <InfoRow label="Departemen" value={user.departemen} />
                <InfoRow label="Jabatan" value={user.jabatan} />
                {waliKelas && <InfoRow label="Wali Kelas" value={waliKelas} />}
            </div>
        </div>
    );
}
