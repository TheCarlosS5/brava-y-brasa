import type {
  AdminSummary,
  AuthConfigResponse,
  Category,
  MenuItem,
  Order,
  OrderItemStatus,
  OrderStatus,
  RestaurantTable,
  SseTicketResponse,
  TableStatus,
  TableZone,
  UpdateTablePayload,
  User,
  VideoKey,
} from '../types';

const TOKEN_KEY = 'brava_brasa_jwt';
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') || '/api';

export class ApiError extends Error {
  status: number;
  details?: Array<{ field: string; message: string }>;
  retryAfterSeconds?: number;

  constructor(
    message: string,
    status: number,
    details?: Array<{ field: string; message: string }>,
    retryAfterSeconds?: number
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// Global 429 rate-limit pub/sub
type RateLimitListener = (retryAfterSeconds: number) => void;
const rateLimitListeners = new Set<RateLimitListener>();

export function subscribeRateLimit(listener: RateLimitListener): () => void {
  rateLimitListeners.add(listener);
  return () => {
    rateLimitListeners.delete(listener);
  };
}

function emitRateLimit(seconds: number) {
  rateLimitListeners.forEach((cb) => cb(seconds));
}

// Global 401 unauthorized handler
type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function registerUnauthorizedHandler(handler: UnauthorizedHandler | null): () => void {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

function parseRetryAfter(res: Response, json: Record<string, unknown>): number | undefined {
  if (typeof json.retryAfter === 'number' && Number.isFinite(json.retryAfter) && json.retryAfter > 0) {
    return Math.ceil(json.retryAfter);
  }
  const header = res.headers.get('Retry-After');
  if (!header) return undefined;
  const asNumber = Number(header);
  if (Number.isFinite(asNumber) && asNumber > 0) {
    return Math.ceil(asNumber);
  }
  const asDate = Date.parse(header);
  if (!Number.isNaN(asDate)) {
    const diffSec = Math.ceil((asDate - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : 1;
  }
  return undefined;
}

function createRequestSignal(callerSignal?: AbortSignal | null, timeoutMs = 15000): {
  signal: AbortSignal;
  cleanup: () => void;
} {
  const timeoutSignal =
    typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function'
      ? AbortSignal.timeout(timeoutMs)
      : null;

  if (timeoutSignal && typeof (AbortSignal as unknown as { any?: (s: AbortSignal[]) => AbortSignal }).any === 'function') {
    const signals = callerSignal ? [callerSignal, timeoutSignal] : [timeoutSignal];
    return {
      signal: (AbortSignal as unknown as { any: (s: AbortSignal[]) => AbortSignal }).any(signals),
      cleanup: () => {},
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Timeout', 'TimeoutError')), timeoutMs);
  const onCallerAbort = () => controller.abort(callerSignal?.reason);
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort(callerSignal.reason);
    } else {
      callerSignal.addEventListener('abort', onCallerAbort, { once: true });
    }
  }
  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (callerSignal) callerSignal.removeEventListener('abort', onCallerAbort);
    },
  };
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const { signal, cleanup } = createRequestSignal(options.signal, 15000);
  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, { ...options, headers, signal });
  } catch (err) {
    cleanup();
    if (err instanceof DOMException && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      const isUserAbort = options.signal?.aborted;
      throw new ApiError(
        isUserAbort ? 'Solicitud cancelada' : 'Tiempo de espera agotado al conectar con el servidor',
        isUserAbort ? 0 : 408
      );
    }
    throw new ApiError('No se pudo conectar con el servidor. Verifica tu conexión.', 0);
  }
  cleanup();

  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;

  if (res.status === 429) {
    const retryAfter = parseRetryAfter(res, json) ?? 30;
    emitRateLimit(retryAfter);
    throw new ApiError(
      (typeof json.error === 'string' && json.error) ||
        `Demasiadas solicitudes. Intenta de nuevo en ${retryAfter}s.`,
      429,
      Array.isArray(json.details) ? (json.details as Array<{ field: string; message: string }>) : undefined,
      retryAfter
    );
  }

  if (res.status === 401 && token && !path.startsWith('/auth/login')) {
    unauthorizedHandler?.();
  }

  if (!res.ok || json.ok === false) {
    throw new ApiError(
      (typeof json.error === 'string' && json.error) || `Error HTTP ${res.status}`,
      res.status,
      Array.isArray(json.details) ? (json.details as Array<{ field: string; message: string }>) : undefined
    );
  }
  return json as T;
}

export const api = {
  // Auth
  getAuthConfig: () => apiFetch<AuthConfigResponse>('/auth/config'),
  authConfig: () => apiFetch<AuthConfigResponse>('/auth/config'),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<{ user: User }>('/auth/me'),
  createSseTicket: () =>
    apiFetch<SseTicketResponse>('/auth/sse-ticket', {
      method: 'POST',
    }),

  // Menu & Categories
  getCategories: (includeInactive = false) =>
    apiFetch<{ categories: Category[] }>(`/menu/categories?includeInactive=${includeInactive}`),
  createCategory: (payload: { name: string; description?: string | null; display_order: number; is_active: boolean }) =>
    apiFetch<{ category: Category }>('/menu/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateCategory: (
    id: number,
    payload: { name: string; description?: string | null; display_order: number; is_active: boolean }
  ) =>
    apiFetch<{ category: Category }>(`/menu/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  deleteCategory: (id: number) => apiFetch<{ deleted: boolean }>(`/menu/categories/${id}`, { method: 'DELETE' }),
  getMenu: (params?: { categoryId?: number; availableOnly?: boolean; search?: string }) => {
    const qs = new URLSearchParams();
    if (params?.categoryId) qs.set('categoryId', String(params.categoryId));
    if (params?.availableOnly) qs.set('availableOnly', 'true');
    if (params?.search) qs.set('search', params.search);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ items: MenuItem[] }>(`/menu${suffix}`);
  },
  createMenuItem: (payload: {
    category_id: number;
    name: string;
    description: string;
    price: number;
    prep_time_minutes: number;
    is_available: boolean;
    is_featured: boolean;
    video_key?: VideoKey | null;
    image_url?: string | null;
  }) =>
    apiFetch<{ item: MenuItem }>('/menu', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateMenuItem: (
    id: number,
    payload: {
      category_id: number;
      name: string;
      description: string;
      price: number;
      prep_time_minutes: number;
      is_available: boolean;
      is_featured: boolean;
      video_key?: VideoKey | null;
      image_url?: string | null;
    }
  ) =>
    apiFetch<{ item: MenuItem }>(`/menu/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  toggleMenuAvailability: (id: number, is_available: boolean) =>
    apiFetch<{ item: MenuItem }>(`/menu/${id}/availability`, {
      method: 'PATCH',
      body: JSON.stringify({ is_available }),
    }),
  deleteMenuItem: (id: number) => apiFetch<{ deleted: boolean }>(`/menu/${id}`, { method: 'DELETE' }),

  // Tables
  getTables: () => apiFetch<{ tables: RestaurantTable[] }>('/tables'),
  createTable: (payload: { table_number: string; capacity: number; zone: TableZone; status: TableStatus }) =>
    apiFetch<{ table: RestaurantTable }>('/tables', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  updateTable: (id: number, payload: UpdateTablePayload) =>
    apiFetch<{ table: RestaurantTable }>(`/tables/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  updateTableStatus: (id: number, status: TableStatus) =>
    apiFetch<{ table: RestaurantTable }>(`/tables/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteTable: (id: number) => apiFetch<{ deleted: boolean }>(`/tables/${id}`, { method: 'DELETE' }),

  // Orders & Kitchen
  getOrders: (params?: { status?: OrderStatus; tableId?: number; limit?: number; offset?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.tableId) qs.set('tableId', String(params.tableId));
    if (params?.limit) qs.set('limit', String(params.limit));
    if (params?.offset) qs.set('offset', String(params.offset));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ orders: Order[]; total?: number }>(`/orders${suffix}`);
  },
  getKitchenQueue: () => apiFetch<{ queue: Order[] }>('/orders/kitchen/queue'),
  createOrder: (
    payload: {
      table_id: number;
      customer_notes?: string | null;
      items: Array<{ menu_item_id: number; quantity: number; notes?: string | null }>;
    },
    idempotencyKey?: string
  ) =>
    apiFetch<{ order: Order }>('/orders', {
      method: 'POST',
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
      body: JSON.stringify(payload),
    }),
  updateOrderStatus: (id: number, status: OrderStatus, note?: string) =>
    apiFetch<{ order: Order }>(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, note }),
    }),
  updateOrderItemStatus: (orderId: number, itemId: number, item_status: OrderItemStatus) =>
    apiFetch<{ order: Order }>(`/orders/${orderId}/items/${itemId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ item_status }),
    }),

  // Admin
  getAdminSummary: () => apiFetch<AdminSummary>('/admin/summary'),
};
