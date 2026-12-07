import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { api, ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useDebouncedCallback, useRealtime } from '../context/RealtimeContext';
import { useToast } from '../components/ToastProvider';
import { Icon } from '../components/Icon';
import { getDishClipUrl, getDishImageUrl } from '../utils/dishMedia';
import type { Category, MenuItem } from '../types';

gsap.registerPlugin(useGSAP);

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function MenuPage() {
  const { hasRole } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const gridRef = useRef<HTMLDivElement>(null);
  const modalSurfaceRef = useRef<HTMLDivElement>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const [categories, setCategories] = useState<Category[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [selectedCat, setSelectedCat] = useState<number | 'all'>('all');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hoveredDishId, setHoveredDishId] = useState<number | null>(null);
  const [quickViewItem, setQuickViewItem] = useState<MenuItem | null>(null);
  const [quickQty, setQuickQty] = useState(1);
  const [quickNote, setQuickNote] = useState('');
  const [pendingToggleIds, setPendingToggleIds] = useState<Set<number>>(new Set());
  const [failedClips, setFailedClips] = useState<Set<string>>(new Set());

  const canManageAvailability = hasRole('admin', 'kitchen');
  const canTakeOrders = hasRole('admin', 'waiter');

  // 200ms search debounce
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [search]);

  const openQuickView = (item: MenuItem) => {
    setQuickViewItem(item);
    setQuickQty(1);
    setQuickNote('');
  };

  // Focus trap, initial focus, focus restore, Escape close, body scroll lock for Quick View modal
  useEffect(() => {
    if (!quickViewItem) return;

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      modalCloseBtnRef.current?.focus();
    }, 0);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setQuickViewItem(null);
        return;
      }

      if (e.key === 'Tab' && modalSurfaceRef.current) {
        const focusables = Array.from(
          modalSurfaceRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null);
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first || !modalSurfaceRef.current.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last || !modalSurfaceRef.current.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus?.();
    };
  }, [Boolean(quickViewItem)]);

  const loadData = useCallback(async () => {
    try {
      setLoadError(null);
      const [catsRes, menuRes] = await Promise.all([api.getCategories(), api.getMenu()]);
      setCategories(catsRes.categories);
      setItems(menuRes.items);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Error al cargar el menú';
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

  const { reconnectCount } = useRealtime(['menu.updated'], () => {
    debouncedLoadData();
  });

  useEffect(() => {
    if (reconnectCount > 0) {
      void loadData();
    }
  }, [reconnectCount, loadData]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (selectedCat !== 'all' && item.category_id !== selectedCat) return false;
      if (onlyAvailable && !item.is_available) return false;
      if (q && !item.name.toLowerCase().includes(q) && !item.description.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [items, selectedCat, onlyAvailable, debouncedSearch]);

  useGSAP(
    () => {
      if (loading || !gridRef.current) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const cards = gridRef.current.querySelectorAll('.menu-dish-card');
      if (!cards.length) return;
      gsap.fromTo(
        cards,
        { opacity: 0, y: 12, scale: 0.98 },
        { opacity: 1, y: 0, scale: 1, duration: 0.26, stagger: 0.03, ease: 'power3.out', overwrite: true }
      );
    },
    { scope: gridRef, dependencies: [loading, selectedCat, onlyAvailable] }
  );

  const handleToggleAvailability = async (item: MenuItem) => {
    if (pendingToggleIds.has(item.id)) return;
    setPendingToggleIds((prev) => new Set(prev).add(item.id));
    try {
      const res = await api.toggleMenuAvailability(item.id, !item.is_available);
      setItems((prev) => prev.map((it) => (it.id === item.id ? res.item : it)));
      setQuickViewItem((prev) => (prev?.id === item.id ? res.item : prev));
      notify(
        `"${item.name}" marcado como ${res.item.is_available ? 'Disponible' : 'Agotado'}`,
        'success'
      );
    } catch (err) {
      notify(err instanceof ApiError ? err.message : 'No se pudo actualizar disponibilidad', 'error');
    } finally {
      setPendingToggleIds((prev) => {
        const next = new Set(prev);
        next.delete(item.id);
        return next;
      });
    }
  };

  const markClipFailed = (clipUrl: string) => {
    setFailedClips((prev) => {
      if (prev.has(clipUrl)) return prev;
      const next = new Set(prev);
      next.add(clipUrl);
      return next;
    });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 className="font-display" style={{ margin: '0 0 6px', fontSize: 'clamp(1.75rem, 3vw, 2.35rem)', fontWeight: 500 }}>
            Menú del Restaurante
          </h1>
          <p style={{ margin: 0, color: 'var(--md-sys-color-on-surface-variant)' }}>
            {items.filter((i) => i.is_available).length} de {items.length} platillos disponibles en carta.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', width: 'min(100%, 420px)' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 220 }}>
            <Icon
              name="search"
              size={18}
              style={{
                position: 'absolute',
                left: 12,
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--md-sys-color-on-surface-variant)',
              }}
            />
            <input
              type="search"
              className="m3-input"
              placeholder="Buscar platillo o ingrediente…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{ paddingLeft: 38 }}
              aria-label="Buscar platillo"
            />
          </div>
        </div>
      </header>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
        <button
          type="button"
          className={`m3-chip ${selectedCat === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCat('all')}
        >
          Todos ({items.length})
        </button>
        {categories.map((cat) => (
          <button
            key={cat.id}
            type="button"
            className={`m3-chip ${selectedCat === cat.id ? 'active' : ''}`}
            onClick={() => setSelectedCat(cat.id)}
          >
            {cat.name}
          </button>
        ))}

        <button
          type="button"
          className={`m3-chip ${onlyAvailable ? 'active' : ''}`}
          onClick={() => setOnlyAvailable((v) => !v)}
          style={{ marginLeft: 'auto' }}
        >
          <Icon name="check_circle" size={16} />
          Solo disponibles
        </button>
      </div>

      {loadError && (
        <div className="error-retry-panel" role="alert">
          <span>{loadError}</span>
          <button type="button" className="m3-btn m3-btn-outlined m3-btn-sm" onClick={() => void loadData()}>
            <Icon name="refresh" size={16} />
            <span>Reintentar</span>
          </button>
        </div>
      )}

      {loading ? (
        <div style={{ padding: 48, textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
          Cargando carta del restaurante…
        </div>
      ) : filtered.length === 0 ? (
        <div className="m3-card" style={{ padding: 40, textAlign: 'center' }}>
          <Icon name="search_off" size={34} style={{ color: 'var(--md-sys-color-on-surface-variant)' }} />
          <p style={{ margin: '10px 0 0', color: 'var(--md-sys-color-on-surface-variant)' }}>
            No hay platillos que coincidan con tu filtro.
          </p>
        </div>
      ) : (
        <div ref={gridRef} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))', gap: 18 }}>
          {filtered.map((item) => {
            const coverUrl = getDishImageUrl(item);
            const clipUrl = getDishClipUrl(item);
            const isToggling = pendingToggleIds.has(item.id);
            const showClip =
              hoveredDishId === item.id &&
              Boolean(clipUrl) &&
              !failedClips.has(clipUrl!) &&
              typeof window !== 'undefined' &&
              window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
              !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            return (
              <article
                key={item.id}
                className="m3-card-elevated m3-interactive-card menu-dish-card"
                onMouseEnter={() => setHoveredDishId(item.id)}
                onMouseLeave={() => setHoveredDishId((prev) => (prev === item.id ? null : prev))}
                style={{
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 14,
                  opacity: item.is_available ? 1 : 0.72,
                }}
              >
                <div>
                  {coverUrl && (
                    <button
                      type="button"
                      className="dish-quickview-trigger"
                      onClick={() => openQuickView(item)}
                      aria-label={`Vista rápida de ${item.name}`}
                    >
                      <div className="dish-media-frame" style={{ aspectRatio: '16 / 9', marginBottom: 12 }}>
                        <img src={coverUrl} alt={item.name} loading="lazy" />
                        {showClip && clipUrl && (
                          <video
                            className="dish-hover-video"
                            src={clipUrl}
                            poster={coverUrl}
                            autoPlay
                            loop
                            muted
                            playsInline
                            aria-hidden="true"
                            onError={() => markClipFailed(clipUrl)}
                          />
                        )}
                        <span className="dish-quickview-badge" aria-hidden="true">
                          <Icon name="open_in_full" size={14} />
                          <span>Vista rápida</span>
                        </span>
                      </div>
                    </button>
                  )}

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 6 }}>
                    <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--md-sys-color-primary)' }}>
                      {item.category_name}
                    </span>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        padding: '3px 9px',
                        borderRadius: 'var(--md-sys-shape-full)',
                        backgroundColor: item.is_available
                          ? 'var(--md-sys-color-secondary-container)'
                          : 'var(--md-sys-color-error-container)',
                        color: item.is_available
                          ? 'var(--md-sys-color-on-secondary-container)'
                          : 'var(--md-sys-color-on-error-container)',
                      }}
                    >
                      {item.is_available ? 'Disponible' : 'Agotado'}
                    </span>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                    <h2 style={{ margin: '0 0 8px', fontSize: '1.08rem', fontWeight: 700 }}>{item.name}</h2>
                    <span className="font-mono" style={{ fontWeight: 700, fontSize: '1.05rem', color: 'var(--md-sys-color-primary)' }}>
                      ${item.price.toFixed(2)}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--md-sys-color-on-surface-variant)' }}>
                    {item.description}
                  </p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, paddingTop: 10, borderTop: '1px solid var(--md-sys-color-outline-variant)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
                    <Icon name="schedule" size={16} />
                    <span className="font-mono">{item.prep_time_minutes} min</span>
                  </span>

                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                    <button
                      type="button"
                      className="m3-btn m3-btn-outlined m3-btn-sm"
                      onClick={() => openQuickView(item)}
                    >
                      <Icon name="visibility" size={16} />
                      <span>Detalle</span>
                    </button>
                    {canManageAvailability && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-outlined m3-btn-sm"
                        disabled={isToggling}
                        onClick={() => void handleToggleAvailability(item)}
                      >
                        {isToggling ? 'Guardando…' : item.is_available ? 'Marcar agotado' : 'Reactivar'}
                      </button>
                    )}
                    {canTakeOrders && item.is_available && (
                      <button
                        type="button"
                        className="m3-btn m3-btn-tonal m3-btn-sm"
                        onClick={() => navigate(`/orders?add=${item.id}`)}
                      >
                        <Icon name="add_shopping_cart" size={16} />
                        <span>Comandar</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {quickViewItem && (
        <div
          className="m3-dialog-backdrop"
          onClick={() => setQuickViewItem(null)}
        >
          <div
            ref={modalSurfaceRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-view-title"
            className="m3-dialog-surface m3-panel-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--md-sys-color-primary)' }}>
                  {quickViewItem.category_name}
                </span>
                <span
                  style={{
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    padding: '3px 10px',
                    borderRadius: 'var(--md-sys-shape-full)',
                    backgroundColor: quickViewItem.is_available
                      ? 'var(--md-sys-color-secondary-container)'
                      : 'var(--md-sys-color-error-container)',
                    color: quickViewItem.is_available
                      ? 'var(--md-sys-color-on-secondary-container)'
                      : 'var(--md-sys-color-on-error-container)',
                  }}
                >
                  {quickViewItem.is_available ? 'Disponible' : 'Agotado'}
                </span>
              </div>
              <button
                ref={modalCloseBtnRef}
                type="button"
                className="m3-btn m3-btn-outlined m3-btn-sm"
                aria-label="Cerrar vista rápida"
                style={{ minHeight: 34, width: 34, padding: 0 }}
                onClick={() => setQuickViewItem(null)}
              >
                <Icon name="close" size={18} />
              </button>
            </div>

            {(() => {
              const cover = getDishImageUrl(quickViewItem);
              const clip = getDishClipUrl(quickViewItem);
              const reduced =
                typeof window !== 'undefined' &&
                window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              const useVideo = Boolean(clip && !reduced && !failedClips.has(clip));
              return cover ? (
                <div className="dish-media-frame" style={{ aspectRatio: '16 / 9' }}>
                  {useVideo && clip ? (
                    <video
                      src={clip}
                      poster={cover}
                      autoPlay
                      loop
                      muted
                      playsInline
                      style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                      onError={() => markClipFailed(clip)}
                    />
                  ) : (
                    <img src={cover} alt={quickViewItem.name} />
                  )}
                </div>
              ) : null;
            })()}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
              <h2 id="quick-view-title" className="font-display" style={{ margin: 0, fontSize: '1.55rem', fontWeight: 500 }}>
                {quickViewItem.name}
              </h2>
              <span className="font-mono" style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--md-sys-color-primary)', flexShrink: 0 }}>
                ${quickViewItem.price.toFixed(2)}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '0.94rem', lineHeight: 1.6, color: 'var(--md-sys-color-on-surface-variant)' }}>
              {quickViewItem.description}
            </p>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap', fontSize: '0.84rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Icon name="schedule" size={17} />
                Tiempo estimado: <strong className="font-mono">{quickViewItem.prep_time_minutes} min</strong>
              </span>
              {quickViewItem.is_featured && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--md-sys-color-primary)' }}>
                  <Icon name="star" filled size={16} />
                  Especialidad de la casa
                </span>
              )}
            </div>

            {canTakeOrders && quickViewItem.is_available && (
              <div
                style={{
                  paddingTop: 14,
                  borderTop: '1px solid var(--md-sys-color-outline-variant)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.86rem', fontWeight: 600 }}>Cantidad para comanda</span>
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="m3-btn m3-btn-outlined m3-btn-sm"
                      aria-label="Disminuir cantidad"
                      style={{ minHeight: 34, width: 34, padding: 0 }}
                      onClick={() => setQuickQty((q) => Math.max(1, q - 1))}
                    >
                      −
                    </button>
                    <span className="font-mono" style={{ minWidth: 24, textAlign: 'center', fontWeight: 700 }}>
                      {quickQty}
                    </span>
                    <button
                      type="button"
                      className="m3-btn m3-btn-outlined m3-btn-sm"
                      aria-label="Aumentar cantidad"
                      disabled={quickQty >= 50}
                      style={{ minHeight: 34, width: 34, padding: 0 }}
                      onClick={() => setQuickQty((q) => Math.min(50, q + 1))}
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="m3-field">
                  <label className="m3-label" htmlFor="quick-note">Nota para cocina (opcional)</label>
                  <input
                    id="quick-note"
                    type="text"
                    className="m3-input"
                    placeholder="Ej. Sin cebolla, bien dorado, salsa aparte…"
                    value={quickNote}
                    maxLength={255}
                    onChange={(e) => setQuickNote(e.target.value)}
                  />
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, flexWrap: 'wrap', paddingTop: 6 }}>
              {canManageAvailability && (
                <button
                  type="button"
                  className="m3-btn m3-btn-outlined m3-btn-sm"
                  disabled={pendingToggleIds.has(quickViewItem.id)}
                  onClick={() => void handleToggleAvailability(quickViewItem)}
                >
                  {pendingToggleIds.has(quickViewItem.id)
                    ? 'Guardando…'
                    : quickViewItem.is_available
                      ? 'Marcar agotado'
                      : 'Reactivar'}
                </button>
              )}

              {canTakeOrders && quickViewItem.is_available ? (
                <button
                  type="button"
                  className="m3-btn m3-btn-primary"
                  onClick={() => {
                    const qs = new URLSearchParams({ add: String(quickViewItem.id), qty: String(quickQty) });
                    if (quickNote.trim()) qs.set('note', quickNote.trim());
                    setQuickViewItem(null);
                    navigate(`/orders?${qs.toString()}`);
                  }}
                >
                  <Icon name="add_shopping_cart" size={18} />
                  <span>
                    Comandar ×{quickQty} · ${(quickViewItem.price * quickQty).toFixed(2)}
                  </span>
                </button>
              ) : !quickViewItem.is_available ? (
                <span style={{ fontSize: '0.86rem', color: 'var(--md-sys-color-error)', fontWeight: 600 }}>
                  Este platillo figura temporalmente agotado.
                </span>
              ) : (
                <button
                  type="button"
                  className="m3-btn m3-btn-tonal"
                  onClick={() => {
                    setQuickViewItem(null);
                    navigate('/login');
                  }}
                >
                  <Icon name="login" size={18} />
                  <span>Iniciar sesión para ordenar</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
