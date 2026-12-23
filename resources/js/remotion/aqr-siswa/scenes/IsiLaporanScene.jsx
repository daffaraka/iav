import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import SceneShell from '../components/SceneShell.jsx';
import { CheckBadgeIcon, MailNotifIcon, TicketIcon } from '../components/BrandIcons.jsx';
import { AQR_THEME } from '../aqrSiswaTheme.js';

const FORM_FIELDS = [
    { label: 'Lokasi Sekolah', value: 'SMA Avicenna Cinere', appearAt: 12 },
    { label: 'Email Aktif Pelapor', value: 'raka.siswa@email.com', appearAt: 26 },
    { label: 'Judul Kendala', value: 'AC Ruang X-2 Kurang Dingin', appearAt: 40 },
    { label: 'Lampiran Foto (Opsional)', value: 'foto-ruang-x2.jpg', appearAt: 54 },
];

export default function IsiLaporanScene({ isPortrait = false }) {
    const frame = useCurrentFrame();
    const { fps } = useVideoConfig();

    const textIn = spring({ frame, fps, config: { damping: 16, stiffness: 110 } });
    const submitted = frame >= 84;
    const ticketSpring = spring({ frame: frame - 84, fps, config: { damping: 14, stiffness: 140 } });
    const mailSpring = spring({ frame: frame - 102, fps, config: { damping: 14, stiffness: 135 } });

    return (
        <SceneShell stepNumber={3} stepTitle="Isi Laporan & Email" durationInFrames={150} isPortrait={isPortrait}>
            <div
                style={{
                    display: 'grid',
                    gridTemplateColumns: isPortrait ? '1fr' : '0.95fr 1.15fr',
                    gap: isPortrait ? 44 : 68,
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
                        Langkah 03
                    </div>
                    <h2 style={{ margin: 0, fontSize: isPortrait ? 56 : 54, lineHeight: 1.12, fontWeight: 800, color: AQR_THEME.blueDeep, letterSpacing: '-0.025em' }}>
                        Kirim Laporan &amp; Terima{' '}
                        <span style={{ color: AQR_THEME.red }}>Notifikasi Email</span>
                    </h2>
                    <p style={{ marginTop: 22, fontSize: isPortrait ? 25 : 22, lineHeight: 1.55, color: AQR_THEME.textMuted, fontWeight: 500 }}>
                        Isi email aktif beserta detail kendala. Begitu tiket dikirim,{' '}
                        <strong style={{ color: AQR_THEME.blueDeep }}>nomor tiket &amp; ringkasan laporan langsung masuk ke email pengirim</strong>.
                    </p>
                </div>

                {/* Form & Ticket + Email Notification Overlay */}
                <div style={{ position: 'relative' }}>
                    <div
                        style={{
                            background: AQR_THEME.white,
                            color: AQR_THEME.textDark,
                            borderRadius: 26,
                            padding: isPortrait ? 34 : 32,
                            border: `2px solid ${AQR_THEME.blueBorder}`,
                            boxShadow: '0 24px 60px rgba(30, 58, 138, 0.14)',
                            opacity: submitted ? 0.22 : 1,
                            transform: submitted ? 'scale(0.97)' : 'scale(1)',
                        }}
                    >
                        <div style={{ display: 'grid', gap: 14 }}>
                            {FORM_FIELDS.map((field) => {
                                const fieldSpring = spring({
                                    frame: frame - field.appearAt,
                                    fps,
                                    config: { damping: 16, stiffness: 130 },
                                });
                                const isEmailField = field.label.includes('Email');
                                return (
                                    <div
                                        key={field.label}
                                        style={{
                                            opacity: fieldSpring,
                                            transform: `translateY(${interpolate(fieldSpring, [0, 1], [14, 0])}px)`,
                                        }}
                                    >
                                        <div style={{ fontSize: isPortrait ? 16 : 14, fontWeight: 700, color: AQR_THEME.blueDeep, marginBottom: 5 }}>
                                            {field.label}
                                        </div>
                                        <div
                                            style={{
                                                padding: isPortrait ? '14px 18px' : '12px 16px',
                                                borderRadius: 12,
                                                background: isEmailField ? AQR_THEME.yellowSoft : AQR_THEME.cardBgSoft,
                                                border: `1.5px solid ${isEmailField ? AQR_THEME.yellow : AQR_THEME.blueBorder}`,
                                                fontSize: isPortrait ? 20 : 18,
                                                fontWeight: 700,
                                                color: AQR_THEME.textDark,
                                            }}
                                        >
                                            {field.value}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div
                            style={{
                                marginTop: 20,
                                padding: isPortrait ? '17px 22px' : '14px 20px',
                                borderRadius: 14,
                                background: AQR_THEME.bluePrimary,
                                color: AQR_THEME.white,
                                textAlign: 'center',
                                fontSize: isPortrait ? 21 : 18,
                                fontWeight: 800,
                                transform: frame >= 74 && frame <= 83 ? 'scale(0.96)' : 'scale(1)',
                            }}
                        >
                            Kirim Tiket Laporan
                        </div>
                    </div>

                    {/* Ticket + Email Notification Cards */}
                    {submitted && (
                        <div
                            style={{
                                position: 'absolute',
                                inset: isPortrait ? '6% 2%' : '4% 3%',
                                display: 'flex',
                                flexDirection: 'column',
                                justifyContent: 'center',
                                gap: 18,
                            }}
                        >
                            {/* Kartu Tiket Dibuat */}
                            <div
                                style={{
                                    background: AQR_THEME.white,
                                    color: AQR_THEME.textDark,
                                    borderRadius: 22,
                                    padding: isPortrait ? '26px 28px' : '22px 26px',
                                    border: `2.5px solid ${AQR_THEME.bluePrimary}`,
                                    boxShadow: '0 22px 50px rgba(30, 58, 138, 0.22)',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    gap: 16,
                                    transform: `scale(${ticketSpring})`,
                                    opacity: ticketSpring,
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                                    <CheckBadgeIcon size={isPortrait ? 44 : 40} color={AQR_THEME.bluePrimary} />
                                    <div>
                                        <div style={{ fontSize: isPortrait ? 24 : 21, fontWeight: 800, color: AQR_THEME.blueDeep }}>
                                            Tiket Berhasil Dibuat
                                        </div>
                                        <div style={{ fontSize: isPortrait ? 17 : 15, color: AQR_THEME.textMuted, fontWeight: 600 }}>
                                            Simpan nomor ini untuk pelacakan
                                        </div>
                                    </div>
                                </div>
                                <div
                                    style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: 8,
                                        padding: '10px 18px',
                                        borderRadius: 12,
                                        background: AQR_THEME.blueDeep,
                                        color: AQR_THEME.yellowBright,
                                        fontSize: isPortrait ? 28 : 25,
                                        fontWeight: 800,
                                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                                    }}
                                >
                                    <TicketIcon size={24} color={AQR_THEME.yellowBright} />
                                    <span>#482910</span>
                                </div>
                            </div>

                            {/* Kartu Notifikasi Email Pengirim */}
                            <div
                                style={{
                                    background: AQR_THEME.yellowSoft,
                                    border: `2.5px solid ${AQR_THEME.yellow}`,
                                    borderLeft: `8px solid ${AQR_THEME.red}`,
                                    borderRadius: 22,
                                    padding: isPortrait ? '24px 28px' : '22px 26px',
                                    boxShadow: '0 20px 44px rgba(161, 98, 7, 0.16)',
                                    transform: `translateY(${interpolate(mailSpring, [0, 1], [28, 0])}px)`,
                                    opacity: mailSpring,
                                }}
                            >
                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                                        <MailNotifIcon size={isPortrait ? 36 : 32} color={AQR_THEME.blueDeep} dotColor={AQR_THEME.red} />
                                        <span style={{ fontSize: isPortrait ? 22 : 19, fontWeight: 800, color: AQR_THEME.blueDeep }}>
                                            Pemberitahuan Email Terkirim!
                                        </span>
                                    </div>
                                    <span
                                        style={{
                                            padding: '4px 12px',
                                            borderRadius: 999,
                                            background: AQR_THEME.red,
                                            color: AQR_THEME.white,
                                            fontSize: isPortrait ? 15 : 13,
                                            fontWeight: 800,
                                        }}
                                    >
                                        Otomatis
                                    </span>
                                </div>
                                <div style={{ fontSize: isPortrait ? 18 : 16, color: AQR_THEME.textDark, marginTop: 10, fontWeight: 700 }}>
                                    Ke: <span style={{ color: AQR_THEME.bluePrimary }}>raka.siswa@email.com</span>
                                </div>
                                <div style={{ fontSize: isPortrait ? 17 : 15, color: AQR_THEME.textMuted, marginTop: 4, fontWeight: 600 }}>
                                    Subjek: Open Tiket #482910 — Bukti laporan &amp; nomor tiket sudah dikirim ke kotak masukmu.
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </SceneShell>
    );
}
