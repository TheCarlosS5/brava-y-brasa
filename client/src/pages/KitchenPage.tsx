import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import { api, ApiError } from '../api/client';
import { useDebouncedCallback, useRealtime } from '../context/RealtimeContext';
import { useToast } from '../components/ToastProvider';
import { Icon } from '../components/Icon';
import { OrderStatusBadge } from '../components/StatusBadge';
import type { Order, OrderItem, OrderItemStatus, OrderStatus } from '../types';

gsap.registerPlugin(Flip, useGSAP);

function formatElapsed(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const ITEM_STATUS_LABEL: Record<OrderItemStatus, string> = {
  queued: 'En cola',
  cooking: 'Cocinando',
  ready: 'Listo',
};

const NEXT_ITEM_STATUS: Record<OrderItemStatus, OrderItemStatus | null> = {
  queued: 'cooking',
  cooking: 'ready',
  ready: null,
};

export function KitchenPage() {
  const { notify } = useToast();
  const boardRef = useRef<HTMLDivElement>(null);
  const flipStateRef = useRef<Flip.FlipState | null>(null);
  const loadSeqRef = useRef(0);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const [queue, setQueue] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedAt, setLoadedAt] = useState(() => Date.now());
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [zoneFilter, setZoneFilter] = useState<string>('Todas');
  const [onlyDelayed, setOnlyDelayed] = useState(false);

  const [pendingOrderIds, setPendingOrderIds] = useState<Set<number>>(new Set());
  const [pendingItemIds, setPendingItemIds] = useState<Set<number>>(new Set());
  const [newTicketIds, setNewTicketIds] = useState<Set<number>>(new Set());

  const getOrUnlockAudioContext = useCallback((): AudioContext | null => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      if (audioCtxRef.current.state === 'suspended') {
        void audioCtxRef.current.resume();
      }
      return audioCtxRef.current;
    } catch {
      return null;
    }
  }, []);

  const playChime = useCallback(() => {
    try {
      const ctx = getOrUnlockAudioContext();
      if (!ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      [523.25, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.11);
        gain.gain.setValueAtTime(0.08, now + idx * 0.11);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.11);
        osc.stop(now + idx * 0.11 + 0.2);
      });
    } catch {
      // Ignore audio errors
    }
  }, [getOrUnlockAudioContext]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
    };
  }, []);

  const loadQueue = useCallback(async () => {
    const seq = ++loadSeqRef.current;
    try {
      setLoadError(null);
      const res = await api.getKitchenQueue();
      if (seq !== loadSeqRef.current) return;

      if (boardRef.current) {
        const cards = boardRef.current.querySelectorAll('.kds-card');
        if (cards.length) {
          flipStateRef.current = Flip.getState(cards);
        }
      }
      const now = Date.now();
      setQueue(res.queue);
      setLoadedAt(now);
      setNowMs(now);
    } catch (err) {
      if (seq !== loadSeqRef.current) return;
      const msg = err instanceof ApiError ? err.message : 'Error cargando cola de cocina';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      if (seq === loadSeqRef.current) {
        setLoading(false);
      }
    }
  }, [notify]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  const debouncedLoadQueue = useDebouncedCallback(() => {
    void loadQueue();
  }, 300);

  const { connected, reconnectCount } = useRealtime(
    ['order.created', 'order.updated'],
    (eventName, payload) => {
      if (eventName === 'order.created') {
        if (soundEnabled) {
          playChime();
        }
        const orderId =
          payload && typeof payload === 'object' && 'orderId' in payload
            ? Number((payload as { orderId?: unknown }).orderId)
            : payload && typeof payload === 'object' && 'id' in payload
              ? Number((payload as { id?: unknown }).id)
              : NaN;
        if (Number.isFinite(orderId)) {
          setNewTicketIds((prev) => new Set(prev).add(orderId));
          window.setTimeout(() => {
            setNewTicketIds((prev) => {
              const next = new Set(prev);
              next.delete(orderId);
              return next;
            });
          }, 10000);
        }
      }
      debouncedLoadQueue();
    }
  );

  useEffect(() => {
    if (reconnectCount > 0) {
      void loadQueue();
    }
  }, [reconnectCount, loadQueue]);

  // Wall-clock 1-second timer tick for kitchen tickets
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const elapsedOffsetSeconds = Math.max(0, Math.floor((nowMs - loadedAt) / 1000));

  const filteredQueue = useMemo(() => {
    return queue.filter((order) => {
      if (zoneFilter !== 'Todas' && order.zone !== zoneFilter) return false;
      if (onlyDelayed) {
        const elapsed = order.elapsed_seconds + elapsedOffsetSeconds;
        const delayed = elapsed > order.estimated_prep_minutes * 60 && order.status !== 'ready';
        if (!delayed) return false;
      }
      return true;
    });
  }, [queue, zoneFilter, onlyDelayed, elapsedOffsetSeconds]);

  // Animate cards cleanly across Kanban columns with GSAP Flip
  useGSAP(
    () => {
      if (!flipStateRef.current) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        flipStateRef.current = null;
        return;
      }
      Flip.from(flipStateRef.current, {
        duration: 0.28,
        ease: 'power2.out',
        absolute: true,
        stagger: 0.03,
      });
      flipStateRef.current = null;
    },
    { scope: boardRef, dependencies: [filteredQueue] }
  );

  const handleOrderAdvance = async (order: Order, nextStatus: OrderStatus) => {
    if (pendingOrderIds.has(order.id)) return;
    setPendingOrderIds((prev) => new Set(prev).add(order.id));
    setNewTicketIds((prev) => {
      if (!prev.has(order.id)) return prev;
      const next = new Set(prev);
      next.delete(order.id);
      return next;
    });
    try {
      await api.updateOrderStatus(order.id, nextStatus);
      notify(
        nextStatus === 'preparing'
          ? `Comanda #${order.id} en preparación`
          : `Comanda #${order.id} lista para servir`,
        'success'
      );
      if (!connected) {
        await loadQueue();
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Error actualizando comanda', 'error');
    } finally {
      setPendingOrderIds((prev) => {
        const next = new Set(prev);
        next.delete(order.id);
        return next;
      });
    }
  };

  const handleItemAdvance = async (orderId: number, item: OrderItem) => {
    const nextStatus = NEXT_ITEM_STATUS[item.item_status];
    if (!nextStatus || pendingItemIds.has(item.id)) return;
    setPendingItemIds((prev) => new Set(prev).add(item.id));
    try {
      await api.updateOrderItemStatus(orderId, item.id, nextStatus);
      if (!connected) {
        await loadQueue();
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'Error actualizando platillo', 'error');
    } finally {
      setPendingItemIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const columns: Array<{ status: 'pending' | 'preparing' | 'ready'; title: string; emptyText: string }> = [
    { status: 'pending', title: 'Pendientes', emptyText: 'Sin comandas nuevas en espera.' },
    { status: 'preparing', title: 'En preparación', emptyText: 'Ningún platillo en fogón ahora.' },
    { status: 'ready', title: 'Listos en pase', emptyText: 'Sin pedidos esperando al mesero.' },
  ];

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
        Conectando tablero KDS de cocina…
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="font-display" style={{ margin: '0 0 6px', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', fontWeight: 500 }}>
            Cocina en Tiempo Real (KDS)
          </h1>
          <p style={{ margin: 0, color: 'var(--md-sys-color-on-surface-variant)' }}>
            Toca cada platillo para avanzar su cocción o mueve la comanda completa.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {newTicketIds.size > 0 && (
            <span className="kds-new-badge" role="status">
              <Icon name="notifications_active" size={16} />
              <span>{newTicketIds.size} {newTicketIds.size === 1 ? 'nuevo ticket' : 'nuevos tickets'}</span>
            </span>
          )}
          <button
            type="button"
            className={`m3-btn m3-btn-sm ${soundEnabled ? 'm3-btn-tonal' : 'm3-btn-outlined'}`}
            onClick={() => {
              getOrUnlockAudioContext();
              setSoundEnabled((s) => !s);
            }}
            aria-pressed={soundEnabled}
          >
            <Icon name={soundEnabled ? 'notifications_active' : 'notifications_off'} size={17} />
            <span>{soundEnabled ? 'Sonido KDS activo' : 'Sonido silenciado'}</span>
          </button>
          <button
            type="button"
            className="m3-btn m3-btn-outlined m3-btn-sm"
            onClick={() => {
              getOrUnlockAudioContext();
              playChime();
            }}
          >
            <Icon name="volume_up" size={17} />
            <span>Probar sonido</span>
          </button>
          <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={() => void loadQueue()}>
            <Icon name="refresh" size={18} />
            <span>Sincronizar ({queue.length} activas)</span>
          </button>
        </div>
      </header>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {['Todas', 'Salón Principal', 'Terraza', 'Barra'].map((zName) => (
            <button
              key={zName}
              type="button"
              className={`m3-chip ${zoneFilter === zName ? 'active' : ''}`}
              onClick={() => setZoneFilter(zName)}
            >
              {zName}
            </button>
          ))}
        </div>

        <button
          type="button"
          className={`m3-chip ${onlyDelayed ? 'active' : ''}`}
          aria-pressed={onlyDelayed}
          onClick={() => setOnlyDelayed((prev) => !prev)}
        >
          <Icon name="schedule" size={16} />
          <span>Solo retrasadas</span>
        </button>
      </div>

      {loadError && (
        <div className="error-retry-panel" role="alert">
          <span>{loadError}</span>
          <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={() => void loadQueue()}>
            <Icon name="refresh" size={16} />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      <div
        ref={boardRef}
        style={{
          position: 'relative',
          overflowX: 'clip',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))',
          gap: 18,
          alignItems: 'start',
        }}
      >
        {columns.map((col) => {
          const colOrders = filteredQueue.filter((q) => q.status === col.status);
          return (
            <section
              key={col.status}
              className="m3-card"
              style={{
                padding: 16,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                minHeight: 360,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>{col.title}</h2>
                <span
                  className="font-mono"
                  style={{
                    padding: '3px 10px',
                    borderRadius: 'var(--md-sys-shape-full)',
                    backgroundColor: 'var(--md-sys-color-surface-container-highest)',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                  }}
                >
                  {colOrders.length}
                </span>
              </div>

              {colOrders.length === 0 ? (
                <div style={{ padding: '28px 12px', textAlign: 'center', fontSize: '0.86rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                  {col.emptyText}
                </div>
              ) : (
                colOrders.map((order) => {
                  const elapsed = order.elapsed_seconds + elapsedOffsetSeconds;
                  const delayed = elapsed > order.estimated_prep_minutes * 60 && order.status !== 'ready';
                  const isOrderBusy = pendingOrderIds.has(order.id);
                  const isNew = newTicketIds.has(order.id);
                  const itemProgress = order.items.length
                    ? Math.round(
                        (order.items.reduce(
                          (acc, it) => acc + (it.item_status === 'ready' ? 1 : it.item_status === 'cooking' ? 0.5 : 0),
                          0
                        ) /
                          order.items.length) *
                          100
                      )
                    : 0;
                  return (
                    <article
                      key={order.id}
                      data-flip-id={`kds-${order.id}`}
                      className="kds-card m3-card-elevated m3-interactive-card"
                      style={{
                        padding: 16,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        borderColor: delayed ? 'var(--md-sys-color-tertiary)' : undefined,
                      }}
                    >
                      <div className="kds-progress-track" aria-hidden="true">
                        <div className="kds-progress-fill" style={{ width: `${itemProgress}%` }} />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <strong className="font-mono" style={{ fontSize: '1.05rem' }}>
                            #{order.id} · {order.table_number}
                          </strong>
                          {isNew && (
                            <span
                              style={{
                                fontSize: '0.7rem',
                                fontWeight: 700,
                                padding: '2px 8px',
                                borderRadius: 'var(--md-sys-shape-full)',
                                backgroundColor: 'var(--md-sys-color-primary)',
                                color: 'var(--md-sys-color-on-primary)',
                              }}
                            >
                              Nuevo
                            </span>
                          )}
                        </div>
                        <span
                          className="font-mono"
                          style={{
                            padding: '4px 10px',
                            borderRadius: 'var(--md-sys-shape-full)',
                            backgroundColor: delayed
                              ? 'var(--md-sys-color-tertiary-container)'
                              : 'var(--md-sys-color-surface-container-highest)',
                            color: delayed
                              ? 'var(--md-sys-color-on-tertiary-container)'
                              : 'var(--md-sys-color-on-surface)',
                            fontSize: '0.8rem',
                            fontWeight: 700,
                          }}
                          title={`Meta estimada: ${order.estimated_prep_minutes} min`}
                        >
                          {formatElapsed(elapsed)}
                        </span>
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                        <span>{order.zone} · Meta {order.estimated_prep_minutes} min</span>
                        <OrderStatusBadge status={order.status} />
                      </div>

                      {order.customer_notes && (
                        <div
                          style={{
                            padding: '8px 10px',
                            borderRadius: 'var(--md-sys-shape-sm)',
                            backgroundColor: 'var(--md-sys-color-primary-container)',
                            color: 'var(--md-sys-color-on-primary-container)',
                            fontSize: '0.82rem',
                            fontWeight: 600,
                          }}
                        >
                          Nota mesa: {order.customer_notes}
                        </div>
                      )}

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {order.items.map((item) => {
                          const isItemBusy = pendingItemIds.has(item.id);
                          const canTapItem = item.item_status !== 'ready' && !isItemBusy;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              disabled={!canTapItem}
                              onClick={() => void handleItemAdvance(order.id, item)}
                              style={{
                                padding: '10px 12px',
                                borderRadius: 'var(--md-sys-shape-md)',
                                border: '1px solid var(--md-sys-color-outline-variant)',
                                backgroundColor:
                                  item.item_status === 'ready'
                                    ? 'var(--md-sys-color-secondary-container)'
                                    : item.item_status === 'cooking'
                                      ? 'var(--md-sys-color-primary-container)'
                                      : 'var(--md-sys-color-surface-container-lowest)',
                                color:
                                  item.item_status === 'ready'
                                    ? 'var(--md-sys-color-on-secondary-container)'
                                    : item.item_status === 'cooking'
                                      ? 'var(--md-sys-color-on-primary-container)'
                                      : 'var(--md-sys-color-on-surface)',
                                textAlign: 'left',
                                cursor: canTapItem ? 'pointer' : 'default',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: 4,
                              }}
                            >
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 8 }}>
                                <span style={{ fontWeight: 700, fontSize: '0.88rem' }}>
                                  <span className="font-mono">{item.quantity}×</span> {item.item_name}
                                </span>
                                <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                                  {isItemBusy ? 'Guardando…' : ITEM_STATUS_LABEL[item.item_status]}
                                </span>
                              </div>
                              {item.notes && (
                                <span style={{ fontSize: '0.78rem', opacity: 0.88 }}>· {item.notes}</span>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      {order.status === 'pending' && (
                        <button
                          type="button"
                          className="m3-btn m3-btn-primary"
                          disabled={isOrderBusy}
                          onClick={() => void handleOrderAdvance(order, 'preparing')}
                        >
                          <Icon name="local_fire_department" size={18} />
                          <span>{isOrderBusy ? 'Actualizando…' : 'Iniciar preparación'}</span>
                        </button>
                      )}

                      {order.status === 'preparing' && (
                        <button
                          type="button"
                          className="m3-btn m3-btn-secondary"
                          disabled={isOrderBusy}
                          onClick={() => void handleOrderAdvance(order, 'ready')}
                        >
                          <Icon name="done_all" size={18} />
                          <span>{isOrderBusy ? 'Actualizando…' : 'Marcar todo listo'}</span>
                        </button>
                      )}

                      {order.status === 'ready' && (
                        <div style={{ fontSize: '0.82rem', textAlign: 'center', fontWeight: 600, color: 'var(--md-sys-color-secondary)' }}>
                          Esperando entrega por mesero
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
