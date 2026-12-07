import { useMemo, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useRealtime } from '../context/RealtimeContext';
import { CooldownBanner } from './CooldownBanner';
import { Icon } from './Icon';
import type { UserRole } from '../types';
import './LayoutShell.css';

interface NavItem {
  to: string;
  label: string;
  icon: string;
  roles: readonly UserRole[] | null;
}

const NAV_ITEMS: NavItem[] = [
  { to: '/', label: 'Inicio', icon: 'auto_awesome_motion', roles: null },
  { to: '/menu', label: 'Menú', icon: 'restaurant_menu', roles: null },
  { to: '/orders', label: 'Pedidos', icon: 'table_restaurant', roles: ['admin', 'waiter'] },
  { to: '/kitchen', label: 'Cocina', icon: 'skillet', roles: ['admin', 'kitchen'] },
  { to: '/admin', label: 'Admin', icon: 'monitoring', roles: ['admin'] },
];

const ROLE_LABELS = {
  admin: 'Administración',
  waiter: 'Mesero',
  kitchen: 'Cocina',
};

export function LayoutShell({ children }: { children: ReactNode }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { connected } = useRealtime([], () => {});

  const visibleNavItems = useMemo(
    () =>
      NAV_ITEMS.filter((item) => {
        if (!item.roles) return true;
        return Boolean(user && item.roles.includes(user.role));
      }),
    [user]
  );

  const isShowcase = location.pathname === '/';

  const renderBottomNav = () => (
    <nav className="m3-bottom-nav" aria-label="Navegación móvil">
      {visibleNavItems.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.to === '/'}
          className={({ isActive }) => `m3-bottom-link ${isActive ? 'active' : ''}`}
        >
          {({ isActive }) => (
            <>
              <span className="m3-bottom-pill">
                <Icon name={item.icon} filled={isActive} size={20} />
              </span>
              <span>{item.label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  if (isShowcase) {
    return (
      <div style={{ minHeight: '100vh', backgroundColor: '#0d0c0a', color: '#f5efe6' }}>
        <header className="hero-floating-nav">
          <NavLink
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              textDecoration: 'none',
              color: '#f5efe6',
            }}
          >
            <span
              className="m3-brand-badge"
              style={{ width: 36, height: 36, borderRadius: 12, fontSize: '0.95rem' }}
            >
              BB
            </span>
            <span className="font-display" style={{ fontWeight: 600, fontSize: '1.05rem' }}>
              Brava &amp; Brasa
            </span>
          </NavLink>

          <nav className="hero-nav-links" aria-label="Navegación principal">
            {visibleNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `hero-nav-link ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {user ? (
              <button
                type="button"
                className="m3-btn m3-btn-tonal m3-btn-sm"
                onClick={() => navigate(user.role === 'kitchen' ? '/kitchen' : user.role === 'waiter' ? '/orders' : '/admin')}
              >
                <Icon name="person" size={16} />
                <span>{ROLE_LABELS[user.role]}</span>
              </button>
            ) : (
              <NavLink to="/login" className="m3-btn m3-btn-primary m3-btn-sm">
                <Icon name="login" size={16} />
                <span>Acceso Staff</span>
              </NavLink>
            )}
          </div>
        </header>

        <main>{children}</main>
        {renderBottomNav()}
      </div>
    );
  }

  return (
    <div className="app-shell">
      <aside className="m3-nav-rail" aria-label="Menú lateral">
        <div className="m3-rail-items">
          <NavLink to="/" className="m3-brand-badge" title="Brava & Brasa — Intro">
            BB
          </NavLink>

          <div style={{ height: 8 }} />

          {visibleNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `m3-rail-link ${isActive ? 'active' : ''}`}
            >
              {({ isActive }) => (
                <>
                  <span className="m3-rail-pill">
                    <Icon name={item.icon} filled={isActive} size={22} />
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </div>

        <div className="m3-rail-items">
          <button
            type="button"
            className="m3-btn m3-btn-outlined m3-btn-sm"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            aria-label="Cambiar tema claro u oscuro"
            style={{ width: 48, padding: 0, borderRadius: 'var(--md-sys-shape-lg)' }}
          >
            <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={20} />
          </button>

          {user ? (
            <button
              type="button"
              className="m3-btn m3-btn-tonal m3-btn-sm"
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Cerrar sesión"
              aria-label="Cerrar sesión"
              style={{ width: 48, padding: 0, borderRadius: 'var(--md-sys-shape-lg)' }}
            >
              <Icon name="logout" size={20} />
            </button>
          ) : (
            <NavLink
              to="/login"
              className="m3-btn m3-btn-primary m3-btn-sm"
              title="Iniciar sesión"
              aria-label="Iniciar sesión"
              style={{ width: 48, padding: 0, borderRadius: 'var(--md-sys-shape-lg)' }}
            >
              <Icon name="login" size={20} />
            </NavLink>
          )}
        </div>
      </aside>

      <div className="app-main">
        <header className="app-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <NavLink
              to="/"
              className="font-display"
              style={{
                textDecoration: 'none',
                color: 'var(--md-sys-color-on-surface)',
                fontWeight: 700,
                fontSize: '1.1rem',
              }}
            >
              Brava &amp; Brasa
            </NavLink>
            {user && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '4px 10px',
                  borderRadius: 'var(--md-sys-shape-full)',
                  backgroundColor: 'var(--md-sys-color-surface-container-high)',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  color: 'var(--md-sys-color-on-surface-variant)',
                  flexShrink: 0,
                }}
                title={connected ? 'Sincronización SSE en tiempo real activa' : 'Reconectando stream SSE'}
              >
                <span className={`live-dot ${connected ? '' : 'offline'}`} />
                <span className="live-text-label">{connected ? 'En vivo' : 'Reconectando…'}</span>
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <button
              type="button"
              className="m3-btn m3-btn-outlined m3-btn-sm topbar-mobile-only"
              onClick={toggleTheme}
              aria-label="Alternar tema"
              style={{ padding: '0 10px' }}
            >
              <Icon name={theme === 'dark' ? 'light_mode' : 'dark_mode'} size={18} />
            </button>

            {user ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <div
                  style={{
                    padding: '6px 10px',
                    borderRadius: 'var(--md-sys-shape-full)',
                    backgroundColor: 'var(--md-sys-color-surface-container-high)',
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                  }}
                >
                  <Icon name="badge" size={16} />
                  <span className="user-name-label">{user.name} ·</span>
                  <span style={{ color: 'var(--md-sys-color-primary)' }}>
                    {user.role === 'admin' ? 'Admin' : ROLE_LABELS[user.role]}
                  </span>
                </div>
                <button
                  type="button"
                  className="m3-btn m3-btn-outlined m3-btn-sm topbar-mobile-only"
                  aria-label="Cerrar sesión"
                  style={{ padding: '0 10px' }}
                  onClick={() => {
                    logout();
                    navigate('/login');
                  }}
                >
                  <Icon name="logout" size={16} />
                  <span className="logout-text-label">Salir</span>
                </button>
              </div>
            ) : (
              <NavLink to="/login" className="m3-btn m3-btn-primary m3-btn-sm topbar-mobile-only">
                <Icon name="login" size={16} />
                <span>Iniciar sesión</span>
              </NavLink>
            )}
          </div>
        </header>

        <main className="app-content">
          <CooldownBanner />
          {children}
        </main>
      </div>

      {renderBottomNav()}
    </div>
  );
}
