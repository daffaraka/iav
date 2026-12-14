import React, { useMemo, useState } from 'react';
import { Link } from '@inertiajs/react';
import RoleInfoPanel from './RoleInfoPanel';
import PermissionCatalogHeader from './PermissionCatalogHeader';
import PermissionMatrixGroup from './PermissionMatrixGroup';
import SpecialPermissionsGroup from './SpecialPermissionsGroup';
import { CRUD_ACTIONS, buildPermissionCatalog } from './rolePermissionGroups';

function filterPermissionCatalog(catalog, query) {
    const keyword = query.trim().toLowerCase();
    if (!keyword) return catalog;

    const matrixGroups = catalog.matrixGroups
        .map((group) => ({
            ...group,
            modules: group.modules.filter((mod) =>
                mod.toLowerCase().includes(keyword) ||
                CRUD_ACTIONS.some((act) => `${act}-${mod}`.includes(keyword))
            ),
        }))
        .filter((group) => group.modules.length > 0);

    const specialGroups = catalog.specialGroups
        .map((group) => ({
            ...group,
            permissions: group.permissions.filter((perm) =>
                perm.name.toLowerCase().includes(keyword)
            ),
        }))
        .filter((group) => group.permissions.length > 0);

    return { ...catalog, matrixGroups, specialGroups };
}

export default function RoleFormLayout({
    heading,
    subtitle,
    submitLabel,
    data,
    setData,
    errors,
    processing,
    permissions = [],
    onSubmit,
}) {
    const [searchQuery, setSearchQuery] = useState('');
    const selectedSet = useMemo(() => new Set(data.permission), [data.permission]);
    const catalog = useMemo(() => buildPermissionCatalog(permissions), [permissions]);
    const filteredCatalog = useMemo(() => filterPermissionCatalog(catalog, searchQuery), [catalog, searchQuery]);

    const togglePermission = (permName) => {
        const next = selectedSet.has(permName)
            ? data.permission.filter((item) => item !== permName)
            : [...data.permission, permName];
        setData('permission', next);
    };

    const togglePermissionList = (permNames) => {
        if (permNames.length === 0) return;
        const allChecked = permNames.every((name) => selectedSet.has(name));
        if (allChecked) {
            const removeSet = new Set(permNames);
            setData('permission', data.permission.filter((item) => !removeSet.has(item)));
        } else {
            setData('permission', Array.from(new Set([...data.permission, ...permNames])));
        }
    };

    const hasVisibleGroups = filteredCatalog.matrixGroups.length > 0 || filteredCatalog.specialGroups.length > 0;

    return (
        <div className="w-full max-w-[1680px] 2xl:max-w-[1920px] mx-auto space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-white">{heading}</h1>
                    <div className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</div>
                </div>
                <Link
                    href="/role"
                    className="inline-flex items-center justify-center gap-2 px-3.5 py-2 bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700 hover:bg-surface-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-semibold transition-colors self-start sm:self-auto"
                >
                    <i className="ph ph-arrow-left text-base"></i>
                    Kembali
                </Link>
            </div>

            <form onSubmit={onSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-4 xl:col-span-3 min-w-0">
                    <RoleInfoPanel
                        name={data.name}
                        error={errors.name}
                        selectedCount={data.permission.length}
                        totalCount={permissions.length}
                        processing={processing}
                        submitLabel={submitLabel}
                        onNameChange={(value) => setData('name', value)}
                    />
                </div>

                <div className="lg:col-span-8 xl:col-span-9 min-w-0 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 shadow-softer overflow-hidden">
                    <PermissionCatalogHeader
                        searchQuery={searchQuery}
                        onSearchChange={setSearchQuery}
                        onSelectAll={() => setData('permission', permissions.map((p) => p.name))}
                        onResetAll={() => setData('permission', [])}
                    />
                    <div className="p-4 sm:p-5 space-y-4">
                        {hasVisibleGroups ? (
                            <>
                                {filteredCatalog.matrixGroups.map((group) => (
                                    <PermissionMatrixGroup
                                        key={group.id}
                                        group={group}
                                        permissionByName={catalog.permissionByName}
                                        selectedPermissions={selectedSet}
                                        onTogglePermission={togglePermission}
                                        onToggleList={togglePermissionList}
                                    />
                                ))}
                                {filteredCatalog.specialGroups.map((group) => (
                                    <SpecialPermissionsGroup
                                        key={group.id}
                                        group={group}
                                        selectedPermissions={selectedSet}
                                        onTogglePermission={togglePermission}
                                        onToggleList={togglePermissionList}
                                    />
                                ))}
                            </>
                        ) : (
                            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
                                Tidak ada permission yang cocok dengan pencarian &ldquo;{searchQuery}&rdquo;.
                            </div>
                        )}
                    </div>
                </div>
            </form>
        </div>
    );
}
