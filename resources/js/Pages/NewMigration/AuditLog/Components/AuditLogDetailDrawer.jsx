import React, { useState } from 'react';
import { AnomalyBadge, SeverityBadge } from './AuditLogBadges';

export default function AuditLogDetailDrawer({ record, defaultTab = 'human', onClose, onQuickFilter }) {
    const [activeTab, setActiveTab] = useState(defaultTab);
    const [copied, setCopied] = useState(false);

    if (!record) {
        return null;
    }

    const { actor, human, developer } = record;

    const handleCopyJson = () => {
        const payload = JSON.stringify({ id: record.id, actor, developer }, null, 2);
        navigator.clipboard?.writeText(payload).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
        });
    };

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/60 backdrop-blur-sm" onClick={onClose}>
            <div
                className="w-full max-w-2xl bg-white dark:bg-surface-800 h-full overflow-y-auto border-l border-surface-200 dark:border-slate-700 p-5 sm:p-6 space-y-5 shadow-2xl"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-start justify-between gap-4 border-b border-surface-200 dark:border-slate-700 pb-4">
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <SeverityBadge severity={developer.severity} humanLabel={human.severity_label} />
                            <span className="text-xs font-semibold text-brand-700 dark:text-brand-400">
                                {human.module_label}
                            </span>
                            {human.anomalies.map((flag) => (
                                <AnomalyBadge key={flag} label={flag} />
                            ))}
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white mt-2">
                            {human.summary}
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {record.created_at_formatted} ({record.created_at_human}) · Log #{record.id}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-surface-100 dark:bg-surface-700 text-slate-600 dark:text-slate-200 hover:bg-surface-200"
                    >
                        Tutup
                    </button>
                </div>

                <div className="flex items-center gap-2">
                    {[
                        { key: 'human', label: 'Penjelasan Awam' },
                        { key: 'developer', label: 'Teknis Developer & JSON' },
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors ${
                                activeTab === tab.key
                                    ? 'bg-brand-600 text-white'
                                    : 'bg-surface-100 dark:bg-surface-900 text-slate-600 dark:text-slate-300'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {activeTab === 'human' ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-50 dark:bg-surface-900/60 p-4 rounded-xl border border-surface-200 dark:border-slate-700/70 text-xs">
                            <div>
                                <p className="text-slate-400">Pelaku</p>
                                <p className="font-semibold text-slate-800 dark:text-white mt-0.5">{actor.name}</p>
                            </div>
                            <div>
                                <p className="text-slate-400">Jabatan / Unit</p>
                                <p className="font-semibold text-slate-800 dark:text-white mt-0.5">
                                    {actor.role} ({actor.unit})
                                </p>
                            </div>
                            <div>
                                <p className="text-slate-400">Jenis Aksi</p>
                                <p className="font-semibold text-slate-800 dark:text-white mt-0.5">{human.event_label}</p>
                            </div>
                            <div>
                                <p className="text-slate-400">Perangkat & Jaringan</p>
                                <p className="font-semibold text-slate-800 dark:text-white mt-0.5">{human.device_summary}</p>
                            </div>
                        </div>

                        <div>
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                Rincian Perubahan Data
                            </h3>
                            {human.diff_rows.length > 0 ? (
                                <div className="overflow-x-auto border border-surface-200 dark:border-slate-700 rounded-xl">
                                    <table className="w-full text-xs text-left">
                                        <thead className="bg-surface-50 dark:bg-surface-900 text-slate-500 dark:text-slate-400">
                                            <tr>
                                                <th className="px-3 py-2">Kolom</th>
                                                <th className="px-3 py-2">Sebelum</th>
                                                <th className="px-3 py-2">Sesudah</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-surface-100 dark:divide-slate-700/60">
                                            {human.diff_rows.map((diff) => (
                                                <tr key={diff.field}>
                                                    <td className="px-3 py-2 font-semibold text-slate-800 dark:text-slate-100">{diff.label}</td>
                                                    <td className="px-3 py-2 text-rose-600 dark:text-rose-400">{diff.old}</td>
                                                    <td className="px-3 py-2 text-emerald-600 dark:text-emerald-400 font-medium">{diff.new}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="text-xs text-slate-500 dark:text-slate-400 bg-surface-50 dark:bg-surface-900 p-3 rounded-xl border border-surface-200 dark:border-slate-700">
                                    Aktivitas ini tidak mengubah nilai kolom database secara langsung (event sistem/workflow).
                                </p>
                            )}
                        </div>

                        {(developer.properties?.validation_errors || developer.properties?.files?.length > 0) && (
                            <div className="space-y-3">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Detail Validasi & File Upload
                                </h3>
                                {developer.properties?.validation_errors && (
                                    <div className="bg-amber-50/70 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 rounded-xl p-3 space-y-1.5 text-xs">
                                        {Object.entries(developer.properties.validation_errors).map(([field, messages]) => (
                                            <div key={field}>
                                                <span className="font-semibold text-amber-900 dark:text-amber-300">{field}:</span>{' '}
                                                <span className="text-amber-800 dark:text-amber-200">
                                                    {Array.isArray(messages) ? messages.join(', ') : String(messages)}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                                {Array.isArray(developer.properties?.files) && developer.properties.files.length > 0 && (
                                    <div className="overflow-x-auto border border-surface-200 dark:border-slate-700 rounded-xl">
                                        <table className="w-full text-xs text-left">
                                            <thead className="bg-surface-50 dark:bg-surface-900 text-slate-500 dark:text-slate-400">
                                                <tr>
                                                    <th className="px-3 py-2">Kolom</th>
                                                    <th className="px-3 py-2">Nama File</th>
                                                    <th className="px-3 py-2">Ukuran / Tipe</th>
                                                    <th className="px-3 py-2">Status Upload</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-surface-100 dark:divide-slate-700/60">
                                                {developer.properties.files.map((file, idx) => (
                                                    <tr key={idx}>
                                                        <td className="px-3 py-2 font-mono">{file.field}</td>
                                                        <td className="px-3 py-2">{file.original_name}</td>
                                                        <td className="px-3 py-2">{file.size_human} · {file.mime_type}</td>
                                                        <td className="px-3 py-2 text-rose-600 dark:text-rose-400">
                                                            {file.upload_error_label || (file.is_valid ? 'Valid' : 'Ditolak')}
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-surface-50 dark:bg-surface-900/60 p-4 rounded-xl border border-surface-200 dark:border-slate-700/70 text-xs font-mono">
                            <div><span className="text-slate-400">module.event:</span> {developer.module}.{developer.event}</div>
                            <div><span className="text-slate-400">subject:</span> {developer.subject_type ? `${developer.subject_type} #${developer.subject_id}` : '-'}</div>
                            <div><span className="text-slate-400">ip_address:</span> {developer.ip_address || '-'}</div>
                            <div><span className="text-slate-400">network_scope:</span> {developer.network_scope}</div>
                            <div><span className="text-slate-400">os / browser:</span> {developer.os_name || '-'} / {developer.browser_name || '-'}</div>
                            <div><span className="text-slate-400">batch_key:</span> {developer.batch_key || '-'}</div>
                            <div className="sm:col-span-2 break-all"><span className="text-slate-400">endpoint:</span> {developer.http_method || '-'} {developer.url || '-'}</div>
                            <div className="sm:col-span-2 break-all"><span className="text-slate-400">fingerprint:</span> {developer.device_fingerprint || '-'}</div>
                            <div className="sm:col-span-2 break-all"><span className="text-slate-400">user_agent:</span> {developer.user_agent || '-'}</div>
                        </div>

                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                    Payload JSON (attribute_changes & properties)
                                </span>
                                <button
                                    type="button"
                                    onClick={handleCopyJson}
                                    className="px-2.5 py-1 rounded-md text-xs font-semibold bg-surface-100 dark:bg-surface-700 text-slate-700 dark:text-slate-200 hover:bg-brand-600 hover:text-white transition-colors"
                                >
                                    {copied ? 'Tersalin' : 'Salin JSON'}
                                </button>
                            </div>
                            <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-[11px] font-mono overflow-x-auto max-h-72">
                                {JSON.stringify({
                                    attribute_changes: developer.attribute_changes,
                                    properties: developer.properties,
                                }, null, 2)}
                            </pre>
                        </div>
                    </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-surface-200 dark:border-slate-700">
                    {developer.ip_address && (
                        <button
                            type="button"
                            onClick={() => onQuickFilter({ ip_address: developer.ip_address })}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-surface-200 dark:border-slate-700 hover:bg-surface-100 dark:hover:bg-surface-700 text-slate-700 dark:text-slate-200"
                        >
                            Filter IP Ini
                        </button>
                    )}
                    {developer.device_type && (
                        <button
                            type="button"
                            onClick={() => onQuickFilter({ device_type: developer.device_type })}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-surface-200 dark:border-slate-700 hover:bg-surface-100 dark:hover:bg-surface-700 text-slate-700 dark:text-slate-200"
                        >
                            Filter Perangkat Ini
                        </button>
                    )}
                    {developer.batch_key && (
                        <button
                            type="button"
                            onClick={() => onQuickFilter({ batch_key: developer.batch_key })}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-surface-200 dark:border-slate-700 hover:bg-surface-100 dark:hover:bg-surface-700 text-slate-700 dark:text-slate-200"
                        >
                            Filter Batch Ini
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
}
