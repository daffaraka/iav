import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import SceneShell from '../components/SceneShell.jsx';
import { CheckBadgeIcon } from '../components/BrandIcons.jsx';
import { AQR_THEME, typewriterText } from '../aqrSiswaTheme.js';

export default function VerifikasiNisScene({ isPortrait = false }) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const textIn = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
    const cardIn = spring({ frame: frame - 8, fps, config: { damping: 16, stiffness: 110 } });

    const typedNis = typewriterText('202501042', frame, 22, 0.35);
    const isVerified = frame >= 72;
    const verifiedSpring = spring({ frame: frame - 72, fps, config: { damping: 14, stiffness: 130 } });

    return (
        <SceneShell stepNumber={2} stepTitle="Verifikasi NIS" durationInFrames={150} isPortrait={isPortrait}>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: isPortrait ? '1fr' : '1fr 1.08fr',
                    gap: isPortrait ? 52 : 76,
                    alignItems: 'center',
                }}
            >
                <div style={{ transform: `translateY(${interpolate(textIn, [0, 1], [30, 0])}px)`, opacity: textIn }}>
                    <div
                        style={{
                            display: 'inline-block',
                            padding: '6px 16px',
                            borderRadius: 8,
                            background: AQR_THEME.yellowSoft,
                            border: `1.5px solid ${AQR_THEME.yellowBright}`,
                            fontSize: isPortrait ? 20 : 17,
                            fontWeight: 800,
                            color: AQR_THEME.blueDeep,
                            letterSpacing: '0.05em',
                            textTransform: 'uppercase',
                            marginBottom: 16,
                        }}
                    >
                        Langkah 02
                    </div>
                    <h2 style={{ margin: 0, fontSize: isPortrait ? 58 : 56, lineHeight: 1.12, fontWeight: 800, color: AQR_THEME.blueDeep, letterSpacing: '-0.025em' }}>
                        Masukkan <span style={{ color: AQR_THEME.blueBright }}>NIS Siswa</span>
                        <br />
                        untuk Validasi Cepat
                    </h2>
                    <p style={{ marginTop: 22, fontSize: isPortrait ? 26 : 23, lineHeight: 1.55, color: AQR_THEME.textMuted, fontWeight: 500 }}>
                        Sistem mengecek NIS secara otomatis agar hanya warga sekolah aktif yang bisa melapor di jalur
                        ini—nama siswa dan orang tua langsung terisi tanpa repot.
                    </p>
                </div>

                {/* Mockup Form NIS */}
                <div
                    style={{
                        transform: `translateY(${interpolate(cardIn, [0, 1], [40, 0])}px)`,
                        opacity: cardIn,
                        background: AQR_THEME.white,
                        color: AQR_THEME.textDark,
                        borderRadius: 26,
                        padding: isPortrait ? 40 : 38,
                        border: `2px solid ${AQR_THEME.blueBorder}`,
                        boxShadow: '0 24px 60px rgba(30, 58, 138, 0.14)',
                    }}
                >
                    <div style={{ fontSize: isPortrait ? 21 : 18, fontWeight: 700, color: AQR_THEME.blueDeep, marginBottom: 10 }}>
                        NIS (Nomor Induk Siswa)
                    </div>
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: isPortrait ? '20px 24px' : '17px 22px',
                            borderRadius: 16,
                            border: `2.5px solid ${isVerified ? AQR_THEME.bluePrimary : AQR_THEME.blueBorder}`,
                            background: isVerified ? AQR_THEME.blueSoft : AQR_THEME.cardBgSoft,
                            fontSize: isPortrait ? 26 : 23,
                            fontWeight: 800,
                            letterSpacing: '0.06em',
                            color: AQR_THEME.blueDeep,
                            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                        }}
                    >
                        <span>
                            {typedNis || <span style={{ color: '#94a3b8', fontFamily: AQR_THEME.fontFamily, letterSpacing: 0, fontWeight: 600 }}>Masukkan NIS siswa...</span>}
                            {!isVerified && frame % 16 < 8 && <span style={{ color: AQR_THEME.red }}>|</span>}
                        </span>
                        {isVerified && <CheckBadgeIcon size={isPortrait ? 32 : 28} color={AQR_THEME.bluePrimary} />}
                    </div>

                    <div
                        style={{
                            marginTop: 18,
                            padding: isPortrait ? '18px 24px' : '15px 22px',
                            borderRadius: 14,
                            background: isVerified ? AQR_THEME.blueDeep : AQR_THEME.bluePrimary,
                            borderBottom: isVerified ? `4px solid ${AQR_THEME.yellowBright}` : 'none',
                            color: AQR_THEME.white,
                            textAlign: 'center',
                            fontSize: isPortrait ? 21 : 18,
                            fontWeight: 800,
                            transform: frame >= 60 && frame <= 70 ? 'scale(0.97)' : 'scale(1)',
                        }}
                    >
                        {isVerified ? 'NIS Terverifikasi' : 'Verifikasi NIS'}
                    </div>

                    {isVerified && (
                        <div
                            style={{
                                marginTop: 22,
                                padding: isPortrait ? 24 : 22,
                                borderRadius: 18,
                                background: AQR_THEME.yellowSoft,
                                border: `2px solid ${AQR_THEME.yellowBright}`,
                                transform: `translateY(${interpolate(verifiedSpring, [0, 1], [18, 0])}px)`,
                                opacity: verifiedSpring,
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: AQR_THEME.blueDeep, fontWeight: 800, fontSize: isPortrait ? 21 : 18 }}>
                                <CheckBadgeIcon size={24} color={AQR_THEME.bluePrimary} />
                                <span>Data Siswa Ditemukan</span>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
                                <div>
                                    <div style={{ fontSize: isPortrait ? 15 : 13, color: AQR_THEME.textMuted, fontWeight: 600 }}>Nama Siswa</div>
                                    <div style={{ fontSize: isPortrait ? 20 : 18, fontWeight: 800, color: AQR_THEME.blueDeep, marginTop: 2 }}>
                                        Raka Pratama
                                    </div>
                                </div>
                                <div>
                                    <div style={{ fontSize: isPortrait ? 15 : 13, color: AQR_THEME.textMuted, fontWeight: 600 }}>Orang Tua / Wali</div>
                                    <div style={{ fontSize: isPortrait ? 20 : 18, fontWeight: 800, color: AQR_THEME.blueDeep, marginTop: 2 }}>
                                        Budi Pratama
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </SceneShell>
    );
}
