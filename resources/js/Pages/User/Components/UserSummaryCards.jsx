import React, { useMemo } from 'react';
import clsx from 'clsx';
import { twMerge } from 'tailwind-merge';

const cn = (...inputs) => twMerge(clsx(inputs));

const formatCount = (value) => new Intl.NumberFormat('id-ID').format(Number(value) || 0);

const computeFallbackSummary = (users = []) => {
    const totalUsers = users.length;
    const activeUsers = users.filter((user) => Boolean(user.is_active)).length;
    const hrisManagedUsers = users.filter((user) => Boolean(user.is_hris_managed)).length;
    const unitCount = new Set(users.map((user) => user.unit).filter(Boolean)).size;
    const roleAssignedUsers = users.filter((user) => Array.isArray(user.roles) && user.roles.length > 0).length;

    return {
        total_users: totalUsers,
        active_users: activeUsers,
        inactive_users: totalUsers - activeUsers,
        hris_managed_users: hrisManagedUsers,
        local_users: totalUsers - hrisManagedUsers,
        unit_count: unitCount,
        role_assigned_users: roleAssignedUsers,
    };
};

export default function UserSummaryCards({
    summary = null,
    users = [],
    activeFilter = 'all',
    onFilterChange = null,
}) {
    const stats = useMemo(() => summary || computeFallbackSummary(users), [summary, users]);

    const totalUsers = stats.total_users ?? 0;
    const activeUsers = stats.active_users ?? 0;
    const inactiveUsers = stats.inactive_users ?? 0;
    const hrisManagedUsers = stats.hris_managed_users ?? 0;
    const localUsers = stats.local_users ?? 0;
    const unitCount = stats.unit_count ?? 0;
    const roleAssignedUsers = stats.role_assigned_users ?? 0;

    const activePercentage = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;
    const inactivePercentage = totalUsers > 0 ? Math.round((inactiveUsers / totalUsers) * 100) : 0;

    const cards = [
        {
            key: 'all',
            title: 'Total User',
            value: formatCount(totalUsers),
            subtitle: `${formatCount(unitCount)} unit • ${formatCount(roleAssignedUsers)} punya role`,
            icon: 'ph-duotone ph-users-three',
            iconTone: 'text-brand-600 bg-brand-50 dark:text-brand-400 dark:bg-brand-500/15',
            activeRing: 'border-brand-500 ring-2 ring-brand-500/20 dark:border-brand-400',
            valueTone: 'text-slate-900 dark:text-white',
        },
        {
            key: 'active',
            title: 'User Aktif',
            value: formatCount(activeUsers),
            subtitle: `${activePercentage}% dari total pengguna`,
            icon: 'ph-duotone ph-user-check',
            iconTone: 'text-emerald-600 bg-emerald-50 dark:text-emerald-400 dark:bg-emerald-500/15',
            activeRing: 'border-emerald-500 ring-2 ring-emerald-500/20 dark:border-emerald-400',
            valueTone: 'text-emerald-600 dark:text-emerald-400',
        },
        {
            key: 'inactive',
            title: 'User Non-Aktif',
            value: formatCount(inactiveUsers),
            subtitle: `${inactivePercentage}% akun non-aktif / keluar`,
            icon: 'ph-duotone ph-user-minus',
            iconTone: 'text-rose-600 bg-rose-50 dark:text-rose-400 dark:bg-rose-500/15',
            activeRing: 'border-rose-500 ring-2 ring-rose-500/20 dark:border-rose-400',
            valueTone: 'text-rose-600 dark:text-rose-400',
        },
        {
            key: 'hris',
            title: 'Tertaut HRIS',
            value: formatCount(hrisManagedUsers),
            subtitle: `${formatCount(localUsers)} akun lokal non-HRIS`,
            icon: 'ph-duotone ph-identification-badge',
            iconTone: 'text-sky-600 bg-sky-50 dark:text-sky-400 dark:bg-sky-500/15',
            activeRing: 'border-sky-500 ring-2 ring-sky-500/20 dark:border-sky-400',
            valueTone: 'text-sky-600 dark:text-sky-400',
        },
    ];

    const handleCardClick = (key) => {
        if (!onFilterChange) return;
        onFilterChange(activeFilter === key && key !== 'all' ? 'all' : key);
    };

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {cards.map((card) => {
                const isSelected = activeFilter === card.key && (card.key !== 'all' || activeFilter === 'all');
                const showHighlight = activeFilter !== 'all' && activeFilter === card.key;

                return (
                    <button
                        key={card.key}
                        type="button"
                        onClick={() => handleCardClick(card.key)}
                        aria-pressed={isSelected}
                        className={cn(
                            'text-left bg-white dark:bg-surface-800 border border-surface-200 dark:border-slate-700/80 rounded-xl p-4 shadow-softer transition-all flex items-start justify-between gap-3 min-w-0',
                            onFilterChange && 'hover:border-slate-300 dark:hover:border-slate-600 cursor-pointer',
                            showHighlight && card.activeRing,
                        )}
                    >
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                {card.title}
                            </p>
                            <p className={cn('mt-1.5 text-2xl font-bold tabular-nums truncate', card.valueTone)}>
                                {card.value}
                            </p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">
                                {card.subtitle}
                            </p>
                        </div>
                        <div className={cn('w-10 h-10 rounded-lg flex items-center justify-center shrink-0', card.iconTone)}>
                            <i className={cn(card.icon, 'text-xl')}></i>
                        </div>
                    </button>
                );
            })}
        </div>
    );
}
