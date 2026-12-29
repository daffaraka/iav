import React, { useMemo, useState } from 'react';
import { Head, router } from '@inertiajs/react';
import Chart from 'react-apexcharts';
import AuthenticatedLayout from '../../Layouts/AuthenticatedLayout';
import { useTheme } from '../../Contexts/ThemeContext';
import DataTable from '../../Components/DataTable';
import { UnitBadge, JenjangBadge, RoleBadge } from '../../Components/TableBadges';
import AqrSummaryCards from './Components/AqrSummaryCards';
import AqrTicketColumnCard from './Components/AqrTicketColumnCard';
import AqrChartCard from './Components/AqrChartCard';
import AqrDashboardFilters, { getPeriodLabel } from './Components/AqrDashboardFilters';
import {
    buildLokasiDonutOptions,
    buildMainChartOptions,
    buildPengirimDonutOptions,
    buildStatusDonutOptions,
    hasBarSeriesData,
    hasPieSeriesData
} from './Components/aqrChartConfigs';

const ALLOWED_NEW_TICKET_ROLES = [
    'super-admin',
    'admin',
    'kepala-tata-usaha',
    'kepala-psikolog',
    'humas',
    'kepala-sekolah'
];

function formatDate(dateString) {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }).format(date);
}

export default function Dashboard({
    stats,
    latestTiket = [],
    latestProses = [],
    latestSelesai = [],
    pieChartData = [],
    barChartData = [],
    weekLabels = [],
    lokasiChartData = [],
    typePengirimChart = [],
    listPsikolog = [],
    userRoles = [],
    isAdmin = false,
    canSeeNewTickets: canSeeNewTicketsProp = null,
    filters = { sumber: 'semua', periode: 'all' }
}) {
    const { isDarkMode } = useTheme();
    const [isFiltering, setIsFiltering] = useState(false);

    const handleFilterChange = (patch) => {
        const nextFilters = {
            sumber: isAdmin ? (patch.sumber ?? filters.sumber ?? 'semua') : undefined,
            periode: patch.periode ?? filters.periode ?? 'all',
        };
        router.get('/dashboard/aqr', nextFilters, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
            onStart: () => setIsFiltering(true),
            onFinish: () => setIsFiltering(false),
        });
    };

    const periodLabel = getPeriodLabel(filters?.periode);

    const canSeeNewTickets = useMemo(() => {
        if (typeof canSeeNewTicketsProp === 'boolean') return canSeeNewTicketsProp;
        if (!Array.isArray(userRoles)) return false;
        return userRoles.some((role) => ALLOWED_NEW_TICKET_ROLES.includes(role));
    }, [canSeeNewTicketsProp, userRoles]);

    const hasBarData = useMemo(() => hasBarSeriesData(barChartData), [barChartData]);
    const hasStatusData = useMemo(() => hasPieSeriesData(pieChartData), [pieChartData]);
    const hasLokasiData = useMemo(() => hasPieSeriesData(lokasiChartData), [lokasiChartData]);
    const hasPengirimData = useMemo(() => hasPieSeriesData(typePengirimChart), [typePengirimChart]);

    const allTicketColumnsHaveData = useMemo(() => {
        const hasNew = !canSeeNewTickets || (Array.isArray(latestTiket) && latestTiket.length > 0);
        const hasProses = Array.isArray(latestProses) && latestProses.length > 0;
        const hasSelesai = Array.isArray(latestSelesai) && latestSelesai.length > 0;
        return hasNew && hasProses && hasSelesai;
    }, [canSeeNewTickets, latestTiket, latestProses, latestSelesai]);

    const mainChartOptions = useMemo(() => buildMainChartOptions(weekLabels, isDarkMode), [weekLabels, isDarkMode]);
    const statusSeries = useMemo(() => pieChartData.map((item) => Number(item.y) || 0), [pieChartData]);
    const statusDonutOptions = useMemo(
        () => buildStatusDonutOptions(pieChartData.map((item) => item.name), isDarkMode),
        [pieChartData, isDarkMode]
    );
    const lokasiSeries = useMemo(() => lokasiChartData.map((item) => Number(item.y) || 0), [lokasiChartData]);
    const lokasiDonutOptions = useMemo(
        () => buildLokasiDonutOptions(lokasiChartData.map((item) => item.name), isDarkMode),
        [lokasiChartData, isDarkMode]
    );
    const pengirimSeries = useMemo(() => typePengirimChart.map((item) => Number(item.y) || 0), [typePengirimChart]);
    const pengirimDonutOptions = useMemo(
        () => buildPengirimDonutOptions(typePengirimChart.map((item) => item.name), isDarkMode),
        [typePengirimChart, isDarkMode]
    );

    const psikologColumns = useMemo(() => [
        {
            id: 'nama_email',
            header: 'Nama & Email',
            cell: (info) => {
                const p = info.row.original;
                return (
                    <div>
                        <div className="text-sm font-semibold text-slate-800 dark:text-white">{p.name}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{p.email}</div>
                    </div>
                );
            }
        },
        {
            accessorKey: 'unit',
            header: 'Unit',
            cell: (info) => <UnitBadge unit={info.getValue()} />
        },
        {
            accessorKey: 'jenjang',
            header: 'Jenjang',
            cell: (info) => <JenjangBadge jenjang={info.getValue()} />
        },
        {
            accessorKey: 'roles',
            header: 'Roles',
            cell: (info) => <RoleBadge roles={info.getValue()} />
        }
    ], []);

    return (
        <AuthenticatedLayout>
            <Head title="AQR Dashboard" />

            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800 dark:text-white tracking-tight">Dashboard AQR</h1>
                    <p className="text-sm text-slate-500 dark:text-slate-300 mt-1">Ringkasan tiket keluhan dan permintaan secara real-time.</p>
                </div>
                <AqrDashboardFilters
                    filters={filters}
                    isAdmin={isAdmin}
                    onChange={handleFilterChange}
                    disabled={isFiltering}
                />
            </div>

            <AqrSummaryCards stats={stats} canSeeNewTickets={canSeeNewTickets} />

            <div className={`grid grid-cols-1 ${canSeeNewTickets ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} ${allTicketColumnsHaveData ? 'items-stretch' : 'items-start'} gap-6 mt-6`}>
                {canSeeNewTickets && (
                    <AqrTicketColumnCard
                        title="Tiket Baru"
                        statusLabel="Baru"
                        href="/dashboard/aqr/tiket?status=New"
                        headerClass="bg-blue-400 dark:bg-blue-500/10"
                        dotClass="bg-white dark:bg-blue-400"
                        linkClass="text-blue-100 dark:text-blue-300"
                        badgeClass="bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300"
                        emptyIcon="ph-duotone ph-envelope-open"
                        emptyMessage="Tidak ada tiket baru."
                        tickets={latestTiket}
                        formatDate={formatDate}
                    />
                )}

                <AqrTicketColumnCard
                    title="Sedang Diproses"
                    statusLabel="Proses"
                    href="/dashboard/aqr/tiket?status=Proses"
                    headerClass="bg-amber-400 dark:bg-amber-500/10"
                    dotClass="bg-white dark:bg-amber-400"
                    linkClass="text-amber-100 dark:text-amber-300"
                    badgeClass="bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
                    emptyIcon="ph-duotone ph-clock"
                    emptyMessage="Tidak ada tiket diproses."
                    tickets={latestProses}
                    formatDate={formatDate}
                />

                <AqrTicketColumnCard
                    title="Tiket Selesai"
                    statusLabel="Selesai"
                    href="/dashboard/aqr/tiket?status=Selesai"
                    headerClass="bg-emerald-400 dark:bg-emerald-500/10"
                    dotClass="bg-white dark:bg-emerald-400"
                    linkClass="text-emerald-100 dark:text-emerald-300"
                    badgeClass="bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                    emptyIcon="ph-duotone ph-check-circle"
                    emptyMessage="Tidak ada tiket selesai."
                    tickets={latestSelesai}
                    formatDate={formatDate}
                />
            </div>

            <div className={`grid grid-cols-1 lg:grid-cols-3 ${hasBarData && hasStatusData ? 'items-stretch' : 'items-start'} gap-6 mt-6`}>
                <AqrChartCard
                    title={`Tren Tiket Berdasarkan Lokasi (${periodLabel})`}
                    hasData={hasBarData}
                    emptyIcon="ph-duotone ph-chart-bar"
                    emptyMessage="Belum ada data tren tiket."
                    emptyDescription={`Grafik akan tampil otomatis setelah ada tiket masuk pada periode ${periodLabel.toLowerCase()}.`}
                    className="lg:col-span-2"
                >
                    <Chart className="w-full" options={mainChartOptions} series={barChartData} type="bar" height={380} />
                </AqrChartCard>

                <AqrChartCard
                    title="Status Keseluruhan"
                    hasData={hasStatusData}
                    emptyIcon="ph-duotone ph-chart-donut"
                    emptyMessage="Belum ada data status tiket."
                    emptyDescription="Distribusi status akan muncul saat terdapat minimal 1 tiket."
                >
                    <Chart options={statusDonutOptions} series={statusSeries} type="donut" height={320} />
                </AqrChartCard>
            </div>

            <div className={`grid grid-cols-1 lg:grid-cols-2 ${hasLokasiData && hasPengirimData ? 'items-stretch' : 'items-start'} gap-6 mt-6`}>
                <AqrChartCard
                    title="Tiket per Lokasi"
                    hasData={hasLokasiData}
                    emptyIcon="ph-duotone ph-map-pin"
                    emptyMessage="Belum ada data lokasi tiket."
                    emptyDescription="Statistik per lokasi akan ditampilkan setelah ada data tiket."
                >
                    <Chart className="w-full" options={lokasiDonutOptions} series={lokasiSeries} type="donut" height={450} />
                </AqrChartCard>

                <AqrChartCard
                    title="Statistik Pengirim"
                    hasData={hasPengirimData}
                    emptyIcon="ph-duotone ph-users"
                    emptyMessage="Belum ada data pengirim tiket."
                    emptyDescription="Distribusi kategori pengirim akan muncul setelah ada data tiket."
                >
                    <Chart className="w-full" options={pengirimDonutOptions} series={pengirimSeries} type="donut" height={450} />
                </AqrChartCard>
            </div>

            {listPsikolog && listPsikolog.length > 0 && (
                <div className="mt-6">
                    <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4 flex items-center">
                        <i className="ph-duotone ph-users-three mr-2 text-brand-500"></i>
                        Daftar PIC Psikolog
                    </h2>
                    <DataTable columns={psikologColumns} data={listPsikolog} searchable={true} />
                </div>
            )}
        </AuthenticatedLayout>
    );
}
