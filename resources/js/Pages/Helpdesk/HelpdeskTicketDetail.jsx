import React, { useState } from 'react';
import { Link } from '@inertiajs/react';
import HelpdeskLayout from './Components/HelpdeskLayout';
import SatisfactionModal from './Components/SatisfactionModal';
import NewTicketSuccessModal from './Components/NewTicketSuccessModal';

export default function HelpdeskTicketDetail({ tiket, successTiket = false }) {
    const [showSuccessModal, setShowSuccessModal] = useState(Boolean(successTiket));
    const [showRatingModal, setShowRatingModal] = useState(false);

    const statusBadgeClass = {
        New: 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300',
        Proses: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
        Selesai: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
        Spam: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
    }[tiket.status] || 'bg-slate-100 text-slate-700';

    return (
        <HelpdeskLayout title={`Tiket #${tiket.no_tiket}`}>
            <section className="py-10 sm:py-14">
                <div className="container mx-auto max-w-5xl px-4 sm:px-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                            href="/helpdesk/tiket/tracking"
                            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-cyan-400"
                        >
                            <i className="ph ph-arrow-left"></i>
                            Lacak Tiket Lain
                        </Link>
                        {!tiket.rating && (
                            <button
                                type="button"
                                onClick={() => setShowRatingModal(true)}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-colors"
                            >
                                Beri Penilaian &amp; Selesaikan
                            </button>
                        )}
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/5 p-6 sm:p-8">
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-700">
                            <div>
                                <div className="flex items-center gap-2.5 mb-2">
                                    <span className="font-mono text-sm font-extrabold px-3 py-1 rounded-lg bg-slate-900 dark:bg-black text-cyan-400">
                                        #{tiket.no_tiket}
                                    </span>
                                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300">
                                        {tiket.pengirim}
                                    </span>
                                </div>
                                <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                                    {tiket.judul_kendala}
                                </h1>
                            </div>
                            <span className={`px-3.5 py-1.5 rounded-xl text-xs font-bold ${statusBadgeClass}`}>
                                {tiket.status === 'New' ? 'Baru' : tiket.status}
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 py-6 text-sm border-b border-slate-200 dark:border-slate-700">
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Pelapor</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{tiket.nama || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Lokasi</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{tiket.lokasi_kendala || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">PIC Penanggung Jawab</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{tiket.pic_name}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Kategori</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">{tiket.kategori || '-'}</p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Tanggal Dibuat</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                                    {tiket.created_at ? new Date(tiket.created_at).toLocaleString('id-ID') : '-'}
                                </p>
                            </div>
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Kontak</p>
                                <p className="font-semibold text-slate-900 dark:text-white mt-0.5">
                                    {[tiket.email, tiket.no_hp].filter(Boolean).join(' • ') || '-'}
                                </p>
                            </div>
                        </div>

                        <div className="pt-6 space-y-4">
                            <div>
                                <p className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                                    Detail Laporan
                                </p>
                                <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                                    {tiket.detail_kendala}
                                </div>
                            </div>

                            {tiket.attachment_url && (
                                <a
                                    href={tiket.attachment_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-blue-600 dark:text-cyan-400 hover:bg-slate-50 dark:hover:bg-slate-700"
                                >
                                    <i className="ph ph-paperclip"></i>
                                    Lihat Lampiran Laporan
                                </a>
                            )}

                            {tiket.rating && (
                                <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/15 border border-emerald-200 dark:border-emerald-800">
                                    <p className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-1">
                                        Penilaian Kepuasan Anda: {tiket.rating}/5 Bintang
                                    </p>
                                    {tiket.deskripsi_penilaian && (
                                        <p className="text-sm text-slate-700 dark:text-slate-300">
                                            "{tiket.deskripsi_penilaian}"
                                        </p>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-xl shadow-slate-900/5 p-6 sm:p-8">
                        <h2 className="text-lg font-extrabold text-slate-900 dark:text-white mb-5">
                            Riwayat Progres Penanganan
                        </h2>

                        {tiket.progres && tiket.progres.length > 0 ? (
                            <div className="space-y-4">
                                {tiket.progres.map((prog) => (
                                    <div
                                        key={prog.id}
                                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                                            <span className="text-sm font-bold text-slate-900 dark:text-white">
                                                {prog.author}
                                            </span>
                                            <span className="text-xs text-slate-500">
                                                {prog.created_at ? new Date(prog.created_at).toLocaleString('id-ID') : ''}
                                            </span>
                                        </div>
                                        <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">
                                            {prog.penanganan}
                                        </p>
                                        {prog.attachment_url && (
                                            <a
                                                href={prog.attachment_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="inline-flex items-center gap-1.5 mt-2.5 text-xs font-bold text-blue-600 dark:text-cyan-400 hover:underline"
                                            >
                                                <i className="ph ph-image"></i>
                                                Lihat Lampiran Progres
                                            </a>
                                        )}
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-sm text-slate-500 dark:text-slate-400 text-center py-6">
                                Belum ada tanggapan progres. Tim kami akan segera menindaklanjuti tiket Anda.
                            </p>
                        )}
                    </div>
                </div>
            </section>

            <NewTicketSuccessModal
                isOpen={showSuccessModal}
                onClose={() => setShowSuccessModal(false)}
                noTiket={tiket.no_tiket}
                email={tiket.email}
            />
            <SatisfactionModal
                isOpen={showRatingModal}
                onClose={() => setShowRatingModal(false)}
                noTiket={tiket.no_tiket}
            />
        </HelpdeskLayout>
    );
}
