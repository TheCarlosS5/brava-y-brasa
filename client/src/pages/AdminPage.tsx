import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { z } from 'zod';
import { api, ApiError } from '../api/client';
import { useDebouncedCallback, useRealtime } from '../context/RealtimeContext';
import { useToast } from '../components/ToastProvider';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Icon } from '../components/Icon';
import { OrderStatusBadge, TableStatusBadge } from '../components/StatusBadge';
import { getDishImageUrl, LOCAL_DISH_COVERS } from '../utils/dishMedia';
import type {
  AdminSummary,
  Category,
  MenuItem,
  OrderStatus,
  RestaurantTable,
  TableStatus,
  TableZone,
  VideoKey,
} from '../types';

const dishFormSchema = z.object({
  category_id: z.coerce.number().int().positive('Elige una categoría'),
  name: z.string().trim().min(2, 'Mínimo 2 caracteres').max(120, 'Máximo 120 caracteres'),
  description: z.string().trim().min(5, 'Describe el platillo').max(800, 'Máximo 800 caracteres'),
  price: z.coerce
    .number()
    .positive('Precio mayor a 0')
    .max(9999.99, 'Precio fuera de rango')
    .refine(
      (v) => Number.isFinite(v) && Math.abs(Math.round(v * 100) - v * 100) < 1e-6,
      'Máximo 2 decimales'
    ),
  prep_time_minutes: z.coerce.number().int().min(1, 'Mínimo 1 min').max(180),
  is_available: z.boolean(),
  is_featured: z.boolean(),
  video_key: z.enum(['entrada', 'pizza', 'pasta', 'burger', 'dessert', 'bebida']).nullable(),
  image_url: z.string().trim().max(500).nullable(),
});

const categoryFormSchema = z.object({
  name: z.string().trim().min(2, 'Nombre de categoría muy corto').max(80, 'Máximo 80 caracteres'),
  description: z.string().trim().max(240, 'Máximo 240 caracteres'),
  display_order: z.coerce.number().int().min(0).max(999),
  is_active: z.boolean(),
});

const tableFormSchema = z.object({
  table_number: z.string().trim().min(1, 'Código requerido').max(20, 'Máximo 20 caracteres'),
  capacity: z.coerce.number().int().min(1, 'Mínimo 1').max(20, 'Máximo 20'),
  zone: z.enum(['Salón Principal', 'Terraza', 'Barra']),
  status: z.enum(['available', 'occupied', 'reserved', 'cleaning']),
});

type AdminTab = 'overview' | 'menu' | 'tables';

type DeleteTarget =
  | { type: 'dish'; item: MenuItem }
  | { type: 'category'; item: Category }
  | { type: 'table'; item: RestaurantTable }
  | null;

const ORDER_STATUS_SHORT: Record<OrderStatus, string> = {
  pending: 'Pendiente',
  preparing: 'Preparando',
  ready: 'Listo',
  served: 'Servido',
  cancelled: 'Cancelado',
};

function formatAuditTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

export function AdminPage() {
  const { notify } = useToast();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [summary, setSummary] = useState<AdminSummary | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Dish form state
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dishForm, setDishForm] = useState({
    category_id: 1,
    name: '',
    description: '',
    price: '14.50',
    prep_time_minutes: '12',
    is_available: true,
    is_featured: false,
    video_key: '' as '' | VideoKey,
    image_url: '',
  });
  const [dishError, setDishError] = useState<string | null>(null);
  const [savingDish, setSavingDish] = useState(false);
  const [previewFailedUrl, setPreviewFailedUrl] = useState<string | null>(null);
  const [catalogSearch, setCatalogSearch] = useState('');

  // Category form state
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catForm, setCatForm] = useState({ name: '', description: '', display_order: '1', is_active: true });
  const [catError, setCatError] = useState<string | null>(null);
  const [savingCategory, setSavingCategory] = useState(false);

  // Table form state
  const [editingTableId, setEditingTableId] = useState<number | null>(null);
  const [tableForm, setTableForm] = useState<{
    table_number: string;
    capacity: string;
    zone: TableZone;
    status: TableStatus;
  }>({
    table_number: '',
    capacity: '4',
    zone: 'Salón Principal',
    status: 'available',
  });
  const [tableError, setTableError] = useState<string | null>(null);
  const [savingTable, setSavingTable] = useState(false);
  const [pendingTableIds, setPendingTableIds] = useState<Set<number>>(new Set());

  // Confirm delete dialog
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoadError(null);
      const [sumRes, catRes, menuRes, tabRes] = await Promise.all([
        api.getAdminSummary(),
        api.getCategories(true),
        api.getMenu(),
        api.getTables(),
      ]);
      setSummary(sumRes);
      setCategories(catRes.categories);
      setMenu(menuRes.items);
      setTables(tabRes.tables);

      if (catRes.categories.length > 0) {
        setDishForm((prev) =>
          catRes.categories.some((c) => c.id === prev.category_id)
            ? prev
            : { ...prev, category_id: catRes.categories[0].id }
        );
        setCatForm((prev) =>
          prev.name === '' && prev.description === ''
            ? { ...prev, display_order: String(catRes.categories.length + 1) }
            : prev
        );
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Error cargando panel de administración';
      setLoadError(msg);
      notify(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const debouncedLoadData = useDebouncedCallback(() => {
    void loadData();
  }, 300);

  const { connected, reconnectCount } = useRealtime(
    ['order.created', 'order.updated', 'table.updated', 'menu.updated'],
    () => {
      debouncedLoadData();
    }
  );

  useEffect(() => {
    if (reconnectCount > 0) {
      void loadData();
    }
  }, [reconnectCount, loadData]);

  const resetDishForm = () => {
    setEditingId(null);
    setDishForm({
      category_id: categories[0]?.id ?? 1,
      name: '',
      description: '',
      price: '14.50',
      prep_time_minutes: '12',
      is_available: true,
      is_featured: false,
      video_key: '',
      image_url: '',
    });
    setDishError(null);
    setPreviewFailedUrl(null);
  };

  const handleSaveDish = async (e: FormEvent) => {
    e.preventDefault();
    if (savingDish) return;
    const parsed = dishFormSchema.safeParse({
      ...dishForm,
      video_key: dishForm.video_key || null,
      image_url: dishForm.image_url.trim() || null,
    });
    if (!parsed.success) {
      setDishError(parsed.error.issues[0]?.message || 'Campos inválidos');
      return;
    }
    setDishError(null);
    setSavingDish(true);

    try {
      if (editingId) {
        await api.updateMenuItem(editingId, parsed.data);
        notify('Platillo actualizado', 'success');
      } else {
        await api.createMenuItem(parsed.data);
        notify('Platillo agregado al menú', 'success');
      }
      resetDishForm();
      if (!connected) {
        await loadData();
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'No se pudo guardar el platillo';
      setDishError(msg);
    } finally {
      setSavingDish(false);
    }
  };

  const resetTableForm = () => {
    setEditingTableId(null);
    setTableForm({ table_number: '', capacity: '4', zone: 'Salón Principal', status: 'available' });
    setTableError(null);
  };

  const handleSaveTable = async (e: FormEvent) => {
    e.preventDefault();
    if (savingTable) return;
    const parsed = tableFormSchema.safeParse(tableForm);
    if (!parsed.success) {
      setTableError(parsed.error.issues[0]?.message || 'Datos inválidos');
      return;
    }
    setTableError(null);
    setSavingTable(true);
    try {
      if (editingTableId) {
        await api.updateTable(editingTableId, parsed.data);
        notify(`Mesa ${parsed.data.table_number} actualizada`, 'success');
      } else {
        await api.createTable({
          table_number: parsed.data.table_number,
          capacity: parsed.data.capacity,
          zone: parsed.data.zone,
          status: 'available',
        });
        notify(`Mesa ${parsed.data.table_number} creada`, 'success');
      }
      resetTableForm();
      if (!connected) {
        await loadData();
      }
    } catch (err) {
      setTableError(err instanceof ApiError ? err.message : 'No se pudo guardar la mesa');
    } finally {
      setSavingTable(false);
    }
  };

  const resetCategoryForm = () => {
    setEditingCatId(null);
    setCatForm({ name: '', description: '', display_order: String(categories.length + 1), is_active: true });
    setCatError(null);
  };

  const handleSaveCategory = async (e: FormEvent) => {
    e.preventDefault();
    if (savingCategory) return;
    const parsed = categoryFormSchema.safeParse(catForm);
    if (!parsed.success) {
      setCatError(parsed.error.issues[0]?.message || 'Categoría inválida');
      return;
    }
    setCatError(null);
    setSavingCategory(true);
    const payload = {
      name: parsed.data.name,
      description: parsed.data.description || null,
      display_order: parsed.data.display_order,
      is_active: parsed.data.is_active,
    };
    try {
      if (editingCatId) {
        await api.updateCategory(editingCatId, payload);
        notify(`Categoría "${parsed.data.name}" actualizada`, 'success');
      } else {
        await api.createCategory(payload);
        notify(`Categoría "${parsed.data.name}" creada`, 'success');
      }
      resetCategoryForm();
      if (!connected) {
        await loadData();
      }
    } catch (err) {
      setCatError(err instanceof ApiError ? err.message : 'No se pudo guardar la categoría');
    } finally {
      setSavingCategory(false);
    }
  };

  const handleTableStatus = async (t: RestaurantTable, nextStatus: TableStatus) => {
    if (pendingTableIds.has(t.id)) return;
    setPendingTableIds((prev) => new Set(prev).add(t.id));
    try {
      await api.updateTableStatus(t.id, nextStatus);
      notify(`Mesa ${t.table_number} actualizada`, 'success');
      if (!connected) {
        await loadData();
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo actualizar estado', 'error');
    } finally {
      setPendingTableIds((prev) => {
        const next = new Set(prev);
        next.delete(t.id);
        return next;
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === 'dish') {
        await api.deleteMenuItem(deleteTarget.item.id);
        if (editingId === deleteTarget.item.id) resetDishForm();
        notify(`"${deleteTarget.item.name}" eliminado`, 'success');
      } else if (deleteTarget.type === 'category') {
        await api.deleteCategory(deleteTarget.item.id);
        if (editingCatId === deleteTarget.item.id) resetCategoryForm();
        notify(`Categoría "${deleteTarget.item.name}" eliminada`, 'success');
      } else {
        await api.deleteTable(deleteTarget.item.id);
        if (editingTableId === deleteTarget.item.id) resetTableForm();
        notify(`Mesa ${deleteTarget.item.table_number} eliminada`, 'success');
      }
      setDeleteTarget(null);
      if (!connected) {
        await loadData();
      }
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo completar la eliminación', 'error');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
        Cargando métricas de administración…
      </div>
    );
  }

  if (!summary) {
    return (
      <div className="error-retry-panel" role="alert" style={{ maxWidth: 640, margin: '32px auto' }}>
        <span>{loadError || 'No se pudieron cargar las métricas de administración.'}</span>
        <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={() => void loadData()}>
          <Icon name="refresh" size={16} />
          <span>Reintentar</span>
        </button>
      </div>
    );
  }

  const previewUrl = getDishImageUrl({
    image_url: dishForm.image_url || null,
    video_key: dishForm.video_key || null,
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
        <div>
          <h1 className="font-display" style={{ margin: '0 0 6px', fontSize: 'clamp(1.7rem, 3vw, 2.3rem)', fontWeight: 500 }}>
            Panel de Administración
          </h1>
          <p style={{ margin: 0, color: 'var(--md-sys-color-on-surface-variant)' }}>
            Control operativo, métricas de cocina y administración del catálogo.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {[
            { id: 'overview', label: 'Resumen y Auditoría', icon: 'monitoring' },
            { id: 'menu', label: `Menú (${menu.length})`, icon: 'restaurant_menu' },
            { id: 'tables', label: `Mesas (${tables.length})`, icon: 'table_restaurant' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`m3-chip ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id as AdminTab)}
            >
              <Icon name={item.icon} size={17} />
              <span>{item.label}</span>
            </button>
          ))}
        </div>
      </header>

      {loadError && (
        <div className="error-retry-panel" role="alert">
          <span>{loadError}</span>
          <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={() => void loadData()}>
            <Icon name="refresh" size={16} />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {/* KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {[
          {
            label: 'Ventas servidas hoy',
            value: `$${summary.kpis.revenue_today.toFixed(2)}`,
            sub: `${summary.kpis.served_orders_today} órdenes completadas`,
            icon: 'payments',
          },
          {
            label: 'Órdenes activas',
            value: String(summary.kpis.active_orders),
            sub: `${summary.tables.occupied_tables} de ${summary.tables.total_tables} mesas ocupadas`,
            icon: 'skillet',
          },
          {
            label: 'Ticket promedio',
            value: `$${summary.kpis.avg_ticket.toFixed(2)}`,
            sub: `${summary.kpis.total_orders_today} órdenes totales hoy`,
            icon: 'receipt_long',
          },
          {
            label: 'Tiempo medio cocina',
            value: `${summary.kpis.avg_prep_minutes} min`,
            sub: 'De pendiente a listo en pase',
            icon: 'timer',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="m3-card-elevated m3-interactive-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
              <span style={{ fontSize: '0.82rem', fontWeight: 600 }}>{kpi.label}</span>
              <Icon name={kpi.icon} size={20} style={{ color: 'var(--md-sys-color-primary)' }} />
            </div>
            <strong className="font-mono" style={{ fontSize: '1.75rem', fontWeight: 700 }}>{kpi.value}</strong>
            <span style={{ fontSize: '0.8rem', color: 'var(--md-sys-color-on-surface-variant)' }}>{kpi.sub}</span>
          </div>
        ))}
      </div>

      {tab === 'overview' && (
        <div key="overview" className="m3-panel-enter" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 20 }}>
          <section className="m3-card" style={{ padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 700 }}>Platillos más pedidos</h2>
            {summary.top_dishes.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                Aún no hay ventas registradas hoy para generar el ranking de platillos.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {(() => {
                  const maxRev = Math.max(
                    1,
                    ...summary.top_dishes.map((d) => Number(d.revenue) || 0)
                  );
                  return summary.top_dishes.map((dish, i) => {
                    const pct = Math.max(8, Math.round((Number(dish.revenue) / maxRev) * 100));
                    return (
                      <div
                        key={dish.id}
                        className="m3-interactive-card"
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          gap: 4,
                          padding: '10px 12px',
                          borderRadius: 'var(--md-sys-shape-md)',
                          backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                          border: '1px solid var(--md-sys-color-outline-variant)',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                          <div>
                            <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>
                              <span className="font-mono" style={{ color: 'var(--md-sys-color-primary)', marginRight: 8 }}>
                                {String(i + 1).padStart(2, '0')}
                              </span>
                              {dish.name}
                            </div>
                            <div style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                              {dish.category_name} · <span className="font-mono">{dish.units_sold}</span> uds
                            </div>
                          </div>
                          <strong className="font-mono">${Number(dish.revenue).toFixed(2)}</strong>
                        </div>
                        <div className="admin-bar-track" aria-hidden="true">
                          <div className="admin-bar-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    );
                  });
                })()}
              </div>
            )}
          </section>

          <section className="m3-card" style={{ padding: 20 }}>
            <h2 style={{ margin: '0 0 14px', fontSize: '1.1rem', fontWeight: 700 }}>Auditoría de Estados</h2>
            {summary.recent_history.length === 0 ? (
              <p style={{ margin: 0, fontSize: '0.88rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                Sin movimientos de estado registrados recientemente.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 360, overflowY: 'auto' }}>
                {summary.recent_history.map((h) => (
                  <div
                    key={h.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                      padding: '10px 12px',
                      borderRadius: 'var(--md-sys-shape-md)',
                      backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                      <span style={{ fontSize: '0.86rem', fontWeight: 700 }}>
                        <span className="font-mono">#{h.order_id}</span> · Mesa {h.table_number}
                        {h.changed_at && (
                          <span className="font-mono" style={{ marginLeft: 8, fontSize: '0.74rem', fontWeight: 500, color: 'var(--md-sys-color-on-surface-variant)' }}>
                            {formatAuditTime(h.changed_at)}
                          </span>
                        )}
                      </span>
                      <span style={{ fontSize: '0.76rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                        {h.from_status ? `${ORDER_STATUS_SHORT[h.from_status]} → ${ORDER_STATUS_SHORT[h.to_status]}` : ORDER_STATUS_SHORT[h.to_status]}
                        {' · '}
                        {h.actor_name || 'Sistema'}
                        {h.note ? ` · ${h.note}` : ''}
                      </span>
                    </div>
                    <OrderStatusBadge status={h.to_status} />
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'menu' && (
        <div key="menu" className="m3-panel-enter" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 20, alignItems: 'start' }}>
          <form className="m3-card-elevated" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={(e) => void handleSaveDish(e)} noValidate>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                {editingId ? `Editar platillo #${editingId}` : 'Nuevo Platillo'}
              </h2>
              {editingId && (
                <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={resetDishForm}>
                  Cancelar edición
                </button>
              )}
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="dish-cat">Categoría</label>
              <select
                id="dish-cat"
                className="m3-select"
                value={dishForm.category_id}
                onChange={(e) => setDishForm((f) => ({ ...f, category_id: Number(e.target.value) }))}
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="dish-name">Nombre</label>
              <input
                id="dish-name"
                type="text"
                className="m3-input"
                maxLength={120}
                value={dishForm.name}
                onChange={(e) => setDishForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="dish-desc">Descripción</label>
              <textarea
                id="dish-desc"
                className="m3-textarea"
                maxLength={800}
                value={dishForm.description}
                onChange={(e) => setDishForm((f) => ({ ...f, description: e.target.value }))}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="m3-field">
                <label className="m3-label" htmlFor="dish-price">Precio ($)</label>
                <input
                  id="dish-price"
                  type="number"
                  step="0.01"
                  className="m3-input font-mono"
                  value={dishForm.price}
                  onChange={(e) => setDishForm((f) => ({ ...f, price: e.target.value }))}
                />
              </div>

              <div className="m3-field">
                <label className="m3-label" htmlFor="dish-prep">Prep. (min)</label>
                <input
                  id="dish-prep"
                  type="number"
                  className="m3-input font-mono"
                  value={dishForm.prep_time_minutes}
                  onChange={(e) => setDishForm((f) => ({ ...f, prep_time_minutes: e.target.value }))}
                />
              </div>
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="dish-video">Escena del Hero / Video (opcional)</label>
              <select
                id="dish-video"
                className="m3-select"
                value={dishForm.video_key}
                onChange={(e) => setDishForm((f) => ({ ...f, video_key: e.target.value as '' | VideoKey }))}
              >
                <option value="">Sin escena de video</option>
                <option value="entrada">Entradas &amp; Tapas</option>
                <option value="pizza">Pizza Artesanal</option>
                <option value="pasta">Pasta Fresca</option>
                <option value="burger">Burger Brioche</option>
                <option value="dessert">Volcán de Chocolate</option>
                <option value="bebida">Bebidas &amp; Coctelería</option>
              </select>
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="dish-cover">Portada local (client/public/media/dishes/)</label>
              <select
                id="dish-cover"
                className="m3-select"
                value={LOCAL_DISH_COVERS.some((c) => c.path === dishForm.image_url) ? dishForm.image_url : ''}
                onChange={(e) => {
                  setPreviewFailedUrl(null);
                  setDishForm((f) => ({ ...f, image_url: e.target.value }));
                }}
              >
                <option value="">Usar automática por escena / personalizada</option>
                {LOCAL_DISH_COVERS.map((c) => (
                  <option key={c.path} value={c.path}>{c.label}</option>
                ))}
              </select>
              <input
                type="text"
                className="m3-input font-mono"
                maxLength={500}
                style={{ minHeight: 36, fontSize: '0.8rem' }}
                placeholder="/media/dishes/nombre-platillo.webp"
                aria-label="Ruta local de imagen"
                value={dishForm.image_url}
                onChange={(e) => {
                  setPreviewFailedUrl(null);
                  setDishForm((f) => ({ ...f, image_url: e.target.value }));
                }}
              />
              {previewUrl && previewFailedUrl !== previewUrl ? (
                <div className="dish-media-frame" style={{ aspectRatio: '16 / 9', maxWidth: 210, marginTop: 4 }}>
                  <img
                    src={previewUrl}
                    alt="Vista previa local del platillo"
                    onError={() => setPreviewFailedUrl(previewUrl)}
                  />
                </div>
              ) : previewUrl && previewFailedUrl === previewUrl ? (
                <span style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-error)', marginTop: 4 }}>
                  No se pudo cargar la vista previa para esa ruta.
                </span>
              ) : null}
            </div>

            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={dishForm.is_available}
                  onChange={(e) => setDishForm((f) => ({ ...f, is_available: e.target.checked }))}
                />
                Disponible
              </label>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.88rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={dishForm.is_featured}
                  onChange={(e) => setDishForm((f) => ({ ...f, is_featured: e.target.checked }))}
                />
                Destacado en Inicio
              </label>
            </div>

            {dishError && <div className="m3-field-error">{dishError}</div>}

            <button type="submit" className="m3-btn m3-btn-primary" disabled={savingDish}>
              <Icon name="save" size={18} />
              <span>{savingDish ? 'Guardando…' : editingId ? 'Guardar cambios' : 'Crear platillo'}</span>
            </button>
          </form>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            <div className="m3-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>Catálogo Actual ({menu.length})</h2>
                <input
                  type="search"
                  className="m3-input"
                  style={{ minHeight: 36, width: 'min(100%, 240px)', fontSize: '0.84rem' }}
                  placeholder="Filtrar catálogo…"
                  aria-label="Buscar en catálogo admin"
                  value={catalogSearch}
                  onChange={(e) => setCatalogSearch(e.target.value)}
                />
              </div>
              {menu
                .filter((item) => {
                  const q = catalogSearch.trim().toLowerCase();
                  return !q || item.name.toLowerCase().includes(q) || item.category_name.toLowerCase().includes(q);
                })
                .map((item) => {
                  const thumb = getDishImageUrl(item);
                  return (
                    <div
                      key={item.id}
                      style={{
                        padding: 12,
                        borderRadius: 'var(--md-sys-shape-md)',
                        backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                        border: '1px solid var(--md-sys-color-outline-variant)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {thumb && (
                          <div className="dish-media-frame" style={{ width: 52, height: 38, borderRadius: 8, flexShrink: 0 }}>
                            <img src={thumb} alt="" aria-hidden="true" loading="lazy" />
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{item.name}</div>
                          <div style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                            {item.category_name} · <span className="font-mono">${item.price.toFixed(2)}</span> ·{' '}
                            {item.is_available ? 'Disponible' : 'Agotado'}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="m3-btn m3-btn-outlined m3-btn-sm"
                          onClick={() => {
                            setEditingId(item.id);
                            setPreviewFailedUrl(null);
                            setDishForm({
                              category_id: item.category_id,
                              name: item.name,
                              description: item.description,
                              price: String(item.price),
                              prep_time_minutes: String(item.prep_time_minutes),
                              is_available: item.is_available,
                              is_featured: item.is_featured,
                              video_key: item.video_key || '',
                              image_url: item.image_url || '',
                            });
                          }}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="m3-btn m3-btn-danger m3-btn-sm"
                          onClick={() => setDeleteTarget({ type: 'dish', item })}
                        >
                          Eliminar
                        </button>
                      </div>
                    </div>
                  );
                })}
            </div>

            <form className="m3-card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }} onSubmit={(e) => void handleSaveCategory(e)} noValidate>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <h2 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 700 }}>
                  {editingCatId ? 'Editar Categoría' : `Categorías (${categories.length})`}
                </h2>
                {editingCatId && (
                  <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={resetCategoryForm}>
                    Cancelar edición
                  </button>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 110px', gap: 10 }}>
                <div className="m3-field">
                  <label className="m3-label" htmlFor="cat-name">Nombre</label>
                  <input
                    id="cat-name"
                    type="text"
                    className="m3-input"
                    maxLength={80}
                    placeholder="Ej. Entradas & Tapas"
                    value={catForm.name}
                    onChange={(e) => setCatForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
                <div className="m3-field">
                  <label className="m3-label" htmlFor="cat-order">Orden</label>
                  <input
                    id="cat-order"
                    type="number"
                    className="m3-input font-mono"
                    value={catForm.display_order}
                    onChange={(e) => setCatForm((f) => ({ ...f, display_order: e.target.value }))}
                  />
                </div>
              </div>
              <div className="m3-field">
                <label className="m3-label" htmlFor="cat-desc">Descripción corta</label>
                <input
                  id="cat-desc"
                  type="text"
                  className="m3-input"
                  maxLength={240}
                  value={catForm.description}
                  onChange={(e) => setCatForm((f) => ({ ...f, description: e.target.value }))}
                />
              </div>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.86rem', cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={catForm.is_active}
                  onChange={(e) => setCatForm((f) => ({ ...f, is_active: e.target.checked }))}
                />
                Categoría activa en carta pública
              </label>
              {catError && <div className="m3-field-error">{catError}</div>}
              <button type="submit" className="m3-btn m3-btn-tonal m3-btn-sm" style={{ alignSelf: 'flex-start' }} disabled={savingCategory}>
                <Icon name={editingCatId ? 'save' : 'add'} size={16} />
                <span>{savingCategory ? 'Guardando…' : editingCatId ? 'Guardar categoría' : 'Crear categoría'}</span>
              </button>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 6 }}>
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--md-sys-shape-md)',
                      backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                      border: '1px solid var(--md-sys-color-outline-variant)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                        {cat.name}{' '}
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--md-sys-color-on-surface-variant)' }}>
                          (#{cat.display_order} · {cat.is_active ? 'Activa' : 'Oculta'})
                        </span>
                      </div>
                      {cat.description && (
                        <div style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>{cat.description}</div>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        onClick={() => {
                          setEditingCatId(cat.id);
                          setCatForm({
                            name: cat.name,
                            description: cat.description || '',
                            display_order: String(cat.display_order),
                            is_active: cat.is_active,
                          });
                          setCatError(null);
                        }}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="m3-btn m3-btn-danger m3-btn-sm"
                        onClick={() => setDeleteTarget({ type: 'category', item: cat })}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </form>
          </div>
        </div>
      )}

      {tab === 'tables' && (
        <div key="tables" className="m3-panel-enter" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 320px), 1fr))', gap: 20, alignItems: 'start' }}>
          <form className="m3-card-elevated" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }} onSubmit={(e) => void handleSaveTable(e)} noValidate>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <h2 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 700 }}>
                {editingTableId ? `Editar Mesa #${editingTableId}` : 'Agregar Mesa'}
              </h2>
              {editingTableId && (
                <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={resetTableForm}>
                  Cancelar edición
                </button>
              )}
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="tbl-num">Código (ej. M-06, T-04)</label>
              <input
                id="tbl-num"
                type="text"
                className="m3-input font-mono"
                maxLength={20}
                value={tableForm.table_number}
                onChange={(e) => setTableForm((f) => ({ ...f, table_number: e.target.value }))}
              />
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="tbl-cap">Capacidad</label>
              <input
                id="tbl-cap"
                type="number"
                className="m3-input font-mono"
                value={tableForm.capacity}
                onChange={(e) => setTableForm((f) => ({ ...f, capacity: e.target.value }))}
              />
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="tbl-zone">Zona</label>
              <select
                id="tbl-zone"
                className="m3-select"
                value={tableForm.zone}
                onChange={(e) => setTableForm((f) => ({ ...f, zone: e.target.value as TableZone }))}
              >
                <option value="Salón Principal">Salón Principal</option>
                <option value="Terraza">Terraza</option>
                <option value="Barra">Barra</option>
              </select>
            </div>

            {editingTableId && (
              <div className="m3-field">
                <label className="m3-label" htmlFor="tbl-status">Estado</label>
                <select
                  id="tbl-status"
                  className="m3-select"
                  value={tableForm.status}
                  onChange={(e) => setTableForm((f) => ({ ...f, status: e.target.value as TableStatus }))}
                >
                  <option value="available">Disponible</option>
                  <option value="occupied">Ocupada</option>
                  <option value="reserved">Reservada</option>
                  <option value="cleaning">Limpieza</option>
                </select>
              </div>
            )}

            {tableError && <div className="m3-field-error">{tableError}</div>}

            <button type="submit" className="m3-btn m3-btn-primary" disabled={savingTable}>
              <Icon name={editingTableId ? 'save' : 'add'} size={18} />
              <span>{savingTable ? 'Guardando…' : editingTableId ? 'Guardar cambios' : 'Registrar mesa'}</span>
            </button>
          </form>

          <div className="m3-card" style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
            {tables.map((t) => {
              const isBusy = pendingTableIds.has(t.id);
              return (
                <div
                  key={t.id}
                  style={{
                    padding: 14,
                    borderRadius: 'var(--md-sys-shape-md)',
                    backgroundColor: 'var(--md-sys-color-surface-container-lowest)',
                    border: editingTableId === t.id ? '2px solid var(--md-sys-color-primary)' : '1px solid var(--md-sys-color-outline-variant)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong className="font-mono">{t.table_number}</strong>
                    <span style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>{t.capacity} pers.</span>
                  </div>
                  <TableStatusBadge status={t.status} />
                  <span style={{ fontSize: '0.78rem', color: 'var(--md-sys-color-on-surface-variant)' }}>{t.zone}</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="m3-btn m3-btn-outlined m3-btn-sm"
                      onClick={() => {
                        setEditingTableId(t.id);
                        setTableForm({
                          table_number: t.table_number,
                          capacity: String(t.capacity),
                          zone: t.zone,
                          status: t.status,
                        });
                        setTableError(null);
                      }}
                    >
                      Editar
                    </button>
                    {t.active_orders_count === 0 && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        disabled={isBusy}
                        onClick={() => void handleTableStatus(t, t.status === 'cleaning' ? 'available' : 'cleaning')}
                      >
                        {isBusy ? '…' : t.status === 'cleaning' ? 'Disponible' : 'Limpieza'}
                      </button>
                    )}
                    <button
                      type="button"
                      className="m3-btn m3-btn-danger m3-btn-sm"
                      onClick={() => setDeleteTarget({ type: 'table', item: t })}
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title={
          deleteTarget?.type === 'dish'
            ? `Eliminar platillo "${deleteTarget.item.name}"`
            : deleteTarget?.type === 'category'
              ? `Eliminar categoría "${deleteTarget.item.name}"`
              : deleteTarget?.type === 'table'
                ? `Eliminar mesa ${deleteTarget.item.table_number}`
                : 'Confirmar eliminación'
        }
        description="Esta acción eliminará el registro seleccionado. Si tiene historial de pedidos asociado, el sistema impedirá borrarlo."
        confirmLabel="Sí, eliminar"
        cancelLabel="Cancelar"
        tone="danger"
        pending={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
