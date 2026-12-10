import React from 'react';
import { AnomalyBadge, DeviceTypeBadge, SeverityBadge } from './AuditLogBadges';

export function buildAuditLogColumns({ viewMode, onSelectRow }) {
    return [
        {
            id: 'created_at',
            header: 'Waktu',
            sortKey: 'created_at',
            cell: ({ row }) => {
                const item = row.original;
                return (
                    <div className="min-w-[132px]">
                        <p className="font-medium text-slate-800 dark:text-slate-100 text-xs">
                            {item.created_at_formatted}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {viewMode === 'developer'
                                ? `#${item.id} · ${item.created_at_human}`
                                : item.created_at_human}
                        </p>
                    </div>
                );
            },
        },
        {
            id: 'actor_name',
            header: 'Pelaku & Unit',
            sortKey: 'actor_name',
            cell: ({ row }) => {
                const { actor } = row.original;
                return (
                    <div className="min-w-[140px]">
                        <p className="font-semibold text-slate-800 dark:text-white text-xs">
                            {actor.name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {actor.unit !== '-' ? `${actor.unit} · ${actor.role}` : actor.role}
                        </p>
                        {viewMode === 'developer' && actor.causer_id && (
                            <p className="text-[10px] font-mono text-slate-400">
                                user_id:{actor.causer_id}
                            </p>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'module',
            header: 'Modul & Aktivitas',
            sortKey: 'module',
            cell: ({ row }) => {
                const { human, developer } = row.original;
                return (
                    <div className="min-w-[260px] max-w-[440px]">
                        {viewMode !== 'developer' && (
                            <>
                                <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                                    <span className="text-[11px] font-semibold text-brand-700 dark:text-brand-400">
                                        {human.module_label}
                                    </span>
                                    <span className="text-[11px] text-slate-400">·</span>
                                    <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                        {human.event_label}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-800 dark:text-slate-100 leading-relaxed whitespace-normal">
                                    {human.summary}
                                </p>
                            </>
                        )}

                        {viewMode !== 'human' && (
                            <div className={viewMode === 'combined' ? 'mt-1.5 pt-1 border-t border-surface-100 dark:border-slate-700/60' : ''}>
                                <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300">
                                    {developer.module}.{developer.event}
                                    {developer.subject_basename
                                        ? ` → ${developer.subject_basename}#${developer.subject_id ?? '-'}`
                                        : ''}
                                </p>
                                {developer.url && (
                                    <p
                                        className="text-[10px] font-mono text-slate-400 truncate max-w-[400px]"
                                        title={developer.url}
                                    >
                                        {developer.http_method || 'REQ'} {developer.url}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                );
            },
        },
        {
            id: 'changes',
            header: 'Perubahan Data',
            cell: ({ row }) => {
                const { human, developer } = row.original;
                if (viewMode === 'developer') {
                    const keys = Object.keys(
                        developer.attribute_changes?.attributes ||
                        developer.attribute_changes?.old ||
                        {}
                    );
                    return (
                        <div className="min-w-[160px] max-w-[240px]">
                            <p className="text-[11px] font-mono text-slate-600 dark:text-slate-300 whitespace-normal">
                                {keys.length > 0 ? keys.join(', ') : '-'}
                            </p>
                        </div>
                    );
                }

                return (
                    <div className="min-w-[160px] max-w-[260px]">
                        <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-normal">
                            {human.change_summary}
                        </p>
                    </div>
                );
            },
        },
        {
            id: 'ip_address',
            header: 'IP & Perangkat',
            sortKey: 'ip_address',
            cell: ({ row }) => {
                const { human, developer } = row.original;
                return (
                    <div className="min-w-[190px]">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs font-mono text-slate-800 dark:text-slate-100">
                                {developer.ip_address || '-'}
                            </span>
                            <DeviceTypeBadge deviceType={developer.device_type} />
                            {human.anomalies.map((flag) => (
                                <AnomalyBadge key={flag} label={flag} />
                            ))}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 whitespace-normal">
                            {viewMode === 'developer'
                                ? `${developer.os_name || '-'} · ${developer.browser_name || '-'}`
                                : human.device_summary}
                        </p>
                    </div>
                );
            },
        },
        {
            id: 'severity',
            header: 'Tingkat',
            sortKey: 'severity',
            cell: ({ row }) => (
                <SeverityBadge
                    severity={row.original.developer.severity}
                    humanLabel={row.original.human.severity_label}
                    viewMode={viewMode}
                />
            ),
        },
        {
            id: 'actions',
            header: 'Aksi',
            cell: ({ row }) => (
                <button
                    type="button"
                    onClick={() => onSelectRow(row.original)}
                    className="px-2.5 py-1.5 rounded-md text-xs font-semibold bg-surface-100 hover:bg-brand-600 hover:text-white text-slate-700 dark:bg-surface-700 dark:text-slate-200 dark:hover:bg-brand-600 transition-colors"
                >
                    {viewMode === 'developer' ? 'Inspect' : 'Detail'}
                </button>
            ),
        },
    ];
}
