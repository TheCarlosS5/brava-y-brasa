import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './Icon';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  pending?: boolean;
  showInput?: boolean;
  inputLabel?: string;
  inputPlaceholder?: string;
  inputMaxLength?: number;
  onConfirm: (inputValue?: string) => void | Promise<void>;
  onCancel: () => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  tone = 'danger',
  pending = false,
  showInput = false,
  inputLabel = 'Motivo (opcional)',
  inputPlaceholder = 'Escribe una nota o motivo…',
  inputMaxLength = 255,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descId = useId();
  const inputId = useId();
  const [inputValue, setInputValue] = useState('');
  const surfaceRef = useRef<HTMLDivElement | null>(null);
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      setInputValue('');
      return;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      if (showInput && textareaRef.current) {
        textareaRef.current.focus();
      } else {
        cancelBtnRef.current?.focus();
      }
    }, 0);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (!pending) {
          e.preventDefault();
          onCancel();
        }
        return;
      }

      if (e.key === 'Tab' && surfaceRef.current) {
        const focusables = Array.from(
          surfaceRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !surfaceRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !surfaceRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [open, pending, showInput, onCancel]);

  if (!open) return null;

  return (
    <div
      className="m3-dialog-backdrop"
      role="presentation"
      onClick={() => {
        if (!pending) onCancel();
      }}
    >
      <div
        ref={surfaceRef}
        className="m3-dialog-surface confirm-dialog-surface"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <span className={`confirm-dialog-icon ${tone === 'danger' ? 'danger' : 'primary'}`}>
            <Icon name={tone === 'danger' ? 'warning' : 'help'} filled size={22} />
          </span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h2 id={titleId} className="font-display" style={{ margin: '0 0 6px', fontSize: '1.35rem', fontWeight: 500 }}>
              {title}
            </h2>
            <p id={descId} style={{ margin: 0, color: 'var(--md-sys-color-on-surface-variant)', lineHeight: 1.5, fontSize: '0.92rem' }}>
              {description}
            </p>
          </div>
        </div>

        {showInput && (
          <div className="m3-field">
            <label className="m3-label" htmlFor={inputId}>
              {inputLabel}
            </label>
            <textarea
              ref={textareaRef}
              id={inputId}
              className="m3-textarea"
              rows={2}
              maxLength={inputMaxLength}
              placeholder={inputPlaceholder}
              value={inputValue}
              disabled={pending}
              onChange={(e) => setInputValue(e.target.value)}
            />
          </div>
        )}

        <div className="confirm-dialog-actions">
          <button
            ref={cancelBtnRef}
            type="button"
            className="m3-btn m3-btn-outlined"
            disabled={pending}
            onClick={onCancel}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`m3-btn ${tone === 'danger' ? 'm3-btn-danger' : 'm3-btn-primary'}`}
            disabled={pending}
            onClick={() => void onConfirm(showInput ? inputValue.trim() || undefined : undefined)}
          >
            {pending ? 'Procesando…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
