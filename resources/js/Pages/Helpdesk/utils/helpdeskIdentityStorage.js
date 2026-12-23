const DEFAULT_TTL_DAYS = 90;
const SCHEMA_VERSION = 1;

export const IDENTITY_STORAGE_KEYS = {
    WARGA_SEKOLAH: 'aqr_identity_warga_sekolah',
    MASYARAKAT_UMUM: 'aqr_identity_masyarakat_umum',
    KARYAWAN: 'aqr_identity_karyawan',
};

export function loadSavedIdentity(key) {
    try {
        const raw = window.localStorage.getItem(key);
        if (!raw) return null;

        const parsed = JSON.parse(raw);
        if (parsed?.v !== SCHEMA_VERSION) {
            window.localStorage.removeItem(key);
            return null;
        }
        if (parsed?.expiresAt && Date.now() > parsed.expiresAt) {
            window.localStorage.removeItem(key);
            return null;
        }

        return parsed?.data ?? null;
    } catch {
        return null;
    }
}

export function saveIdentity(key, data, ttlDays = DEFAULT_TTL_DAYS) {
    try {
        const payload = {
            v: SCHEMA_VERSION,
            expiresAt: Date.now() + ttlDays * 24 * 60 * 60 * 1000,
            data,
        };
        window.localStorage.setItem(key, JSON.stringify(payload));
    } catch {
        // Abaikan jika browser membatasi akses storage
    }
}

export function clearIdentity(key) {
    try {
        window.localStorage.removeItem(key);
    } catch {
        // Abaikan jika browser membatasi akses storage
    }
}

export function loadLastKnownEmail() {
    for (const key of Object.values(IDENTITY_STORAGE_KEYS)) {
        const saved = loadSavedIdentity(key);
        if (saved?.email) return saved.email;
    }
    return '';
}
