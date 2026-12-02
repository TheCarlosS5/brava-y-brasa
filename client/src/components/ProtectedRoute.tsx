import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { Icon } from './Icon';

interface ProtectedRouteProps {
  roles?: UserRole[];
  children: ReactNode;
}

export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center', color: 'var(--md-sys-color-on-surface-variant)' }}>
        Verificando sesión…
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return (
      <div className="m3-card-elevated" style={{ maxWidth: 520, margin: '48px auto', padding: 32, textAlign: 'center' }}>
        <Icon name="lock" filled size={36} style={{ color: 'var(--md-sys-color-tertiary)' }} />
        <h2 className="font-display" style={{ margin: '12px 0 8px' }}>Acceso restringido</h2>
        <p style={{ margin: 0, color: 'var(--md-sys-color-on-surface-variant)' }}>
          Tu sesión actual ({user.role}) no tiene permiso para operar este módulo. Inicia sesión con otro rol o vuelve al menú.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
