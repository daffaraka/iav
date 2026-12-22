const CATEGORY_META = {
    aqr_tiket: {
        label: 'AQR Tiket',
        icon: 'ph-duotone ph-ticket',
        badgeClass: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
        accentBorder: 'border-l-blue-500',
    },
    tiket_karyawan: {
        label: 'Tiket Karyawan',
        icon: 'ph-duotone ph-briefcase',
        badgeClass: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
        accentBorder: 'border-l-amber-500',
    },
    kanban_task: {
        label: 'Kanban Task',
        icon: 'ph-duotone ph-kanban',
        badgeClass: 'bg-brand-50 text-brand-700 dark:bg-brand-500/15 dark:text-brand-300',
        accentBorder: 'border-l-brand-500',
    },
    meeting: {
        label: 'Meeting',
        icon: 'ph-duotone ph-calendar-blank',
        badgeClass: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300',
        accentBorder: 'border-l-indigo-500',
    },
};

const TYPE_META = {
    new: { label: 'Baru', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
    assigned: { label: 'Penugasan', className: 'bg-blue-50 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300' },
    disposisi: { label: 'Disposisi', className: 'bg-violet-50 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300' },
    collaborator: { label: 'Kolaborator', className: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300' },
    respon: { label: 'Respon Baru', className: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
    proses: { label: 'Diproses', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
    progress: { label: 'Progres', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
    status_changed: { label: 'Status Berubah', className: 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300' },
    comment: { label: 'Komentar', className: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300' },
    reminder: { label: 'Pengingat', className: 'bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300' },
    updated: { label: 'Diperbarui', className: 'bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300' },
    selesai: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
    completed: { label: 'Selesai', className: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300' },
};

const HIDDEN_COMPACT_KEYS = new Set(['No. Tiket', 'Judul Kendala', 'Judul Task', 'Agenda Meeting', 'Status']);

function truncateText(text, maxLength = 100) {
    const clean = String(text || '').trim();
    if (clean.length <= maxLength) {
        return clean;
    }
    return `${clean.slice(0, maxLength - 3).trimEnd()}...`;
}

function formatNotificationTitle(category, data, fallbackLabel) {
    const rawTitle = data.title || data.judul || fallbackLabel;
    if (category === 'aqr_tiket' && data.type === 'new' && data.no_tiket) {
        return `Tiket Baru : ${data.no_tiket}`;
    }
    if (typeof rawTitle === 'string' && rawTitle.startsWith('Tiket AQR Baru:')) {
        return rawTitle.replace(/^Tiket AQR Baru:\s*/, 'Tiket Baru : ');
    }
    return rawTitle;
}

function formatNotificationMessage(category, data) {
    const rawMessage = data.message || data.pesan || 'Ada pembaruan baru.';
    if (category === 'aqr_tiket') {
        const ticketTitle = data.judul || data.meta?.['Judul Kendala'];
        if (ticketTitle && (data.type === 'new' || /^Tiket (bantuan )?baru/i.test(rawMessage))) {
            return truncateText(ticketTitle, 100);
        }
    }
    return rawMessage;
}

export function extractMetaPairs(data = {}, compact = false, limit = 4) {
    const rawMeta = data?.meta;
    if (!rawMeta || typeof rawMeta !== 'object') {
        return [];
    }

    const entries = Object.entries(rawMeta).filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== '');
    const filtered = compact ? entries.filter(([key]) => !HIDDEN_COMPACT_KEYS.has(key)) : entries;

    return filtered.slice(0, limit).map(([key, value]) => ({
        key,
        value: String(value),
    }));
}

export function resolveNotificationMeta(notification) {
    const data = notification?.data || {};
    const category = data.category || (data.tiket_id ? 'aqr_tiket' : 'kanban_task');
    const meta = CATEGORY_META[category] || {
        label: 'Notifikasi',
        icon: 'ph-duotone ph-bell',
        badgeClass: 'bg-slate-100 text-slate-700 dark:bg-surface-700 dark:text-slate-300',
        accentBorder: 'border-l-brand-500',
    };
    const typeInfo = TYPE_META[data.type] || null;

    return {
        category,
        label: meta.label,
        icon: meta.icon,
        badgeClass: meta.badgeClass,
        accentBorder: meta.accentBorder,
        typeLabel: typeInfo?.label || null,
        typeBadgeClass: typeInfo?.className || '',
        title: formatNotificationTitle(category, data, meta.label),
        message: formatNotificationMessage(category, data),
        url: data.url || '/notifications',
        actionLabel: data.action_label || 'Lihat Detail',
        metaPairs: extractMetaPairs(data, true, 4),
        allMetaPairs: extractMetaPairs(data, false, 8),
        createdAt: notification?.created_at || null,
        createdAtHuman: notification?.created_at_human || 'Baru saja',
        isUnread: !notification?.read_at,
    };
}
