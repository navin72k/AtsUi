// Toast.jsx — Reusable Toast Notification Component
// Usage: import { useToast, ToastContainer } from './Toast'

import { useState, useCallback, useEffect, useMemo } from 'react'

// ── Icons ──────────────────────────────────────────────
const Icons = {
    success: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
    ),
    error: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
    ),
    warning: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
    ),
    info: (
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M12 2a10 10 0 100 20A10 10 0 0012 2z" />
        </svg>
    ),
}

const STYLES = {
    success: {
        container: 'bg-white border-l-4 border-green-500',
        icon: 'bg-green-100 text-green-600',
        title: 'text-green-700',
        progress: 'bg-green-500',
    },
    error: {
        container: 'bg-white border-l-4 border-red-500',
        icon: 'bg-red-100 text-red-600',
        title: 'text-red-700',
        progress: 'bg-red-500',
    },
    warning: {
        container: 'bg-white border-l-4 border-yellow-500',
        icon: 'bg-yellow-100 text-yellow-600',
        title: 'text-yellow-700',
        progress: 'bg-yellow-500',
    },
    info: {
        container: 'bg-white border-l-4 border-blue-500',
        icon: 'bg-blue-100 text-blue-600',
        title: 'text-blue-700',
        progress: 'bg-blue-500',
    },
}

// ── Single Toast Item ──────────────────────────────────
function ToastItem({ toast, onRemove }) {
    const [visible, setVisible] = useState(false)
    const [leaving, setLeaving] = useState(false)
    const style = STYLES[toast.type] || STYLES.info
    const duration = toast.duration || 4000

    const handleClose = useCallback(() => {
        setLeaving(true)
        setTimeout(() => onRemove(toast.id), 350)
    }, [onRemove, toast.id])

    useEffect(() => {
        // Slide in
        const enterTimer = setTimeout(() => setVisible(true), 10)

        // Auto-dismiss
        const exitTimer = setTimeout(() => handleClose(), duration)

        return () => {
            clearTimeout(enterTimer)
            clearTimeout(exitTimer)
        }
    }, [duration, handleClose])

    return (
        <div
            className={`
                w-[320px] rounded-xl shadow-xl overflow-hidden
                transition-all duration-350 ease-in-out
                ${style.container}
                ${visible && !leaving
                    ? 'opacity-100 translate-x-0'
                    : 'opacity-0 translate-x-[120%]'}
            `}
            style={{ transition: 'opacity 350ms ease, transform 350ms ease' }}
        >
            <div className="flex items-start gap-3 p-4">
                {/* Icon */}
                <div className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${style.icon}`}>
                    {Icons[toast.type] || Icons.info}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                    {toast.title && (
                        <p className={`text-sm font-semibold leading-tight ${style.title}`}>
                            {toast.title}
                        </p>
                    )}
                    <p className="text-sm text-gray-600 mt-0.5 leading-snug break-words">
                        {toast.message}
                    </p>
                </div>

                {/* Close button */}
                <button
                    onClick={handleClose}
                    className="flex-shrink-0 text-gray-400 hover:text-gray-600 transition-colors mt-0.5"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Progress bar */}
            <div className="h-[3px] w-full bg-gray-100">
                <div
                    className={`h-full ${style.progress}`}
                    style={{
                        animation: `shrink ${duration}ms linear forwards`,
                    }}
                />
            </div>

            <style>{`
                @keyframes shrink {
                    from { width: 100%; }
                    to   { width: 0%; }
                }
            `}</style>
        </div>
    )
}

// ── Toast Container (place once in your app) ───────────
export function ToastContainer({ toasts, removeToast }) {
    return (
        <div className="fixed top-5 right-5 z-[9999] flex flex-col gap-3 items-end">
            {toasts.map(toast => (
                <ToastItem key={toast.id} toast={toast} onRemove={removeToast} />
            ))}
        </div>
    )
}

// ── useToast Hook ──────────────────────────────────────
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
    const [toasts, setToasts] = useState([])

    const addToast = useCallback(({ type = 'info', title = '', message = '', duration = 4000 }) => {
        const id = Date.now() + Math.random()
        setToasts(prev => [...prev, { id, type, title, message, duration }])
    }, [])

    const removeToast = useCallback((id) => {
        setToasts(prev => prev.filter(t => t.id !== id))
    }, [])

    // Shorthand helpers
    const toast = useMemo(() => ({
        success: (message, title = 'Success')  => addToast({ type: 'success', title, message }),
        error:   (message, title = 'Error')    => addToast({ type: 'error',   title, message }),
        warning: (message, title = 'Warning')  => addToast({ type: 'warning', title, message }),
        info:    (message, title = 'Info')     => addToast({ type: 'info',    title, message }),
    }), [addToast])

    return { toasts, removeToast, toast }
}
