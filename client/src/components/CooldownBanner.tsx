import { useRateLimitCooldown } from '../hooks/useRateLimitCooldown';
import { Icon } from './Icon';

export function CooldownBanner() {
  const { secondsLeft, isCoolingDown } = useRateLimitCooldown();

  if (!isCoolingDown) return null;

  return (
    <div className="cooldown-banner" role="status" aria-live="polite">
      <Icon name="hourglass_top" size={18} />
      <span>
        Límite temporal de solicitudes alcanzado. Espera{' '}
        <strong className="font-mono tabular-nums">{secondsLeft}s</strong> antes de reintentar.
      </span>
    </div>
  );
}
