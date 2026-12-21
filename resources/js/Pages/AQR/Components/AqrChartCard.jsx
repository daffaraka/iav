import React from 'react';
import AqrEmptyState from './AqrEmptyState';

export default function AqrChartCard({
    title,
    hasData,
    emptyIcon = 'ph-duotone ph-chart-bar',
    emptyMessage = 'Belum ada data untuk ditampilkan.',
    emptyDescription,
    className = '',
    children
}) {
    return (
        <div
            className={`bg-white dark:bg-surface-800 rounded-2xl border border-surface-100 dark:border-surface-700 shadow-soft p-6 flex flex-col transition-colors duration-300 ${className}`}
        >
            <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-4">{title}</h2>
            {hasData ? (
                <div className="flex-1 flex items-center justify-center">{children}</div>
            ) : (
                <AqrEmptyState
                    icon={emptyIcon}
                    title={emptyMessage}
                    description={emptyDescription}
                />
            )}
        </div>
    );
}
