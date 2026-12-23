import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import SceneShell from '../components/SceneShell.jsx';
import { CursorPointerIcon } from '../components/BrandIcons.jsx';
import { AQR_THEME } from '../aqrSiswaTheme.js';

export default function PilihPeranScene({ isPortrait = false }) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const leftIn = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
    const cardIn = spring({ frame: frame - 10, fps, config: { damping: 16, stiffness: 110 } });

    const cursorMove = interpolate(frame, [30, 74], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const isClicked = frame >= 82;
    const clickPulse = spring({ frame: frame - 82, fps, config: { damping: 12, stiffness: 180 } });

    const cursorX = interpolate(cursorMove, [0, 1], [420, 260]);
    const cursorY = interpolate(cursorMove, [0, 1], [320, 178]);
    const cursorScale = frame >= 80 && frame <= 90 ? 0.86 : 1;

    return (
        <SceneShell stepNumber={1} stepTitle="Pilih Warga Sekolah" durationInFrames={150} isPortrait={isPortrait}>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: isPortrait ? '1fr' : '1fr 1.08fr',
                    gap: isPortrait ? 52 : 76,
                    alignItems: 'center',
                }}
            >
                <div
                    style={{
                        transform: `translateY(${interpolate(leftIn, [0, 1], [30, 0])}px)`,
                        opacity: leftIn,
                    }}
                >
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
                        Langkah 01
                    </div>
                    <h2
                        style={{
                            margin: 0,
                            fontSize: isPortrait ? 58 : 56,
                            lineHeight: 1.12,
                            fontWeight: 800,
                            color: AQR_THEME.blueDeep,
                            letterSpacing: '-0.025em',
                        }}
                    >
                        Buka Pusat Bantuan,
                        <br />
                        Pilih <span style={{ color: AQR_THEME.blueBright }}>Warga Sekolah</span>
                    </h2>
                    <p
                        style={{
                            marginTop: 22,
                            fontSize: isPortrait ? 26 : 23,
                            lineHeight: 1.55,
                            color: AQR_THEME.textMuted,
                            fontWeight: 500,
                        }}
                    >
                        Pada halaman utama Helpdesk AQR, pilih kartu <strong style={{ color: AQR_THEME.blueDeep }}>Warga Sekolah</strong> agar
                        laporanmu langsung masuk ke jalur resmi siswa &amp; orang tua di sekolahmu.
                    </p>
                </div>

                {/* Mockup SenderChoicePanel */}
                <div
                    style={{
                        position: 'relative',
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
                    <div style={{ fontSize: isPortrait ? 30 : 26, fontWeight: 800, color: AQR_THEME.blueDeep }}>Buka Tiket Baru</div>
                    <div style={{ fontSize: isPortrait ? 20 : 17, color: AQR_THEME.textMuted, marginTop: 6, marginBottom: 26, fontWeight: 500 }}>
                        Pilih peran Anda untuk mengisi laporan, kritik, atau permintaan layanan.
                    </div>

                    {/* Kartu Warga Sekolah */}
                    <div
                        style={{
                            position: 'relative',
                            padding: isPortrait ? 26 : 24,
                            borderRadius: 18,
                            border: `2.5px solid ${isClicked ? AQR_THEME.bluePrimary : AQR_THEME.blueBorder}`,
                            background: isClicked ? AQR_THEME.blueSoft : AQR_THEME.cardBgSoft,
                            transform: isClicked ? `scale(${interpolate(clickPulse, [0, 1], [0.98, 1.02])})` : 'scale(1)',
                            boxShadow: isClicked ? '0 14px 32px rgba(29, 78, 216, 0.2)' : 'none',
                            marginBottom: 18,
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontSize: isPortrait ? 24 : 21, fontWeight: 800, color: isClicked ? AQR_THEME.bluePrimary : AQR_THEME.blueDeep }}>
                                Warga Sekolah
                            </span>
                            <span
                                style={{
                                    padding: '4px 12px',
                                    borderRadius: 8,
                                    background: AQR_THEME.yellowSoft,
                                    border: `1px solid ${AQR_THEME.yellowBright}`,
                                    color: AQR_THEME.blueDeep,
                                    fontSize: isPortrait ? 16 : 14,
                                    fontWeight: 800,
                                }}
                            >
                                Siswa / Ortu
                            </span>
                        </div>
                        <div style={{ fontSize: isPortrait ? 18 : 16, color: AQR_THEME.textMuted, marginTop: 8, fontWeight: 500 }}>
                            Siswa dan orang tua/wali murid (validasi NIS).
                        </div>
                    </div>

                    {/* Kartu Masyarakat Umum */}
                    <div
                        style={{
                            padding: isPortrait ? 26 : 24,
                            borderRadius: 18,
                            border: '1.5px solid #e2e8f0',
                            background: AQR_THEME.cardBgSoft,
                            opacity: isClicked ? 0.35 : 0.85,
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <span style={{ fontSize: isPortrait ? 24 : 21, fontWeight: 800 }}>Masyarakat Umum</span>
                            <span
                                style={{
                                    padding: '4px 12px',
                                    borderRadius: 8,
                                    background: '#e2e8f0',
                                    color: '#475569',
                                    fontSize: isPortrait ? 16 : 14,
                                    fontWeight: 700,
                                }}
                            >
                                Publik
                            </span>
                        </div>
                        <div style={{ fontSize: isPortrait ? 18 : 16, color: AQR_THEME.textMuted, marginTop: 8, fontWeight: 500 }}>
                            Calon orang tua murid, tamu, dan informasi PPDB.
                        </div>
                    </div>

                    {/* Animated Cursor */}
                    <div
                        style={{
                            position: 'absolute',
                            left: cursorX,
                            top: cursorY,
                            transform: `scale(${cursorScale})`,
                            pointerEvents: 'none',
                            opacity: interpolate(frame, [22, 32], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                        }}
                    >
                        {isClicked && (
                            <div
                                style={{
                                    position: 'absolute',
                                    left: -18,
                                    top: -18,
                                    width: 56,
                                    height: 56,
                                    borderRadius: 999,
                                    border: `3.5px solid ${AQR_THEME.yellow}`,
                                    opacity: interpolate(frame, [82, 108], [0.95, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
                                    transform: `scale(${interpolate(frame, [82, 108], [0.4, 1.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })})`,
                                }}
                            />
                        )}
                        <CursorPointerIcon size={isPortrait ? 48 : 44} />
                    </div>
                </div>
            </div>
        </SceneShell>
    );
}
