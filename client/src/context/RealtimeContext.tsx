import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useAuth } from './AuthContext';

export type RealtimeEventType = 'order.created' | 'order.updated' | 'table.updated' | 'menu.updated';
type Listener = (payload: unknown) => void;

interface RealtimeContextValue {
  connected: boolean;
  subscribe: (event: RealtimeEventType, listener: Listener) => () => void;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const [connected, setConnected] = useState(false);
  const listenersRef = useRef<Map<RealtimeEventType, Set<Listener>>>(new Map());

  useEffect(() => {
    if (!token) {
      setConnected(false);
      return;
    }

    const source = new EventSource(`/api/events?token=${encodeURIComponent(token)}`);

    source.addEventListener('connected', () => setConnected(true));
    source.onopen = () => setConnected(true);
    source.onerror = () => setConnected(false);

    const events: RealtimeEventType[] = [
      'order.created',
      'order.updated',
      'table.updated',
      'menu.updated',
    ];

    events.forEach((evt) => {
      source.addEventListener(evt, (e) => {
        let data: unknown = null;
        try {
          data = JSON.parse((e as MessageEvent).data);
        } catch {
          data = null;
        }
        const subs = listenersRef.current.get(evt);
        subs?.forEach((cb) => cb(data));
      });
    });

    return () => {
      source.close();
      setConnected(false);
    };
  }, [token]);

  const subscribe = (event: RealtimeEventType, listener: Listener) => {
    if (!listenersRef.current.has(event)) {
      listenersRef.current.set(event, new Set());
    }
    listenersRef.current.get(event)!.add(listener);
    return () => {
      listenersRef.current.get(event)?.delete(listener);
    };
  };

  return (
    <RealtimeContext.Provider value={{ connected, subscribe }}>
      {children}
    </RealtimeContext.Provider>
  );
}

export function useRealtime(events: RealtimeEventType[], onEvent: (event: RealtimeEventType) => void) {
  const ctx = useContext(RealtimeContext);
  const callbackRef = useRef(onEvent);
  callbackRef.current = onEvent;

  useEffect(() => {
    if (!ctx) return;
    const unsubs = events.map((ev) => ctx.subscribe(ev, () => callbackRef.current(ev)));
    return () => {
      unsubs.forEach((u) => u());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, events.join(',')]);

  return { connected: ctx?.connected ?? false };
}
