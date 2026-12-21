export const LEVEL_THEME_MAP = {
    1: {
        badge: 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-500/15 dark:text-teal-300 dark:border-teal-500/30',
        bar: 'bg-teal-500',
        softBg: 'bg-teal-50/70 dark:bg-teal-950/30 border-teal-200/80 dark:border-teal-800/50',
        text: 'text-teal-700 dark:text-teal-300',
    },
    2: {
        badge: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30',
        bar: 'bg-sky-500',
        softBg: 'bg-sky-50/70 dark:bg-sky-950/30 border-sky-200/80 dark:border-sky-800/50',
        text: 'text-sky-700 dark:text-sky-300',
    },
    3: {
        badge: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
        bar: 'bg-amber-500',
        softBg: 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200/80 dark:border-amber-800/50',
        text: 'text-amber-700 dark:text-amber-300',
    },
    4: {
        badge: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30',
        bar: 'bg-orange-500',
        softBg: 'bg-orange-50/70 dark:bg-orange-950/30 border-orange-200/80 dark:border-orange-800/50',
        text: 'text-orange-700 dark:text-orange-300',
    },
    5: {
        badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
        bar: 'bg-rose-600',
        softBg: 'bg-rose-50/70 dark:bg-rose-950/30 border-rose-200/80 dark:border-rose-800/50',
        text: 'text-rose-700 dark:text-rose-300',
    },
};

export function getLevelTheme(levelNumber) {
    return LEVEL_THEME_MAP[levelNumber] || LEVEL_THEME_MAP[3];
}

export function formatSignedScore(score, digits = 3) {
    const num = Number.isFinite(Number(score)) ? Number(score) : 0;
    const clamped = Math.max(-1, Math.min(1, num));
    return `${clamped >= 0 ? '+' : ''}${clamped.toFixed(digits)}`;
}

/**
 * Mengubah nilai [-1, +1] menjadi persentase posisi [0%, 100%] pada meter bipolar.
 */
export function scoreToPercent(score) {
    const num = Number.isFinite(Number(score)) ? Number(score) : 0;
    const clamped = Math.max(-1, Math.min(1, num));
    return ((clamped + 1) / 2) * 100;
}

export function resolveLevelNumberFromLabel(label) {
    if (!label) return 3;
    const match = String(label).match(/Level\s*(\d)/i);
    return match ? Number(match[1]) : 3;
}
