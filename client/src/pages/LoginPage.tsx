import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useAuth } from '../context/AuthContext';
import { api, ApiError } from '../api/client';
import { useRateLimitCooldown } from '../hooks/useRateLimitCooldown';
import { useToast } from '../components/ToastProvider';
import { Icon } from '../components/Icon';
import type { UserRole } from '../types';

const loginFormSchema = z.object({
  email: z.string().trim().email('Ingresa un correo válido'),
  password: z.string().min(4, 'Mínimo 4 caracteres'),
});

const DEMO_ACCOUNTS: Array<{
  role: UserRole;
  title: string;
  name: string;
  email: string;
  icon: string;
  route: string;
}> = [
  {
    role: 'admin',
    title: 'Administración',
    name: 'Valeria Mendoza',
    email: 'admin@restaurante.local',
    icon: 'monitoring',
    route: '/admin',
  },
  {
    role: 'waiter',
    title: 'Mesero / Pedidos',
    name: 'Mateo Ríos',
    email: 'mesero@restaurante.local',
    icon: 'table_restaurant',
    route: '/orders',
  },
  {
    role: 'kitchen',
    title: 'Cocina (KDS)',
    name: 'Chef Elena Vargas',
    email: 'cocina@restaurante.local',
    icon: 'skillet',
    route: '/kitchen',
  },
];

function isRouteAllowedForRole(targetPath: string | undefined, role: UserRole): boolean {
  if (!targetPath || !targetPath.startsWith('/')) return false;
  const pathname = targetPath.split('?')[0].split('#')[0];
  if (pathname === '/login') return false;
  if (pathname.startsWith('/admin')) return role === 'admin';
  if (pathname.startsWith('/orders')) return role === 'admin' || role === 'waiter';
  if (pathname.startsWith('/kitchen')) return role === 'admin' || role === 'kitchen';
  return pathname === '/' || pathname === '/menu';
}

export function LoginPage() {
  const { login } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { secondsLeft, isCoolingDown, triggerCooldown } = useRateLimitCooldown();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({});
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [demoEnabled, setDemoEnabled] = useState(false);

  useEffect(() => {
    api
      .getAuthConfig()
      .then((res) => setDemoEnabled(res.demoLoginEnabled))
      .catch(() => setDemoEnabled(false));
  }, []);

  const from = (location.state as { from?: string } | null)?.from;

  const performLogin = async (targetEmail: string, targetPassword: string, fallbackRoute?: string) => {
    if (submittingRef.current || submitting || isCoolingDown) return;

    const parsed = loginFormSchema.safeParse({ email: targetEmail, password: targetPassword });
    if (!parsed.success) {
      const nextErr: { email?: string; password?: string } = {};
      parsed.error.issues.forEach((i) => {
        if (i.path[0] === 'email') nextErr.email = i.message;
        if (i.path[0] === 'password') nextErr.password = i.message;
      });
      setErrors(nextErr);
      return;
    }

    submittingRef.current = true;
    setErrors({});
    setSubmitting(true);
    try {
      const user = await login(parsed.data.email, parsed.data.password);
      notify(`Bienvenido, ${user.name}`, 'success');
      const roleHome = user.role === 'kitchen' ? '/kitchen' : user.role === 'waiter' ? '/orders' : '/admin';
      const destination = isRouteAllowedForRole(from, user.role)
        ? from!
        : fallbackRoute && isRouteAllowedForRole(fallbackRoute, user.role)
          ? fallbackRoute
          : roleHome;
      navigate(destination, { replace: true });
    } catch (err) {
      if (err instanceof ApiError && err.status === 429 && err.retryAfterSeconds) {
        triggerCooldown(err.retryAfterSeconds);
      }
      const msg = err instanceof ApiError ? err.message : 'No se pudo iniciar sesión';
      setErrors({ form: msg });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void performLogin(email, password);
  };

  const isDisabled = submitting || isCoolingDown;

  return (
    <div
      style={{
        maxWidth: demoEnabled ? 960 : 500,
        margin: '24px auto',
        display: 'grid',
        gridTemplateColumns: demoEnabled ? 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))' : 'minmax(0, 1fr)',
        gap: 24,
        alignItems: 'stretch',
      }}
    >
      <section className="m3-card-elevated" style={{ minWidth: 0, padding: 28, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 20 }}>
        <div>
          <h1 className="font-display" style={{ margin: '0 0 8px', fontSize: '2rem', fontWeight: 500 }}>
            Acceso de Personal
          </h1>
          <p style={{ margin: '0 0 22px', color: 'var(--md-sys-color-on-surface-variant)', lineHeight: 1.5 }}>
            Inicia sesión con tu cuenta de estación para operar mesas, comandas, cocina o administración.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }} noValidate>
            <div className="m3-field">
              <label className="m3-label" htmlFor="login-email">Correo electrónico</label>
              <input
                id="login-email"
                type="email"
                className="m3-input"
                placeholder="usuario@restaurante.local"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
              {errors.email && <span className="m3-field-error">{errors.email}</span>}
            </div>

            <div className="m3-field">
              <label className="m3-label" htmlFor="login-password">Contraseña</label>
              <input
                id="login-password"
                type="password"
                className="m3-input"
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              {errors.password && <span className="m3-field-error">{errors.password}</span>}
            </div>

            {errors.form && (
              <div
                role="alert"
                style={{
                  padding: '10px 14px',
                  borderRadius: 'var(--md-sys-shape-md)',
                  backgroundColor: 'var(--md-sys-color-error-container)',
                  color: 'var(--md-sys-color-on-error-container)',
                  fontSize: '0.86rem',
                  fontWeight: 600,
                }}
              >
                {errors.form}
              </div>
            )}

            <button type="submit" className="m3-btn m3-btn-primary" disabled={isDisabled}>
              <Icon name={isCoolingDown ? 'hourglass_top' : 'login'} size={18} />
              <span>
                {isCoolingDown
                  ? `Espera ${secondsLeft}s…`
                  : submitting
                    ? 'Verificando…'
                    : 'Entrar al sistema'}
              </span>
            </button>
          </form>
        </div>

        <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
          Autenticación protegida con JWT y contraseñas cifradas de extremo a extremo.
        </p>
      </section>

      {demoEnabled && (
        <section className="m3-card" style={{ minWidth: 0, padding: 28, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 className="font-display" style={{ margin: 0, fontSize: '1.35rem', fontWeight: 500 }}>
            Accesos Rápidos Demo
          </h2>
          <p style={{ margin: '0 0 6px', fontSize: '0.88rem', color: 'var(--md-sys-color-on-surface-variant)' }}>
            Entorno de evaluación local: prueba cada módulo con las cuentas de demostración (clave{' '}
            <span className="font-mono">123456</span>):
          </p>

          {DEMO_ACCOUNTS.map((acc) => (
            <button
              key={acc.role}
              type="button"
              className="m3-card"
              disabled={isDisabled}
              onClick={() => void performLogin(acc.email, '123456', acc.route)}
              style={{
                minWidth: 0,
                width: '100%',
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                textAlign: 'left',
                backgroundColor: 'var(--md-sys-color-surface-container)',
                color: 'var(--md-sys-color-on-surface)',
                transition: 'border-color 150ms var(--ease-ui-out), transform 150ms var(--ease-ui-out)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
                <span
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 'var(--md-sys-shape-md)',
                    backgroundColor: 'var(--md-sys-color-primary-container)',
                    color: 'var(--md-sys-color-on-primary-container)',
                    display: 'grid',
                    placeItems: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon name={acc.icon} filled size={20} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{acc.title}</div>
                  <div
                    style={{
                      fontSize: '0.82rem',
                      color: 'var(--md-sys-color-on-surface-variant)',
                      overflowWrap: 'anywhere',
                    }}
                  >
                    {acc.name} · <span className="font-mono">{acc.email}</span>
                  </div>
                </div>
              </div>
              <Icon name="arrow_forward" size={20} />
            </button>
          ))}
        </section>
      )}
    </div>
  );
}
