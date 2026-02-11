import { Ionicons } from '@expo/vector-icons';
import React, { createContext, useCallback, useContext, useState } from 'react';
import { Toast, ToastType } from '../components/ui/Toast';

interface ToastData {
    id: string;
    message: string;
    type: ToastType;
    icon?: keyof typeof Ionicons.glyphMap;
    duration?: number;
}

interface ToastContextType {
    showToast: (message: string, type?: ToastType, options?: {
        icon?: keyof typeof Ionicons.glyphMap;
        duration?: number;
    }) => void;
    hideToast: () => void;
    success: (message: string) => void;
    error: (message: string) => void;
    warning: (message: string) => void;
    info: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: React.ReactNode }) {
    const [toast, setToast] = useState<ToastData | null>(null);

    const showToast = useCallback((
        message: string,
        type: ToastType = 'success',
        options?: { icon?: keyof typeof Ionicons.glyphMap; duration?: number }
    ) => {
        setToast({
            id: Date.now().toString(),
            message,
            type,
            icon: options?.icon,
            duration: options?.duration ?? 3000,
        });
    }, []);

    const hideToast = useCallback(() => {
        setToast(null);
    }, []);

    const success = useCallback((message: string) => {
        showToast(message, 'success');
    }, [showToast]);

    const error = useCallback((message: string) => {
        showToast(message, 'error');
    }, [showToast]);

    const warning = useCallback((message: string) => {
        showToast(message, 'warning');
    }, [showToast]);

    const info = useCallback((message: string) => {
        showToast(message, 'info');
    }, [showToast]);

    return (
        <ToastContext.Provider
            value={{
                showToast,
                hideToast,
                success,
                error,
                warning,
                info,
            }}
        >
            {children}
            <Toast
                visible={!!toast}
                message={toast?.message ?? ''}
                type={toast?.type ?? 'success'}
                icon={toast?.icon}
                duration={toast?.duration}
                onHide={hideToast}
            />
        </ToastContext.Provider>
    );
}

export function useToast() {
    const context = useContext(ToastContext);
    if (context === undefined) {
        throw new Error('useToast must be used within a ToastProvider');
    }
    return context;
}
