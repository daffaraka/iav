import React from 'react';

function fmtPct(filled, total) {
    if (!total) return '0 (0%)';
    const pct = Math.round((filled / total) * 100);
    return `${filled} (${pct}%)`;
}

export default function TabRecapTable({
    tabRecap = [],
    selectedTab,
    onSelectTab,
}) {
    if (!tabRecap || tabRecap.length === 0) return null;

    const totals = tabRecap.reduce(
        (acc, t) => ({
            total: acc.total + t.total,
            l: acc.l + t.l_count,
            p: acc.p + t.p_count,
            unclassified: acc.unclassified + t.unclassified_jk,
            nis: acc.nis + t.nis_filled,
            nisn: acc.nisn + t.nisn_filled,
            phone: acc.phone + t.phone_filled,
            email: acc.email + t.email_filled,
            asal: acc.asal + t.asal_sekolah_filled,
            kelasEmpty: acc.kelasEmpty + t.kelas_empty,
            kelasFixed: acc.kelasFixed + t.kelas_fixed,
        }),
        { total: 0, l: 0, p: 0, unclassified: 0, nis: 0, nisn: 0, phone: 0, email: 0, asal: 0, kelasEmpty: 0, kelasFixed: 0 }
    );

    return (
        <div className="bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700/80 rounded-xl shadow-softer overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        Rekapitulasi Jumlah Siswa &amp; Kelengkapan Data per Tab ({tabRecap.length} Tab)
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Klik baris tab untuk memfilter tabel preview ke tab tertentu. Tab 12 kolom (seperti KB Pamulang) otomatis ditandai tanpa peringatan palsu.
                    </p>
                </div>

                {selectedTab !== 'all' && (
                    <button
                        type="button"
                        onClick={() => onSelectTab('all')}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-surface-900 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 shrink-0"
                    >
                        Tampilkan Semua Tab
                    </button>
                )}
            </div>

            <div className="overflow-x-auto w-full">
                <table className="w-full text-left border-collapse min-w-[960px] text-xs">
                    <thead>
                        <tr className="bg-slate-50 dark:bg-surface-900/70 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="py-2.5 px-3">Nama Tab (Jenjang)</th>
                            <th className="py-2.5 px-2.5 text-center">Kolom</th>
                            <th className="py-2.5 px-2.5 text-right">Siswa</th>
                            <th className="py-2.5 px-2.5 text-center">L / P</th>
                            <th className="py-2.5 px-2.5 text-right">NIS</th>
                            <th className="py-2.5 px-2.5 text-right">NISN</th>
                            <th className="py-2.5 px-2.5 text-right">No Telp</th>
                            <th className="py-2.5 px-2.5 text-right">Email</th>
                            <th className="py-2.5 px-2.5 text-right">Asal Sekolah</th>
                            <th className="py-2.5 px-3 text-right">Kelas Kosong</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                        {tabRecap.map((tab) => {
                            const isActive = selectedTab === tab.name;
                            return (
                                <tr
                                    key={tab.name}
                                    onClick={() => onSelectTab(isActive ? 'all' : tab.name)}
                                    className={`cursor-pointer transition-colors ${
                                        isActive
                                            ? 'bg-brand-50/80 dark:bg-brand-950/30'
                                            : 'hover:bg-slate-50 dark:hover:bg-surface-900/40'
                                    }`}
                                >
                                    <td className="py-2.5 px-3">
                                        <span className="font-semibold text-slate-900 dark:text-white">
                                            {tab.name}
                                        </span>
                                        <span className="ml-2 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                            {tab.jenjang} • {tab.unit}
                                        </span>
                                    </td>
                                    <td className="py-2.5 px-2.5 text-center font-mono text-slate-600 dark:text-slate-300">
                                        {tab.column_count}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-bold text-slate-900 dark:text-white">
                                        {tab.total}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-center font-mono">
                                        <span className="text-slate-700 dark:text-slate-200">
                                            {tab.l_count} / {tab.p_count}
                                        </span>
                                        {tab.unclassified_jk > 0 && (
                                            <span className="ml-1.5 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-rose-50 dark:bg-rose-900/40 text-rose-700 dark:text-rose-300">
                                                +{tab.unclassified_jk} ?
                                            </span>
                                        )}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                                        {fmtPct(tab.nis_filled, tab.total)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                                        {fmtPct(tab.nisn_filled, tab.total)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                                        {fmtPct(tab.phone_filled, tab.total)}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                                        {tab.has_email_col ? fmtPct(tab.email_filled, tab.total) : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="py-2.5 px-2.5 text-right font-mono text-slate-700 dark:text-slate-300">
                                        {tab.has_asal_sekolah_col ? fmtPct(tab.asal_sekolah_filled, tab.total) : <span className="text-slate-400">—</span>}
                                    </td>
                                    <td className="py-2.5 px-3 text-right font-mono">
                                        {tab.kelas_empty > 0 ? (
                                            <span className="px-1.5 py-0.5 rounded-md font-semibold bg-amber-50 dark:bg-amber-900/30 text-amber-800 dark:text-amber-300">
                                                {tab.kelas_empty}
                                            </span>
                                        ) : (
                                            <span className="text-emerald-600 dark:text-emerald-400">0</span>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                    <tfoot>
                        <tr className="bg-slate-50 dark:bg-surface-900/80 border-t border-slate-200 dark:border-slate-700 font-bold text-slate-900 dark:text-white">
                            <td className="py-2.5 px-3">Total ({tabRecap.length} Tab)</td>
                            <td className="py-2.5 px-2.5 text-center">—</td>
                            <td className="py-2.5 px-2.5 text-right">{totals.total}</td>
                            <td className="py-2.5 px-2.5 text-center font-mono">
                                {totals.l} / {totals.p}
                                {totals.unclassified > 0 && (
                                    <span className="ml-1.5 text-rose-600 dark:text-rose-400">(+{totals.unclassified} ?)</span>
                                )}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono">{fmtPct(totals.nis, totals.total)}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono">{fmtPct(totals.nisn, totals.total)}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono">{fmtPct(totals.phone, totals.total)}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono">{fmtPct(totals.email, totals.total)}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono">{fmtPct(totals.asal, totals.total)}</td>
                            <td className="py-2.5 px-3 text-right font-mono">{totals.kelasEmpty}</td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </div>
    );
}
