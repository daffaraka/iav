import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import SceneShell from '../components/SceneShell.jsx';
import { CheckBadgeIcon, MailNotifIcon, ShieldLockIcon } from '../components/BrandIcons.jsx';
import { AQR_THEME } from '../aqrSiswaTheme.js';

const STATUS_STEPS = [
    {
        label: 'Baru',
        desc: 'Tiket diterima sekolah',
        color: AQR_THEME.bluePrimary,
        softBg: AQR_THEME.blueSoft,
        activeAt: 14,
    },
    {
        label: 'Sedang Diproses',
        desc: 'Tindak lanjut berjalan',
        color: AQR_THEME.yellowDark,
        softBg: AQR_THEME.yellowSoft,
        activeAt: 42,
    },
    {
        label: 'Selesai',
        desc: 'Respon tuntas & penilaian',
        color: AQR_THEME.blueDeep,
        softBg: AQR_THEME.blueSoft,
        activeAt: 70,
    },
];

export default function LacakStatusScene({ isPortrait = false }) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const headerIn = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
    const emailBannerIn = spring({ frame: frame - 52, fps, config: { damping: 15, stiffness: 120 } });
    const outroIn = spring({ frame: frame - 96, fps, config: { damping: 16, stiffness: 110 } });

    return (
        <SceneShell stepNumber={4} stepTitle="Update Email & Lacak" durationInFrames={150} isPortrait={isPortrait}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 30 : 24 }}>
                <div
                    style={{
                        textAlign: 'center',
                        transform: `translateY(${interpolate(headerIn, [0, 1], [24, 0])}px)`,
                        opacity: headerIn,
                    }}
                >
                    <h2 style={{ margin: 0, fontSize: isPortrait ? 54 : 50, lineHeight: 1.12, fontWeight: 800, color: AQR_THEME.blueDeep, letterSpacing: '-0.025em' }}>
                        Pantau via <span style={{ color: AQR_THEME.blueBright }}>Notifikasi Email</span> &amp;{' '}
                        <span style={{ color: AQR_THEME.red }}>Lacak Tiket</span>
                    </h2>
                    <p style={{ marginTop: 10, fontSize: isPortrait ? 23 : 20, color: AQR_THEME.textMuted, fontWeight: 600 }}>
                        Cek progres kapan saja dengan <strong>Nomor Tiket + Email</strong>, atau tunggu kabar langsung di kotak masukmu.
                    </p>
                </div>

                {/* Tracking Card Mockup */}
                <div
                    style={{
                        background: AQR_THEME.white,
                        color: AQR_THEME.textDark,
                        borderRadius: 24,
                        padding: isPortrait ? 30 : 28,
                        border: `2px solid ${AQR_THEME.blueBorder}`,
                        boxShadow: '0 22px 52px rgba(30, 58, 138, 0.12)',
                        maxWidth: isPortrait ? '100%' : 1240,
                        width: '100%',
                        margin: '0 auto',
                    }}
                >
                    <div
                        style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 14,
                            paddingBottom: 16,
                            borderBottom: `1.5px solid ${AQR_THEME.blueBorder}`,
                            marginBottom: 20,
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                            <span
                                style={{
                                    padding: '7px 16px',
                                    borderRadius: 10,
                                    background: AQR_THEME.blueDeep,
                                    color: AQR_THEME.yellowBright,
                                    fontWeight: 800,
                                    fontSize: isPortrait ? 23 : 20,
                                    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                }}
                            >
                                #482910
                            </span>
                            <span style={{ fontSize: isPortrait ? 22 : 19, fontWeight: 800, color: AQR_THEME.blueDeep }}>
                                AC Ruang X-2 Kurang Dingin
                            </span>
                        </div>
                        <span style={{ fontSize: isPortrait ? 18 : 16, color: AQR_THEME.textMuted, fontWeight: 700 }}>
                            SMA Avicenna Cinere
                        </span>
                    </div>

                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: isPortrait ? '1fr' : 'repeat(3, 1fr)',
                            gap: 16,
                        }}
                    >
                        {STATUS_STEPS.map((step) => {
                            const isReached = frame >= step.activeAt;
                            const stepSpring = spring({
                                frame: frame - step.activeAt,
                                fps,
                                config: { damping: 14, stiffness: 140 },
                            });
                            return (
                                <div
                                    key={step.label}
                                    style={{
                                        padding: isPortrait ? 20 : 18,
                                        borderRadius: 16,
                                        border: `2px solid ${isReached ? step.color : '#e2e8f0'}`,
                                        background: isReached ? step.softBg : AQR_THEME.cardBgSoft,
                                        opacity: isReached ? 1 : 0.42,
                                        transform: isReached ? `scale(${interpolate(stepSpring, [0, 1], [0.95, 1])})` : 'scale(0.98)',
                                    }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                        <span style={{ fontSize: isPortrait ? 21 : 19, fontWeight: 800, color: isReached ? step.color : '#64748b' }}>
                                            {step.label}
                                        </span>
                                        {isReached && <CheckBadgeIcon size={24} color={step.color} />}
                                    </div>
                                    <div style={{ fontSize: isPortrait ? 17 : 15, color: AQR_THEME.textMuted, marginTop: 5, fontWeight: 600 }}>
                                        {step.desc}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Pemberitahuan Email Pengirim saat Progres Update */}
                    <div
                        style={{
                            marginTop: 18,
                            padding: isPortrait ? '16px 20px' : '14px 20px',
                            borderRadius: 14,
                            background: AQR_THEME.yellowSoft,
                            border: `2px solid ${AQR_THEME.yellow}`,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            gap: 16,
                            opacity: emailBannerIn,
                            transform: `translateY(${interpolate(emailBannerIn, [0, 1], [14, 0])}px)`,
                        }}
                    >
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                            <MailNotifIcon size={isPortrait ? 32 : 28} color={AQR_THEME.blueDeep} dotColor={AQR_THEME.red} />
                            <div style={{ fontSize: isPortrait ? 18 : 16, color: AQR_THEME.blueDeep, fontWeight: 700 }}>
                                <strong>Pemberitahuan ke Email Pengirim:</strong> Setiap pembaruan progres &amp; respon tiket otomatis dikirim ke{' '}
                                <span style={{ color: AQR_THEME.red }}>email pelapor</span>.
                            </div>
                        </div>
                    </div>
                </div>

                {/* Penutup CTA */}
                <div
                    style={{
                        opacity: outroIn,
                        transform: `translateY(${interpolate(outroIn, [0, 1], [20, 0])}px)`,
                        textAlign: 'center',
                        display: 'flex',
                        justifyContent: 'center',
                    }}
                >
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 14,
                            padding: isPortrait ? '16px 32px' : '14px 30px',
                            borderRadius: 999,
                            background: AQR_THEME.blueDeep,
                            border: `3px solid ${AQR_THEME.yellowBright}`,
                            color: AQR_THEME.white,
                            fontSize: isPortrait ? 25 : 22,
                            fontWeight: 800,
                            boxShadow: '0 14px 34px rgba(30, 58, 138, 0.28)',
                        }}
                    >
                        <ShieldLockIcon size={28} color={AQR_THEME.yellowBright} />
                        <span>Avicenna Quick Response — Suaramu Aman, Terpantau Jelas</span>
                    </div>
                </div>
            </div>
        </SceneShell>
    );
}
