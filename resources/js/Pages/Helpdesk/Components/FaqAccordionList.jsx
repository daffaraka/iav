import React, { useState } from 'react';
import { usePage } from '@inertiajs/react';
import axios from 'axios';

function getVisitorId() {
    let id = localStorage.getItem('aqr_visitor_id');
    if (!id) {
        id = (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`).slice(0, 36);
        localStorage.setItem('aqr_visitor_id', id);
    }
    return id;
}

export default function FaqAccordionList({ initialQuestions = [], initialVotedIds = [] }) {
    const { auth } = usePage().props;
    const [questions, setQuestions] = useState(initialQuestions);
    const [votedIds, setVotedIds] = useState(initialVotedIds);
    const [openIds, setOpenIds] = useState([]);
    const [visibleCount, setVisibleCount] = useState(6);

    const toggleAccordion = async (fqId) => {
        const isCurrentlyOpen = openIds.includes(fqId);
        setOpenIds((prev) =>
            isCurrentlyOpen ? prev.filter((id) => id !== fqId) : [...prev, fqId]
        );

        if (!isCurrentlyOpen && !localStorage.getItem(`fq_tracked_${fqId}`)) {
            try {
                const res = await axios.post('/helpdesk/faq/track', {
                    fq_id: fqId,
                    visitor_id: getVisitorId(),
                });
                localStorage.setItem(`fq_tracked_${fqId}`, '1');
                if (res.data?.new_count) {
                    setQuestions((prev) =>
                        prev.map((q) => (q.id === fqId ? { ...q, view_count: res.data.new_count } : q))
                    );
                }
            } catch {
                // Abaikan error pelacakan non-kritis
            }
        }
    };

    const handleVote = async (fqId) => {
        if (!auth?.user) {
            window.location.href = '/login';
            return;
        }
        try {
            const res = await axios.post('/helpdesk/faq/vote', { fq_id: fqId });
            setVotedIds((prev) =>
                res.data.voted ? [...prev, fqId] : prev.filter((id) => id !== fqId)
            );
            setQuestions((prev) =>
                prev.map((q) => (q.id === fqId ? { ...q, vote_count: res.data.new_count } : q))
            );
        } catch {
            // Abaikan error vote
        }
    };

    const visibleQuestions = questions.slice(0, visibleCount);

    return (
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/5 overflow-hidden">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/40">
                <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Pertanyaan yang Sering Ditanyakan
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Klik pertanyaan untuk melihat jawaban, atau sundul jika Anda mengalami kendala serupa.
                </p>
            </div>

            <div className="p-6 space-y-3.5">
                {visibleQuestions.length === 0 ? (
                    <div className="text-center py-10 text-slate-400">
                        <p className="text-sm font-medium">Tidak ada pertanyaan yang cocok ditemukan.</p>
                    </div>
                ) : (
                    visibleQuestions.map((fq) => {
                        const isVoted = votedIds.includes(fq.id);
                        const isOpen = openIds.includes(fq.id);

                        return (
                            <div
                                key={fq.id}
                                className={`rounded-xl border p-4 transition-all ${
                                    isVoted
                                        ? 'border-blue-300 dark:border-blue-500/40 bg-blue-50/40 dark:bg-blue-900/10'
                                        : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/40'
                                }`}
                            >
                                <div className="flex gap-4">
                                    <div className="flex flex-col items-center gap-1 pt-0.5">
                                        <button
                                            type="button"
                                            onClick={() => handleVote(fq.id)}
                                            title="Sundul pertanyaan ini"
                                            className={`w-10 h-10 rounded-lg border flex items-center justify-center transition-colors ${
                                                isVoted
                                                    ? 'bg-blue-600 border-blue-600 text-white'
                                                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-blue-500 hover:text-blue-600'
                                            }`}
                                        >
                                            <i className="ph-bold ph-caret-up text-lg"></i>
                                        </button>
                                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                            {fq.vote_count}
                                        </span>
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <button
                                            type="button"
                                            onClick={() => toggleAccordion(fq.id)}
                                            className="w-full text-left flex items-start justify-between gap-3"
                                        >
                                            <span className="font-bold text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                                                {fq.judul}
                                            </span>
                                            <div className="flex items-center gap-2 shrink-0">
                                                {fq.kategori && (
                                                    <span className="px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                                                        {fq.kategori}
                                                    </span>
                                                )}
                                                <i
                                                    className={`ph ph-caret-down text-slate-400 transition-transform ${
                                                        isOpen ? 'rotate-180' : ''
                                                    }`}
                                                ></i>
                                            </div>
                                        </button>

                                        {isOpen && (
                                            <p className="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                                                {fq.jawaban}
                                            </p>
                                        )}

                                        <div className="mt-2.5 text-xs text-slate-400">
                                            {fq.view_count} kali dilihat
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })
                )}
            </div>

            {questions.length > visibleCount && (
                <div className="p-4 border-t border-slate-200 dark:border-slate-700 text-center bg-slate-50/50 dark:bg-slate-900/30">
                    <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => prev + 6)}
                        className="text-sm font-bold text-blue-600 dark:text-cyan-400 hover:underline"
                    >
                        Muat Lebih Banyak ({questions.length - visibleCount} lainnya)
                    </button>
                </div>
            )}
        </div>
    );
}
