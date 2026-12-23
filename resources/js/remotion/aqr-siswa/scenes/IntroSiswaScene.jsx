import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import SceneShell from '../components/SceneShell.jsx';
import { CheckBadgeIcon, MailNotifIcon, ShieldLockIcon } from '../components/BrandIcons.jsx';
import { AQR_THEME } from '../aqrSiswaTheme.js';

const TRUST_POINTS = [
    {
        icon: 'shield',
        label: 'Privat & Aman',
        desc: 'Tertutup dari publik & siswa lain',
        accent: AQR_THEME.red,
        bg: AQR_THEME.redSoft,
    },
    {
        icon: 'check',
        label: 'Terverifikasi NIS',
        desc: 'Identitas siswa otomatis valid',
        accent: AQR_THEME.bluePrimary,
        bg: AQR_THEME.blueSoft,
    },
    {
        icon: 'mail',
        label: 'Notifikasi Email',
        desc: 'Tiket & update progres masuk email',
        accent: AQR_THEME.yellowDark,
        bg: AQR_THEME.yellowSoft,
    },
];

export default function IntroSiswaScene({ isPortrait = false }) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const badgeSpring = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
    const titleSpring = spring({ frame: frame - 10, fps, config: { damping: 16, stiffness: 105 } });
    const subOpacity = interpolate(frame, [24, 42], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

    const renderIcon = (type) => {
        if (type === 'shield') return <ShieldLockIcon size={isPortrait ? 34 : 30} color={AQR_THEME.red} />;
        if (type === 'check') return <CheckBadgeIcon size={isPortrait ? 34 : 30} color={AQR_THEME.bluePrimary} />;
        return <MailNotifIcon size={isPortrait ? 34 : 30} color={AQR_THEME.yellowDark} dotColor={AQR_THEME.red} />;
    };

    return (
        <SceneShell durationInFrames={135} isPortrait={isPortrait}>
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    maxWidth: isPortrait ? 920 : 1280,
                    margin: '0 auto',
                    gap: isPortrait ? 34 : 26,
                }}
            >
                <div
                    style={{
                        transform: `scale(${badgeSpring})`,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 12,
                        padding: isPortrait ? '14px 28px' : '11px 24px',
                        borderRadius: 999,
                        background: AQR_THEME.yellowSoft,
                        border: `2px solid ${AQR_THEME.yellowBright}`,
                        color: AQR_THEME.blueDeep,
                        fontSize: isPortrait ? 24 : 20,
                        fontWeight: 800,
                    }}
                >
                    <ShieldLockIcon size={isPortrait ? 28 : 22} color={AQR_THEME.bluePrimary} />
                    <span>Khusus Siswa &amp; Orang Tua (Warga Sekolah)</span>
                </div>

                <h1
                    style={{
                        margin: 0,
                        fontSize: isPortrait ? 74 : 80,
                        lineHeight: 1.09,
                        fontWeight: 800,
                        letterSpacing: '-0.03em',
                        color: AQR_THEME.blueDeep,
                        transform: `translateY(${interpolate(titleSpring, [0, 1], [36, 0])}px)`,
                        opacity: titleSpring,
                    }}
                >
                    Punya Kendala di Sekolah?
                    <br />
                    <span style={{ color: AQR_THEME.blueBright }}>Lapor di AQR</span>{' '}
                    <span
                        style={{
                            color: AQR_THEME.red,
                            borderBottom: `6px solid ${AQR_THEME.yellowBright}`,
                            paddingBottom: 2,
                        }}
                    >
                        dengan Aman
                    </span>
                </h1>

                <p
                    style={{
                        margin: 0,
                        opacity: subOpacity,
                        fontSize: isPortrait ? 29 : 26,
                        lineHeight: 1.5,
                        color: AQR_THEME.textMuted,
                        maxWidth: isPortrait ? 840 : 960,
                        fontWeight: 600,
                    }}
                >
                    Sampaikan keluhan, saran, atau permintaan bantuan sekolah cukup dalam 4 langkah mudah—privat,
                    terpantau, dan pemberitahuan langsung dikirim ke emailmu.
                </p>

                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
                        gap: isPortrait ? 20 : 24,
                        width: '100%',
                        marginTop: isPortrait ? 18 : 16,
                    }}
                >
                    {TRUST_POINTS.map((item, idx) => {
                        const cardSpring = spring({
                            frame: frame - (38 + idx * 10),
                            fps,
                            config: { damping: 16, stiffness: 120 },
                        });
                        return (
                            <div
                                key={item.label}
                                style={{
                                    transform: `translateY(${interpolate(cardSpring, [0, 1], [28, 0])}px)`,
                                    opacity: cardSpring,
                                    background: AQR_THEME.white,
                                    border: `2px solid ${AQR_THEME.blueBorder}`,
                                    borderTop: `5px solid ${item.accent}`,
                                    borderRadius: 20,
                                    padding: isPortrait ? '26px 28px' : '24px 26px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: 18,
                                    textAlign: 'left',
                                    boxShadow: '0 14px 32px rgba(30, 58, 138, 0.08)',
                                }}
                            >
                                <div
                                    style={{
                                        width: isPortrait ? 60 : 54,
                                        height: isPortrait ? 60 : 54,
                                        borderRadius: 14,
                                        background: item.bg,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                    }}
                                >
                                    {renderIcon(item.icon)}
                                </div>
                                <div>
                                    <div style={{ fontSize: isPortrait ? 24 : 21, fontWeight: 800, color: AQR_THEME.blueDeep }}>
                                        {item.label}
                                    </div>
                                    <div style={{ fontSize: isPortrait ? 18 : 16, color: AQR_THEME.textMuted, marginTop: 4, fontWeight: 600 }}>
                                        {item.desc}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </SceneShell>
    );
}
