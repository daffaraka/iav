import React, { useMemo, useRef, useState } from 'react';
import { Link } from '@inertiajs/react';
import { Player } from '@remotion/player';
import HelpdeskLayout from './Components/HelpdeskLayout';
import PanduanSiswaChapterList from './Components/PanduanSiswaChapterList';
import AqrSiswaComposition from '../../remotion/aqr-siswa/AqrSiswaComposition';
import {
    AQR_SISWA_DURATION,
    AQR_SISWA_FPS,
    AQR_SISWA_SCENES,
} from '../../remotion/aqr-siswa/aqrSiswaTheme';

const ORIENTATIONS = [
    { key: 'landscape', label: 'Layar Lebar (16:9)', width: 1920, height: 1080 },
    { key: 'portrait', label: 'Vertikal WA / Reels (9:16)', width: 1080, height: 1920 },
];

export default function HelpdeskPanduanSiswa() {
    const playerRef = useRef(null);
    const [orientation, setOrientation] = useState('landscape');
    const [activeSceneId, setActiveSceneId] = useState(AQR_SISWA_SCENES[0].id);

    const activeFormat = useMemo(
        () => ORIENTATIONS.find((item) => item.key === orientation) || ORIENTATIONS[0],
        [orientation]
    );

    const inputProps = useMemo(() => ({ orientation }), [orientation]);

    const handleSelectScene = (scene) => {
        setActiveSceneId(scene.id);
        if (playerRef.current) {
            playerRef.current.seekTo(scene.from);
            playerRef.current.play();
        }
    };

    return (
        <HelpdeskLayout title="Panduan Video AQR untuk Siswa">
            <section className="py-8 sm:py-12">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-8">
                        <div>
                            <span className="inline-block px-3 py-1 rounded-md text-xs font-semibold bg-amber-50 dark:bg-amber-900/30 text-blue-900 dark:text-amber-300 border border-amber-300 dark:border-amber-700 mb-3">
                                Video Panduan Siswa &amp; Orang Tua
                            </span>
                            <h1 className="text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight">
                                Cara Lapor di AQR dengan Aman
                            </h1>
                            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 mt-2 max-w-2xl">
                                Simulasi singkat 4 langkah melapor lewat jalur Warga Sekolah, lengkap dengan notifikasi
                                otomatis ke email pengirim dan jaminan privasi laporan.
                            </p>
                        </div>

                        <div className="inline-flex items-center p-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 self-start">
                            {ORIENTATIONS.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => setOrientation(item.key)}
                                    className={`px-3.5 py-2 rounded-md text-xs sm:text-sm font-semibold transition-colors ${
                                        orientation === item.key
                                            ? 'bg-blue-600 text-white'
                                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
                                    }`}
                                >
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                        <div className="lg:col-span-8">
                            <div className="bg-slate-950 rounded-xl border border-slate-800 p-3 sm:p-4 shadow-xl flex justify-center">
                                <div
                                    className={`w-full overflow-hidden rounded-lg ${
                                        orientation === 'portrait' ? 'max-w-[360px]' : 'max-w-full'
                                    }`}
                                >
                                    <Player
                                        key={orientation}
                                        ref={playerRef}
                                        component={AqrSiswaComposition}
                                        inputProps={inputProps}
                                        durationInFrames={AQR_SISWA_DURATION}
                                        compositionWidth={activeFormat.width}
                                        compositionHeight={activeFormat.height}
                                        fps={AQR_SISWA_FPS}
                                        controls
                                        loop
                                        style={{ width: '100%' }}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="lg:col-span-4 space-y-4">
                            <PanduanSiswaChapterList
                                activeSceneId={activeSceneId}
                                onSelectScene={handleSelectScene}
                            />

                            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-5 shadow-sm space-y-3">
                                <div className="text-sm font-bold text-slate-900 dark:text-white">
                                    Siap Mengirim Laporan?
                                </div>
                                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                                    Laporan Warga Sekolah diverifikasi menggunakan NIS dan hanya diteruskan ke pihak
                                    sekolah yang berwenang.
                                </p>
                                <div className="flex flex-col gap-2 pt-1">
                                    <Link
                                        href="/helpdesk?pengirim=Warga%20Sekolah"
                                        className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold text-center transition-colors"
                                    >
                                        Buka Tiket Warga Sekolah
                                    </Link>
                                    <Link
                                        href="/helpdesk/tiket/tracking"
                                        className="w-full py-2.5 px-4 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 text-slate-800 dark:text-white text-sm font-semibold text-center transition-colors"
                                    >
                                        Lacak Status Tiket
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </HelpdeskLayout>
    );
}
