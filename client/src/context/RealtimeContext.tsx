import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api, API_BASE_URL, ApiError } from '../api/client';
import { useAuth } from './AuthContext';

export type RealtimeEventType = 'order.created' | 'order.updated' | 'table.updated' | 'menu.updated';
type Listener = (event: RealtimeEventType, payload: unknown) => void;

interface RealtimeContextValue {
  connected: boolean;
  reconnectCount: number;
  subscribe: (event: RealtimeEventType, listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

const REALTIME_EVENTS: RealtimeEventType[] = [
  'order.created',
  'order.updated',
  'table.updated',
  'menu.updated',
];

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [connected, setConnected] = useState(false);
  const [reconnectCount, setReconnectCount] = useState(0);
  const listenersRef = useRef<Map<RealtimeEventType, Set<Listener>>>(new Map());
  const hasConnectedOnceRef = useRef(false);

  useEffect(() => {
    if (!token) {
      setConnected(false);
      hasConnectedOnceRef.current = false;
      return;
    }

    let cancelled = false;
    let source: EventSource | null = null;
    let retryTimer: number | null = null;
    let attempt = 0;

    const scheduleReconnect = (explicitDelayMs?: number) => {
      if (cancelled) return;
      const backoff = explicitDelayMs ?? Math.min(15000, 1000 * Math.pow(2, attempt));
      attempt += 1;
      retryTimer = window.setTimeout(() => {
        void connect();
      }, backoff);
    };

    const connect = async () => {
      if (cancelled) return;
      try {
        const { ticket } = await api.createSseTicket();
        if (cancelled) return;

        source = new EventSource(`${API_BASE_URL}/events?ticket=${encodeURIComponent(ticket)}`);

        const markConnected = () => {
          if (cancelled) return;
          attempt = 0;
          setConnected(true);
          if (hasConnectedOnceRef.current) {
            setReconnectCount((c) => c + 1);
          } else {
            hasConnectedOnceRef.current = true;
          }
        };

        source.addEventListener('connected', markConnected);
        source.onopen = markConnected;

        source.onerror = () => {
          if (cancelled) return;
          setConnected(false);
          source?.close();
          source = null;
          scheduleReconnect();
        };

        REALTIME_EVENTS.forEach((evt) => {
          source?.addEventListener(evt, (e) => {
            let data: unknown = null;
            try {
              data = JSON.parse((e as MessageEvent).data);
            } catch {
              data = null;
            }
            const subs = listenersRef.current.get(evt);
            subs?.forEach((cb) => cb(evt, data));
          });
        });
      } catch (err) {
        if (cancelled) return;
        setConnected(false);
        if (err instanceof ApiError && err.status === 401) {
          // Session invalid; stop reconnecting
          return;
        }
        const delayMs =
          err instanceof ApiError && err.status === 429 && err.retryAfterSeconds
            ? err.retryAfterSeconds * 1000
            : undefined;
        scheduleReconnect(delayMs);
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (retryTimer !== null) window.clearTimeout(retryTimer);
      source?.close();
      setConnected(false);
    };
  }, [token]);

  const subscribe = useCallback((event: RealtimeEventType, listener: Listener) => {
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set());
    }
    listenersRef.current.get(event)!.add(listener);
    return () => {
      listenersRef.current.get(event)?.delete(listener);
    };
  }, []);

  const value = useMemo<RealtimeContextValue>(
    () => ({ connected, reconnectCount, subscribe }),
    [connected, reconnectCount, subscribe]
  );

  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime(
  events: RealtimeEventType[],
  onEvent: (event: RealtimeEventType, payload: unknown) => void
) {
  const ctx = useContext(RealtimeContext);
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;
  const eventsKey = events.join(',');

  useEffect(() => {
    if (!ctx || !eventsKey) return;
    const eventList = eventsKey.split(',') as RealtimeEventType[];
    const unsubs = eventList.map((ev) =>
      ctx.subscribe(ev, (event, payload) => callbackRef.current(event, payload))
    );
    return () => {
      unsubs.forEach((u) => u());
    };
  }, [ctx, eventsKey]);

  return {
    connected: ctx?.connected ?? false,
    reconnectCount: ctx?.reconnectCount ?? 0,
  };
}

export function useDebouncedCallback<T extends (...args: never[]) => void>(
  callback: T,
  delayMs = 300
): (...args: Parameters<T>) => void {
  const callbackRef = useRef(callback);
  callbackRef.current = callback;
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  return useCallback(
    (...args: Parameters<T>) => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        callbackRef.current(...args);
      }, delayMs);
    },
    [delayMs]
  );
}
