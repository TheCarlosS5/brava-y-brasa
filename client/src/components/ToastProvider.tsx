import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type ToastTone = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const notify = useCallback((message: string, tone: ToastTone = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          bottom: 84,
          right: 16,
          zIndex: 90,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxWidth: 'min(360px, calc(100vw - 32px))',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((t) => {
          const colors =
            t.tone === 'error'
              ? {
                  bg: 'var(--md-sys-color-error-container)',
                  fg: 'var(--md-sys-color-on-error-container)',
                  icon: 'error',
                }
              : t.tone === 'success'
                ? {
                    bg: 'var(--md-sys-color-secondary-container)',
                    fg: 'var(--md-sys-color-on-secondary-container)',
                    icon: 'check_circle',
                  }
                : {
                    bg: 'var(--md-sys-color-surface-container-highest)',
                    fg: 'var(--md-sys-color-on-surface)',
                    icon: 'notifications',
                  };

          return (
            <div
              key={t.id}
              style={{
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '12px 16px',
                borderRadius: 'var(--md-sys-shape-lg)',
                backgroundColor: colors.bg,
                color: colors.fg,
                boxShadow: 'var(--md-sys-elevation-2)',
                border: '1px solid var(--md-sys-color-outline-variant)',
                fontSize: '0.88rem',
                fontWeight: 600,
              }}
            >
              <Icon name={colors.icon} filled size={18} />
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
