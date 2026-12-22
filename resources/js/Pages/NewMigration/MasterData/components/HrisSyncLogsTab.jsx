import React from 'react';

export default function HrisSyncLogsTab({ syncLogs }) {
    return (
        <div className="overflow-x-auto rounded-xl border border-surface-200 dark:border-surface-700 bg-white dark:bg-surface-800">
            <table className="w-full text-left text-sm whitespace-nowrap">
                <thead className="bg-surface-50 dark:bg-surface-900/50 border-b border-surface-200 dark:border-surface-700 text-slate-600 dark:text-slate-300">
                    <tr>
                        <th className="px-4 py-3">Waktu</th>
                        <th className="px-4 py-3">Mode & Sumber</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3">Fetch</th>
                        <th className="px-4 py-3">HRIS (Baru / Update)</th>
                        <th className="px-4 py-3">Users (Tertaut / Update / Baru / Nonaktif)</th>
                        <th className="px-4 py-3">Pemicu</th>
                    </tr>
                </thead>
                <tbody className="divide-y divide-surface-200 dark:divide-surface-700">
                    {(syncLogs || []).length === 0 ? (
                        <tr>
                            <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                                Belum ada riwayat sinkronisasi HRIS.
                            </td>
                        </tr>
                    ) : (
                        syncLogs.map((log) => {
                            const statusClass =
                                log.status === 'success'
                                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-400'
                                    : log.status === 'failed'
                                      ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                                      : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400';

                            return (
                                <tr key={log.id} className="hover:bg-surface-50 dark:hover:bg-surface-900/30">
                                    <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                                        {log.started_at ? new Date(log.started_at).toLocaleString('id-ID') : '-'}
                                    </td>
                                    <td className="px-4 py-3 text-xs">
                                        <span className="font-semibold uppercase">{log.sync_mode}</span>
                                        <span className="ml-1.5 text-slate-400">({log.source})</span>
                                        {log.is_dry_run && (
                                            <span className="ml-1.5 px-1.5 py-0.5 rounded-md text-[10px] bg-amber-100 text-amber-700">
                                                DRY-RUN
                                            </span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <span className={`inline-flex px-2 py-0.5 rounded-md text-xs font-semibold ${statusClass}`}>
                                            {log.status}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs">{log.total_fetched}</td>
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {log.hris_created_count} / {log.hris_updated_count}
                                    </td>
                                    <td className="px-4 py-3 font-mono text-xs">
                                        {log.user_matched_count} / {log.user_updated_count} / {log.user_created_count} / {log.user_deactivated_count}
                                    </td>
                                    <td className="px-4 py-3 text-xs text-slate-500 dark:text-slate-400">
                                        {log.triggered_by_user?.name || 'Scheduler / CLI'}
                                    </td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    );
}
