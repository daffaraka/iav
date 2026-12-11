import React from 'react';
import { Link } from '@inertiajs/react';
import clsx from 'clsx';

/**
 * Single navigation item inside a collapsible sidebar menu group.
 */
export default function SidebarMenuItem({
    item,
    isActive,
    isSidebarOpen,
    isDev = false,
    hoverIconClass,
    tabIndex = 0,
    onNavigate,
}) {
    const itemClasses = clsx(
        'flex items-center py-2.5 group transition-all rounded-lg',
        isActive
            ? 'bg-brand-600 text-white font-semibold shadow-sm'
            : isDev
                ? 'text-indigo-100 hover:bg-indigo-800/80 hover:text-white font-medium'
                : 'text-slate-300 hover:bg-surface-800 hover:text-white font-medium',
        isSidebarOpen ? 'px-3' : 'justify-center w-12 h-12 mx-auto'
    );

    const iconClasses = clsx(
        item.icon,
        'text-xl transition-colors shrink-0',
        isActive ? 'text-white' : hoverIconClass,
        isSidebarOpen ? 'mr-3' : 'mr-0'
    );

    const content = (
        <>
            <i className={iconClasses}></i>
            {isSidebarOpen && (
                <span className="text-sm whitespace-nowrap truncate">
                    {item.label}
                </span>
            )}
        </>
    );

    if (item.isAnchor) {
        return (
            <a
                href={item.href}
                title={item.title}
                data-title={item.title}
                tabIndex={tabIndex}
                className={itemClasses}
            >
                {content}
            </a>
        );
    }

    return (
        <Link
            href={item.href}
            title={item.title}
            data-title={item.title}
            tabIndex={tabIndex}
            onClick={onNavigate}
            className={itemClasses}
        >
            {content}
        </Link>
    );
}
