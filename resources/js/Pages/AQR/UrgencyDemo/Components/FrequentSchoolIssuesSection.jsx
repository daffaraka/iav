import React, { useMemo } from 'react';
import Chart from 'react-apexcharts';
import { useTheme } from '../../../../Contexts/ThemeContext';
import JenjangTopIssuesGrid from './JenjangTopIssuesGrid';

export default function FrequentSchoolIssuesSection({
    selectedJenjang = 'ALL',
    topFrequentByJenjang = {},
    measuredOptions = [],
    onSelectOptionForSim,
}) {
    const { isDarkMode } = useTheme();

    const topOverallFrequent = useMemo(() => {
        return [...measuredOptions]
            .filter((item) => (item.ticket_stats?.total_sd_sma || 0) > 0)
            .sort((a, b) => (b.ticket_stats?.total_sd_sma || 0) - (a.ticket_stats?.total_sd_sma || 0))
            .slice(0, 8);
    }, [measuredOptions]);

    const chartSeries = useMemo(() => [
        { name: 'SD', data: topOverallFrequent.map((item) => item.ticket_stats?.sd_count || 0) },
        { name: 'SMP', data: topOverallFrequent.map((item) => item.ticket_stats?.smp_count || 0) },
        { name: 'SMA', data: topOverallFrequent.map((item) => item.ticket_stats?.sma_count || 0) },
    ], [topOverallFrequent]);

    const chartOptions = useMemo(() => ({
        chart: {
            type: 'bar',
            stacked: true,
            toolbar: { show: false },
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            background: 'transparent',
            foreColor: isDarkMode ? '#cbd5e1' : '#475569',
        },
        theme: { mode: isDarkMode ? 'dark' : 'light' },
        colors: ['#14b8a6', '#3b82f6', '#f59e0b'],
        plotOptions: {
            bar: { horizontal: true, borderRadius: 4, barHeight: '62%' },
        },
        dataLabels: { enabled: false },
        xaxis: {
            categories: topOverallFrequent.map((o) =>
                o.nama_option.length > 32 ? `${o.nama_option.slice(0, 32)}...` : o.nama_option
            ),
        },
        yaxis: {
            labels: { maxWidth: 210 },
        },
        grid: {
            borderColor: isDarkMode ? '#334155' : '#e2e8f0',
            strokeDashArray: 4,
        },
        legend: { position: 'top', horizontalAlign: 'right' },
        responsive: [
            {
                breakpoint: 640,
                options: {
                    yaxis: { labels: { maxWidth: 120, style: { fontSize: '10px' } } },
                    legend: { position: 'top', horizontalAlign: 'left' },
                },
            },
        ],
    }), [isDarkMode, topOverallFrequent]);

    const scopeLabel = selectedJenjang === 'ALL' ? 'Jenjang SD – SMA' : `Jenjang ${selectedJenjang}`;

    return (
        <section className="space-y-4">
            <div className="bg-white dark:bg-surface-800 rounded-xl border border-surface-200 dark:border-slate-700 p-4 sm:p-6 shadow-soft">
                <div className="mb-4">
                    <h2 className="text-base sm:text-lg font-bold text-slate-800 dark:text-white">
                        Peta Masalah yang Sering Terjadi di Sekolah ({scopeLabel})
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                        Distribusi masalah teratas dari turunan tiket AQR berdasarkan volume laporan per jenjang.
                    </p>
                </div>
                {topOverallFrequent.length > 0 ? (
                    <div className="w-full overflow-x-auto">
                        <div className="min-w-[290px]">
                            <Chart options={chartOptions} series={chartSeries} type="bar" height={300} />
                        </div>
                    </div>
                ) : (
                    <p className="text-sm text-slate-500 dark:text-slate-400 py-6 text-center">
                        Belum ada data tiket tercatat pada {scopeLabel.toLowerCase()}.
                    </p>
                )}
            </div>

            <JenjangTopIssuesGrid
                topFrequentByJenjang={topFrequentByJenjang}
                onSelectOptionForSim={onSelectOptionForSim}
            />
        </section>
    );
}
