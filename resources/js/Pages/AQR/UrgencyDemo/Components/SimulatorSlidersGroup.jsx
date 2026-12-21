import React from 'react';

export default function SimulatorSlidersGroup({ data, onChangeField }) {
    const freqMax = Math.max(40, Number(data.sim_frequency || 0));

    return (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
            <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Frekuensi Kasus</span>
                    <span className="font-mono text-brand-600 dark:text-brand-400">{data.sim_frequency}x</span>
                </div>
                <input
                    type="range"
                    min="0"
                    max={freqMax}
                    value={data.sim_frequency}
                    onChange={(e) => onChangeField('sim_frequency', Number(e.target.value))}
                    className="w-full accent-teal-600 cursor-pointer"
                />
            </div>

            <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Tiket Open/Proses</span>
                    <span className="font-mono text-amber-600 dark:text-amber-400">{data.sim_open_ratio}%</span>
                </div>
                <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={data.sim_open_ratio}
                    onChange={(e) => onChangeField('sim_open_ratio', Number(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer"
                />
            </div>

            <div className="p-3 rounded-lg bg-surface-50 dark:bg-surface-900/70 border border-surface-200 dark:border-slate-700">
                <div className="flex justify-between text-xs font-semibold mb-1.5">
                    <span>Rata-rata Rating</span>
                    <span className="font-mono text-blue-600 dark:text-blue-400">{data.sim_avg_rating} ★</span>
                </div>
                <input
                    type="range"
                    min="1"
                    max="5"
                    step="0.2"
                    value={data.sim_avg_rating}
                    onChange={(e) => onChangeField('sim_avg_rating', Number(e.target.value))}
                    className="w-full accent-blue-600 cursor-pointer"
                />
            </div>
        </div>
    );
}
