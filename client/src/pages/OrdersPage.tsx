import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useDebouncedCallback, useRealtime } from '../context/RealtimeContext';
import { useToast } from '../components/ToastProvider';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { OrderStatusBadge, TableStatusBadge } from '../components/StatusBadge';
import { getDishImageUrl } from '../utils/dishMedia';
import type { Category, MenuItem, Order, OrderStatus, RestaurantTable, TableStatus } from '../types';

const DRAFT_STORAGE_KEY = 'brava_brasa_order_draft_v1';

const orderDraftSchema = z.object({
  table_id: z.number().int().positive('Selecciona una mesa para la comanda'),
  customer_notes: z.string().max(255, 'Máximo 255 caracteres'),
  items: z
    .array(
      z.object({
        menu_item_id: z.number().int().positive(),
        quantity: z.number().int().min(1).max(50),
        notes: z.string().max(255),
      })
    )
    .min(1, 'Agrega al menos un platillo a la comanda'),
});

interface DraftItem {
  menuItem: MenuItem;
  quantity: number;
  notes: string;
}

interface StoredDraft {
  tableId: number | null;
  customerNotes: string;
  idempotencyKey: string;
  items: Array<{ menuItemId: number; quantity: number; notes: string }>;
}

function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function OrdersPage() {
  const { taxRate } = useAuth();
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [zoneFilter, setZoneFilter] = useState<string>('Todas');
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [catFilter, setCatFilter] = useState<number | 'all'>('all');
  const [dishSearch, setDishSearch] = useState('');
  const [draft, setDraft] = useState<DraftItem[]>([]);
  const [customerNotes, setCustomerNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');
  const [orderTableFilter, setOrderTableFilter] = useState<'all' | number>('all');
  const [showAllOrders, setShowAllOrders] = useState(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Set<number>>(new Set());

  const [pendingTableIds, setPendingTableIds] = useState<Set<number>>(new Set());
  const [pendingOrderIds, setPendingOrderIds] = useState<Set<number>>(new Set());
  const [cancelTargetOrder, setCancelTargetOrder] = useState<Order | null>(null);

  const submittingRef = useRef(false);
  const idempotencyKeyRef = useRef<string>(generateIdempotencyKey());
  const draftHydratedRef = useRef(false);

  const loadAll = useCallback(async () => {
    try {
      setLoadError(null);
      const [tRes, cRes, mRes, oRes] = await Promise.all([
        api.getTables(),
        api.getCategories(),
        api.getMenu({ availableOnly: true }),
        api.getOrders(),
      ]);
      setTables(tRes.tables);
      setCategories(cRes.categories);
      setMenu(mRes.items);
      setOrders(oRes.orders);
      setSelectedTableId((prev) => {
        if (prev && tRes.tables.some((t) => t.id === prev)) return prev;
        const firstReady = tRes.tables.find((t) => t.status !== 'cleaning');
        return firstReady ? firstReady.id : null;
      });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Error cargando mesas y pedidos';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const debouncedLoadAll = useDebouncedCallback(() => {
    void loadAll();
  }, 300);

  const { connected, reconnectCount } = useRealtime(
    ['order.created', 'order.updated', 'table.updated', 'menu.updated'],
    () => {
      debouncedLoadAll();
    }
  );

  useEffect(() => {
    if (reconnectCount > 0) {
      void loadAll();
    }
  }, [reconnectCount, loadAll]);

  // Hydrate draft from sessionStorage once menu is available
  useEffect(() => {
    if (draftHydratedRef.current || menu.length === 0) return;
    draftHydratedRef.current = true;
    try {
      const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredDraft;
      if (parsed.idempotencyKey) {
        idempotencyKeyRef.current = parsed.idempotencyKey;
      }
      if (typeof parsed.customerNotes === 'string') {
        setCustomerNotes(parsed.customerNotes.slice(0, 255));
      }
      if (typeof parsed.tableId === 'number') {
        setSelectedTableId(parsed.tableId);
      }
      if (Array.isArray(parsed.items)) {
        const restored: DraftItem[] = [];
        for (const item of parsed.items) {
          const found = menu.find((m) => m.id === item.menuItemId);
          if (found) {
            restored.push({
              menuItem: found,
              quantity: Math.max(1, Math.min(50, Math.round(item.quantity || 1))),
              notes: typeof item.notes === 'string' ? item.notes.slice(0, 255) : '',
            });
          }
        }
        if (restored.length > 0) setDraft(restored);
      }
    } catch {
      // Ignore malformed sessionStorage draft
    }
  }, [menu]);

  // Persist draft to sessionStorage
  useEffect(() => {
    if (!draftHydratedRef.current) return;
    try {
      if (draft.length === 0 && !customerNotes) {
        sessionStorage.removeItem(DRAFT_STORAGE_KEY);
        return;
      }
      const payload: StoredDraft = {
        tableId: selectedTableId,
        customerNotes,
        idempotencyKey: idempotencyKeyRef.current,
        items: draft.map((d) => ({
          menuItemId: d.menuItem.id,
          quantity: d.quantity,
          notes: d.notes,
        })),
      };
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [draft, customerNotes, selectedTableId]);

  const addDishToDraft = useCallback((menuItem: MenuItem, quantityDelta = 1, presetNote = '') => {
    setFormError(null);
    setDraft((prev) => {
      if (prev.length === 0) {
        idempotencyKeyRef.current = generateIdempotencyKey();
      }
      const existing = prev.find((d) => d.menuItem.id === menuItem.id);
      if (existing) {
        return prev.map((d) =>
          d.menuItem.id === menuItem.id
            ? {
                ...d,
                quantity: Math.min(50, d.quantity + quantityDelta),
                notes: presetNote || d.notes,
              }
            : d
        );
      }
      return [...prev, { menuItem, quantity: Math.max(1, Math.min(50, quantityDelta)), notes: presetNote }];
    });
  }, []);

  // Support deep link /orders?add=ID&qty=N&note=... from Menu & Quick View modal
  useEffect(() => {
    const addParam = searchParams.get('add');
    if (!addParam || loading) return;
    const addId = Number(addParam);
    const found = Number.isFinite(addId) ? menu.find((m) => m.id === addId) : undefined;
    if (found) {
      const qtyRaw = Number(searchParams.get('qty') || 1);
      const qty = Number.isFinite(qtyRaw) ? Math.max(1, Math.min(50, Math.round(qtyRaw))) : 1;
      const note = (searchParams.get('note') || '').trim().slice(0, 255);
      addDishToDraft(found, qty, note);
      notify(`"${found.name}" (×${qty}) agregado al borrador`, 'info');
    } else {
      notify('El platillo solicitado no está disponible en este momento', 'error');
    }
    setSearchParams({}, { replace: true });
  }, [menu, loading, searchParams, setSearchParams, addDishToDraft, notify]);

  const updateDraftQty = (id: number, delta: number) => {
    setDraft((prev) =>
      prev
        .map((d) => (d.menuItem.id === id ? { ...d, quantity: Math.min(50, d.quantity + delta) } : d))
        .filter((d) => d.quantity > 0)
    );
  };

  const updateDraftNote = (id: number, notes: string) => {
    setDraft((prev) => prev.map((d) => (d.menuItem.id === id ? { ...d, notes: notes.slice(0, 255) } : d)));
  };

  const clearDraft = () => {
    setDraft([]);
    setCustomerNotes('');
    setFormError(null);
    idempotencyKeyRef.current = generateIdempotencyKey();
    try {
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const subtotal = useMemo(
    () => draft.reduce((sum, d) => sum + d.menuItem.price * d.quantity, 0),
    [draft]
  );
  const tax = Number((subtotal * taxRate).toFixed(2));
  const total = Number((subtotal + tax).toFixed(2));

  const selectedTable = tables.find((t) => t.id === selectedTableId) ?? null;

  const filteredTables = useMemo(
    () => (zoneFilter === 'Todas' ? tables : tables.filter((t) => t.zone === zoneFilter)),
    [tables, zoneFilter]
  );

  const filteredMenu = useMemo(() => {
    const q = dishSearch.trim().toLowerCase();
    return menu.filter((m) => {
      if (catFilter !== 'all' && m.category_id !== catFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [menu, catFilter, dishSearch]);

  const filteredOrders = useMemo(() => {
    return orders.filter((ord) => {
      if (orderStatusFilter !== 'all' && ord.status !== orderStatusFilter) return false;
      if (orderTableFilter !== 'all' && ord.table_id !== orderTableFilter) return false;
      return true;
    });
  }, [orders, orderStatusFilter, orderTableFilter]);

  const visibleOrders = showAllOrders ? filteredOrders : filteredOrders.slice(0, 8);

  const handleSubmitOrder = async () => {
    if (submittingRef.current || submitting) return;
    if (!selectedTable) {
      setFormError('Selecciona una mesa disponible u ocupada');
      return;
    }
    if (selectedTable.status === 'cleaning') {
      setFormError(`La mesa ${selectedTable.table_number} está en limpieza.`);
      return;
    }

    const payload = {
      table_id: selectedTable.id,
      customer_notes: customerNotes.trim(),
      items: draft.map((d) => ({
        menu_item_id: d.menuItem.id,
        quantity: d.quantity,
        notes: d.notes.trim(),
      })),
    };

    const parsed = orderDraftSchema.safeParse(payload);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message || 'Revisa los datos del pedido');
      return;
    }

    submittingRef.current = true;
    setFormError(null);
    setSubmitting(true);
    try {
      const res = await api.createOrder(
        {
          table_id: parsed.data.table_id,
          customer_notes: parsed.data.customer_notes || null,
          items: parsed.data.items.map((i) => ({
            menu_item_id: i.menu_item_id,
            quantity: i.quantity,
            notes: i.notes || null,
          })),
        },
        idempotencyKeyRef.current
      );
      notify(`Comanda #${res.order.id} enviada a cocina (${res.order.table_number})`, 'success');
      clearDraft();
      if (!connected) {
        await loadAll();
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'No se pudo enviar el pedido';
      setFormError(msg);
      notify(msg, 'error');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleTableStatus = async (table: RestaurantTable, status: TableStatus) => {
    if (pendingTableIds.has(table.id)) return;
    setPendingTableIds((prev) => new Set(prev).add(table.id));
    try {
      await api.updateTableStatus(table.id, status);
      notify(`Mesa ${table.table_number} actualizada`, 'success');
      if (!connected) {
        await loadAll();
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo cambiar estado de mesa', 'error');
    } finally {
      setPendingTableIds((prev) => {
        const next = new Set(prev);
        next.delete(table.id);
        return next;
      });
    }
  };

  const handleOrderStatus = async (orderId: number, status: 'served' | 'cancelled', note?: string) => {
    if (pendingOrderIds.has(orderId)) return;
    setPendingOrderIds((prev) => new Set(prev).add(orderId));
    try {
      await api.updateOrderStatus(orderId, status, note);
      notify(
        status === 'served' ? `Pedido #${orderId} entregado en mesa` : `Pedido #${orderId} cancelado`,
        'success'
      );
      if (!connected) {
        await loadAll();
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo actualizar el pedido', 'error');
    } finally {
      setPendingOrderIds((prev) => {
        const next = new Set(prev);
        next.delete(orderId);
        return next;
      });
    }
  };

  const toggleOrderDetails = (orderId: number) => {
    setExpandedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
        Cargando mesas y comandas…
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 className="font-display" style={{ margin: '0 0 6px', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', fontWeight: 500 }}>
            Pedidos y Control de Mesas
          </h1>
          <p style={{ margin: 0, color: 'var(--md-sys-color-on-surface-variant)' }}>
            Selecciona una mesa, arma la comanda y sigue el estado de cocina en tiempo real.
          </p>
        </div>
      </header>

      {loadError && (
        <div className="error-retry-panel" role="alert">
          <span>{loadError}</span>
          <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={() => void loadAll()}>
            <Icon name="refresh" size={16} />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))',
          gap: 22,
          alignItems: 'start',
        }}
      >
        {/* Left: Mesas + Ordenes en curso */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <section className="m3-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Mapa de Mesas</h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {['Todas', 'Salón Principal', 'Terraza', 'Barra'].map((zName) => (
                  <button
                    key={zName}
                    type="button"
                    className={`m3-chip ${zoneFilter === zName ? 'active' : ''}`}
                    style={{ minHeight: 30, padding: '0 10px', fontSize: '0.78rem' }}
                    onClick={() => setZoneFilter(zName)}
                  >
                    {zName}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(156px, 1fr))', gap: 12 }}>
              {filteredTables.map((t) => {
                const isSelected = t.id === selectedTableId;
                const isTableBusy = pendingTableIds.has(t.id);
                return (
                  <div
                    key={t.id}
                    className="m3-interactive-card"
                    style={{
                      padding: 13,
                      borderRadius: 'var(--md-sys-shape-lg)',
                      border: isSelected
                        ? '2px solid var(--md-sys-color-primary)'
                        : '1px solid var(--md-sys-color-outline-variant)',
                      backgroundColor: isSelected
                        ? 'var(--md-sys-color-surface-container-high)'
                        : 'var(--md-sys-color-surface-container-lowest)',
                      boxShadow: isSelected ? 'var(--md-sys-elevation-1)' : undefined,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedTableId(t.id)}
                      style={{
                        border: 0,
                        background: 'transparent',
                        padding: 0,
                        margin: 0,
                        color: 'inherit',
                        textAlign: 'left',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 8,
                        width: '100%',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <strong className="font-mono" style={{ fontSize: '1.05rem' }}>{t.table_number}</strong>
                        <span style={{ fontSize: '0.76rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                          {t.capacity} pers.
                        </span>
                      </div>

                      <TableStatusBadge status={t.status} />

                      <div style={{ fontSize: '0.75rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                        {t.active_orders_count > 0 ? (
                          <span className="font-mono" style={{ color: 'var(--md-sys-color-primary)', fontWeight: 600 }}>
                            {t.active_orders_count} orden · ${Number(t.active_balance).toFixed(2)}
                          </span>
                        ) : (
                          <span>{t.zone}</span>
                        )}
                      </div>
                    </button>

                    {t.status !== 'available' && t.active_orders_count === 0 && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        style={{ minHeight: 28, fontSize: '0.74rem' }}
                        disabled={isTableBusy}
                        onClick={() => void handleTableStatus(t, 'available')}
                      >
                        {isTableBusy ? 'Actualizando…' : 'Liberar mesa'}
                      </button>
                    )}
                    {t.status === 'available' && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        style={{ minHeight: 28, fontSize: '0.74rem' }}
                        disabled={isTableBusy}
                        onClick={() => void handleTableStatus(t, 'reserved')}
                      >
                        {isTableBusy ? 'Actualizando…' : 'Reservar'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="m3-card" style={{ padding: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                Pedidos ({filteredOrders.length})
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <select
                  aria-label="Filtrar pedidos por estado"
                  className="m3-select"
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem', width: 'auto' }}
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value as 'all' | OrderStatus)}
                >
                  <option value="all">Todos los estados</option>
                  <option value="pending">Pendientes</option>
                  <option value="preparing">En preparación</option>
                  <option value="ready">Listos</option>
                  <option value="served">Entregados</option>
                  <option value="cancelled">Cancelados</option>
                </select>
                <select
                  aria-label="Filtrar pedidos por mesa"
                  className="m3-select"
                  style={{ minHeight: 34, padding: '4px 10px', fontSize: '0.8rem', width: 'auto' }}
                  value={orderTableFilter === 'all' ? 'all' : String(orderTableFilter)}
                  onChange={(e) => setOrderTableFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                >
                  <option value="all">Todas las mesas</option>
                  {tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.table_number}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {visibleOrders.length === 0 ? (
              <p style={{ margin: '8px 0', fontSize: '0.88rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                No hay pedidos que coincidan con los filtros seleccionados.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {visibleOrders.map((ord) => {
                  const isBusy = pendingOrderIds.has(ord.id);
                  const isExpanded = expandedOrderIds.has(ord.id);
                  return (
                    <article
                      key={ord.id}
                      className="m3-interactive-card"
                      style={{
                        padding: 14,
                        borderRadius: 'var(--md-sys-shape-md)',
                        backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 10,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <strong className="font-mono">#{ord.id} · {ord.table_number}</strong>
                          <OrderStatusBadge status={ord.status} />
                        </div>
                        <strong className="font-mono" style={{ color: 'var(--md-sys-color-primary)' }}>
                          ${ord.total.toFixed(2)}
                        </strong>
                      </div>

                      <div style={{ fontSize: '0.84rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                        {ord.items.map((it) => `${it.quantity}× ${it.item_name}`).join(' · ')}
                      </div>

                      {isExpanded && (
                        <div
                          style={{
                            padding: 10,
                            borderRadius: 'var(--md-sys-shape-sm)',
                            backgroundColor: 'var(--md-sys-color-surface-container)',
                            fontSize: '0.82rem',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: 6,
                          }}
                        >
                          {ord.waiter_name && (
                            <div style={{ color: 'var(--md-sys-color-on-surface-variant)' }}>
                              Mesero: <strong>{ord.waiter_name}</strong>
                            </div>
                          )}
                          {ord.customer_notes && (
                            <div style={{ color: 'var(--md-sys-color-tertiary)' }}>
                              Nota general: {ord.customer_notes}
                            </div>
                          )}
                          <ul style={{ margin: 0, paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 3 }}>
                            {ord.items.map((it) => (
                              <li key={it.id}>
                                <span className="font-mono">{it.quantity}×</span> {it.item_name} —{' '}
                                <span className="font-mono">${(it.unit_price * it.quantity).toFixed(2)}</span>
                                {it.notes ? ` (${it.notes})` : ''}
                              </li>
                            ))}
                          </ul>
                          <div className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                            Subtotal: ${ord.subtotal.toFixed(2)} · IVA: ${ord.tax.toFixed(2)} · Total: ${ord.total.toFixed(2)}
                          </div>
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                        {['pending', 'preparing', 'ready'].includes(ord.status) && (
                          <>
                            {ord.status === 'ready' && (
                              <button
                                type="button"
                                className="m3-btn m3-btn-secondary m3-btn-sm"
                                disabled={isBusy}
                                onClick={() => void handleOrderStatus(ord.id, 'served')}
                              >
                                <Icon name="room_service" size={16} />
                                <span>{isBusy ? 'Actualizando…' : 'Entregar (Servido)'}</span>
                              </button>
                            )}
                            <button
                              type="button"
                              className="m3-btn m3-btn-danger m3-btn-sm"
                              disabled={isBusy}
                              onClick={() => setCancelTargetOrder(ord)}
                            >
                              Cancelar
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="m3-btn m3-btn-outlined m3-btn-sm"
                          style={{ marginLeft: 'auto' }}
                          aria-expanded={isExpanded}
                          onClick={() => toggleOrderDetails(ord.id)}
                        >
                          <Icon name={isExpanded ? 'expand_less' : 'expand_more'} size={16} />
                          <span>{isExpanded ? 'Ocultar detalle' : 'Ver detalle'}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {filteredOrders.length > 8 && (
              <div style={{ marginTop: 12, textAlign: 'center' }}>
                <button
                  type="button"
                  className="m3-btn m3-btn-outlined m3-btn-sm"
                  onClick={() => setShowAllOrders((prev) => !prev)}
                >
                  {showAllOrders ? 'Mostrar menos' : `Ver todos (${filteredOrders.length})`}
                </button>
              </div>
            )}
          </section>
        </div>

        {/* Right: Constructor de Comanda */}
        <section className="m3-card-elevated sticky-order-panel" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700 }}>Nueva Comanda</h2>
              <span style={{ fontSize: '0.84rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                {selectedTable
                  ? `Mesa seleccionada: ${selectedTable.table_number} (${selectedTable.zone})`
                  : 'Selecciona una mesa del mapa'}
              </span>
            </div>
            {(draft.length > 0 || customerNotes) && (
              <button
                type="button"
                className="m3-btn m3-btn-outlined m3-btn-sm"
                onClick={clearDraft}
              >
                Limpiar
              </button>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <Icon
              name="search"
              size={17}
              style={{
                position: 'absolute',
                left: 11,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--md-sys-color-on-surface-variant)',
              }}
            />
            <input
              type="search"
              className="m3-input"
              style={{ minHeight: 38, paddingLeft: 34, fontSize: '0.86rem' }}
              placeholder="Buscar platillo rápido…"
              value={dishSearch}
              onChange={(e) => setDishSearch(e.target.value)}
              aria-label="Buscar platillo para comanda"
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button
              type="button"
              className={`m3-chip ${catFilter === 'all' ? 'active' : ''}`}
              style={{ minHeight: 30, fontSize: '0.78rem' }}
              onClick={() => setCatFilter('all')}
            >
              Todos
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`m3-chip ${catFilter === c.id ? 'active' : ''}`}
                style={{ minHeight: 30, fontSize: '0.78rem' }}
                onClick={() => setCatFilter(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
              gap: 8,
              maxHeight: 240,
              overflowY: 'auto',
              paddingRight: 4,
            }}
          >
            {filteredMenu.map((item) => {
              const thumb = getDishImageUrl(item);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => addDishToDraft(item)}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 'var(--md-sys-shape-md)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    color: 'var(--md-sys-color-on-surface)',
                    textAlign: 'left',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 9,
                  }}
                >
                  {thumb && (
                    <div
                      className="dish-media-frame"
                      style={{ width: 42, height: 34, flexShrink: 0, borderRadius: 8 }}
                    >
                      <img src={thumb} alt="" aria-hidden="true" loading="lazy" />
                    </div>
                  )}
                  <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.82rem', lineHeight: 1.25 }}>{item.name}</span>
                    <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--md-sys-color-primary)' }}>
                      +${item.price.toFixed(2)} · {item.prep_time_minutes}m
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Items en borrador */}
          <div style={{ borderTop: '1px solid var(--md-sys-color-outline-variant)', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <strong style={{ fontSize: '0.9rem' }}>Detalle del pedido ({draft.reduce((s, d) => s + d.quantity, 0)} ítems)</strong>

            {draft.length === 0 ? (
              <p style={{ margin: '4px 0', fontSize: '0.86rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                Toca platillos arriba para armar la orden.
              </p>
            ) : (
              draft.map((d) => (
                <div
                  key={d.menuItem.id}
                  style={{
                    padding: 10,
                    borderRadius: 'var(--md-sys-shape-md)',
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    border: '1px solid var(--md-sys-color-outline-variant)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>{d.menuItem.name}</span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        style={{ minHeight: 30, padding: '0 10px' }}
                        onClick={() => updateDraftQty(d.menuItem.id, -1)}
                        aria-label={`Restar ${d.menuItem.name}`}
                      >
                        -
                      </button>
                      <span className="font-mono" style={{ minWidth: 20, textAlign: 'center', fontWeight: 700 }}>
                        {d.quantity}
                      </span>
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        style={{ minHeight: 30, padding: '0 10px' }}
                        disabled={d.quantity >= 50}
                        onClick={() => updateDraftQty(d.menuItem.id, 1)}
                        aria-label={`Sumar ${d.menuItem.name}`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <input
                    type="text"
                    className="m3-input"
                    maxLength={255}
                    style={{ minHeight: 34, padding: '6px 10px', fontSize: '0.8rem' }}
                    placeholder="Nota para cocina (ej. sin cebolla, término medio)…"
                    value={d.notes}
                    onChange={(e) => updateDraftNote(d.menuItem.id, e.target.value)}
                  />
                </div>
              ))
            )}

            <div className="m3-field">
              <label className="m3-label" htmlFor="order-notes">Notas generales de la mesa</label>
              <input
                id="order-notes"
                type="text"
                className="m3-input"
                maxLength={255}
                placeholder="Ej. Alergia a nueces, servir bebidas primero…"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value.slice(0, 255))}
              />
            </div>

            {formError && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 'var(--md-sys-shape-md)',
                  backgroundColor: 'var(--md-sys-color-error-container)',
                  color: 'var(--md-sys-color-on-error-container)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                }}
              >
                {formError}
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, padding: '10px 0', borderTop: '1px solid var(--md-sys-color-outline-variant)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                <span>Subtotal</span>
                <span className="font-mono">${subtotal.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                <span>IVA ({Math.round(taxRate * 100)}%)</span>
                <span className="font-mono">${tax.toFixed(2)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.12rem', fontWeight: 700, marginTop: 4 }}>
                <span>Total estimado</span>
                <span className="font-mono" style={{ color: 'var(--md-sys-color-primary)' }}>${total.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              className="m3-btn m3-btn-primary"
              disabled={submitting || draft.length === 0 || !selectedTable}
              onClick={() => void handleSubmitOrder()}
            >
              <Icon name="send" size={18} />
              <span>{submitting ? 'Enviando a cocina…' : 'Enviar comanda a Cocina'}</span>
            </button>
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(cancelTargetOrder)}
        title={cancelTargetOrder ? `Cancelar pedido #${cancelTargetOrder.id}` : 'Cancelar pedido'}
        description={
          cancelTargetOrder
            ? `¿Seguro que deseas cancelar la comanda de ${cancelTargetOrder.table_number}? Esta acción no se puede deshacer.`
            : ''
        }
        confirmLabel="Sí, cancelar pedido"
        cancelLabel="Volver"
        tone="danger"
        showInput
        inputLabel="Motivo de cancelación (opcional)"
        inputPlaceholder="Ej. Cliente cambió de mesa o canceló un platillo…"
        pending={cancelTargetOrder ? pendingOrderIds.has(cancelTargetOrder.id) : false}
        onCancel={() => setCancelTargetOrder(null)}
        onConfirm={async (note) => {
          if (!cancelTargetOrder) return;
          await handleOrderStatus(cancelTargetOrder.id, 'cancelled', note);
          setCancelTargetOrder(null);
        }}
      />
    </div>
  );
}
