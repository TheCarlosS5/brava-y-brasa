import type { ReactNode } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { Icon } from './Icon';

interface ProtectedRouteProps {
  roles?: UserRole[];
  children: ReactNode;
}

const ROLE_NAMES: Record<UserRole, string> = {
  admin: 'Administrador',
  waiter: 'Mesero',
  kitchen: 'Cocina',
};

export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, loading, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
        Verificando sesión…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: `${location.pathname}${location.search}` }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="m3-card-elevated" style={{ maxWidth: 520, margin: '48px auto', padding: 32, textAlign: 'center' }}>
        <Icon name="lock" filled size={36} style={{ color: 'var(--md-sys-color-tertiary)' }} />
        <h2 className="font-display" style={{ margin: '12px 0 8px' }}>Acceso restringido</h2>
        <p style={{ margin: '0 0 22px', color: 'var(--md-sys-color-on-surface-variant)', lineHeight: 1.5 }}>
          Tu sesión actual ({ROLE_NAMES[user.role]}) no tiene permiso para operar este módulo. Inicia sesión con otro rol o vuelve al menú.
        </p>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 }}>
          <Link to="/menu" className="m3-btn m3-btn-tonal">
            <Icon name="restaurant_menu" size={18} />
            <span>Volver al menú</span>
          </Link>
          <button
            type="button"
            className="m3-btn m3-btn-outlined"
            onClick={() => {
              logout();
              navigate('/login', { state: { from: `${location.pathname}${location.search}` } });
            }}
          >
            <Icon name="switch_account" size={18} />
            <span>Cambiar de cuenta</span>
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
