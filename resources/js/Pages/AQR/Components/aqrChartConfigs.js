export const AQR_CHART_COLORS = [
    '#3b82f6', '#10b981', '#f59e0b', '#ef4444',
    '#8b5cf6', '#06b6d4', '#ec4899', '#14b8a6',
    '#f97316', '#6366f1', '#64748b', '#84cc16'
];

export const AQR_STATUS_COLORS = ['#3b82f6', '#f59e0b', '#10b981'];

export function hasBarSeriesData(series) {
    if (!Array.isArray(series) || series.length === 0) {
        return false;
    }

    return series.some(
        (item) => Array.isArray(item?.data) && item.data.some((value) => Number(value) > 0)
    );
}

export function hasPieSeriesData(items) {
    if (!Array.isArray(items) || items.length === 0) {
        return false;
    }

    return items.some((item) => Number(item?.y) > 0);
}

export function buildMainChartOptions(weekLabels, isDarkMode) {
    return {
        chart: {
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            toolbar: { show: false },
            zoom: { enabled: false },
            background: 'transparent',
            foreColor: isDarkMode ? '#cbd5e1' : '#64748b'
        },
        theme: { mode: isDarkMode ? 'dark' : 'light' },
        colors: AQR_CHART_COLORS,
        fill: {
            type: 'solid',
            opacity: 0.8
        },
        dataLabels: { enabled: false },
        stroke: { curve: 'smooth', width: 2 },
        xaxis: {
            categories: (weekLabels || []).map((w) => `Minggu ke-${w}`),
            axisBorder: { show: false },
            axisTicks: { show: false }
        },
        grid: {
            borderColor: isDarkMode ? '#334155' : '#f1f5f9',
            strokeDashArray: 4,
            yaxis: { lines: { show: true } },
            xaxis: { lines: { show: false } },
            padding: { top: 0, right: 0, bottom: 0, left: 10 }
        },
        yaxis: {
            decimalsInFloat: 0,
            forceNiceScale: true,
            labels: {
                formatter: (val) => Math.round(val)
            }
        },
        legend: {
            position: 'bottom',
            horizontalAlign: 'center',
            markers: { radius: 12 },
            itemMargin: { horizontal: 10, vertical: 8 }
        }
    };
}

function buildBaseDonutOptions({ labels, isDarkMode, colors, totalLabel, showLegend }) {
    return {
        labels: labels || [],
        chart: {
            fontFamily: '"Plus Jakarta Sans", sans-serif',
            background: 'transparent',
            foreColor: isDarkMode ? '#cbd5e1' : '#64748b'
        },
        theme: { mode: isDarkMode ? 'dark' : 'light' },
        colors,
        plotOptions: {
            pie: {
                donut: {
                    size: '75%',
                    labels: {
                        show: true,
                        name: { fontSize: '12px' },
                        value: {
                            fontSize: '24px',
                            fontWeight: 700,
                            color: isDarkMode ? '#f8fafc' : '#1e293b'
                        },
                        total: {
                            show: true,
                            showAlways: true,
                            label: totalLabel,
                            fontSize: '14px'
                        }
                    }
                }
            }
        },
        dataLabels: { enabled: false },
        stroke: { show: false },
        legend: showLegend
            ? {
                  show: true,
                  position: 'bottom',
                  horizontalAlign: 'center',
                  itemMargin: { horizontal: 15, vertical: 8 }
              }
            : { show: false }
    };
}

export function buildStatusDonutOptions(labels, isDarkMode) {
    return buildBaseDonutOptions({
        labels,
        isDarkMode,
        colors: AQR_STATUS_COLORS,
        totalLabel: 'Total Tiket',
        showLegend: false
    });
}

export function buildLokasiDonutOptions(labels, isDarkMode) {
    return buildBaseDonutOptions({
        labels,
        isDarkMode,
        colors: AQR_CHART_COLORS,
        totalLabel: 'Total',
        showLegend: true
    });
}

export function buildPengirimDonutOptions(labels, isDarkMode) {
    return buildBaseDonutOptions({
        labels,
        isDarkMode,
        colors: AQR_CHART_COLORS.slice(0, 8),
        totalLabel: 'Total',
        showLegend: true
    });
}
