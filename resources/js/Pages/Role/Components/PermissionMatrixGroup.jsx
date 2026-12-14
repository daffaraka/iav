import React from 'react';
import PermissionGroupHeader from './PermissionGroupHeader';
import { CRUD_ACTIONS, ACTION_LABELS, formatModuleName } from './rolePermissionGroups';

export default function PermissionMatrixGroup({
    group,
    permissionByName,
    selectedPermissions,
    onTogglePermission,
    onToggleList,
}) {
    const groupPermNames = [];
    group.modules.forEach((mod) => {
        CRUD_ACTIONS.forEach((act) => {
            const permName = `${act}-${mod}`;
            if (permissionByName.has(permName)) groupPermNames.push(permName);
        });
    });

    const selectedInGroup = groupPermNames.filter((name) => selectedPermissions.has(name)).length;
    const allChecked = groupPermNames.length > 0 && selectedInGroup === groupPermNames.length;

    return (
        <div className="rounded-xl border border-surface-200 dark:border-slate-700 bg-white dark:bg-surface-800 overflow-hidden">
            <PermissionGroupHeader
                label={group.label}
                selectedCount={selectedInGroup}
                totalCount={groupPermNames.length}
                allChecked={allChecked}
                onToggleAll={() => onToggleList(groupPermNames)}
            />

            <div className="overflow-x-auto">
                <table className="w-full text-left text-sm whitespace-nowrap">
                    <thead>
                        <tr className="border-b border-surface-100 dark:border-slate-700/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                            <th className="px-4 py-2.5 w-2/5">Modul</th>
                            {CRUD_ACTIONS.map((act) => (
                                <th key={act} className="px-3 py-2.5 text-center">{ACTION_LABELS[act]}</th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-surface-100 dark:divide-slate-700/60">
                        {group.modules.map((mod) => {
                            const rowPermNames = CRUD_ACTIONS
                                .map((act) => `${act}-${mod}`)
                                .filter((name) => permissionByName.has(name));
                            const rowAllChecked = rowPermNames.length > 0 && rowPermNames.every((name) => selectedPermissions.has(name));

                            return (
                                <tr key={mod} className="hover:bg-surface-50 dark:hover:bg-slate-700/30 transition-colors">
                                    <td className="px-4 py-2.5">
                                        <button
                                            type="button"
                                            onClick={() => onToggleList(rowPermNames)}
                                            className="text-left font-medium text-slate-700 dark:text-slate-200 hover:text-brand-600 dark:hover:text-brand-400 transition-colors"
                                            title={rowAllChecked ? 'Hapus semua aksi modul ini' : 'Pilih semua aksi modul ini'}
                                        >
                                            {formatModuleName(mod)}
                                        </button>
                                    </td>
                                    {CRUD_ACTIONS.map((act) => {
                                        const permName = `${act}-${mod}`;
                                        const exists = permissionByName.has(permName);
                                        return (
                                            <td key={permName} className="px-3 py-2 text-center">
                                                {exists ? (
                                                    <label className="inline-flex items-center justify-center p-1.5 cursor-pointer rounded-md hover:bg-surface-100 dark:hover:bg-slate-700/60">
                                                        <input
                                                            type="checkbox"
                                                            checked={selectedPermissions.has(permName)}
                                                            onChange={() => onTogglePermission(permName)}
                                                            aria-label={permName}
                                                            className="w-4 h-4 rounded-md border-slate-300 dark:border-slate-600 bg-white dark:bg-surface-900 text-brand-600 focus:ring-brand-500 cursor-pointer"
                                                        />
                                                    </label>
                                                ) : (
                                                    <span className="text-slate-300 dark:text-slate-600">-</span>
                                                )}
                                            </td>
                                        );
                                    })}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
