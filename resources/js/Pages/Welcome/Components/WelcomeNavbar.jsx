import React, { useState, useEffect } from 'react';
import { Link } from '@inertiajs/react';
import { useTheme } from '../../../Contexts/ThemeContext';
import SubNavLink from '../../../Components/SubNavLink';

const NAV_ITEMS = [
    { label: 'Beranda', href: '#' },
    { label: 'Profil Kami', href: '#' },
    { label: 'Akademik', href: '#' },
    { label: 'Fasilitas', href: '#' },
    { label: 'Prestasi', href: '#' },
    { label: 'Informasi PPDB', href: '#' },
    { label: 'Hubungi Kami', href: '#' },
];

function FloatingNavPill({ compact = false }) {
    return (
        <nav
            className={`pointer-events-auto bg-slate-900 dark:bg-black rounded-full shadow-2xl shadow-slate-900/30 dark:shadow-black/60 border border-slate-700/80 flex items-center font-bold tracking-wide transition-all ${
                compact
                    ? 'px-6 py-3 gap-5 text-xs'
                    : 'px-5 xl:px-8 py-3 gap-4 xl:gap-7 text-xs xl:text-sm'
            }`}
        >
            {NAV_ITEMS.map((item) => (
                <SubNavLink key={item.label} href={item.href}>
                    {item.label}
                </SubNavLink>
            ))}
        </nav>
    );
}

export default function WelcomeNavbar() {
    const { isDarkMode, setIsDarkMode } = useTheme();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    return (
        <>
            {/* Header with Main Nav aligned to Helpdesk width (max-w-7xl) */}
            <header className="absolute top-0 left-0 right-0 z-[60]">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4 border-b border-slate-200/70 dark:border-white/10">
                    <Link href="/" className="flex items-center gap-3 shrink-0">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
                            <span className="text-xl font-black text-white">A</span>
                        </div>
                        <span className="font-bold text-xl tracking-tight text-slate-900 dark:text-white">
                            Avicenna
                        </span>
                    </Link>

                    {/* Desktop Sticky Floating Nav - initially inline & aligned with Main Nav */}
                    <div className="hidden lg:flex flex-1 items-center justify-center min-h-[46px]">
                        <div
                            className={`flex items-center justify-center pointer-events-none transition-all duration-300 ${
                                scrolled ? 'fixed top-4 left-0 right-0 z-[60]' : 'relative z-[60]'
                            }`}
                        >
                            <FloatingNavPill />
                        </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className="p-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                            title="Toggle Dark Mode"
                        >
                            <i className={`ph ${isDarkMode ? 'ph-sun' : 'ph-moon'} text-xl`}></i>
                        </button>
                        <Link
                            href="/dashboard"
                            className="px-4 sm:px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/30 transition-all transform hover:-translate-y-0.5 whitespace-nowrap"
                        >
                            Login LMS
                        </Link>
                    </div>
                </div>
            </header>

            {/* Tablet Sticky Floating Nav (md only, positioned below main nav to avoid overlap) */}
            <div className="hidden md:block lg:hidden h-16 mt-20 mb-2 z-[60] relative">
                <div
                    className={`w-full flex items-center justify-center pointer-events-none transition-all duration-300 z-[60] ${
                        scrolled ? 'fixed top-4 left-0 right-0' : 'absolute top-0 left-0 right-0'
                    }`}
                >
                    <FloatingNavPill compact />
                </div>
            </div>
        </>
    );
}
