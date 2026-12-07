import { useCallback, useEffect, useState } from 'react';
import { subscribeRateLimit } from '../api/client';

export function useRateLimitCooldown() {
  const [secondsLeft, setSecondsLeft] = useState(0);

  const triggerCooldown = useCallback((seconds: number) => {
    const clean = Math.max(1, Math.ceil(seconds));
    setSecondsLeft((prev) => Math.max(prev, clean));
  }, []);

  useEffect(() => {
    return subscribeRateLimit((seconds) => {
      triggerCooldown(seconds);
    });
  }, [triggerCooldown]);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [secondsLeft > 0]);

  return {
    secondsLeft,
    isCoolingDown: secondsLeft > 0,
    triggerCooldown,
  };
}
