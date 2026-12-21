import React, { useState, useEffect } from 'react';
import { Head, Link, usePage } from '@inertiajs/react';
import { useTheme } from '../../../Contexts/ThemeContext';
import ToastContainer from '../../../Components/Toast';
import { useToast } from '../../../Contexts/ToastContext';

const NAV_ITEMS = [
    { label: 'Beranda', href: '/' },
    { label: 'Pusat Bantuan', href: '/helpdesk/cek-pengirim' },
    { label: 'Buka Tiket', href: '/helpdesk?pengirim=Karyawan' },
    { label: 'Lacak Tiket', href: '/helpdesk/tiket/tracking' },
    { label: 'Demo Urgensi', href: '/helpdesk/urgency-demo' },
];

function HelpdeskPillNav({ compact = false }) {
    return (
        <nav
            className={`pointer-events-auto bg-slate-900 dark:bg-black rounded-full shadow-2xl shadow-slate-900/30 dark:shadow-black/60 border border-slate-700/80 flex items-center font-bold tracking-wide transition-all ${compact
                    ? 'px-6 py-3 gap-6 text-xs'
                    : 'px-6 xl:px-10 py-3 gap-6 xl:gap-10 text-sm'
                }`}
        >
            {NAV_ITEMS.map((item) => (
                <Link
                    key={item.href}
                    href={item.href}
                    className="whitespace-nowrap text-slate-200 hover:text-cyan-400 transition-colors"
                >
                    {item.label}
                </Link>
            ))}
        </nav>
    );
}

export default function HelpdeskLayout({ title = 'Pusat Bantuan AQR', children }) {
    const { isDarkMode, setIsDarkMode } = useTheme();
    const { auth, flash } = usePage().props;
    const { showToast } = useToast();
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 20);
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useEffect(() => {
        if (flash?.success) showToast('success', flash.success);
        if (flash?.error) showToast('error', flash.error);
        if (flash?.warning) showToast('warning', flash.warning);
    }, [flash]);

    return (
        <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-200 font-sans antialiased transition-colors duration-300">
            <Head title={`${title} - Avicenna`} />

            <header className="relative z-[60] border-b border-slate-200/70 dark:border-slate-800/80 bg-slate-50 dark:bg-slate-900">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
                    <Link href="/" className="flex items-center gap-3 shrink-0">
                        <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                            <span className="text-xl font-black text-white">A</span>
                        </div>
                        <div className="flex flex-col">
                            <span className="font-bold text-lg leading-tight tracking-tight text-slate-900 dark:text-white">
                                Avicenna
                            </span>
                            <span className="text-[11px] font-semibold text-blue-600 dark:text-cyan-400 tracking-wide">
                                Quick Response
                            </span>
                        </div>
                    </Link>

                    {/* Sticky Dark Pill Sub-Nav (Desktop - initially aligned with Main Nav) */}
                    <div className="hidden lg:flex flex-1 items-center justify-center min-h-[46px]">
                        <div
                            className={`flex items-center justify-center pointer-events-none transition-all duration-300 ${scrolled ? 'fixed top-4 left-0 right-0 z-[60]' : 'relative z-[60]'
                                }`}
                        >
                            <HelpdeskPillNav />
                        </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <button
                            type="button"
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className="p-2.5 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700 transition-colors"
                            title="Ubah Tema"
                        >
                            <i className={`ph ${isDarkMode ? 'ph-sun' : 'ph-moon'} text-xl`}></i>
                        </button>
                        <Link
                            href={auth?.user ? '/dashboard' : '/login'}
                            className="px-4 sm:px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-semibold shadow-lg shadow-blue-500/30 transition-all whitespace-nowrap"
                        >
                            {auth?.user ? 'Dashboard' : 'Menuju Dashboard'}
                        </Link>
                    </div>
                </div>
            </header>

            {/* Tablet Dark Pill Sub-Nav (md only, below main nav) */}
            <div className="hidden md:block lg:hidden h-16 mt-4 mb-2 z-[60] relative">
                <div
                    className={`w-full flex items-center justify-center pointer-events-none transition-all duration-300 z-[60] ${scrolled ? 'fixed top-4 left-0 right-0' : 'absolute top-0 left-0 right-0'
                        }`}
                >
                    <HelpdeskPillNav compact />
                </div>
            </div>

            {/* Mobile Quick Nav */}
            <nav className="md:hidden sticky top-0 z-40 px-3 py-2.5 bg-slate-900/95 dark:bg-black/95 backdrop-blur border-b border-slate-800 overflow-x-auto">
                <div className="flex items-center justify-start sm:justify-center gap-4 min-w-max mx-auto px-1 text-xs font-bold whitespace-nowrap">
                    {NAV_ITEMS.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            className="text-slate-200 hover:text-cyan-400 transition-colors py-1"
                        >
                            {item.label}
                        </Link>
                    ))}
                </div>
            </nav>

            <main className="relative flex-1 overflow-x-hidden">
                <div className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[480px] bg-gradient-to-b from-blue-100 to-transparent dark:from-blue-900/20 dark:to-transparent rounded-full blur-3xl -z-10 opacity-60"></div>
                {children}
            </main>

            <footer className="bg-black border-t border-slate-800 pt-14 pb-8 mt-16">
                <div className="container mx-auto px-6 max-w-7xl text-center">
                    <div className="w-11 h-11 bg-slate-800 rounded-xl flex items-center justify-center mx-auto mb-5">
                        <span className="text-xl font-black text-white">A</span>
                    </div>
                    <h3 className="text-lg font-bold text-white mb-2">Avicenna Leadership School</h3>
                    <p className="text-sm text-slate-400 mb-6 max-w-md mx-auto">
                        Pusat Layanan &amp; Helpdesk Terpadu Avicenna Quick Response (AQR).
                    </p>
                    <div className="pt-6 border-t border-slate-800 text-xs text-slate-500">
                        Copyright &copy; 2019 - {new Date().getFullYear()} Yayasan Pendidikan Avicenna Prestasi. All rights reserved.
                    </div>
                </div>
            </footer>

            <ToastContainer />
        </div>
    );
}
