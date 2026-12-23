import React from 'react';
import { Composition } from 'remotion';
import AqrSiswaComposition from './aqr-siswa/AqrSiswaComposition.jsx';
import { AQR_SISWA_DURATION, AQR_SISWA_FPS } from './aqr-siswa/aqrSiswaTheme.js';

export function RemotionRoot() {
    return (
        <>
            <Composition
                id="AqrPanduanSiswaLandscape"
                component={AqrSiswaComposition}
                durationInFrames={AQR_SISWA_DURATION}
                fps={AQR_SISWA_FPS}
                width={1920}
                height={1080}
                defaultProps={{ orientation: 'landscape' }}
            />
            <Composition
                id="AqrPanduanSiswaPortrait"
                component={AqrSiswaComposition}
                durationInFrames={AQR_SISWA_DURATION}
                fps={AQR_SISWA_FPS}
                width={1080}
                height={1920}
                defaultProps={{ orientation: 'portrait' }}
            />
        </>
    );
}
