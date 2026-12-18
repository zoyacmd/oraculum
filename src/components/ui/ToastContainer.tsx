import { X, CheckCircle2, AlertTriangle, Info } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 md:bottom-5"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-2.5 rounded-xl px-4 py-3 text-sm shadow-xl"
          style={{
            background: 'var(--bg-surface-elevated)',
            border: '1px solid var(--border-brass)',
            color: 'var(--text-primary)',
          }}
        >
          <span className="mt-0.5 shrink-0" style={{ color: 'var(--accent-primary)' }}>
            {toast.variant === 'success' && <CheckCircle2 className="h-4 w-4" />}
            {toast.variant === 'warning' || toast.variant === 'error' ? (
              <AlertTriangle className="h-4 w-4" style={{ color: 'var(--accent-blush)' }} />
            ) : null}
            {toast.variant === 'info' && <Info className="h-4 w-4" />}
          </span>
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="cursor-pointer opacity-70 hover:opacity-100"
            aria-label="Dismiss notification"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
