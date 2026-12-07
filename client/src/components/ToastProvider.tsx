import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type ToastTone = 'info' | 'success' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastTimerMeta {
  timerId: number | null;
  remainingMs: number;
  startedAt: number;
}

interface ToastContextValue {
  notify: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);
const TOAST_DURATION_MS = 3800;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<number, ToastTimerMeta>>(new Map());

  const dismiss = useCallback((id: number) => {
    const meta = timersRef.current.get(id);
    if (meta?.timerId !== null && meta?.timerId !== undefined) {
      window.clearTimeout(meta.timerId);
    }
    timersRef.current.delete(id);
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const startTimer = useCallback(
    (id: number, durationMs: number) => {
      const timerId = window.setTimeout(() => {
        dismiss(id);
      }, durationMs);
      timersRef.current.set(id, {
        timerId,
        remainingMs: durationMs,
        startedAt: Date.now(),
      });
    },
    [dismiss]
  );

  const pauseTimer = useCallback((id: number) => {
    const meta = timersRef.current.get(id);
    if (!meta || meta.timerId === null) return;
    window.clearTimeout(meta.timerId);
    const elapsed = Date.now() - meta.startedAt;
    meta.timerId = null;
    meta.remainingMs = Math.max(400, meta.remainingMs - elapsed);
  }, []);

  const resumeTimer = useCallback(
    (id: number) => {
      const meta = timersRef.current.get(id);
      if (!meta || meta.timerId !== null) return;
      startTimer(id, meta.remainingMs);
    },
    [startTimer]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((meta) => {
        if (meta.timerId !== null) window.clearTimeout(meta.timerId);
      });
      timers.clear();
    };
  }, []);

  const notify = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 10000);
      setToasts((prev) => {
        const dropped = prev.length >= 4 ? prev.slice(0, prev.length - 3) : [];
        dropped.forEach((d) => {
          const meta = timersRef.current.get(d.id);
          if (meta?.timerId !== null && meta?.timerId !== undefined) {
            window.clearTimeout(meta.timerId);
          }
          timersRef.current.delete(d.id);
        });
        return [...prev.slice(-3), { id, message, tone }];
      });
      startTimer(id, TOAST_DURATION_MS);
    },
    [startTimer]
  );

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        style={{
          position: 'fixed',
          bottom: 84,
          right: 16,
          zIndex: 130,
          display: 'flex',
          flexDirection: 'column',
          gap: 10,
          maxWidth: 'min(380px, calc(100vw - 32px))',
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
              role={t.tone === 'error' ? 'alert' : 'status'}
              aria-live={t.tone === 'error' ? 'assertive' : 'polite'}
              onMouseEnter={() => pauseTimer(t.id)}
              onMouseLeave={() => resumeTimer(t.id)}
              style={{
                pointerEvents: 'auto',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '10px 12px 10px 14px',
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
              <span style={{ flex: 1, minWidth: 0 }}>{t.message}</span>
              <button
                type="button"
                onClick={() => dismiss(t.id)}
                aria-label="Cerrar notificación"
                style={{
                  border: 0,
                  background: 'transparent',
                  color: 'inherit',
                  cursor: 'pointer',
                  padding: 4,
                  borderRadius: 'var(--md-sys-shape-full)',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: 0.78,
                  flexShrink: 0,
                }}
              >
                <Icon name="close" size={16} />
              </button>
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
