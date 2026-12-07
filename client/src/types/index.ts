export type UserRole = 'admin' | 'waiter' | 'kitchen';

export interface User {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
}

export type VideoKey = 'entrada' | 'pizza' | 'pasta' | 'burger' | 'dessert' | 'bebida';

export interface MenuItem {
  id: number;
  category_id: number;
  category_name: string;
  category_slug: string;
  name: string;
  description: string;
  price: number;
  prep_time_minutes: number;
  is_available: boolean;
  is_featured: boolean;
  video_key: VideoKey | null;
  image_url: string | null;
  updated_at: string;
}

export type TableStatus = 'available' | 'occupied' | 'reserved' | 'cleaning';
export type TableZone = 'Salón Principal' | 'Terraza' | 'Barra';

export interface RestaurantTable {
  id: number;
  table_number: string;
  capacity: number;
  zone: TableZone;
  status: TableStatus;
  active_orders_count: number;
  active_balance: number;
}

export type OrderStatus = 'pending' | 'preparing' | 'ready' | 'served' | 'cancelled';
export type OrderItemStatus = 'queued' | 'cooking' | 'ready';

export interface OrderItem {
  id: number;
  order_id: number;
  menu_item_id: number;
  item_name: string;
  prep_time_minutes: number;
  video_key: VideoKey | null;
  quantity: number;
  unit_price: number;
  notes: string | null;
  item_status: OrderItemStatus;
}

export interface Order {
  id: number;
  table_id: number;
  table_number: string;
  zone: TableZone;
  waiter_id: number | null;
  waiter_name: string | null;
  status: OrderStatus;
  customer_notes: string | null;
  subtotal: number;
  tax: number;
  total: number;
  created_at: string;
  updated_at: string;
  elapsed_seconds: number;
  estimated_prep_minutes: number;
  items: OrderItem[];
}

export interface AuthConfigResponse {
  ok?: boolean;
  demoLoginEnabled: boolean;
  taxRate?: number;
}

export interface SseTicketResponse {
  ok?: boolean;
  ticket: string;
  expiresIn: number;
}

export interface UpdateTablePayload {
  table_number: string;
  capacity: number;
  zone: TableZone;
  status: TableStatus;
}

export interface AdminSummary {
  kpis: {
    total_orders_today: number;
    served_orders_today: number;
    active_orders: number;
    cancelled_orders_today: number;
    revenue_today: number;
    avg_ticket: number;
    avg_prep_minutes: number;
  };
  tables: {
    total_tables: number;
    available_tables: number;
    occupied_tables: number;
  };
  top_dishes: Array<{
    id: number;
    name: string;
    category_name: string;
    units_sold: number;
    revenue: number;
  }>;
  recent_history: Array<{
    id: number;
    order_id: number;
    table_number: string;
    from_status: OrderStatus | null;
    to_status: OrderStatus;
    actor_name: string | null;
    actor_role: UserRole | null;
    note: string | null;
    changed_at: string;
  }>;
}
