import React from 'react';
import { Link } from '@inertiajs/react';
import Chart from 'react-apexcharts';

export default function WigChartSection({ wig, chartWig, onAddHistoryClick }) {
    const getChartOptions = () => {
        if (!chartWig) return { options: {}, series: [] };

        const chartDataArray = Object.values(chartWig);
        const progressData = chartDataArray.map(item => parseFloat(item.progress || 0));
        const monthlyData = chartDataArray.map(item => parseFloat(item.realisasi_bulanan ?? item.monthly ?? 0));
        const bulanData = chartDataArray.map(item => item.bulan);

        return {
            series: [
                {
                    name: 'Progress Akumulatif',
                    data: progressData
                },
                {
                    name: 'Realisasi Bulanan (Bayangan)',
                    data: monthlyData
                }
            ],
            options: {
                chart: {
                    type: 'line',
                    toolbar: { show: true },
                    fontFamily: 'Inter, sans-serif',
                },
                colors: ['#0d9488', '#94a3b8'],
                stroke: {
                    curve: 'smooth',
                    width: [3, 2],
                    dashArray: [0, 4]
                },
                markers: {
                    size: [5, 4],
                    colors: ['#0d9488', '#94a3b8'],
                    strokeColors: '#fff',
                    strokeWidth: 2,
                },
                dataLabels: {
                    enabled: true,
                    enabledOnSeries: [0],
                    offsetY: -8,
                    style: {
                        fontSize: '11px',
                        fontFamily: 'Inter, sans-serif',
                        fontWeight: 600,
                        colors: ['#1e293b'],
                    },
                    background: {
                        enabled: true,
                        foreColor: '#fff',
                        borderRadius: 4,
                        padding: 7,
                        opacity: 0.9,
                        borderWidth: 1,
                        borderColor: '#cbd5e1',
                    }
                },
                xaxis: {
                    categories: bulanData,
                    axisBorder: { show: true },
                    axisTicks: { show: true },
                    labels: { style: { colors: '#64748b' } },
                },
                yaxis: {
                    labels: { style: { colors: '#64748b' } },
                    title: { text: 'Nilai Progress', style: { color: '#64748b', fontWeight: 600 } },
                },
                legend: {
                    show: true,
                    position: 'bottom',
                    horizontalAlign: 'center',
                    fontSize: '12px',
                    fontFamily: 'Inter, sans-serif',
                    fontWeight: 500,
                    offsetY: 8,
                    markers: {
                        width: 10,
                        height: 10,
                        radius: 12,
                    },
                    itemMargin: {
                        horizontal: 16,
                        vertical: 8
                    }
                },
                grid: {
                    borderColor: '#e9ecef',
                    strokeDashArray: 4,
                    padding: { left: 0, right: 0, top: 10, bottom: 10 }
                },
                tooltip: {
                    theme: 'dark',
                    shared: true,
                    intersect: false,
                    y: {
                        formatter: (val) => `${val}`,
                    }
                }
            }
        };
    };

    const chartConfig = getChartOptions();

    return (
        <div className="bg-white dark:bg-surface-800 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-soft overflow-hidden h-full">
            <div className="px-6 py-4 border-b border-surface-100 dark:border-surface-700 flex justify-between items-center bg-surface-50/50 dark:bg-surface-800/50">
                <h3 className="font-bold text-slate-800 dark:text-white flex items-center">
                    <i className="ph ph-chart-bar text-brand-500 mr-2 text-xl"></i>
                    Grafik Progress WIG
                </h3>
                <div className="flex gap-2">
                    <Link
                        href={`/wig/${wig.id}/history`}
                        className="px-3 py-1.5 text-xs font-semibold bg-surface-100 text-surface-600 hover:bg-surface-200 dark:bg-surface-700 dark:text-surface-300 dark:hover:bg-surface-600 rounded-lg transition-colors inline-flex items-center"
                    >
                        <i className="ph ph-list-dashes mr-1 text-base"></i> Lihat riwayat wig selengkapnya
                    </Link>
                    <button
                        type="button"
                        onClick={onAddHistoryClick}
                        className="px-3 py-1.5 text-xs font-semibold bg-brand-50 text-brand-600 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-400 dark:hover:bg-brand-500/20 rounded-lg transition-colors inline-flex items-center"
                    >
                        <i className="ph ph-plus-circle mr-1 text-base"></i> Tambah Riwayat
                    </button>
                </div>
            </div>
            <div className="p-4">
                {chartConfig.series[0]?.data?.length > 0 ? (
                    <Chart
                        options={chartConfig.options}
                        series={chartConfig.series}
                        type="line"
                        height={400}
                    />
                ) : (
                    <div className="h-[400px] flex items-center justify-center text-slate-400 bg-surface-50 dark:bg-surface-900/30 rounded-xl border border-dashed border-surface-200 dark:border-surface-700">
                        <div className="text-center">
                            <i className="ph ph-chart-bar text-4xl mb-2"></i>
                            <p>Belum ada progress WIG yang dicatat.</p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
