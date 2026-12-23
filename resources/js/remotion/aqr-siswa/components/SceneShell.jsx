import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { AQR_THEME } from '../aqrSiswaTheme.js';

export default function SceneShell({
    children,
    stepNumber = null,
    stepTitle = '',
    durationInFrames = 150,
    isPortrait = false,
}) {
    const frame = useCurrentFrame();

    const enterOpacity = interpolate(frame, [0, 14], [0, 1], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    const exitOpacity = interpolate(frame, [durationInFrames - 14, durationInFrames], [1, 0], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
    });

    const opacity = Math.min(enterOpacity, exitOpacity);

    return (
        <AbsoluteFill
            style={{
                fontFamily: AQR_THEME.fontFamily,
                background: `radial-gradient(circle at 12% 10%, rgba(37, 99, 235, 0.14) 0%, transparent 42%), radial-gradient(circle at 90% 88%, rgba(250, 204, 21, 0.16) 0%, transparent 42%), linear-gradient(155deg, ${AQR_THEME.white} 0%, ${AQR_THEME.canvasTint} 100%)`,
                color: AQR_THEME.textDark,
                opacity,
                padding: isPortrait ? '64px 56px' : '48px 84px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
            }}
        >
            {/* Top Brand Accent Ribbon (Biru - Kuning - Merah) */}
            <div
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    height: 10,
                    display: 'flex',
                }}
            >
                <div style={{ flex: 6, background: AQR_THEME.blueDeep }} />
                <div style={{ flex: 2.5, background: AQR_THEME.yellowBright }} />
                <div style={{ flex: 1.5, background: AQR_THEME.red }} />
            </div>

            {/* Subtle architectural grid */}
            <div
                style={{
                    position: 'absolute',
                    inset: 0,
                    backgroundImage:
                        'linear-gradient(rgba(30,58,138,0.045) 1px, transparent 1px), linear-gradient(90deg, rgba(30,58,138,0.045) 1px, transparent 1px)',
                    backgroundSize: '64px 64px',
                    pointerEvents: 'none',
                }}
            />

            {/* Header Bar */}
            <div
                style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 20,
                }}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                        style={{
                            width: isPortrait ? 54 : 50,
                            height: isPortrait ? 54 : 50,
                            borderRadius: 14,
                            background: AQR_THEME.blueDeep,
                            borderBottom: `4px solid ${AQR_THEME.yellowBright}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 800,
                            fontSize: isPortrait ? 27 : 25,
                            color: AQR_THEME.white,
                            boxShadow: '0 10px 24px rgba(30, 58, 138, 0.24)',
                        }}
                    >
                        A
                    </div>
                    <div>
                        <div style={{ fontSize: isPortrait ? 24 : 21, fontWeight: 800, color: AQR_THEME.blueDeep, letterSpacing: '-0.02em' }}>
                            Avicenna Quick Response
                        </div>
                        <div style={{ fontSize: isPortrait ? 16 : 14, color: AQR_THEME.blueBright, fontWeight: 700 }}>
                            Panduan Khusus Siswa &amp; Orang Tua
                        </div>
                    </div>
                </div>

                {stepNumber !== null && (
                    <div
                        style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: isPortrait ? '12px 24px' : '10px 22px',
                            borderRadius: 999,
                            background: AQR_THEME.blueDeep,
                            border: `2px solid ${AQR_THEME.yellowBright}`,
                            fontSize: isPortrait ? 19 : 16,
                            fontWeight: 700,
                            color: AQR_THEME.white,
                            boxShadow: '0 8px 20px rgba(30, 58, 138, 0.18)',
                        }}
                    >
                        <span style={{ color: AQR_THEME.yellowBright, fontWeight: 800 }}>Langkah {stepNumber}/4</span>
                        {stepTitle ? <span style={{ color: '#dbeafe' }}>• {stepTitle}</span> : null}
                    </div>
                )}
            </div>

            {/* Scene Main Content */}
            <div
                style={{
                    position: 'relative',
                    zIndex: 2,
                    flex: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                }}
            >
                {children}
            </div>

            {/* Minimal Bottom Indicator */}
            <div
                style={{
                    position: 'relative',
                    zIndex: 2,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: 14,
                    borderTop: `1.5px solid ${AQR_THEME.blueBorder}`,
                    fontSize: isPortrait ? 17 : 15,
                    color: AQR_THEME.textMuted,
                    fontWeight: 700,
                }}
            >
                <span style={{ color: AQR_THEME.blueDeep }}>helpdesk.avicenna • Jalur Warga Sekolah</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span
                        style={{
                            width: 10,
                            height: 10,
                            borderRadius: 999,
                            background: AQR_THEME.red,
                            display: 'inline-block',
                        }}
                    />
                    <span style={{ color: AQR_THEME.bluePrimary }}>Privat • Terverifikasi NIS • Notifikasi Email</span>
                </div>
            </div>
        </AbsoluteFill>
    );
}
