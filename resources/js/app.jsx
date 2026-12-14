import './bootstrap';
import '../css/app.css';

import { createRoot } from 'react-dom/client';
import { createInertiaApp } from '@inertiajs/react';
import { resolvePageComponent } from 'laravel-vite-plugin/inertia-helpers';
import { ThemeProvider } from './Contexts/ThemeContext';
import { ToastProvider } from './Contexts/ToastContext';
import AuditErrorBoundary from './Components/AuditErrorBoundary';
import { installGlobalAuditTrackers } from './lib/auditClientTracker';

installGlobalAuditTrackers();

const appName = window.document.getElementsByTagName('title')[0]?.innerText || 'Avicenna School';

createInertiaApp({
    title: (title) => `${title} - ${appName}`,
    resolve: (name) => resolvePageComponent(`./Pages/${name}.jsx`, import.meta.glob('./Pages/**/*.jsx')),
    setup({ el, App, props }) {
        const root = createRoot(el);
        root.render(
            <AuditErrorBoundary>
                <ThemeProvider>
                    <ToastProvider>
                        <App {...props} />
                    </ToastProvider>
                </ThemeProvider>
            </AuditErrorBoundary>
        );
    },
    progress: {
        color: '#14b8a6', // Soft Teal
    },
});
