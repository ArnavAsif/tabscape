import React from 'react';
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react';
import { useTabscapeStore } from '@/stores/useTabscapeStore';

export const ToastStack: React.FC = () => {
  const toasts = useTabscapeStore((s) => s.toasts);
  const dismiss = useTabscapeStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-[60] flex flex-col gap-2 max-w-sm"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-lg border text-sm font-medium"
          style={{
            backgroundColor: 'var(--ts-surface-solid)',
            borderColor: 'var(--ts-border)',
            color: 'var(--ts-text)',
          }}
        >
          {t.tone === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : t.tone === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
          ) : (
            <Info className="w-4 h-4 text-sky-500 shrink-0" />
          )}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Dismiss notification"
            className="p-1 rounded-full opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
};
