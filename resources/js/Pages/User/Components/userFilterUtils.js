export const INITIAL_USER_FILTERS = {
    unit: '',
    jenjang: '',
    jabatan: '',
};

const normalizeText = (value) => String(value ?? '').trim().toLowerCase();

export function buildFieldOptions(users = [], field) {
    const groups = new Map();

    users.forEach((user) => {
        const raw = user?.[field];
        const trimmed = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim();
        if (!trimmed) return;

        const key = normalizeText(trimmed);
        const existing = groups.get(key);
        if (existing) {
            existing.count += 1;
            existing.variants.set(trimmed, (existing.variants.get(trimmed) || 0) + 1);
        } else {
            const variants = new Map([[trimmed, 1]]);
            groups.set(key, { key, count: 1, variants });
        }
    });

    return Array.from(groups.values())
        .map((group) => {
            let bestLabel = '';
            let bestCount = -1;
            group.variants.forEach((count, label) => {
                if (count > bestCount || (count === bestCount && label !== label.toUpperCase())) {
                    bestLabel = label;
                    bestCount = count;
                }
            });
            return {
                value: group.key,
                label: bestLabel,
                count: group.count,
            };
        })
        .sort((a, b) => a.label.localeCompare(b.label, 'id'));
}

export function filterUsers(users = [], statusFilter = 'all', attrFilters = INITIAL_USER_FILTERS) {
    return users.filter((user) => {
        if (statusFilter === 'active' && !user.is_active) return false;
        if (statusFilter === 'inactive' && user.is_active) return false;
        if (statusFilter === 'hris' && !user.is_hris_managed) return false;

        if (attrFilters.unit && normalizeText(user.unit) !== attrFilters.unit) return false;
        if (attrFilters.jenjang && normalizeText(user.jenjang) !== attrFilters.jenjang) return false;
        if (attrFilters.jabatan && normalizeText(user.jabatan) !== attrFilters.jabatan) return false;

        return true;
    });
}
