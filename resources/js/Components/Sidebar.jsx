import React, { useMemo, useState } from "react";
import { usePage } from "@inertiajs/react";
import clsx from "clsx";
import SidebarMenuGroup from "./Sidebar/SidebarMenuGroup";
import SidebarMenuItem from "./Sidebar/SidebarMenuItem";
import {
    filterVisibleMenuGroups,
    filterVisibleShortcutItems,
    isMenuItemActive,
    normalizePath,
} from "./Sidebar/sidebarMenuConfig";
import { isDevEnvironment } from "../utils/env";

// Keep user-toggled menu state across Inertia page transitions while starting closed on fresh loads.
let persistedOpenGroups = {};

export default function Sidebar({ isSidebarOpen, isMobile, setIsSidebarOpen }) {
    const { url, props } = usePage();
    const { auth } = props;
    const isDev = isDevEnvironment(props);

    const userRoles = useMemo(
        () => auth?.user?.roles?.map((role) => role.name) || [],
        [auth?.user?.roles]
    );

    const userPermissions = useMemo(
        () => auth?.permission_names || [],
        [auth?.permission_names]
    );

    const visibleShortcuts = useMemo(
        () => filterVisibleShortcutItems(userRoles, userPermissions),
        [userRoles, userPermissions]
    );

    const visibleGroups = useMemo(
        () => filterVisibleMenuGroups(userRoles, userPermissions),
        [userRoles, userPermissions]
    );

    const currentPath = useMemo(() => normalizePath(url), [url]);

    const [openGroups, setOpenGroups] = useState(() => ({ ...persistedOpenGroups }));
    const [hoveredMenu, setHoveredMenu] = useState(null);
    const [hoverPos, setHoverPos] = useState({ top: 0, left: 0 });

    const toggleGroup = (groupId) => {
        setOpenGroups((prev) => {
            const next = { ...prev, [groupId]: !prev[groupId] };
            persistedOpenGroups = next;
            return next;
        });
    };

    const handleNavigate = () => {
        if (isMobile) {
            setIsSidebarOpen(false);
        }
    };

    const getTitledElement = (node) => {
        const el = node instanceof Element ? node : node?.parentElement;
        return el?.closest?.("[data-title]") ?? null;
    };

    const handleMouseOver = (e) => {
        if (isSidebarOpen || isMobile) {
            if (hoveredMenu) setHoveredMenu(null);
            return;
        }

        const target = getTitledElement(e.target);
        if (target && e.currentTarget.contains(target)) {
            const rect = target.getBoundingClientRect();
            setHoverPos({ top: rect.top + rect.height / 2, left: rect.right + 16 });
            setHoveredMenu(target.getAttribute("data-title"));
        }
    };

    const handleMouseOut = (e) => {
        const leaving = getTitledElement(e.target);
        if (!leaving) return;

        const entering = getTitledElement(e.relatedTarget);
        if (!entering || !e.currentTarget.contains(entering)) {
            setHoveredMenu(null);
        }
    };

    const sidebarWidth = isSidebarOpen ? "w-64" : isMobile ? "w-64" : "w-20";
    const sidebarTranslate = isMobile
        ? isSidebarOpen
            ? "translate-x-0"
            : "-translate-x-full"
        : "translate-x-0";

    return (
        <>
            <style>{`
                .sidebar-scroll::-webkit-scrollbar { width: 6px; }
                .sidebar-scroll::-webkit-scrollbar-track { background: transparent; }
                .sidebar-scroll::-webkit-scrollbar-thumb { background-color: #334155; border-radius: 10px; }
                .sidebar-scroll:hover::-webkit-scrollbar-thumb { background-color: #475569; }
            `}</style>

            {isMobile && isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden backdrop-blur-sm"
                    onClick={() => setIsSidebarOpen(false)}
                ></div>
            )}

            <aside
                onMouseOver={handleMouseOver}
                onMouseOut={handleMouseOut}
                className={clsx(
                    "fixed inset-y-0 left-0 z-50 flex flex-col h-full shadow-lg transform transition-all duration-300",
                    isDev
                        ? "bg-indigo-950 border-r-2 border-indigo-700"
                        : "bg-surface-900 border-r border-surface-800",
                    sidebarWidth,
                    sidebarTranslate
                )}
            >
                <div
                    className={clsx(
                        "h-16 flex items-center border-b",
                        isDev ? "border-indigo-900" : "border-surface-800",
                        isSidebarOpen ? "px-6 justify-between" : "px-0 justify-center"
                    )}
                >
                    <div className="flex items-center">
                        <div
                            className={`w-8 h-8 rounded-lg bg-brand-500 text-white flex items-center justify-center font-bold text-xl shadow-lg shadow-brand-500/30 ${
                                isSidebarOpen ? "mr-3" : "mr-0"
                            }`}
                        >
                            A
                        </div>

                        {isSidebarOpen && (
                            <div className="flex flex-col overflow-hidden whitespace-nowrap">
                                <span
                                    className={clsx(
                                        "text-[10px] font-semibold uppercase tracking-wider mb-[-2px]",
                                        isDev ? "text-indigo-200" : "text-slate-400"
                                    )}
                                >
                                    {isDev ? "Internal • Dev" : "Internal"}
                                </span>
                                <span className="font-bold text-white leading-tight">
                                    Avicenna
                                </span>
                                <span className="text-[10px] text-brand-400 font-semibold tracking-widest uppercase">
                                    School System
                                </span>
                            </div>
                        )}
                    </div>

                    {isMobile && (
                        <button
                            type="button"
                            onClick={() => setIsSidebarOpen(false)}
                            className="text-slate-400 hover:text-white"
                            aria-label="Tutup menu"
                        >
                            <i className="ph ph-x text-xl"></i>
                        </button>
                    )}
                </div>

                <nav className="flex-1 overflow-y-auto py-5 space-y-2 sidebar-scroll overflow-x-hidden">
                    {visibleShortcuts.length > 0 && (
                        <div className={clsx("px-3 space-y-1", !isSidebarOpen && "flex flex-col items-center")}>
                            {visibleShortcuts.map((item) => (
                                <SidebarMenuItem
                                    key={item.id}
                                    item={item}
                                    isActive={isMenuItemActive(item, currentPath)}
                                    isSidebarOpen={isSidebarOpen}
                                    isDev={isDev}
                                    hoverIconClass={item.hoverIconClass || "group-hover:text-brand-400"}
                                    onNavigate={handleNavigate}
                                />
                            ))}
                        </div>
                    )}

                    {visibleGroups.map((group, index) => (
                        <React.Fragment key={group.id}>
                            {(index > 0 || visibleShortcuts.length > 0) && (
                                <div
                                    className={clsx(
                                        "border-t my-2.5 mx-4",
                                        isDev ? "border-indigo-900" : "border-surface-800"
                                    )}
                                ></div>
                            )}
                            <SidebarMenuGroup
                                group={group}
                                currentPath={currentPath}
                                isOpen={Boolean(openGroups[group.id])}
                                isSidebarOpen={isSidebarOpen}
                                isDev={isDev}
                                onToggle={toggleGroup}
                                onNavigate={handleNavigate}
                            />
                        </React.Fragment>
                    ))}
                </nav>
            </aside>

            {hoveredMenu && !isSidebarOpen && !isMobile && (
                <div
                    className={clsx(
                        "fixed z-[100] text-white px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap shadow-xl border pointer-events-none transform -translate-y-1/2",
                        isDev
                            ? "bg-indigo-950 border-indigo-700"
                            : "bg-surface-800 border-slate-700"
                    )}
                    style={{ top: hoverPos.top, left: hoverPos.left }}
                >
                    {hoveredMenu}
                    <div
                        className={clsx(
                            "absolute top-1/2 -left-[5px] transform -translate-y-1/2 border-[5px] border-transparent",
                            isDev ? "border-r-indigo-950" : "border-r-surface-800"
                        )}
                    ></div>
                </div>
            )}
        </>
    );
}
