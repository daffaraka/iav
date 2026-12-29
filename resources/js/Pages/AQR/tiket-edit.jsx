import React, { useState, useMemo, useEffect } from "react";
import { Head, Link, useForm, router } from "@inertiajs/react";
import AuthenticatedLayout from "../../Layouts/AuthenticatedLayout";
import Alert from "../../Components/Alert";
import { useTheme } from "../../Contexts/ThemeContext";
import { format } from "date-fns";
import { id } from "date-fns/locale";
import axios from "axios";
import EscalationRequestModal from "./Components/EscalationRequestModal";
import EscalationStatusBanner from "./Components/EscalationStatusBanner";

export default function TiketEdit({
    tiket,
    picSelect,
    userRoles,
    currentUser,
    escalationMeta,
    flash,
}) {
    const { isDarkMode } = useTheme();
    const [isForwardKepsekModalOpen, setForwardKepsekModalOpen] =
        useState(false);
    const [isForwardTUModalOpen, setForwardTUModalOpen] = useState(false);
    const [isPICModalOpen, setPICModalOpen] = useState(false);
    const [isSelesaiModalOpen, setSelesaiModalOpen] = useState(false);
    const [isEscalationModalOpen, setEscalationModalOpen] = useState(false);

    // AI Form
    const { post: postAi, processing: aiProcessing } = useForm({});

    // Update Form (For penanganan and initial PIC assign)
    const {
        data: updateData,
        setData: setUpdateData,
        post: postUpdate,
        processing: updateProcessing,
        errors: updateErrors,
    } = useForm({
        _method: "PUT",
        departemen: tiket.departemen || "",
        pic_menanggapi: tiket.pic_id || "",
        penanganan: "",
        fotopengerjaan: null,
    });

    // Forward Form
    const {
        data: forwardData,
        setData: setForwardData,
        post: postForward,
        processing: forwardProcessing,
    } = useForm({
        tiket_id: tiket.id,
        pic_id: "",
        forward_type: "",
        catatan: "",
    });

    // Helpers to check roles
    const hasRole = (rolesToCheck) => {
        if (!userRoles) return false;
        if (typeof rolesToCheck === "string")
            return userRoles.includes(rolesToCheck);
        return rolesToCheck.some((r) => userRoles.includes(r));
    };

    const isSuperAdminOrHumas = hasRole(["super-admin", "humas"]);
    const isGroupA = hasRole([
        "super-admin",
        "humas",
        "admin",
        "kepala-sekolah",
        "kepala-tata-usaha",
        "kepala-psikolog",
    ]);

    const isGroupB = hasRole([
        "tata-usaha",
        "humas",
        "admin",
        "wali-kelas",
        "psikolog",
        "staff",
        "guru",
        "wakakur",
        "wakasis",
    ]);
    const isPic = currentUser.id === tiket.pic_id;
    const isWargaSekolah = tiket.pengirim === "Warga Sekolah";
    const status = tiket.status;

    // Derived PIC Lists for Modals
    const listKepsek = useMemo(
        () =>
            picSelect.filter(
                (p) =>
                    p.jabatan &&
                    p.jabatan.toLowerCase().includes("kepala sekolah"),
            ),
        [picSelect],
    );
    const listTU = useMemo(
        () =>
            picSelect.filter(
                (p) =>
                    p.jabatan && p.jabatan.toLowerCase().includes("tata usaha"),
            ),
        [picSelect],
    );

    // Dynamic PIC Dropdown States
    const [filteredPics, setFilteredPics] = useState([]);
    const [isLoadingPics, setIsLoadingPics] = useState(false);

    const fetchPicsByDept = async (departemen) => {
        if (!departemen) {
            setFilteredPics([]);
            return;
        }
        setIsLoadingPics(true);
        try {
            const response = await axios.post("/helpdesk/get-pic-by-dept", {
                departemen,
            });
            setFilteredPics(response.data);
        } catch (error) {
            console.error("Error fetching PICs by department:", error);
        } finally {
            setIsLoadingPics(false);
        }
    };

    useEffect(() => {
        fetchPicsByDept(updateData.departemen);
    }, [updateData.departemen]);

    const handleAiAnalyze = (e) => {
        e.preventDefault();
        postAi(`/dashboard/aqr/analytics/analyze/${tiket.id}`);
    };

    const handleUpdate = (e) => {
        e.preventDefault();
        postUpdate(`/dashboard/aqr/tiket/${tiket.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                setUpdateData("penanganan", "");
                setUpdateData("fotopengerjaan", null);
                setPICModalOpen(false);
                window.location.reload(); // Hard refresh halaman setelah sukses
            },
        });
    };

    const handleForward = (e, type) => {
        e.preventDefault();
        postForward(`/dashboard/aqr/tiket/forward`, {
            preserveScroll: true,
            onSuccess: () => {
                setForwardKepsekModalOpen(false);
                setForwardTUModalOpen(false);
                setForwardData("catatan", "");
                setForwardData("pic_id", "");
                window.location.reload();
            },
        });
    };

    const openForwardModal = (type) => {
        setForwardData("forward_type", type);
        setForwardData("pic_id", "");
        setForwardData("catatan", "");
        if (type === "kepala-sekolah") setForwardKepsekModalOpen(true);
        if (type === "kepala-tu") setForwardTUModalOpen(true);
    };

    const getStatusColor = (statusText) => {
        if (statusText === "New") return "bg-blue-500";
        if (statusText === "Proses") return "bg-amber-500";
        return "bg-emerald-500";
    };

    return (
        <AuthenticatedLayout>
            <Head title={`Tiket ${tiket.no_tiket}`} />

            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                    <div className="flex items-center gap-3 mb-1">
                        <Link
                            href="/dashboard/aqr/tiket"
                            className="text-slate-400 hover:text-brand-500 transition-colors"
                        >
                            <i className="ph ph-arrow-left text-xl"></i>
                        </Link>
                        <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">
                            Detail Tiket
                        </h1>
                    </div>
                    {/* Nomor Tiket */}
                    <p className="text-sm text-slate-800 border-2 bg-green-400 font-bold border-green-300 p-2 rounded shadow-md dark:text-slate-300 ml-8">
                        #{tiket.no_tiket}
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    {escalationMeta?.canEscalateBps &&
                        status !== "Selesai" &&
                        !escalationMeta?.hasActiveEscalation && (
                            <button
                                type="button"
                                onClick={() => setEscalationModalOpen(true)}
                                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors flex items-center gap-2"
                            >
                                <i className="ph-duotone ph-arrow-square-up-right text-lg"></i>
                                Eskalasi ke BPS
                            </button>
                        )}
                    {!tiket.ai_analyzed_at ? (
                        <button
                            onClick={handleAiAnalyze}
                            disabled={aiProcessing}
                            className="px-4 py-2 bg-gradient-to-r from-purple-500 to-indigo-600 text-white rounded-xl text-sm font-medium shadow-soft shadow-indigo-500/30 hover:opacity-90 transition-all flex items-center disabled:opacity-50"
                        >
                            <i className="ph ph-magic-wand mr-2 text-lg"></i>
                            {aiProcessing
                                ? "Menganalisis..."
                                : "Analisis dengan AI"}
                        </button>
                    ) : (
                        <span className="px-3 py-1.5 bg-emerald-50 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400 rounded-lg text-sm font-medium flex items-center border border-emerald-200 dark:border-emerald-500/20">
                            <i className="ph ph-check-circle mr-1.5 text-lg"></i>
                            Dianalisis AI
                        </span>
                    )}
                </div>
            </div>

            <Alert type="success" message={flash?.success} />
            <Alert type="error" message={flash?.error} />

            {tiket.latest_escalation && (
                <div className="mb-6">
                    <EscalationStatusBanner
                        escalation={tiket.latest_escalation}
                        reasonOptions={escalationMeta?.reasonOptions}
                        canReviewEscalation={escalationMeta?.canReviewEscalation}
                    />
                </div>
            )}

            <div className="space-y-6">
                {/* Full Width - Detail Tiket */}
                <div className="w-full">
                    <div className="bg-white dark:bg-surface-800 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-soft overflow-hidden transition-colors duration-300">
                        <div className="border-b border-surface-100 dark:border-surface-700 p-6 flex justify-between items-start">
                            <div>
                                <h2 className="text-lg font-bold text-slate-800 dark:text-white">
                                    Informasi Laporan
                                </h2>
                                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                                    Disubmit pada{" "}
                                    {format(
                                        new Date(tiket.created_at),
                                        "d MMMM yyyy, HH:mm",
                                        { locale: id },
                                    )}
                                </p>
                            </div>
                            <span
                                className={`inline-flex items-center px-5 py-3 rounded-full text-md shadow-md font-semibold text-white ${getStatusColor(status)}`}
                            >
                                {status}
                            </span>
                        </div>
                        <div className="p-6 space-y-5">
                            {/* Ringkasan Klasifikasi Tiket (1 Baris Informatif) */}
                            {(() => {
                                const unitRaw = (tiket.lokasi_sekolah || "").trim();
                                const fallbackUnit = (tiket.lokasi_kendala || "").trim().split(/\s+/).pop() || "";
                                const unitLabel = unitRaw || (["Cinere", "Jagakarsa", "Pamulang"].includes(fallbackUnit) ? fallbackUnit : "-");
                                const ranahLabel = tiket.option?.kategori_pic || (tiket.pengirim === "Masyarakat Umum" ? "Humas" : "-");
                                const ranahBadgeClass =
                                    ranahLabel === "Kepala Sekolah"
                                        ? "bg-amber-500 text-white"
                                        : ranahLabel === "Kepala TU"
                                          ? "bg-red-600 text-white"
                                          : ranahLabel === "Psikolog"
                                            ? "bg-purple-600 text-white"
                                            : "bg-slate-600 text-white";

                                return (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-row lg:flex-wrap lg:items-start gap-4 sm:gap-6 pb-2 border-b border-surface-100 dark:border-surface-700/70">
                                        <div>
                                            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                                Type Pengirim
                                            </span>
                                            <span
                                                className={`inline-flex px-3 py-1.5 rounded-md text-xs font-semibold text-white ${
                                                    tiket.pengirim === "Masyarakat Umum" ? "bg-blue-600" : "bg-amber-500"
                                                }`}
                                            >
                                                {tiket.pengirim || "-"}
                                            </span>
                                        </div>

                                        <div>
                                            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                                Unit
                                            </span>
                                            <span className="inline-flex px-3 py-1.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30">
                                                {unitLabel}
                                            </span>
                                        </div>

                                        <div>
                                            <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                                Ranah
                                            </span>
                                            <span className={`inline-flex px-3 py-1.5 rounded-md text-xs font-semibold ${ranahBadgeClass}`}>
                                                {ranahLabel}
                                            </span>
                                        </div>

                                        {tiket.option?.nama_option && (
                                            <div className="min-w-0">
                                                <span className="block text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-1.5">
                                                    Jenis Masalah
                                                </span>
                                                <span className="inline-flex px-3 py-1.5 rounded-md text-xs font-semibold bg-slate-600 text-white dark:bg-slate-700">
                                                    {tiket.option.nama_option}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                );
                            })()}

                            {/* Nama */}
                            <div>
                                <strong>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                        Nama Lengkap
                                    </label>
                                </strong>
                                <input
                                    type="text"
                                    className="w-full bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm px-4 py-2.5 shadow-sm focus:outline-none font-bold"
                                    value={tiket.nama}
                                    readOnly
                                />
                            </div>

                            {/* Email */}
                            <div>
                                <strong>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                        Email
                                    </label>
                                </strong>
                                <input
                                    type="text"
                                    className="w-full bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm px-4 py-2.5 shadow-sm focus:outline-none font-bold"
                                    value={tiket.email || ""}
                                    readOnly
                                />
                            </div>

                            {/* Nomor Handphone */}
                            <div>
                                <strong>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                        Nomor Handphone
                                    </label>
                                </strong>
                                <input
                                    type="text"
                                    className="w-full bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm px-4 py-2.5 shadow-sm focus:outline-none font-bold"
                                    value={tiket.no_hp || ""}
                                    readOnly
                                />
                            </div>

                            {/* Judul Kendala */}
                            <div>
                                <strong>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                        Judul Kendala
                                    </label>
                                </strong>
                                <textarea
                                    className="w-full bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm px-4 py-2.5 shadow-sm focus:outline-none font-bold"
                                    value={tiket.judul_kendala}
                                    readOnly
                                    rows="2"
                                />
                            </div>

                            {/* Lokasi Sekolah */}
                            {tiket.pengirim === "Warga Sekolah" && (
                                <div>
                                    <strong>
                                        <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                            Lokasi Sekolah
                                        </label>
                                    </strong>
                                    <input
                                        type="text"
                                        className="w-full bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm px-4 py-2.5 shadow-sm focus:outline-none font-bold"
                                        value={tiket.lokasi_kendala || ""}
                                        readOnly
                                    />
                                </div>
                            )}

                            {/* Detail Kendala */}
                            <div>
                                <strong>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">
                                        Detail Kendala
                                    </label>
                                </strong>
                                <textarea
                                    className="w-full bg-slate-100 dark:bg-surface-900 border border-surface-200 dark:border-surface-700 text-slate-700 dark:text-slate-200 rounded-xl text-sm px-4 py-2.5 shadow-sm focus:outline-none font-bold"
                                    value={tiket.detail_kendala}
                                    readOnly
                                    rows="4"
                                />
                            </div>

                            {/* Foto atau Screenshot masalah */}
                            <div>
                                <strong>
                                    <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                                        Foto atau Screenshot masalah
                                    </label>
                                </strong>
                                {tiket.filename ? (
                                    <div>
                                        <a
                                            href={`/${tiket.filename}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex items-center px-4 py-2 bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 text-white rounded-xl text-sm font-semibold transition-colors shadow-sm"
                                        >
                                            View
                                        </a>
                                    </div>
                                ) : (
                                    <span className="text-sm text-slate-400">
                                        Tidak ada lampiran
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Penanganan & Riwayat (Two Columns Below) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    {/* Left Column - Riwayat Tanggapan */}
                    <div className="lg:col-span-6 space-y-6">
                        {/* Timeline */}
                        <div className="bg-white dark:bg-surface-800 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-soft overflow-hidden transition-colors duration-300">
                            <div className="border-b border-surface-100 dark:border-surface-700 p-6">
                                <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center">
                                    <i className="ph ph-clock-counter-clockwise mr-2 text-slate-400"></i>
                                    Riwayat Tanggapan
                                </h2>
                            </div>
                            <div className="p-6">
                                {!tiket.progres ||
                                tiket.progres.length === 0 ? (
                                    <div className="text-center py-8">
                                        <div className="w-16 h-16 rounded-full bg-surface-50 dark:bg-surface-900 flex items-center justify-center mx-auto mb-3">
                                            <i className="ph ph-chat-teardrop-slash text-2xl text-slate-400"></i>
                                        </div>
                                        <p className="text-slate-500 dark:text-slate-400 text-sm">
                                            Belum ada riwayat tanggapan.
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-surface-200 dark:before:via-surface-700 before:to-transparent">
                                        {tiket.progres.map((prog, idx) => (
                                            <div
                                                key={prog.id}
                                                className="relative flex items-start gap-4 group is-active"
                                            >
                                                <div className="relative z-10 flex items-center justify-center w-10 h-10 rounded-full border-4 border-white dark:border-surface-800 bg-brand-50 dark:bg-brand-500/10 text-brand-600 dark:text-brand-400 shrink-0 shadow-sm">
                                                    <span className="font-bold text-sm">
                                                        {tiket.progres.length -
                                                            idx}
                                                    </span>
                                                </div>
                                                <div className="flex-1 p-4 rounded-2xl bg-surface-50 dark:bg-surface-900/50 border border-surface-100 dark:border-surface-700 shadow-sm">
                                                    <div className="flex items-center justify-between mb-1">
                                                        <span className="text-xs font-semibold text-brand-600 dark:text-brand-400">
                                                            {idx === 0
                                                                ? "Tanggapan Terakhir"
                                                                : "Tanggapan"}
                                                        </span>
                                                        <span className="text-xs text-slate-500 dark:text-slate-400">
                                                            {format(
                                                                new Date(
                                                                    prog.created_at,
                                                                ),
                                                                "d MMM, HH:mm",
                                                                { locale: id },
                                                            )}
                                                        </span>
                                                    </div>
                                                    <p className="text-sm text-slate-700 dark:text-slate-300 mt-2">
                                                        {prog.penanganan}
                                                    </p>
                                                    {prog.fotopengerjaan && (
                                                        <a
                                                            href={`/${prog.fotopengerjaan}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="mt-3 inline-flex items-center px-3 py-1.5 bg-surface-200 dark:bg-surface-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium hover:bg-surface-300 dark:hover:bg-surface-600 transition-colors"
                                                        >
                                                            <i className="ph ph-image mr-1.5 text-base"></i>{" "}
                                                            Foto Pengerjaan
                                                        </a>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Right Column - Penanganan Tiket */}
                    <div className="lg:col-span-6 space-y-6">
                        {/* Action Form */}
                        <div className="bg-white dark:bg-surface-800 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-soft overflow-hidden transition-colors duration-300">
                            <div className="border-b border-surface-100 dark:border-surface-700 p-6 bg-brand-50/50 dark:bg-brand-500/5">
                                <h2 className="text-lg font-bold text-brand-700 dark:text-brand-400 flex items-center">
                                    <i className="ph ph-chat-circle-dots mr-2"></i>
                                    Penanganan Tiket
                                </h2>
                            </div>
                            <div className="p-6">
                                {/* Info Box */}
                                <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-500/10 rounded-xl border border-blue-100 dark:border-blue-500/20 text-sm text-blue-800 dark:text-blue-300">
                                    <i className="ph ph-info mr-2"></i>
                                    {isWargaSekolah
                                        ? "Gerbang pertama tiket ini otomatis diteruskan ke Pimpinan/Kepala TU terkait."
                                        : "Tiket masyarakat umum ditangani langsung oleh tim Humas terlebih dahulu."}
                                </div>

                                <form
                                    onSubmit={handleUpdate}
                                    className="space-y-4"
                                >
                                    {status === "New" && isWargaSekolah && (
                                        <>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                    Kepala Sekolah / KTU /
                                                    Psikolog (Gerbang 1)
                                                </label>
                                                <input
                                                    type="text"
                                                    className="w-full bg-surface-50 dark:bg-surface-900 border-surface-200 dark:border-surface-700 text-slate-500 rounded-xl text-sm shadow-sm"
                                                    value={
                                                        tiket.first_pic?.name ||
                                                        "Belum ditentukan"
                                                    }
                                                    disabled
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                    Teruskan ke Divisi / Bagian
                                                </label>
                                                <select
                                                    className="w-full border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 shadow-sm"
                                                    value={
                                                        updateData.departemen
                                                    }
                                                    onChange={(e) => {
                                                        setUpdateData((prev) => ({
                                                            ...prev,
                                                            departemen:
                                                                e.target.value,
                                                            pic_menanggapi: "",
                                                        }));
                                                    }}
                                                    required
                                                >
                                                    <option value="">
                                                        Pilih Divisi / Bagian
                                                    </option>
                                                    <option value="Wakil Kurikulum">
                                                        Wakil Kurikulum
                                                    </option>
                                                    <option value="Wakil Kesiswaan">
                                                        Wakil Kesiswaan
                                                    </option>
                                                    <option value="Guru Kelas">
                                                        Wali Kelas
                                                    </option>
                                                    <option value="Psikolog">
                                                        Psikolog
                                                    </option>
                                                    <option value="Guru BK">
                                                        BK
                                                    </option>
                                                    <option value="Keuangan">
                                                        Keuangan
                                                    </option>
                                                    <option value="Staf Sarpra">
                                                        Sarana dan Prasarana
                                                    </option>
                                                    <option value="Tata Usaha">
                                                        Tata Usaha
                                                    </option>
                                                    <option value="Teknisi">
                                                        Teknisi
                                                    </option>
                                                    <option value="Humas">
                                                        Humas
                                                    </option>
                                                    <option value="Koperasi">
                                                        Koperasi
                                                    </option>
                                                </select>
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                    PIC Yang Menangani
                                                </label>
                                                <select
                                                    className="w-full border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 disabled:opacity-50 shadow-sm"
                                                    value={
                                                        updateData.pic_menanggapi
                                                    }
                                                    onChange={(e) =>
                                                        setUpdateData(
                                                            "pic_menanggapi",
                                                            e.target.value,
                                                        )
                                                    }
                                                    required
                                                    disabled={
                                                        !updateData.departemen ||
                                                        isLoadingPics
                                                    }
                                                >
                                                    <option value="">
                                                        {updateData.departemen
                                                            ? "Pilih PIC"
                                                            : "Pilih Divisi / Bagian dulu"}
                                                    </option>
                                                    {isLoadingPics ? (
                                                        <option disabled>
                                                            Memuat PIC...
                                                        </option>
                                                    ) : (
                                                        filteredPics.map(
                                                            (pic) => (
                                                                <option
                                                                    key={pic.id}
                                                                    value={
                                                                        pic.id
                                                                    }
                                                                >
                                                                    {pic.unit} -{" "}
                                                                    {pic.jabatan ||
                                                                        pic.departemen}{" "}
                                                                    - {pic.name}
                                                                </option>
                                                            ),
                                                        )
                                                    )}
                                                </select>
                                            </div>
                                        </>
                                    )}

                                    {status === "Proses" && isWargaSekolah && (
                                        <>
                                            {(isGroupA || isPic) && (
                                                <div className="p-4 bg-surface-50 dark:bg-surface-900/50 rounded-xl border border-surface-100 dark:border-surface-700 mb-4 shadow-sm space-y-4">
                                                    <div className="flex justify-between items-center mb-2">
                                                        <h3 className="font-bold text-slate-800 dark:text-white">
                                                            PIC sudah ditentukan
                                                        </h3>
                                                        {isGroupA && (
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setPICModalOpen(
                                                                        true,
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-surface-800 border border-brand-200 dark:border-brand-500/30 text-brand-600 dark:text-brand-400 hover:bg-brand-50 dark:hover:bg-brand-500/10 hover:border-brand-300 dark:hover:border-brand-500/50 rounded-lg text-xs font-semibold transition-all duration-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20 group"
                                                            >
                                                                <svg
                                                                    xmlns="http://www.w3.org/2000/svg"
                                                                    className="w-3.5 h-3.5 group-hover:rotate-12 transition-transform"
                                                                    viewBox="0 0 24 24"
                                                                    fill="none"
                                                                    stroke="currentColor"
                                                                    strokeWidth="2.5"
                                                                    strokeLinecap="round"
                                                                    strokeLinejoin="round"
                                                                >
                                                                    <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path>
                                                                </svg>
                                                                Edit Ulang
                                                            </button>
                                                        )}
                                                    </div>

                                                    <div className="grid grid-cols-1 gap-4">
                                                        <div>
                                                            <label className="block text-sm text-slate-500 mb-1 font-bold">
                                                                Kepsek / Kepala
                                                                TU
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={
                                                                    tiket
                                                                        .first_pic
                                                                        ?.name ||
                                                                    ""
                                                                }
                                                                disabled
                                                                className="w-full bg-white-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-xl text-md font-bold shadow-sm border-2"
                                                            />
                                                        </div>

                                                        <div className="md:col-span-2 flex flex-col gap-3 mt-2 p-4 bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-surface-700">
                                                            <div>
                                                                <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-2">
                                                                    Detail PIC
                                                                    Menanggapi
                                                                </h4>
                                                            </div>
                                                            <div>
                                                                <label className="block text-sm text-slate-500 mb-1 font-semibold">
                                                                    Divisi / Bagian
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        tiket.departemen ||
                                                                        ""
                                                                    }
                                                                    disabled
                                                                    className="w-full bg-slate-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-xl text-sm font-bold shadow-sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs text-slate-500 mb-1 font-semibold">
                                                                    Nama PIC
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        tiket
                                                                            .pic
                                                                            ?.name ||
                                                                        "Belum diassign"
                                                                    }
                                                                    disabled
                                                                    className="w-full bg-slate-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-lg text-sm font-bold shadow-sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs text-slate-500 mb-1 font-semibold">
                                                                    Email PIC
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        tiket
                                                                            .pic
                                                                            ?.email ||
                                                                        "-"
                                                                    }
                                                                    disabled
                                                                    className="w-full bg-slate-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-lg text-sm font-bold shadow-sm"
                                                                />
                                                            </div>
                                                            <div>
                                                                <label className="block text-xs text-slate-500 mb-1 font-semibold">
                                                                    Unit
                                                                </label>
                                                                <input
                                                                    type="text"
                                                                    value={
                                                                        tiket
                                                                            .pic
                                                                            ?.unit ||
                                                                        "-"
                                                                    }
                                                                    disabled
                                                                    className="w-full bg-slate-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-lg text-sm font-bold shadow-sm"
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            )}

                                            {(isGroupB || (isPic && escalationMeta?.canReviewEscalation)) && (
                                                <div className="p-4 bg-white dark:bg-surface-800 rounded-xl border border-surface-100 dark:border-surface-700 mb-4 shadow-sm space-y-4">
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                        <div>
                                                            <label className="block text-sm text-slate-500 mb-1 font-semibold">
                                                                Divisi / Bagian
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={
                                                                    tiket.departemen ||
                                                                    ""
                                                                }
                                                                disabled
                                                                className="w-full bg-slate-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-xl text-sm font-bold shadow-sm"
                                                            />
                                                        </div>
                                                        <div>
                                                            <label className="block text-sm text-slate-500 mb-1 font-semibold">
                                                                Pic Menanggapi
                                                            </label>
                                                            <input
                                                                type="text"
                                                                value={`${tiket.pic?.name || "Belum diassign"} (Anda)`}
                                                                disabled
                                                                className="w-full bg-slate-100 dark:bg-surface-900 border-surface-200 text-slate-500 rounded-xl text-sm font-bold shadow-sm"
                                                            />
                                                        </div>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                            Deskripsi Penanganan
                                                        </label>
                                                        <textarea
                                                            className="w-full border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 shadow-sm"
                                                            rows="4"
                                                            value={
                                                                updateData.penanganan
                                                            }
                                                            onChange={(e) =>
                                                                setUpdateData(
                                                                    "penanganan",
                                                                    e.target
                                                                        .value,
                                                                )
                                                            }
                                                            required
                                                        ></textarea>
                                                    </div>

                                                    <div>
                                                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                            Foto Penanganan
                                                        </label>
                                                        <input
                                                            type="file"
                                                            accept="image/*"
                                                            onChange={(e) =>
                                                                setUpdateData(
                                                                    "fotopengerjaan",
                                                                    e.target
                                                                        .files[0],
                                                                )
                                                            }
                                                            className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 shadow-sm"
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </>
                                    )}

                                    {/* Masyarakat Umum Logic */}
                                    {!isWargaSekolah &&
                                        status !== "Selesai" && (
                                            <div className="space-y-4 mb-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                        Deskripsi Penanganan
                                                    </label>
                                                    <textarea
                                                        className="w-full border-surface-200 dark:border-surface-600 bg-white dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 shadow-sm"
                                                        rows="4"
                                                        value={
                                                            updateData.penanganan
                                                        }
                                                        onChange={(e) =>
                                                            setUpdateData(
                                                                "penanganan",
                                                                e.target.value,
                                                            )
                                                        }
                                                        required
                                                    ></textarea>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                                        Foto Penanganan
                                                    </label>
                                                    <input
                                                        type="file"
                                                        accept="image/*"
                                                        onChange={(e) =>
                                                            setUpdateData(
                                                                "fotopengerjaan",
                                                                e.target
                                                                    .files[0],
                                                            )
                                                        }
                                                        className="w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-brand-50 file:text-brand-700 hover:file:bg-brand-100 shadow-sm"
                                                    />
                                                </div>
                                            </div>
                                        )}

                                    {/* Form Submit Actions using exact Blade Roles */}
                                    {status !== "Selesai" && (
                                        <div className="pt-4 mt-2 border-t border-surface-100 dark:border-surface-700">
                                            {isSuperAdminOrHumas &&
                                            !isWargaSekolah &&
                                            status === "Proses" ? (
                                                <button
                                                    type="submit"
                                                    disabled={updateProcessing}
                                                    className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex justify-center items-center"
                                                >
                                                    {updateProcessing
                                                        ? "Memproses..."
                                                        : "Update Ticket"}
                                                </button>
                                            ) : hasRole([
                                                  "super-admin",
                                                  "tata-usaha",
                                                  "humas",
                                                  "admin",
                                                  "kepala-sekolah",
                                                  "kepala-tata-usaha",
                                              ]) ? (
                                                status === "New" ? (
                                                    <button
                                                        type="submit"
                                                        disabled={
                                                            updateProcessing
                                                        }
                                                        className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex justify-center items-center"
                                                    >
                                                        {updateProcessing
                                                            ? "Memproses..."
                                                            : "Update Ticket"}
                                                    </button>
                                                ) : status === "Proses" ? (
                                                    // Allow Group B members to still submit if they are assigned as PIC or are filling out penanganan,
                                                    // but conceptually hide it for Kepsek who just views it disabled
                                                    (isGroupB || (isPic && escalationMeta?.canReviewEscalation)) ? (
                                                        <button
                                                            type="submit"
                                                            disabled={
                                                                updateProcessing
                                                            }
                                                            className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex justify-center items-center"
                                                        >
                                                            {updateProcessing
                                                                ? "Memproses..."
                                                                : "Update Ticket"}
                                                        </button>
                                                    ) : null
                                                ) : (
                                                    <button
                                                        disabled
                                                        className="w-full py-2.5 bg-slate-300 text-slate-500 rounded-xl font-medium cursor-not-allowed"
                                                    >
                                                        Selesai
                                                    </button>
                                                )
                                            ) : status === "Proses" ? (
                                                <button
                                                    type="submit"
                                                    disabled={updateProcessing}
                                                    className="w-full py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl font-medium transition-colors disabled:opacity-50 flex justify-center items-center"
                                                >
                                                    {updateProcessing
                                                        ? "Memproses..."
                                                        : "Update Ticket"}
                                                </button>
                                            ) : (
                                                <button
                                                    disabled
                                                    className="w-full py-2.5 bg-slate-300 text-slate-500 rounded-xl font-medium cursor-not-allowed"
                                                >
                                                    Selesai
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </form>

                                {/* Forward options for Humas (Masyarakat Umum only) */}
                                {status === "Proses" &&
                                    !isWargaSekolah &&
                                    isSuperAdminOrHumas &&
                                    !tiket.pic_id && (
                                        <div className="mt-6 pt-6 border-t border-surface-100 dark:border-surface-700">
                                            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
                                                Opsi Teruskan Tiket Publik:
                                            </p>
                                            <div className="flex gap-3">
                                                <button
                                                    onClick={() =>
                                                        openForwardModal(
                                                            "kepala-sekolah",
                                                        )
                                                    }
                                                    className="flex-1 py-2 bg-warning-100 text-warning-700 hover:bg-warning-200 dark:bg-warning-500/20 dark:text-warning-400 rounded-xl text-sm font-medium transition-colors"
                                                >
                                                    <i className="ph ph-user-tie mr-1.5"></i>{" "}
                                                    Ke Kepala Sekolah
                                                </button>
                                                <button
                                                    onClick={() =>
                                                        openForwardModal(
                                                            "kepala-tu",
                                                        )
                                                    }
                                                    className="flex-1 py-2 bg-info-100 text-info-700 hover:bg-info-200 dark:bg-info-500/20 dark:text-info-400 rounded-xl text-sm font-medium transition-colors"
                                                >
                                                    <i className="ph ph-user-gear mr-1.5"></i>{" "}
                                                    Ke Kepala TU
                                                </button>
                                            </div>
                                        </div>
                                    )}

                                {/* Finish Ticket Button */}
                                {status === "Proses" && (
                                    <div className="mt-4 pt-4 border-t border-surface-100 dark:border-surface-700">
                                        <button
                                            type="button"
                                            onClick={() =>
                                                setSelesaiModalOpen(true)
                                            }
                                            className="w-full py-2.5 bg-red-50 text-red-600 hover:bg-red-100 dark:bg-red-500/10 dark:text-red-400 dark:hover:bg-red-500/20 rounded-xl font-medium transition-colors flex justify-center items-center border border-red-200 dark:border-red-500/20"
                                        >
                                            <i className="ph ph-check-fat mr-2"></i>{" "}
                                            Tandai Tiket Selesai
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Modal Edit PIC Penugasan */}
            {isPICModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
                        onClick={() => setPICModalOpen(false)}
                    ></div>
                    <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-xl w-full max-w-lg transform transition-all relative z-10 border border-surface-100 dark:border-surface-700 overflow-hidden">
                        <div className="p-6 border-b border-surface-100 dark:border-surface-700 flex justify-between items-center bg-brand-50 dark:bg-brand-500/5">
                            <h3 className="text-lg font-bold text-brand-700 dark:text-brand-400">
                                Pilih PIC Yang Menanggapi
                            </h3>
                            <button
                                type="button"
                                onClick={() => setPICModalOpen(false)}
                                className="text-slate-400 hover:text-slate-600"
                            >
                                <i className="ph ph-x text-xl"></i>
                            </button>
                        </div>
                        <form onSubmit={handleUpdate}>
                            <div className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Pilih Divisi / Bagian Terkait
                                    </label>
                                    <select
                                        className="w-full border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 shadow-sm"
                                        value={updateData.departemen}
                                        onChange={(e) => {
                                            setUpdateData((prev) => ({
                                                ...prev,
                                                departemen: e.target.value,
                                                pic_menanggapi: "",
                                            }));
                                        }}
                                        required
                                    >
                                        <option value="">
                                            Pilih Divisi / Bagian
                                        </option>
                                        <option value="Wakil Kurikulum">
                                            Wakil Kurikulum
                                        </option>
                                        <option value="Wakil Kesiswaan">
                                            Wakil Kesiswaan
                                        </option>
                                        <option value="Guru Kelas">
                                            Wali Kelas
                                        </option>
                                        <option value="Psikolog">
                                            Psikolog
                                        </option>
                                        <option value="Guru BK">BK</option>
                                        <option value="Keuangan">
                                            Keuangan
                                        </option>
                                        <option value="Staf Sarpra">
                                            Sarana dan Prasarana
                                        </option>
                                        <option value="Tata Usaha">
                                            Tata Usaha
                                        </option>
                                        <option value="Teknisi">Teknisi</option>
                                        <option value="Humas">Humas</option>
                                        <option value="Koperasi">
                                            Koperasi
                                        </option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Pilih PIC Yang Menangani
                                    </label>
                                    <select
                                        className="w-full border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 disabled:opacity-50 shadow-sm"
                                        value={updateData.pic_menanggapi}
                                        onChange={(e) =>
                                            setUpdateData(
                                                "pic_menanggapi",
                                                e.target.value,
                                            )
                                        }
                                        required
                                        disabled={
                                            !updateData.departemen ||
                                            isLoadingPics
                                        }
                                    >
                                        <option value="">
                                            {updateData.departemen
                                                ? "Pilih PIC"
                                                : "Pilih Divisi / Bagian dulu"}
                                        </option>
                                        {isLoadingPics ? (
                                            <option disabled>
                                                Memuat PIC...
                                            </option>
                                        ) : (
                                            filteredPics.map((pic) => (
                                                <option
                                                    key={pic.id}
                                                    value={pic.id}
                                                >
                                                    {pic.unit} -{" "}
                                                    {pic.jabatan ||
                                                        pic.departemen}{" "}
                                                    - {pic.name}
                                                </option>
                                            ))
                                        )}
                                    </select>
                                </div>
                            </div>
                            <div className="p-6 border-t border-surface-100 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => setPICModalOpen(false)}
                                    className="px-4 py-2 text-slate-500 hover:text-slate-700 font-medium text-sm transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={updateProcessing}
                                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-medium transition-colors shadow-soft shadow-brand-500/30 disabled:opacity-50"
                                >
                                    {updateProcessing
                                        ? "Menyimpan..."
                                        : "Save changes"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modals for Forwarding */}
            {(isForwardKepsekModalOpen || isForwardTUModalOpen) && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
                        onClick={() => {
                            setForwardKepsekModalOpen(false);
                            setForwardTUModalOpen(false);
                        }}
                    ></div>

                    <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-xl w-full max-w-md transform transition-all relative z-10 border border-surface-100 dark:border-surface-700 overflow-hidden">
                        <div className="p-6 border-b border-surface-100 dark:border-surface-700">
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white">
                                Teruskan ke{" "}
                                {isForwardKepsekModalOpen
                                    ? "Kepala Sekolah"
                                    : "Kepala TU"}
                            </h3>
                        </div>
                        <form onSubmit={handleForward}>
                            <div className="p-6 space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Pilih Tujuan:
                                    </label>
                                    <select
                                        className="w-full border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 shadow-sm"
                                        value={forwardData.pic_id}
                                        onChange={(e) =>
                                            setForwardData(
                                                "pic_id",
                                                e.target.value,
                                            )
                                        }
                                        required
                                    >
                                        <option value="">-- Pilih --</option>
                                        {(isForwardKepsekModalOpen
                                            ? listKepsek
                                            : listTU
                                        ).map((p) => (
                                            <option key={p.id} value={p.id}>
                                                {p.name} - {p.unit}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                                        Catatan (Opsional):
                                    </label>
                                    <textarea
                                        rows="3"
                                        className="w-full border-surface-200 dark:border-surface-600 bg-surface-50 dark:bg-surface-900 text-slate-700 dark:text-slate-200 rounded-xl text-sm focus:ring-brand-500 focus:border-brand-500 shadow-sm"
                                        value={forwardData.catatan}
                                        onChange={(e) =>
                                            setForwardData(
                                                "catatan",
                                                e.target.value,
                                            )
                                        }
                                        placeholder="Tulis pesan/catatan..."
                                    ></textarea>
                                </div>
                            </div>
                            <div className="p-6 border-t border-surface-100 dark:border-surface-700 bg-surface-50 dark:bg-surface-800/50 flex justify-end gap-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setForwardKepsekModalOpen(false);
                                        setForwardTUModalOpen(false);
                                    }}
                                    className="px-4 py-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 font-medium text-sm transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={forwardProcessing}
                                    className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-sm font-medium transition-colors shadow-soft shadow-brand-500/30 disabled:opacity-50"
                                >
                                    {forwardProcessing
                                        ? "Meneruskan..."
                                        : "Teruskan Tiket"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Konfirmasi Selesai */}
            {isSelesaiModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-0">
                    <div
                        className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm transition-opacity"
                        onClick={() => setSelesaiModalOpen(false)}
                    ></div>
                    <div className="bg-white dark:bg-surface-800 rounded-2xl shadow-xl w-full max-w-md transform transition-all relative z-10 border border-surface-100 dark:border-surface-700 overflow-hidden">
                        <div className="p-6 flex flex-col items-center text-center">
                            <div className="w-16 h-16 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center mb-4">
                                <i className="ph ph-warning text-3xl text-red-500 dark:text-red-400"></i>
                            </div>
                            <h3 className="text-lg font-bold text-slate-800 dark:text-white mb-2">
                                Tandai Tiket Selesai?
                            </h3>
                            <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 max-w-xs">
                                Apakah Anda yakin ingin menyelesaikan tiket ini?
                                Status tiket akan berubah menjadi{" "}
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                    "Selesai"
                                </span>{" "}
                                dan tidak dapat dikembalikan.
                            </p>
                            <div className="flex items-center gap-3 w-full">
                                <button
                                    type="button"
                                    onClick={() => setSelesaiModalOpen(false)}
                                    className="flex-1 px-4 py-2.5 border border-surface-200 dark:border-surface-600 text-slate-600 dark:text-slate-300 hover:bg-surface-50 dark:hover:bg-surface-700 rounded-xl text-sm font-medium transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        router.get(
                                            `/dashboard/aqr/tiket/selesaikan/${tiket.id}`,
                                        );
                                        setSelesaiModalOpen(false);
                                    }}
                                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white rounded-xl text-sm font-semibold transition-all shadow-soft shadow-emerald-500/30 flex items-center justify-center gap-1.5"
                                >
                                    <i className="ph ph-check-fat"></i>
                                    Ya, Selesaikan
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
            <EscalationRequestModal
                isOpen={isEscalationModalOpen}
                onClose={() => setEscalationModalOpen(false)}
                tiketId={tiket.id}
                reasonOptions={escalationMeta?.reasonOptions}
            />
        </AuthenticatedLayout>
    );
}
