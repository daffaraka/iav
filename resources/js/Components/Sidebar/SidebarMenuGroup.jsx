import React from 'react';
import clsx from 'clsx';
import SidebarMenuItem from './SidebarMenuItem';
import { isMenuItemActive } from './sidebarMenuConfig';

/**
 * Collapsible sidebar menu group with item count badge and active URL state.
 */
export default function SidebarMenuGroup({
    group,
    currentPath,
    isOpen,
    isSidebarOpen,
    isDev = false,
    onToggle,
    onNavigate,
}) {
    const itemCount = group.items.length;
    const hasActiveItem = group.items.some((item) => isMenuItemActive(item, currentPath));

    if (!isSidebarOpen) {
        return (
            <div className="px-3 flex flex-col items-center">
                <button
                    type="button"
                    onClick={() => onToggle(group.id)}
                    aria-expanded={isOpen}
                    data-title={`${group.label} (${itemCount})`}
                    className={clsx(
                        'relative flex items-center justify-center w-12 h-12 rounded-lg transition-all',
                        hasActiveItem
                            ? 'bg-brand-600/20 text-brand-300 ring-1 ring-brand-500/40'
                            : isOpen
                                ? isDev
                                    ? 'bg-indigo-800 text-white'
                                    : 'bg-surface-800 text-white'
                                : isDev
                                    ? 'text-indigo-100 hover:bg-indigo-800/80 hover:text-white'
                                    : 'text-slate-300 hover:bg-surface-800 hover:text-white'
                    )}
                >
                    <i className={clsx(group.icon, 'text-xl')}></i>
                    <span
                        className={clsx(
                            'absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-md text-[10px] font-bold flex items-center justify-center tabular-nums shadow-sm',
                            hasActiveItem
                                ? 'bg-brand-600 text-white'
                                : isDev
                                    ? 'bg-indigo-950 text-indigo-100 border border-indigo-700'
                                    : 'bg-surface-800 text-slate-200 border border-slate-700'
                        )}
                    >
                        {itemCount}
                    </span>
                </button>

                <div
                    aria-hidden={!isOpen}
                    className={clsx(
                        'w-full grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                        isOpen
                            ? 'grid-rows-[1fr] opacity-100 visible mt-1.5'
                            : 'grid-rows-[0fr] opacity-0 invisible'
                    )}
                >
                    <div className="overflow-hidden flex flex-col items-center gap-1">
                        {group.items.map((item) => (
                            <SidebarMenuItem
                                key={item.id}
                                item={item}
                                isActive={isMenuItemActive(item, currentPath)}
                                isSidebarOpen={false}
                                isDev={isDev}
                                hoverIconClass={group.hoverIconClass}
                                tabIndex={isOpen ? 0 : -1}
                                onNavigate={onNavigate}
                            />
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="px-3">
            <button
                type="button"
                onClick={() => onToggle(group.id)}
                aria-expanded={isOpen}
                className={clsx(
                    'w-full flex items-center justify-between px-3 py-2.5 rounded-lg transition-all group',
                    hasActiveItem
                        ? isDev
                            ? 'bg-indigo-800 text-white'
                            : 'bg-surface-800/90 text-white'
                        : isOpen
                            ? isDev
                                ? 'bg-indigo-800/70 text-indigo-50'
                                : 'bg-surface-800/60 text-slate-200'
                            : isDev
                                ? 'text-indigo-200 hover:bg-indigo-800/60 hover:text-white'
                                : 'text-slate-400 hover:bg-surface-800/60 hover:text-white'
                )}
            >
                <span className="flex items-center gap-2.5 min-w-0">
                    <span className={clsx('w-2 h-2 rounded-full shrink-0', group.dotClass)}></span>
                    <span className="text-[11px] font-bold uppercase tracking-widest whitespace-nowrap truncate">
                        {group.label}
                    </span>
                </span>

                <span className="flex items-center gap-2 shrink-0 ml-2">
                    <span
                        className={clsx(
                            'px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none',
                            hasActiveItem
                                ? 'bg-brand-600 text-white'
                                : isDev
                                    ? 'bg-indigo-950/90 text-indigo-200 group-hover:text-white'
                                    : 'bg-surface-800 text-slate-300 group-hover:text-white'
                        )}
                    >
                        {itemCount}
                    </span>
                    <i
                        className={clsx(
                            'ph ph-caret-down text-xs transition-transform duration-200',
                            isOpen ? 'rotate-180' : ''
                        )}
                    ></i>
                </span>
            </button>

            <div
                aria-hidden={!isOpen}
                className={clsx(
                    'grid transition-[grid-template-rows,opacity] duration-200 ease-out',
                    isOpen
                        ? 'grid-rows-[1fr] opacity-100 visible mt-1'
                        : 'grid-rows-[0fr] opacity-0 invisible'
                )}
            >
                <div className="overflow-hidden space-y-1 pl-2">
                    {group.items.map((item) => (
                        <SidebarMenuItem
                            key={item.id}
                            item={item}
                            isActive={isMenuItemActive(item, currentPath)}
                            isSidebarOpen={true}
                            isDev={isDev}
                            hoverIconClass={group.hoverIconClass}
                            tabIndex={isOpen ? 0 : -1}
                            onNavigate={onNavigate}
                        />
                    ))}
                </div>
            </div>
        </div>
    );
}
