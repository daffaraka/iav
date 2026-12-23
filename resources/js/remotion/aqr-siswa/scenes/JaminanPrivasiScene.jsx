import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import SceneShell from '../components/SceneShell.jsx';
import { CheckBadgeIcon, LockClosedIcon, ShieldLockIcon, TicketIcon } from '../components/BrandIcons.jsx';
import { AQR_THEME } from '../aqrSiswaTheme.js';

const PRIVACY_GUARANTEES = [
    {
        title: 'Diterima Resmi oleh Sekolah',
        desc: 'Laporan masuk langsung ke sistem layanan unit sekolahmu.',
        accent: AQR_THEME.bluePrimary,
    },
    {
        title: 'Identitas Terjaga',
        desc: 'Data pelapor tidak dipublikasikan ke halaman umum.',
        accent: AQR_THEME.yellow,
    },
    {
        title: 'Akses Lacak Terkunci',
        desc: 'Progres hanya bisa dibuka dengan Nomor Tiket & Email pelapor.',
        accent: AQR_THEME.blueDeep,
    },
];

export default function JaminanPrivasiScene({ isPortrait = false }) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const headerIn = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
    const flowProgress = interpolate(frame, [20, 68], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
    const lockBannerIn = spring({ frame: frame - 78, fps, config: { damping: 15, stiffness: 120 } });

    return (
        <SceneShell durationInFrames={165} isPortrait={isPortrait}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: isPortrait ? 34 : 28 }}>
                <div
                    style={{
                        textAlign: 'center',
                        transform: `translateY(${interpolate(headerIn, [0, 1], [24, 0])}px)`,
                        opacity: headerIn,
                    }}
                >
                    <div
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 10,
                            padding: '8px 22px',
                            borderRadius: 999,
                            background: AQR_THEME.yellowSoft,
                            border: `2px solid ${AQR_THEME.yellowBright}`,
                            color: AQR_THEME.blueDeep,
                            fontSize: isPortrait ? 20 : 17,
                            fontWeight: 800,
                            marginBottom: 12,
                        }}
                    >
                        <ShieldLockIcon size={22} color={AQR_THEME.bluePrimary} />
                        <span>Jaminan Keamanan Laporan</span>
                    </div>
                    <h2 style={{ margin: 0, fontSize: isPortrait ? 54 : 52, lineHeight: 1.12, fontWeight: 800, color: AQR_THEME.blueDeep, letterSpacing: '-0.025em' }}>
                        Laporanmu <span style={{ color: AQR_THEME.blueBright }}>Aman</span> &amp; Bersifat{' '}
                        <span style={{ color: AQR_THEME.red }}>Privat</span>
                    </h2>
                </div>

                {/* Alur Aman: Tiket Siswa -> Gerbang Aman -> 3 Jaminan Netral (Opsi 1) */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: isPortrait ? '1fr' : '0.82fr 0.44fr 1.28fr',
                        gap: isPortrait ? 24 : 28,
                        alignItems: 'center',
                    }}
                >
                    {/* Kartu Tiket Siswa */}
                    <div
                        style={{
                            background: AQR_THEME.blueDeep,
                            color: AQR_THEME.white,
                            borderRadius: 22,
                            padding: isPortrait ? 30 : 28,
                            borderBottom: `6px solid ${AQR_THEME.yellowBright}`,
                            textAlign: 'center',
                            boxShadow: '0 20px 44px rgba(30, 58, 138, 0.22)',
                        }}
                    >
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: AQR_THEME.yellowBright, fontWeight: 800, fontSize: isPortrait ? 26 : 22 }}>
                            <TicketIcon size={28} color={AQR_THEME.yellowBright} />
                            <span>Tiket #482910</span>
                        </div>
                        <div style={{ fontSize: isPortrait ? 20 : 18, color: AQR_THEME.white, marginTop: 10, fontWeight: 700 }}>
                            Laporan Warga Sekolah
                        </div>
                        <div style={{ fontSize: isPortrait ? 17 : 15, color: '#bfdbfe', marginTop: 6, fontWeight: 600 }}>
                            Terverifikasi NIS Aktif
                        </div>
                    </div>

                    {/* Garis Alur + Ikon Perisai */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                        <div
                            style={{
                                width: isPortrait ? 72 : 66,
                                height: isPortrait ? 72 : 66,
                                borderRadius: 999,
                                background: AQR_THEME.white,
                                border: `3px solid ${AQR_THEME.bluePrimary}`,
                                boxShadow: '0 10px 24px rgba(29, 78, 216, 0.2)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transform: `scale(${interpolate(flowProgress, [0, 0.5, 1], [0.86, 1.08, 1])})`,
                            }}
                        >
                            <ShieldLockIcon size={36} color={AQR_THEME.bluePrimary} />
                        </div>
                        <div style={{ width: '100%', height: 8, borderRadius: 999, background: AQR_THEME.blueBorder, overflow: 'hidden' }}>
                            <div
                                style={{
                                    width: `${flowProgress * 100}%`,
                                    height: '100%',
                                    background: `linear-gradient(90deg, ${AQR_THEME.bluePrimary}, ${AQR_THEME.yellow})`,
                                }}
                            />
                        </div>
                        <div style={{ fontSize: isPortrait ? 17 : 15, fontWeight: 800, color: AQR_THEME.blueDeep }}>
                            Jalur Aman AQR
                        </div>
                    </div>

                    {/* 3 Kartu Jaminan Keamanan (Tanpa Menyebut Jabatan Internal) */}
                    <div style={{ display: 'grid', gap: 14 }}>
                        {PRIVACY_GUARANTEES.map((item, idx) => {
                            const itemSpring = spring({
                                frame: frame - (42 + idx * 10),
                                fps,
                                config: { damping: 16, stiffness: 120 },
                            });
                            return (
                                <div
                                    key={item.title}
                                    style={{
                                        opacity: itemSpring,
                                        transform: `translateX(${interpolate(itemSpring, [0, 1], [28, 0])}px)`,
                                        background: AQR_THEME.white,
                                        border: `2px solid ${AQR_THEME.blueBorder}`,
                                        borderLeft: `7px solid ${item.accent}`,
                                        borderRadius: 16,
                                        padding: isPortrait ? '18px 22px' : '16px 22px',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 16,
                                        boxShadow: '0 10px 24px rgba(30, 58, 138, 0.08)',
                                    }}
                                >
                                    <CheckBadgeIcon size={isPortrait ? 32 : 28} color={AQR_THEME.bluePrimary} />
                                    <div>
                                        <div style={{ fontSize: isPortrait ? 22 : 19, fontWeight: 800, color: AQR_THEME.blueDeep }}>
                                            {item.title}
                                        </div>
                                        <div style={{ fontSize: isPortrait ? 17 : 15, color: AQR_THEME.textMuted, marginTop: 3, fontWeight: 600 }}>
                                            {item.desc}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Penegasan Sekat Akses (Merah Tegas) */}
                <div
                    style={{
                        transform: `translateY(${interpolate(lockBannerIn, [0, 1], [24, 0])}px)`,
                        opacity: lockBannerIn,
                        background: AQR_THEME.redSoft,
                        border: `2.5px solid ${AQR_THEME.red}`,
                        borderRadius: 20,
                        padding: isPortrait ? '24px 28px' : '20px 28px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 16,
                        boxShadow: '0 12px 28px rgba(220, 38, 38, 0.12)',
                    }}
                >
                    <LockClosedIcon size={isPortrait ? 34 : 30} color={AQR_THEME.red} />
                    <div style={{ fontSize: isPortrait ? 23 : 21, fontWeight: 700, color: AQR_THEME.redDeep }}>
                        <strong>Tertutup dari Publik:</strong> Siswa lain maupun masyarakat umum{' '}
                        <span style={{ textDecoration: 'underline', textDecorationColor: AQR_THEME.yellow, textDecorationThickness: 3 }}>
                            tidak dapat melihat
                        </span>{' '}
                        isi laporanmu.
                    </div>
                </div>
            </div>
        </SceneShell>
    );
}
