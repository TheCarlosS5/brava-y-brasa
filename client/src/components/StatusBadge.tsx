import type { OrderStatus, TableStatus } from '../types';
import { Icon } from './Icon';

const ORDER_META: Record<OrderStatus, { label: string; bg: string; fg: string; icon: string }> = {
  pending: {
    label: 'Pendiente',
    bg: 'var(--md-sys-color-tertiary-container)',
    fg: 'var(--md-sys-color-on-tertiary-container)',
    icon: 'schedule',
  },
  preparing: {
    label: 'En preparación',
    bg: 'var(--md-sys-color-primary-container)',
    fg: 'var(--md-sys-color-on-primary-container)',
    icon: 'skillet',
  },
  ready: {
    label: 'Listo para servir',
    bg: 'var(--md-sys-color-secondary-container)',
    fg: 'var(--md-sys-color-on-secondary-container)',
    icon: 'notifications_active',
  },
  served: {
    label: 'Servido',
    bg: 'var(--md-sys-color-surface-container-highest)',
    fg: 'var(--md-sys-color-on-surface-variant)',
    icon: 'task_alt',
  },
  cancelled: {
    label: 'Cancelado',
    bg: 'var(--md-sys-color-error-container)',
    fg: 'var(--md-sys-color-on-error-container)',
    icon: 'cancel',
  },
};

const TABLE_META: Record<TableStatus, { label: string; bg: string; fg: string; icon: string }> = {
  available: {
    label: 'Libre',
    bg: 'var(--md-sys-color-secondary-container)',
    fg: 'var(--md-sys-color-on-secondary-container)',
    icon: 'event_available',
  },
  occupied: {
    label: 'Ocupada',
    bg: 'var(--md-sys-color-primary-container)',
    fg: 'var(--md-sys-color-on-primary-container)',
    icon: 'restaurant',
  },
  reserved: {
    label: 'Reservada',
    bg: 'var(--md-sys-color-tertiary-container)',
    fg: 'var(--md-sys-color-on-tertiary-container)',
    icon: 'bookmark',
  },
  cleaning: {
    label: 'Limpieza',
    bg: 'var(--md-sys-color-surface-container-highest)',
    fg: 'var(--md-sys-color-on-surface-variant)',
    icon: 'cleaning_services',
  },
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const m = ORDER_META[status];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '5px 12px',
        borderRadius: 'var(--md-sys-shape-full)',
        backgroundColor: m.bg,
        color: m.fg,
        fontSize: '0.78rem',
        fontWeight: 700,
        letterSpacing: '0.02em',
      }}
    >
      <Icon name={m.icon} filled size={15} />
      {m.label}
    </span>
  );
}

export function TableStatusBadge({ status }: { status: TableStatus }) {
  const m = TABLE_META[status];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '4px 10px',
        borderRadius: 'var(--md-sys-shape-full)',
        backgroundColor: m.bg,
        color: m.fg,
        fontSize: '0.75rem',
        fontWeight: 700,
      }}
    >
      <Icon name={m.icon} filled size={14} />
      {m.label}
    </span>
  );
}
