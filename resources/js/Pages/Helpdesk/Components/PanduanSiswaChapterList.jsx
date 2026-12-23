import React from 'react';
import { AQR_SISWA_FPS, AQR_SISWA_SCENES } from '../../../remotion/aqr-siswa/aqrSiswaTheme';

function formatSeconds(frame) {
    const totalSeconds = Math.round(frame / AQR_SISWA_FPS);
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins}:${String(secs).padStart(2, '0')}`;
}

export default function PanduanSiswaChapterList({ activeSceneId, onSelectScene }) {
    return (
        <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Daftar Bagian Video
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
                Pilih bagian untuk langsung melompat ke langkah yang ingin dilihat.
            </p>

            <div className="space-y-2">
                {AQR_SISWA_SCENES.map((scene, index) => {
                    const isActive = activeSceneId === scene.id;
                    return (
                        <button
                            key={scene.id}
                            type="button"
                            onClick={() => onSelectScene(scene)}
                            className={`w-full text-left px-3.5 py-2.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                                isActive
                                    ? 'bg-blue-600 text-white border-blue-600 font-semibold'
                                    : 'bg-slate-50/70 dark:bg-slate-900/50 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                            }`}
                        >
                            <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                    className={`w-6 h-6 rounded-md text-xs font-bold flex items-center justify-center shrink-0 ${
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                                    }`}
                                >
                                    {index + 1}
                                </span>
                                <span className="text-sm truncate">{scene.label}</span>
                            </div>
                            <span
                                className={`text-xs font-mono shrink-0 ${
                                    isActive ? 'text-blue-100' : 'text-slate-400'
                                }`}
                            >
                                {formatSeconds(scene.from)}
                            </span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
