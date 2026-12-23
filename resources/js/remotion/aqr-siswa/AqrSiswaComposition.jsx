import React from 'react';
import { AbsoluteFill, Sequence } from 'remotion';
import { AQR_SISWA_SCENES } from './aqrSiswaTheme.js';
import IntroSiswaScene from './scenes/IntroSiswaScene.jsx';
import PilihPeranScene from './scenes/PilihPeranScene.jsx';
import VerifikasiNisScene from './scenes/VerifikasiNisScene.jsx';
import IsiLaporanScene from './scenes/IsiLaporanScene.jsx';
import JaminanPrivasiScene from './scenes/JaminanPrivasiScene.jsx';
import LacakStatusScene from './scenes/LacakStatusScene.jsx';

const SCENE_COMPONENTS = {
    intro: IntroSiswaScene,
    'pilih-peran': PilihPeranScene,
    'verifikasi-nis': VerifikasiNisScene,
    'isi-laporan': IsiLaporanScene,
    privasi: JaminanPrivasiScene,
    lacak: LacakStatusScene,
};

export default function AqrSiswaComposition({ orientation = 'landscape' }) {
    const isPortrait = orientation === 'portrait';

    return (
        <AbsoluteFill style={{ backgroundColor: '#f8fafc' }}>
            {AQR_SISWA_SCENES.map((scene) => {
                const SceneComponent = SCENE_COMPONENTS[scene.id];
                return (
                    <Sequence key={scene.id} from={scene.from} durationInFrames={scene.duration}>
                        <SceneComponent isPortrait={isPortrait} />
                    </Sequence>
                );
            })}
        </AbsoluteFill>
    );
}
