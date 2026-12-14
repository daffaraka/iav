import { router } from '@inertiajs/react';

const RECENT_EVENTS = new Map();
const DEDUP_WINDOW_MS = 5000;
let installed = false;

function shouldSkipDuplicate(key) {
    const now = Date.now();
    const lastSent = RECENT_EVENTS.get(key);
    if (lastSent && now - lastSent < DEDUP_WINDOW_MS) {
        return true;
    }

    RECENT_EVENTS.set(key, now);
    if (RECENT_EVENTS.size > 100) {
        const firstKey = RECENT_EVENTS.keys().next().value;
        RECENT_EVENTS.delete(firstKey);
    }

    return false;
}

export function logClientError({
    event = 'client_js_error',
    message,
    pageUrl = typeof window !== 'undefined' ? window.location.href : '',
    componentStack = null,
    statusCode = null,
    fileMeta = null,
    context = null,
}) {
    if (typeof window === 'undefined' || !message) {
        return;
    }

    const cleanMessage = String(message).slice(0, 480);
    const dedupKey = `${event}|${cleanMessage}|${pageUrl}`;
    if (shouldSkipDuplicate(dedupKey)) {
        return;
    }

    const payload = {
        event,
        message: cleanMessage,
        page_url: pageUrl ? String(pageUrl).slice(0, 500) : null,
        component_stack: componentStack ? String(componentStack).slice(0, 1900) : null,
        status_code: typeof statusCode === 'number' ? statusCode : null,
        file_meta: fileMeta || null,
        context: context || null,
    };

    if (window.axios) {
        window.axios.post('/audit-log/client-event', payload, { _skipAuditLog: true }).catch(() => {});
        return;
    }

    const csrfToken = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content');
    fetch('/audit-log/client-event', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(csrfToken ? { 'X-CSRF-TOKEN': csrfToken } : {}),
        },
        body: JSON.stringify(payload),
        keepalive: true,
    }).catch(() => {});
}

export function logUploadValidationError({ file, field = 'file', reason }) {
    logClientError({
        event: 'client_upload_rejected',
        message: reason || 'File atau gambar ditolak sebelum dikirim ke server',
        fileMeta: file
            ? {
                  field,
                  name: file.name,
                  size_bytes: file.size,
                  mime_type: file.type || 'unknown',
              }
            : { field },
    });
}

export function installGlobalAuditTrackers() {
    if (typeof window === 'undefined' || installed) {
        return;
    }
    installed = true;

    window.addEventListener('error', (event) => {
        if (!event?.message || event.message === 'ResizeObserver loop limit exceeded') {
            return;
        }
        logClientError({
            event: 'client_js_error',
            message: event.message,
            context: {
                filename: event.filename || null,
                lineno: event.lineno || null,
                colno: event.colno || null,
            },
        });
    });

    window.addEventListener('unhandledrejection', (event) => {
        const reason = event?.reason;
        const message = reason?.message || (typeof reason === 'string' ? reason : 'Unhandled Promise Rejection');
        logClientError({
            event: 'client_js_error',
            message,
        });
    });

    router.on('exception', (event) => {
        logClientError({
            event: 'client_network_error',
            message: event?.detail?.exception?.message || 'Koneksi Inertia terputus saat memuat halaman',
        });
    });

    router.on('invalid', (event) => {
        const status = event?.detail?.response?.status ?? null;
        if (status && status >= 400) {
            logClientError({
                event: 'client_network_error',
                message: `Respons Inertia tidak valid (HTTP ${status})`,
                statusCode: status,
            });
        }
    });

    if (window.axios?.interceptors?.response) {
        window.axios.interceptors.response.use(
            (response) => response,
            (error) => {
                const config = error?.config || {};
                const url = String(config.url || '');

                if (!config._skipAuditLog && !url.includes('/audit-log/client-event')) {
                    const status = error?.response?.status ?? null;
                    if (status === null || status >= 400) {
                        logClientError({
                            event: status === 413 ? 'client_upload_rejected' : 'client_network_error',
                            message: error?.response?.data?.message || error?.message || 'Permintaan AJAX/Axios gagal',
                            statusCode: status,
                            context: {
                                request_url: url.slice(0, 250),
                                method: (config.method || 'GET').toUpperCase(),
                            },
                        });
                    }
                }

                return Promise.reject(error);
            }
        );
    }
}
