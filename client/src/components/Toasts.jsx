import { AlertCircle, CheckCircle, X } from 'lucide-react';

export function Toasts({ toasts, onDismiss }) {
  return (
    <div className="toast-region" aria-live="polite" aria-atomic="false">
      {toasts.map((toast) => {
        const isError = toast.tone === 'error';

        return (
          <div
            key={toast.id}
            className={`toast toast--${isError ? 'error' : 'success'}`}
            role={isError ? 'alert' : 'status'}
          >
            <span className="toast__icon" aria-hidden="true">
              {isError ? <AlertCircle size={19} /> : <CheckCircle size={19} />}
            </span>
            <p className="toast__message">{toast.message}</p>
            <button
              type="button"
              className="toast__close"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
