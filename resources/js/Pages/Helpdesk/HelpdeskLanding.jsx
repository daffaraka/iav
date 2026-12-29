import React, { useState } from 'react';
import { router } from '@inertiajs/react';
import HelpdeskLayout from './Components/HelpdeskLayout';
import SenderChoicePanel from './Components/SenderChoicePanel';
import FaqAccordionList from './Components/FaqAccordionList';

export default function HelpdeskLanding({ featuredQuestions = [], votedIds = [], search = '' }) {
    const [query, setQuery] = useState(search);

    const handleSearch = (e) => {
        e.preventDefault();
        router.get('/helpdesk/cek-pengirim', { q: query }, { preserveState: true, preserveScroll: true });
    };

    return (
        <HelpdeskLayout title="Pusat Bantuan AQR">
            <section className="pt-10 pb-12 sm:pt-14 sm:pb-16">
                <div className="container mx-auto max-w-7xl px-4 sm:px-6">
                    <div className="text-center max-w-3xl mx-auto mb-12">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 font-semibold text-xs sm:text-sm mb-6 border border-blue-100 dark:border-blue-800">
                            <i className="ph ph-sparkle"></i>
                            <span>Avicenna Quick Response</span>
                        </div>

                        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight mb-4">
                            Pusat Bantuan{' '}
                            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-cyan-500">
                                Avicenna
                            </span>
                        </h1>

                        <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
                            Temukan jawaban cepat dari pertanyaan populer atau ajukan tiket layanan untuk Warga Sekolah, Guru &amp; Karyawan, dan Masyarakat Umum.
                        </p>

                        <form onSubmit={handleSearch} className="relative max-w-2xl mx-auto">
                            <input
                                type="text"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                placeholder="Cari solusi kendala... (misal: Seragam, Fasilitas, Layanan)"
                                className="w-full pl-5 pr-28 py-4 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white placeholder-slate-400 shadow-lg shadow-slate-900/5 focus:outline-none focus:ring-2 focus:ring-blue-500/40 focus:border-blue-500"
                            />
                            <button
                                type="submit"
                                className="absolute inset-y-2 right-2 px-6 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors"
                            >
                                Cari
                            </button>
                        </form>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                        <div className="lg:col-span-5 lg:sticky lg:top-24">
                            <SenderChoicePanel />
                        </div>
                        <div className="lg:col-span-7">
                            <FaqAccordionList
                                key={`${search}-${featuredQuestions.length}`}
                                initialQuestions={featuredQuestions}
                                initialVotedIds={votedIds}
                            />
                        </div>
                    </div>
                </div>
            </section>
        </HelpdeskLayout>
    );
}
