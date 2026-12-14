export const CRUD_ACTIONS = ['view', 'create', 'edit', 'delete'];

export const ACTION_LABELS = {
    view: 'Lihat',
    create: 'Tambah',
    edit: 'Ubah',
    delete: 'Hapus',
};

export const MODULE_GROUPS = [
    {
        id: 'dashboard',
        label: 'Dashboard',
        modules: ['dashboard'],
    },
    {
        id: 'sekolah-layanan',
        label: 'Sekolah, Prestasi & Layanan',
        modules: ['sekolah', 'data-prestasi', 'featured-question', 'penjemputan-harian'],
    },
    {
        id: 'lowongan',
        label: 'Lowongan & Rekrutmen',
        modules: ['lowongan-pekerjaan', 'lowongan-apply', 'lowongan-progress'],
    },
    {
        id: 'departemen-sdm',
        label: 'Departemen & Kinerja (4DX)',
        modules: ['departement', 'wig', 'lead-measure', 'task-process', 'wig-progress'],
    },
    {
        id: 'aqr',
        label: 'AQR (Aduan & Tiket)',
        modules: [
            'aqr-dashboard',
            'tiket',
            'aduan',
            'progres-tiket',
            'rating-tiket',
            'tiket-karyawan',
            'progres-tiket-karyawan',
        ],
    },
    {
        id: 'user-management',
        label: 'Manajemen Pengguna',
        modules: ['user'],
    },
];

const SPECIAL_GROUP_DEFINITIONS = [
    {
        id: 'system-access',
        label: 'Sistem, Laporan & Pengaturan',
        names: [
            'assign-roles',
            'manage-all-data',
            'manage-settings',
            'view-reports',
            'export-data',
            'view-analytics',
            'view-all-locations',
        ],
    },
    {
        id: 'audit-log',
        label: 'Audit Log',
        names: ['view-audit-log', 'view-all-unit-audit-log', 'export-audit-log'],
    },
    {
        id: 'operasional-tiket',
        label: 'Operasional Tiket & Penjemputan',
        names: [
            'tiket-finish',
            'tiket-pilih-pic',
            'monitor-all-tiket',
            'reminder-tiket',
            'monitor-all-tiket-karyawan',
            'tiket-karyawan-finish',
            'konfirmasi-kedatangan',
            'konfirmasi-keluar',
            'konfirmasi-ojol',
            'konfirmasi-penyerahan',
        ],
    },
];

export function formatModuleName(moduleKey) {
    return moduleKey
        .replace(/-/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
}

export function extractInitialPermissionNames(permissions = [], rolePermissions = {}) {
    const selectedIds = new Set(Object.values(rolePermissions).map((id) => String(id)));
    return permissions
        .filter((perm) => selectedIds.has(String(perm.id)))
        .map((perm) => perm.name);
}

export function buildPermissionCatalog(permissions = []) {
    const permissionByName = new Map(permissions.map((perm) => [perm.name, perm]));
    const assignedNames = new Set();

    const matrixGroups = MODULE_GROUPS.map((group) => {
        const availableModules = group.modules.filter((mod) =>
            CRUD_ACTIONS.some((act) => permissionByName.has(`${act}-${mod}`))
        );

        availableModules.forEach((mod) => {
            CRUD_ACTIONS.forEach((act) => {
                const name = `${act}-${mod}`;
                if (permissionByName.has(name)) assignedNames.add(name);
            });
        });

        return { ...group, modules: availableModules };
    }).filter((group) => group.modules.length > 0);

    const specialGroups = SPECIAL_GROUP_DEFINITIONS.map((group) => {
        const items = group.names
            .map((name) => permissionByName.get(name))
            .filter(Boolean);
        items.forEach((item) => assignedNames.add(item.name));
        return { id: group.id, label: group.label, permissions: items };
    }).filter((group) => group.permissions.length > 0);

    const remaining = permissions.filter((perm) => !assignedNames.has(perm.name));
    if (remaining.length > 0) {
        specialGroups.push({
            id: 'other-permissions',
            label: 'Permission Lainnya',
            permissions: remaining,
        });
    }

    return { matrixGroups, specialGroups, permissionByName };
}
