import React from 'react';
import { logClientError } from '@/lib/auditClientTracker';

export default class AuditErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false, message: '' };
    }

    static getDerivedStateFromError(error) {
        return {
            hasError: true,
            message: error?.message || 'Terjadi kesalahan pada tampilan aplikasi.',
        };
    }

    componentDidCatch(error, errorInfo) {
        logClientError({
            event: 'client_react_crash',
            message: error?.message || 'React Component Crash',
            componentStack: errorInfo?.componentStack || null,
        });
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-surface-900 p-6">
                    <div className="max-w-md w-full bg-white dark:bg-surface-800 border border-slate-200 dark:border-slate-700 rounded-xl p-6 text-center shadow-lg space-y-4">
                        <h1 className="text-lg font-bold text-slate-900 dark:text-white">
                            Tampilan Mengalami Gangguan
                        </h1>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                            Kendala ini sudah otomatis dicatat ke Audit Log untuk ditindaklanjuti tim teknis.
                        </p>
                        <button
                            type="button"
                            onClick={() => window.location.reload()}
                            className="px-4 py-2 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-semibold transition-colors"
                        >
                            Muat Ulang Halaman
                        </button>
                    </div>
                </div>
            );
        }

        return this.props.children;
    }
}
