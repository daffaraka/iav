import React from 'react';

export default function SimulatorPresetStrip({ presets = [], activePresetKey = null, onSelectPreset }) {
    return (
        <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-5 shadow-soft">
            <div className="mb-3">
                <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white">
                    Simulator Demo Pengukuran Urgensi Masalah (SD – SMA)
                </h2>
                <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                    Pilih skenario kasus nyata sekolah di bawah ini (langsung menghitung skor) atau masukkan deskripsi masalah sendiri untuk menguji skor ML [-1, +1].
                </p>
            </div>
            <div className="flex flex-wrap gap-2">
                {presets.map((preset) => {
                    const isActive = activePresetKey === preset.key;
                    return (
                        <button
                            key={preset.key}
                            type="button"
                            onClick={() => onSelectPreset(preset)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors text-left ${
                                isActive
                                    ? 'bg-brand-600 border-brand-600 text-white shadow-sm'
                                    : 'border-surface-200 dark:border-slate-700 bg-surface-50 hover:bg-brand-50 hover:border-brand-300 dark:bg-surface-900 dark:hover:bg-brand-900/30 text-slate-700 dark:text-slate-200'
                            }`}
                        >
                            <span className={`font-bold mr-1.5 ${isActive ? 'text-brand-100' : 'text-brand-600 dark:text-brand-400'}`}>
                                [{preset.jenjang}]
                            </span>
                            {preset.label}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
