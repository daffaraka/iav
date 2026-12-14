import React from 'react';
import PermissionGroupHeader from './PermissionGroupHeader';

export default function SpecialPermissionsGroup({
    group,
    selectedPermissions,
    onTogglePermission,
    onToggleList,
}) {
    const groupPermNames = group.permissions.map((perm) => perm.name);
    const selectedCount = groupPermNames.filter((name) => selectedPermissions.has(name)).length;
    const allChecked = groupPermNames.length > 0 && selectedCount === groupPermNames.length;

    return (
        <div className="rounded-xl border border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-800 overflow-hidden">
            <PermissionGroupHeader
                label={group.label}
                selectedCount={selectedCount}
                totalCount={groupPermNames.length}
                allChecked={allChecked}
                onToggleAll={() => onToggleList(groupPermNames)}
            />

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {group.permissions.map((perm) => {
                    const checked = selectedPermissions.has(perm.name);
                    return (
                        <label
                            key={perm.id}
                            className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border cursor-pointer transition-colors ${
                                checked
                                    ? 'bg-brand-50/60 border-brand-200 text-slate-900 dark:bg-brand-500/10 dark:border-brand-500/30 dark:text-white'
                                    : 'bg-surface-50/50 border-surface-200 text-slate-700 hover:bg-surface-100/70 dark:bg-surface-900/40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-700/40'
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onTogglePermission(perm.name)}
                                className="w-4 h-4 rounded-md border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-brand-600 focus:ring-brand-500 shrink-0 cursor-pointer"
                            />
                            <span className="text-xs sm:text-sm font-medium truncate">
                                {perm.name}
                            </span>
                        </label>
                    );
                })}
            </div>
        </div>
    );
}
