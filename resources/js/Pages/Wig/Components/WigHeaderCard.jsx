import React from 'react';
import { Link } from '@inertiajs/react';
import Chart from 'react-apexcharts';
import { Target, Calendar } from 'lucide-react';

export default function WigHeaderCard({ wig, departement, score = 0, formatDate }) {
    const gaugeOptions = {
        chart: { type: 'radialBar', sparkline: { enabled: true } },
        plotOptions: {
            radialBar: {
                startAngle: -90,
                endAngle: 90,
                track: { background: "rgba(255, 255, 255, 0.2)", strokeWidth: '97%' },
                dataLabels: {
                    name: { show: false },
                    value: {
                        offsetY: -2,
                        fontSize: '32px',
                        fontWeight: 'bold',
                        color: '#fff',
                        formatter: function (val) {
                            return val.toFixed(1) + "%";
                        }
                    }
                }
            }
        },
        fill: { colors: ['#ffffff'] },
        stroke: { lineCap: 'round' }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <Link
                    href={departement ? `/departement/${departement.id}` : '/wig'}
                    className="inline-flex items-center justify-center px-4 py-2 bg-surface-100 hover:bg-surface-200 dark:bg-surface-700 dark:hover:bg-surface-600 text-slate-700 dark:text-slate-200 rounded-xl text-sm font-semibold transition-colors"
                >
                    <i className="ph ph-arrow-left mr-2"></i>
                    Kembali
                </Link>
                <Link
                    href={`/wig/${wig.id}/edit`}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 hover:bg-surface-50 dark:hover:bg-surface-700 text-surface-700 dark:text-surface-300 rounded-xl transition-all shadow-sm"
                >
                    <i className="ph ph-pencil-simple mr-1"></i> Edit
                </Link>
            </div>

            <div className="bg-gradient-to-br from-brand-500 to-teal-700 rounded-2xl shadow-xl overflow-hidden text-white relative">
                <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
                    <Target className="w-48 h-48" />
                </div>
                <div className="p-8 relative z-10 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
                    <div className="flex-1">
                        <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-xs font-semibold uppercase tracking-wider mb-4 inline-block">
                            {departement?.nama_dept || 'Department'}
                        </span>
                        <h1 className="text-3xl font-bold mb-2">{wig.judul_wig}</h1>
                        <p className="text-teal-100 max-w-2xl">{wig.deskripsi_wig}</p>

                        <div className="flex flex-wrap gap-6 mt-6">
                            <div className="flex items-center gap-2 text-teal-100">
                                <Calendar className="w-5 h-5" />
                                <div className="bg-slate-700 text-white border border-slate-600 rounded-md p-1 px-4 text-xs font-medium">
                                    {formatDate(wig.tanggal_mulai_wig)}
                                </div>
                                -
                                <div className="bg-slate-700 text-white border border-slate-600 rounded-md p-1 px-4 text-xs font-medium">
                                    {formatDate(wig.tanggal_berakhir_wig)}
                                </div>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white/10 backdrop-blur-md border border-white/20 p-6 rounded-2xl min-w-[280px] sm:min-w-[320px] text-center">
                        <div className="text-teal-100 text-sm font-medium mb-2">Overall Progress</div>
                        <div className="flex justify-center -mb-8">
                            <Chart options={gaugeOptions} series={[score]} type="radialBar" height={200} />
                        </div>
                        <div className="mt-4 text-slate-800 dark:text-white">
                            <div className="border border-teal-300/40 rounded-xl bg-white/20 backdrop-blur-sm p-2 text-sm font-bold text-white">
                                KPI Weight: {wig.bobot_kpi || 0}%
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
