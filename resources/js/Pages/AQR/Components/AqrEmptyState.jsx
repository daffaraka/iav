import React from 'react';

export default function AqrEmptyState({ icon = 'ph-duotone ph-tray', title, description }) {
    return (
        <div className="flex flex-col items-center justify-center text-center py-8 px-4">
            <div className="w-11 h-11 rounded-lg bg-slate-100 dark:bg-surface-700/70 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-2.5">
                <i className={`${icon} text-2xl`}></i>
            </div>
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">{title}</p>
            {description && (
                <p className="text-xs text-slate-400 dark:text-slate-500 mt-1 max-w-xs">{description}</p>
            )}
        </div>
    );
}
