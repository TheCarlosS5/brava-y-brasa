import type {
  AdminSummary,
  Category,
  MenuItem,
  Order,
  OrderItemStatus,
  OrderStatus,
  RestaurantTable,
  TableStatus,
  TableZone,
  User,
  VideoKey,
} from '../types';

const TOKEN_KEY = 'brava_brasa_jwt';

export class ApiError extends Error {
  status: number;
  details?: Array<{ field: string; message: string }>;

  constructor(message: string, status: number, details?: Array<{ field: string; message: string }>) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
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

  const res = await fetch(`/api${path}`, { ...options, headers });
  const json = await res.json().catch(() => ({}));

  if (!res.ok || json.ok === false) {
    throw new ApiError(json.error || `Error HTTP ${res.status}`, res.status, json.details);
  }
  return json as T;
}

export const api = {
  // Auth
  authConfig: () => apiFetch<{ demoLoginEnabled: boolean }>('/auth/config'),
  login: (email: string, password: string) =>
    apiFetch<{ token: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),
  me: () => apiFetch<{ user: User }>('/auth/me'),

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
  updateTableStatus: (id: number, status: TableStatus) =>
    apiFetch<{ table: RestaurantTable }>(`/tables/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
  deleteTable: (id: number) => apiFetch<{ deleted: boolean }>(`/tables/${id}`, { method: 'DELETE' }),

  // Orders & Kitchen
  getOrders: (params?: { status?: OrderStatus; tableId?: number }) => {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.tableId) qs.set('tableId', String(params.tableId));
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ orders: Order[] }>(`/orders${suffix}`);
  },
  getKitchenQueue: () => apiFetch<{ queue: Order[] }>('/orders/kitchen/queue'),
  createOrder: (payload: {
    table_id: number;
    customer_notes?: string | null;
    items: Array<{ menu_item_id: number; quantity: number; notes?: string | null }>;
  }) =>
    apiFetch<{ order: Order }>('/orders', {
      method: 'POST',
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
