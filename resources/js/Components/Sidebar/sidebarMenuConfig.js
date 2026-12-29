export const SIDEBAR_SHORTCUT_ITEMS = [
    {
        id: 'shortcut-dashboard',
        label: 'Dashboard',
        title: 'Dashboard Utama',
        href: '/dashboard',
        icon: 'ph-duotone ph-squares-four',
        exact: true,
        hoverIconClass: 'group-hover:text-brand-400',
    },
];

export const SIDEBAR_MENU_GROUPS = [
    {
        id: 'master',
        label: 'Master',
        icon: 'ph-duotone ph-squares-four',
        dotClass: 'bg-brand-500',
        hoverIconClass: 'group-hover:text-brand-400',
        badgeClass: 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/40',
        collapsedBadgeClass: 'bg-emerald-600 text-white border border-emerald-400/50',
        items: [
            {
                id: 'master-departement',
                label: 'Departemen',
                title: 'Departemen',
                href: '/departement',
                icon: 'ph-duotone ph-buildings',
            },
            {
                id: 'master-user',
                label: 'Manajemen User',
                title: 'Manajemen User',
                href: '/user',
                icon: 'ph-duotone ph-users',
                roles: ['super-admin'],
            },
            {
                id: 'master-hris-sync',
                label: 'Sinkronisasi HRIS',
                title: 'Master Data & Sinkronisasi HRIS',
                href: '/master-data/hris',
                icon: 'ph-duotone ph-arrows-clockwise',
                roles: ['super-admin', 'humas', 'direktur'],
            },
            {
                id: 'master-role',
                label: 'Manajemen Roles',
                title: 'Manajemen Roles',
                href: '/role',
                icon: 'ph-duotone ph-shield-check',
                roles: ['super-admin'],
            },
            {
                id: 'master-avicenna-way',
                label: 'Avicenna Way',
                title: 'Avicenna Way',
                href: '/avicenna-way',
                icon: 'ph-duotone ph-star',
            },
            {
                id: 'sekolah-master',
                label: 'Master Sekolah',
                title: 'Master Sekolah',
                href: '/sekolah',
                icon: 'ph-duotone ph-graduation-cap',
                roles: ['super-admin'],
            },
            {
                id: 'sekolah-master-ptn',
                label: 'Master PTN/PTS',
                title: 'Master PTN/PTS',
                href: '/master-ptn',
                icon: 'ph-duotone ph-bank',
                roles: ['super-admin'],
            },
            {
                id: 'sekolah-siswa',
                label: 'Data Siswa',
                title: 'Data Siswa',
                href: '/siswa',
                icon: 'ph-duotone ph-student',
                excludePrefixes: ['/siswa/sql-generator'],
                roles: ['super-admin'],
            },
            {
                id: 'sekolah-master-guru',
                label: 'Master Guru',
                title: 'Master Guru',
                href: '/master-guru',
                icon: 'ph-duotone ph-chalkboard-teacher',
                roles: ['super-admin'],
            },
            {
                id: 'sekolah-master-kelas',
                label: 'Master Kelas',
                title: 'Master Kelas',
                href: '/master-kelas',
                icon: 'ph-duotone ph-chalkboard',
                roles: ['super-admin'],
            },
        ],
    },
    {
        id: 'aqr',
        label: 'AQR (Helpdesk)',
        icon: 'ph-duotone ph-headset',
        dotClass: 'bg-blue-500',
        hoverIconClass: 'group-hover:text-blue-400',
        badgeClass: 'bg-blue-500/20 text-blue-200 border border-blue-400/40',
        collapsedBadgeClass: 'bg-blue-600 text-white border border-blue-400/50',
        items: [
            {
                id: 'aqr-dashboard',
                label: 'Dashboard AQR',
                title: 'Dashboard AQR',
                href: '/dashboard/aqr',
                icon: 'ph-duotone ph-chart-pie-slice',
                exact: true,
                activePrefixes: ['/dashboard/aqr/analytics'],
            },
            {
                id: 'aqr-tiket',
                label: 'Data Tiket',
                title: 'Data Tiket',
                href: '/dashboard/aqr/tiket',
                icon: 'ph-duotone ph-ticket',
            },
            {
                id: 'aqr-tiket-karyawan',
                label: 'Tiket Karyawan',
                title: 'Tiket Karyawan',
                href: '/dashboard/aqr/tiket-karyawan',
                icon: 'ph-duotone ph-briefcase',
            },
            {
                id: 'aqr-auto-forward',
                label: 'Auto-Forward',
                title: 'Switcher Auto-Forward & Auto-CC',
                href: '/dashboard/aqr/auto-forward',
                icon: 'ph-duotone ph-share-fat',
                roles: ['kepala-sekolah', 'super-admin'],
            },
            {
                id: 'aqr-eskalasi-bps',
                label: 'Eskalasi BPS',
                title: 'Antrian Eskalasi Masalah ke BPS',
                href: '/dashboard/aqr/eskalasi',
                icon: 'ph-duotone ph-arrow-square-up-right',
                permissions: ['aqr.escalation.review'],
            },
            {
                id: 'aqr-option',
                label: 'Opsi AQR',
                title: 'Opsi AQR',
                href: '/aqr-option',
                icon: 'ph-duotone ph-sliders',
                roles: ['super-admin', 'humas', 'direktur', 'koordinator'],
                activePrefixes: ['/dashboard/aqr/aqr-option'],
            },
            {
                id: 'aqr-featured-question',
                label: 'Featured Question',
                title: 'Featured Question',
                href: '/featured-question',
                icon: 'ph-duotone ph-question',
            },
            {
                id: 'aqr-urgency-demo',
                label: 'Demo Urgensi AQR',
                title: 'Demo Urgensi AQR',
                href: '/dashboard/aqr/urgency-demo',
                icon: 'ph-duotone ph-pulse',
            },
        ],
    },
    {
        id: 'sekolah',
        label: 'Sekolah',
        icon: 'ph-duotone ph-graduation-cap',
        dotClass: 'bg-amber-500',
        hoverIconClass: 'group-hover:text-amber-400',
        badgeClass: 'bg-amber-500/20 text-amber-200 border border-amber-400/40',
        collapsedBadgeClass: 'bg-amber-600 text-white border border-amber-400/50',
        roles: ['super-admin'],
        items: [
            {
                id: 'sekolah-persebaran-ptn',
                label: 'Persebaran PTN/PTS',
                title: 'Persebaran PTN/PTS',
                href: '/persebaran-ptn',
                icon: 'ph-duotone ph-map-pin',
            },
            {
                id: 'sekolah-prestasi-siswa',
                label: 'Prestasi Siswa',
                title: 'Prestasi Siswa',
                href: '/prestasi-siswa',
                icon: 'ph-duotone ph-medal',
            },
            {
                id: 'sekolah-prestasi-guru',
                label: 'Prestasi Guru',
                title: 'Prestasi Guru',
                href: '/prestasi-guru',
                icon: 'ph-duotone ph-certificate',
            },
            {
                id: 'sekolah-sql-generator',
                label: 'Generator SQL Siswa',
                title: 'Generator SQL Siswa',
                href: '/siswa/sql-generator',
                icon: 'ph-duotone ph-database',
            },
            {
                id: 'sekolah-penjemputan',
                label: 'Penjemputan Siswa',
                title: 'Penjemputan Siswa',
                href: '/penjemputan-harian',
                icon: 'ph-duotone ph-car-profile',
                activePrefixes: ['/penjemputan-harian-kelas'],
            },
            {
                id: 'sekolah-scan-qr',
                label: 'Scan QR Kedatangan',
                title: 'Scan QR Kedatangan',
                href: '/scan-qr',
                icon: 'ph-duotone ph-qr-code',
            },
        ],
    },
    {
        id: 'timeline-project',
        label: 'TimeLine Project',
        icon: 'ph-duotone ph-kanban',
        dotClass: 'bg-cyan-500',
        hoverIconClass: 'group-hover:text-cyan-400',
        badgeClass: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40',
        collapsedBadgeClass: 'bg-cyan-600 text-white border border-cyan-400/50',
        roles: ['super-admin'],
        items: [
            {
                id: 'timeline-main',
                label: 'Main Project',
                title: 'Main Project',
                href: '/timeline-project',
                icon: 'ph-duotone ph-target',
            },
            {
                id: 'timeline-board',
                label: 'Board',
                title: 'Board',
                href: '/kanban/my-jobs',
                icon: 'ph-duotone ph-kanban',
                activePrefixes: ['/kanban/board'],
            },
            {
                id: 'timeline-todo',
                label: 'To Do',
                title: 'To Do',
                href: '/kanban/my-jobs',
                icon: 'ph-duotone ph-check-square-offset',
            },
            {
                id: 'timeline-calendar',
                label: 'Calendar',
                title: 'Calendar',
                href: '/kanban/calendar',
                icon: 'ph-duotone ph-calendar-blank',
            },
        ],
    },
    {
        id: 'sdm',
        label: 'SDM',
        icon: 'ph-duotone ph-users-three',
        dotClass: 'bg-rose-500',
        hoverIconClass: 'group-hover:text-rose-400',
        badgeClass: 'bg-rose-500/20 text-rose-200 border border-rose-400/40',
        collapsedBadgeClass: 'bg-rose-600 text-white border border-rose-400/50',
        roles: ['super-admin'],
        items: [
            {
                id: 'sdm-wig',
                label: 'WIG',
                title: 'WIG',
                href: '/wig',
                icon: 'ph-duotone ph-target',
            },
            {
                id: 'sdm-lead-measure',
                label: 'Lead Measure',
                title: 'Lead Measure',
                href: '#',
                icon: 'ph-duotone ph-chart-line-up',
                isAnchor: true,
            },
        ],
    },
    {
        id: 'operasional',
        label: 'Operasional',
        icon: 'ph-duotone ph-database',
        dotClass: 'bg-violet-500',
        hoverIconClass: 'group-hover:text-violet-400',
        badgeClass: 'bg-violet-500/20 text-violet-200 border border-violet-400/40',
        collapsedBadgeClass: 'bg-violet-600 text-white border border-violet-400/50',
        items: [
            {
                id: 'operasional-all-data',
                label: 'Manajemen All Data',
                title: 'Operasional - Manajemen All Data',
                href: '/operasional',
                icon: 'ph-duotone ph-table',
                roles: ['super-admin'],
            },
            {
                id: 'operasional-audit-log',
                label: 'Audit Log Aktivitas',
                title: 'Operasional - Audit Log Aktivitas',
                href: '/audit-log',
                icon: 'ph-duotone ph-clock-counter-clockwise',
                permissions: ['view-audit-log'],
            },
        ],
    },
];

/**
 * Normalize an Inertia URL to its clean pathname without query or hash.
 */
export function normalizePath(url) {
    const rawPath = (url || '/').split('?')[0].split('#')[0];
    if (rawPath.length > 1) {
        return rawPath.replace(/\/+$/, '');
    }
    return rawPath;
}

function matchesPrefix(currentPath, prefix) {
    const normalized = normalizePath(prefix);
    return currentPath === normalized || currentPath.startsWith(`${normalized}/`);
}

/**
 * Determine whether a sidebar item is active for the given normalized path.
 */
export function isMenuItemActive(item, currentPath) {
    if (!item.href || item.href === '#') {
        return false;
    }

    if (item.excludePrefixes?.some((prefix) => matchesPrefix(currentPath, prefix))) {
        return false;
    }

    if (item.activePrefixes?.some((prefix) => matchesPrefix(currentPath, prefix))) {
        return true;
    }

    const targetPath = normalizePath(item.href);
    if (item.exact) {
        return currentPath === targetPath;
    }

    return matchesPrefix(currentPath, targetPath);
}

function hasMenuAccess(entry, userRoles, userPermissions = []) {
    const hasRoles = Boolean(entry.roles && entry.roles.length > 0);
    const hasPerms = Boolean(entry.permissions && entry.permissions.length > 0);

    if (!hasRoles && !hasPerms) {
        return true;
    }

    if (userRoles.includes('super-admin')) {
        return true;
    }

    const roleMatched = hasRoles && entry.roles.some((role) => userRoles.includes(role));
    const permMatched = hasPerms && entry.permissions.some((perm) => userPermissions.includes(perm));

    return roleMatched || permMatched;
}

/**
 * Filter standalone shortcut items according to the authenticated user's roles and permissions.
 */
export function filterVisibleShortcutItems(userRoles, userPermissions = []) {
    return SIDEBAR_SHORTCUT_ITEMS.filter((item) =>
        hasMenuAccess(item, userRoles, userPermissions)
    );
}

/**
 * Filter menu groups and their items according to the authenticated user's roles and permissions.
 */
export function filterVisibleMenuGroups(userRoles, userPermissions = []) {
    return SIDEBAR_MENU_GROUPS
        .filter((group) => hasMenuAccess(group, userRoles, userPermissions))
        .map((group) => ({
            ...group,
            items: group.items.filter((item) => hasMenuAccess(item, userRoles, userPermissions)),
        }))
        .filter((group) => group.items.length > 0);
}
