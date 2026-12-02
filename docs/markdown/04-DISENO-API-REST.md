# 04. Diseño de API REST y Tiempo Real (SSE)

**Base URL Desarrollo:** `http://localhost:4000/api` (o vía proxy de Vite en `http://localhost:5173/api`)  
**Formato:** JSON (`Content-Type: application/json`)  
**Autenticación:** Bearer JWT (`Authorization: Bearer <token>`)

---

## 1. Convenciones de Respuesta y Errores

### Éxito
Todas las respuestas devuelven `"ok": true` más el recurso correspondiente:
```json
{
  "ok": true,
  "items": [ ... ]
}
```

### Errores Estandarizados (`errorHandler.js` + `validate.js`)
| HTTP | Causa | Estructura JSON |
|---|---|---|
| `400` | Validación Zod fallida o platillo agotado / restricción `CHECK` MySQL | `{ "ok": false, "error": "Datos de entrada inválidos", "details": [{ "field": "...", "message": "..." }] }` |
| `401` | Sin cabecera `Authorization: Bearer` o token JWT inválido/expirado | `{ "ok": false, "error": "Autenticación requerida" }` |
| `403` | Rol autenticado sin permiso sobre el recurso | `{ "ok": false, "error": "Acceso denegado para el rol \"waiter\"" }` |
| `404` | Recurso o ruta inexistente | `{ "ok": false, "error": "Pedido no encontrado" }` |
| `409` | Transición de estado inválida, mesa en limpieza, mesa con órdenes activas o FK protegida | `{ "ok": false, "error": "..." }` |

---

## 2. Matriz de Permisos por Rol (RBAC)

| Recurso / Operación | Público | `waiter` | `kitchen` | `admin` |
|---|---|---|---|---|
| `GET /health` | Sí | Sí | Sí | Sí |
| `GET /events` *(requiere JWT válido en `Bearer` o `?token=`)* | No (`401`) | Sí | Sí | Sí |
| `GET /menu`, `GET /menu/categories` | Sí | Sí | Sí | Sí |
| `POST /auth/login`, `GET /auth/config`, `GET /auth/me` | Login/Config públicos | Sí | Sí | Sí |
| `GET /tables`, `GET /orders`, `GET /orders/kitchen/queue`, `GET /orders/:id` | No | Sí | Sí | Sí |
| `PATCH /menu/:id/availability` | No | No | Sí | Sí |
| `PATCH /tables/:id/status`, `POST /orders` | No | Sí | No | Sí |
| `PATCH /orders/:id/status` | No | `served` / `cancelled` | `preparing` / `ready` | Todos |
| `PATCH /orders/:orderId/items/:itemId/status` | No | No | Sí | Sí |
| `POST/PUT/DELETE` en `/menu`, `/menu/categories`, `/tables` y `GET /admin/summary` | No | No | No | Sí |

---

## 3. Catálogo de Endpoints

### 3.1 Salud del Sistema
- **`GET /api/health`** *(Público)*  
  Ejecuta `SELECT 1` contra el pool MySQL.  
  **Respuesta `200`:**
  ```json
  { "ok": true, "db": "connected", "ts": "2026-11-30T21:00:00.000Z" }
  ```

### 3.2 Autenticación (`/api/auth`)
- **`GET /api/auth/config`** *(Público)*  
  Devuelve `{ "ok": true, "demoLoginEnabled": true | false }` según `ALLOW_DEMO_LOGIN` (en producción `false` por defecto salvo habilitación explícita).
- **`POST /api/auth/login`** *(Público)*  
  **Body Zod (`loginSchema`):** `{ "email": "string (email)", "password": "string (min 4)" }`  
  **Respuesta `200`:** devuelve `{ "ok": true, "token": "<jwt>", "user": { id, name, email, role } }`.
- **`GET /api/auth/me`** *(Requiere JWT)*  
  Devuelve el perfil actualizado del usuario autenticado.

### 3.3 Menú y Categorías (`/api/menu`)
- **`GET /api/menu/categories?includeInactive=true|false`** *(Público)*  
  Lista categorías ordenadas por `display_order ASC`.
- **`GET /api/menu?categoryId=&availableOnly=true|false&search=`** *(Público)*  
  Lista platillos hidratados con `category_name`, `category_slug`, `is_available` y `is_featured` booleanos.
- **`POST /api/menu/categories`** *(Rol `admin`, HTTP `201`)*  
  **Body (`categorySchema`):** `{ name (2..80), description? (max 240), display_order (0..999), is_active? }`
- **`PUT /api/menu/categories/:id`** *(Rol `admin`)*  
  Actualiza categoría existente (`validateParams(idParamSchema)` + `categorySchema`).
- **`DELETE /api/menu/categories/:id`** *(Rol `admin`)*  
  Elimina la categoría si no tiene platillos asociados (`menu_items`); de lo contrario responde `409 Conflict`.
- **`POST /api/menu`** *(Rol `admin`, HTTP `201`)*  
  **Body (`menuItemSchema`):**
  ```json
  {
    "category_id": 1,
    "name": "Pizza Diavola",
    "description": "Pomodoro San Marzano, salami picante y albahaca.",
    "price": 19.99,
    "prep_time_minutes": 14,
    "is_available": true,
    "is_featured": false,
    "video_key": "pizza",
    "image_url": "/media/dishes/pizza-margherita.webp"
  }
  ```
  *Reglas Zod:* `price > 0` con tolerancia exacta a 2 decimales (ej. `19.99`) y tope `9999.99`; `prep_time_minutes` entero entre `1` y `180`; `video_key` opcional en `['entrada','pizza','pasta','burger','dessert','bebida']`.
- **`PUT /api/menu/:id`** *(Rol `admin`)*  
  Actualiza un platillo por ID y difunde evento SSE `menu.updated`.
- **`PATCH /api/menu/:id/availability`** *(Roles `admin`, `kitchen`)*  
  **Body (`menuAvailabilitySchema`):** `{ "is_available": false }`
- **`DELETE /api/menu/:id`** *(Rol `admin`)*  
  Elimina el platillo si no tiene referencias en `order_items`; de lo contrario responde `409 Conflict`.

### 3.4 Mesas (`/api/tables`)
- **`GET /api/tables`** *(Requiere JWT)*  
  Devuelve todas las mesas ordenadas por `zone`, `table_number`, incluyendo `active_orders_count` y `active_balance`.
- **`POST /api/tables`** *(Rol `admin`, HTTP `201`)*  
  **Body (`tableSchema`):** `{ "table_number": "M-06", "capacity": 4, "zone": "Salón Principal", "status": "available" }`
- **`PUT /api/tables/:id`** *(Rol `admin`)*  
  Edita código, capacidad (`1..20`), zona (`Salón Principal`, `Terraza`, `Barra`) y estado aplicando la misma guardia de órdenes activas (`409` si intenta pasar a `available`/`cleaning` con pedidos abiertos).
- **`PATCH /api/tables/:id/status`** *(Roles `admin`, `waiter`)*  
  **Body (`tableStatusSchema`):** `{ "status": "available" | "occupied" | "reserved" | "cleaning" }`  
  *Guardia:* si `status` es `available` o `cleaning` y existen órdenes activas en esa mesa, retorna `409`.
- **`DELETE /api/tables/:id`** *(Rol `admin`)*  
  Elimina la mesa si no tiene historial en `orders` (`409` en caso contrario).

### 3.5 Pedidos y Cocina (`/api/orders`)
- **`GET /api/orders?status=&tableId=&limit=50`** *(Requiere JWT)*  
  Lista órdenes hidratadas con arreglo `items`, `elapsed_seconds` y `estimated_prep_minutes`.
- **`GET /api/orders/kitchen/queue`** *(Requiere JWT)*  
  Devuelve órdenes activas (`pending`, `preparing`, `ready`) ordenadas por prioridad de estado y antigüedad (`created_at ASC`).
- **`GET /api/orders/:id`** *(Requiere JWT)*  
  Detalle de una orden hidratada por ID.
- **`POST /api/orders`** *(Roles `admin`, `waiter`, HTTP `201`)*  
  **Body (`createOrderSchema`):**
  ```json
  {
    "table_id": 3,
    "customer_notes": "Servir bebidas primero",
    "items": [
      { "menu_item_id": 1, "quantity": 2, "notes": "Bien horneada" },
      { "menu_item_id": 13, "quantity": 1 }
    ]
  }
  ```
  *Transacción ACID:* bloquea la mesa (`FOR UPDATE`), rechaza mesas en `cleaning` (`409`) o platillos agotados (`400`), calcula `subtotal`, `tax = subtotal * 0.16` y `total` en servidor, inserta `orders` + `order_items` + `order_status_history`, marca la mesa como `occupied` y difunde `order.created` + `table.updated`.
- **`PATCH /api/orders/:id/status`** *(Roles `admin`, `waiter`, `kitchen`)*  
  **Body (`updateOrderStatusSchema`):** `{ "status": "preparing" | "ready" | "served" | "cancelled", "note": "Opcional" }`
- **`PATCH /api/orders/:orderId/items/:itemId/status`** *(Roles `admin`, `kitchen`)*  
  **Body (`updateOrderItemStatusSchema`):** `{ "item_status": "cooking" | "ready" }`  
  Promueve automáticamente la orden padre a `preparing` cuando al menos un ítem sale de `queued`, y a `ready` cuando todos alcanzan `ready`.

### 3.6 Administración (`/api/admin`)
- **`GET /api/admin/summary`** *(Rol `admin`)*  
  Devuelve `{ ok: true, kpis, tables, top_dishes, recent_history }` calculados en SQL sobre los pedidos del día, historial reciente (últimos 15 cambios) y top 5 platillos no cancelados.

---

## 4. Canal en Tiempo Real — Server-Sent Events (`GET /api/events`)

La aplicación conecta `EventSource('/api/events?token=<jwt>')` desde [RealtimeContext.tsx](../../client/src/context/RealtimeContext.tsx) únicamente cuando el usuario ha iniciado sesión (`401` si falta token o expiró).

| Evento SSE | Disparado desde | Cuándo ocurre |
|---|---|---|
| `connected` | `sse.js` | Al abrir la conexión del stream; incluye `{ ok: true, ts }`. |
| `order.created` | `orders.service.js` | Tras confirmar en MySQL una nueva comanda. |
| `order.updated` | `orders.service.js` | Al cambiar estado de orden o avanzar platillos en cocina. |
| `table.updated` | `orders.service.js` / `tables.service.js` | Al ocupar, liberar, reservar o editar una mesa. |
| `menu.updated` | `menu.service.js` | Al crear, editar, eliminar o cambiar disponibilidad de platillos/categorías. |

---

## 5. Colección Postman Lista para Importar

Se incluye la colección Postman v2.1 en [docs/api/postman-collection.json](../api/postman-collection.json):
1. Importa el archivo en **Postman**.
2. Ejecuta `Auth -> Login Admin` (guarda automáticamente el JWT en la variable `{{token}}` mediante su *Test script*).
3. Prueba cualquier petición de Menú, Mesas, Comandas, Cocina o Resumen Admin.
