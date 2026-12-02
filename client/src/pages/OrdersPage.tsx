import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { api, ApiError } from '../api/client';
import { useRealtime } from '../context/RealtimeContext';
import { useToast } from '../components/ToastProvider';
import { Icon } from '../components/Icon';
import { OrderStatusBadge, TableStatusBadge } from '../components/StatusBadge';
import { getDishImageUrl } from '../utils/dishMedia';
import type { Category, MenuItem, Order, RestaurantTable, TableStatus } from '../types';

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

export function OrdersPage() {
  const { notify } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const [zoneFilter, setZoneFilter] = useState<string>('Todas');
  const [selectedTableId, setSelectedTableId] = useState<number | null>(null);
  const [catFilter, setCatFilter] = useState<number | 'all'>('all');
  const [dishSearch, setDishSearch] = useState('');
  const [draft, setDraft] = useState<DraftItem[]>([]);
  const [customerNotes, setCustomerNotes] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadAll = useCallback(async () => {
    try {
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
      notify(err instanceof ApiError ? err.message : 'Error cargando mesas y pedidos', 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useRealtime(['order.created', 'order.updated', 'table.updated', 'menu.updated'], () => {
    void loadAll();
  });

  // Support deep link /orders?add=ID&qty=N&note=... from Menu & Quick View modal
  useEffect(() => {
    const addId = Number(searchParams.get('add'));
    if (!addId || !menu.length) return;
    const found = menu.find((m) => m.id === addId);
    if (found) {
      const qtyRaw = Number(searchParams.get('qty') || 1);
      const qty = Number.isFinite(qtyRaw) ? Math.max(1, Math.min(50, Math.round(qtyRaw))) : 1;
      const note = (searchParams.get('note') || '').trim().slice(0, 255);
      addDishToDraft(found, qty, note);
      notify(`"${found.name}" (×${qty}) agregado al borrador`, 'info');
      setSearchParams({}, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [menu, searchParams]);

  const addDishToDraft = (menuItem: MenuItem, quantityDelta = 1, presetNote = '') => {
    setFormError(null);
    setDraft((prev) => {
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
      return [...prev, { menuItem, quantity: Math.min(50, quantityDelta), notes: presetNote }];
    });
  };

  const updateDraftQty = (id: number, delta: number) => {
    setDraft((prev) =>
      prev
        .map((d) => (d.menuItem.id === id ? { ...d, quantity: d.quantity + delta } : d))
        .filter((d) => d.quantity > 0)
    );
  };

  const updateDraftNote = (id: number, notes: string) => {
    setDraft((prev) => prev.map((d) => (d.menuItem.id === id ? { ...d, notes } : d)));
  };

  const subtotal = useMemo(
    () => draft.reduce((sum, d) => sum + d.menuItem.price * d.quantity, 0),
    [draft]
  );
  const tax = Number((subtotal * 0.16).toFixed(2));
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

  const handleSubmitOrder = async () => {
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

    setFormError(null);
    setSubmitting(true);
    try {
      const res = await api.createOrder({
        table_id: parsed.data.table_id,
        customer_notes: parsed.data.customer_notes || null,
        items: parsed.data.items.map((i) => ({
          menu_item_id: i.menu_item_id,
          quantity: i.quantity,
          notes: i.notes || null,
        })),
      });
      notify(`Comanda #${res.order.id} enviada a cocina (${res.order.table_number})`, 'success');
      setDraft([]);
      setCustomerNotes('');
      await loadAll();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'No se pudo enviar el pedido';
      setFormError(msg);
      notify(msg, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTableStatus = async (table: RestaurantTable, status: TableStatus) => {
    try {
      await api.updateTableStatus(table.id, status);
      notify(`Mesa ${table.table_number} actualizada`, 'success');
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo cambiar estado de mesa', 'error');
    }
  };

  const handleOrderStatus = async (orderId: number, status: 'served' | 'cancelled') => {
    try {
      await api.updateOrderStatus(orderId, status);
      notify(
        status === 'served' ? `Pedido #${orderId} entregado en mesa` : `Pedido #${orderId} cancelado`,
        'success'
      );
      await loadAll();
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo actualizar el pedido', 'error');
    }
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
                return (
                  <div
                    key={t.id}
                    role="button"
                    tabIndex={0}
                    className="m3-interactive-card"
                    onClick={() => setSelectedTableId(t.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setSelectedTableId(t.id);
                      }
                    }}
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
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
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

                    {t.status !== 'available' && t.active_orders_count === 0 && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        style={{ minHeight: 28, fontSize: '0.74rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTableStatus(t, 'available');
                        }}
                      >
                        Liberar mesa
                      </button>
                    )}
                    {t.status === 'available' && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        style={{ minHeight: 28, fontSize: '0.74rem' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          void handleTableStatus(t, 'reserved');
                        }}
                      >
                        Reservar
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="m3-card" style={{ padding: 18 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 700 }}>
              Pedidos Activos y Recientes ({orders.slice(0, 8).length})
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {orders.slice(0, 8).map((ord) => (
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

                  {['pending', 'preparing', 'ready'].includes(ord.status) && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {ord.status === 'ready' && (
                        <button
                          type="button"
                          className="m3-btn m3-btn-secondary m3-btn-sm"
                          onClick={() => void handleOrderStatus(ord.id, 'served')}
                        >
                          <Icon name="room_service" size={16} />
                          <span>Entregar (Servido)</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="m3-btn m3-btn-danger m3-btn-sm"
                        onClick={() => void handleOrderStatus(ord.id, 'cancelled')}
                      >
                        Cancelar
                      </button>
                    </div>
                  )}
                </article>
              ))}
            </div>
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
            {draft.length > 0 && (
              <button
                type="button"
                className="m3-btn m3-btn-outlined m3-btn-sm"
                onClick={() => setDraft([])}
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

          {/* Catálogo rápido para tocar y agregar */}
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
                placeholder="Ej. Alergia a nueces, servir bebidas primero…"
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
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
                <span>IVA (16%)</span>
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
    </div>
  );
}
