import { loadFont } from '@remotion/google-fonts/PlusJakartaSans';

const { fontFamily: plusJakartaFontFamily } = loadFont('normal', {
    weights: ['500', '600', '700', '800'],
    subsets: ['latin'],
});

export const AQR_SISWA_FPS = 30;
export const AQR_SISWA_DURATION = 900; // 30 detik @ 30 fps

export const AQR_SISWA_SCENES = [
    { id: 'intro', step: null, label: 'Pembuka', from: 0, duration: 135 },
    { id: 'pilih-peran', step: 1, label: 'Pilih Warga Sekolah', from: 135, duration: 150 },
    { id: 'verifikasi-nis', step: 2, label: 'Verifikasi NIS', from: 285, duration: 150 },
    { id: 'isi-laporan', step: 3, label: 'Isi Laporan & Email', from: 435, duration: 150 },
    { id: 'privasi', step: null, label: 'Jaminan Privasi', from: 585, duration: 165 },
    { id: 'lacak', step: 4, label: 'Update Email & Lacak', from: 750, duration: 150 },
];

export const AQR_THEME = {
    fontFamily: `${plusJakartaFontFamily}, ui-sans-serif, system-ui, -apple-system, sans-serif`,
    // Dominan Putih & Biru
    white: '#ffffff',
    canvasBg: '#f8fafc',
    canvasTint: '#eff6ff',
    cardBg: '#ffffff',
    cardBgSoft: '#f1f5f9',
    blueDeep: '#1e3a8a',
    bluePrimary: '#1d4ed8',
    blueBright: '#2563eb',
    blueSoft: '#eff6ff',
    blueBorder: '#bfdbfe',
    // Aksen Kuning Hangat
    yellow: '#eab308',
    yellowBright: '#facc15',
    yellowDark: '#a16207',
    yellowSoft: '#fefce8',
    yellowBorder: '#fde047',
    // Aksen Merah Tegas
    red: '#dc2626',
    redDeep: '#b91c1c',
    redSoft: '#fef2f2',
    redBorder: '#fecaca',
    // Teks & Garis Netral
    textDark: '#0f172a',
    textMuted: '#475569',
    borderLight: '#dbeafe',
};

export function typewriterText(text, frame, startFrame, charsPerFrame = 0.6) {
    if (frame <= startFrame) return '';
    const visibleLength = Math.floor((frame - startFrame) * charsPerFrame);
    return text.slice(0, Math.min(text.length, Math.max(0, visibleLength)));
}
