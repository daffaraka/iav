import React, { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext();

export function useToast() {
    const context = useContext(ToastContext);
    if (!context) throw new Error('useToast must be used within ToastProvider');
    return context;
}

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const pushToast = useCallback((entry) => {
        const id = Date.now() + Math.random();
        setToasts((prev) => {
            const updated = [...prev, { id, ...entry }];
            return updated.length > 3 ? updated.slice(-3) : updated;
        });

        return id;
    }, []);

    const showToast = useCallback((type, message, duration = 4000) => {
        return pushToast({ kind: 'basic', type, message, duration });
    }, [pushToast]);

    const showNotificationToast = useCallback((notification, duration = 8000) => {
        return pushToast({ kind: 'notification', notification, duration });
    }, [pushToast]);

    const removeToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    return (
        <ToastContext.Provider value={{ showToast, showNotificationToast, removeToast, toasts }}>
            {children}
        </ToastContext.Provider>
    );
}
