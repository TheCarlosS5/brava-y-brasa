# 04 — Diseño de API RESTful y Canal SSE (27 Endpoints — v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Convenciones Generales, Seguridad y Cabeceras

- **Base URL Local:** `http://localhost:4000/api` (o vía proxy Vite en `http://localhost:5173/api`).
- **Formato de Respuesta:** JSON UTF-8 con claves de dominio planas (sin envoltura `.data`):
  - Éxito: `{ "ok": true, "<recurso>": ... }` (p. ej. `token`/`user`, `categories`, `items`, `tables`, `orders`, `queue`, `order`, `kpis`/`tables`/`top_dishes`/`recent_history`).
  - Error: `{ "ok": false, "error": "Mensaje descriptivo", "details"?: [...], "retryAfter"?: <segundos> }`.
  - Límite de cuerpo JSON: **`100 KB`** (`express.json({ limit: '100kb' })`; exceso retorna `413` y JSON malformado retorna `400`).
- **Cabeceras de Seguridad (Helmet):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, supresión estricta de `X-Powered-By`.
- **Idempotencia (`POST /api/orders`):** Cabecera opcional recomendada `Idempotency-Key: <8..64 chars>`. Si la clave ya existe en `orders.idempotency_key`, el servidor retorna `201 Created` con el pedido original sin duplicar registros.
- **Control de Tasa (*Rate Limiting* en `server/src/middlewares/rateLimit.js`):**

| Ámbito | Ventana | Límite | Cabeceras Emitidas | Código Exceso |
|---|---|---|---|---|
| **API General (`/api/*`, excl. `/health`)** | 1 minuto | 120 req / IP | `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` | `429` + `Retry-After` |
| **Login (`POST /api/auth/login`)** | 15 minutos | 10 fallos / IP + bloqueo correo tras 5 fallos (10 min) | `RateLimit-Limit`, `RateLimit-Remaining`, `Retry-After` | `429` + `Retry-After` |
| **Menú Público (`GET /api/menu*`)** | 1 minuto | 60 req / IP | `RateLimit-*` | `429` + `Retry-After` |
| **Creación de Pedidos (`POST /api/orders`)** | 1 minuto | 20 req / usuario-IP + cooldown 5 s sin `Idempotency-Key` | `RateLimit-*` | `429` / `409` |
| **Mutaciones (`POST`/`PUT`/`PATCH`/`DELETE`)** | 1 minuto | 60 req / usuario-IP | `RateLimit-*` | `429` + `Retry-After` |
| **Conexión SSE (`GET /api/events`)** | 1 minuto | 15 req / IP (máx. 200 global, 5/usuario, 10/IP) | `Retry-After` | `429` / `503` |

---

## 2. Catálogo Completo de Endpoints (27 Endpoints: 26 REST + 1 SSE)

### 2.1 Infraestructura y Tiempo Real (2)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 1 | `GET` | `/api/health` | Sí | Todos | Verifica conectividad con MySQL (`SELECT 1`) y marca temporal dinámica ISO (`503` si BD caída). |
| 2 | `GET` | `/api/events` | No (`401`) | `admin`, `waiter`, `kitchen` | Canal **SSE** (`text/event-stream`). Acepta `?ticket=<48-hex>` efímero (o Bearer JWT). Emite `connected`, `order.created`, `order.updated`, `table.updated`, `menu.updated`. |

### 2.2 Autenticación y Configuración (4)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 3 | `GET` | `/api/auth/config` | Sí | Todos | Retorna `{ ok: true, demoLoginEnabled, taxRate }`. |
| 4 | `POST` | `/api/auth/login` | Sí | Todos | Autentica email/contraseña con `bcryptjs` (protección *timing*) y retorna JWT HS256 (`12h`) + `user`. |
| 5 | `GET` | `/api/auth/me` | **No (`401`)** | `admin`, `waiter`, `kitchen` | Retorna `{ ok: true, user }` actualizado desde MySQL (`Bearer <jwt>`). |
| 6 | `POST` | `/api/auth/sse-ticket` | No (`401`) | `admin`, `waiter`, `kitchen` | Emite ticket efímero hex de 48 caracteres y un solo uso (TTL **`60 s`**) para abrir `GET /api/events`. |

### 2.3 Menú y Categorías (9)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 7 | `GET` | `/api/menu/categories` | Sí | Todos | Lista categorías activas ordenadas por `display_order` (`includeInactive=true` solo para `admin`). |
| 8 | `GET` | `/api/menu` | Sí | Todos | Lista platillos filtrables por `categoryId`, `category`, `search`, `availableOnly`, `includeUnavailable`, `includeInactive`, `featured`. Retorna `400` si query inválida/HPP. |
| 9 | `POST` | `/api/menu/categories` | No (`401`) | `admin` | Crea una nueva categoría (`display_order`, `is_active`, `slug` autogenerado) y emite `menu.updated`. |
| 10 | `PUT` | `/api/menu/categories/:id` | No (`401`) | `admin` | Actualiza categoría existente (`409` si nombre/slug duplicado). |
| 11 | `DELETE` | `/api/menu/categories/:id` | No (`401`) | `admin` | Elimina categoría sin platillos (`409` si tiene ítems asociados). |
| 12 | `POST` | `/api/menu` | No (`401`) | `admin` | Crea platillo (`category_id`, `price > 0`, `prep_time_minutes`, `video_key`, `image_url` segura). |
| 13 | `PUT` | `/api/menu/:id` | No (`401`) | `admin` | Actualiza datos completos de un platillo. |
| 14 | `PATCH` | `/api/menu/:id/availability` | No (`401`) | `admin`, `kitchen` | Alterna `is_available` (`true`/`false`) y emite `menu.updated`. |
| 15 | `DELETE` | `/api/menu/:id` | No (`401`) | `admin` | Elimina platillo (`409` si está referenciado en órdenes históricas). |

### 2.4 Mesas del Restaurante (5)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 16 | `GET` | `/api/tables` | No (`401`) | `admin`, `waiter`, `kitchen` | Lista las mesas ordenadas por zona y código. |
| 17 | `POST` | `/api/tables` | No (`401`) | `admin` | Crea nueva mesa (`table_number`, `capacity` `1..20`, `zone`). |
| 18 | `PUT` | `/api/tables/:id` | No (`401`) | `admin` | Edita número, capacidad, zona y estado opcional de una mesa (`FOR UPDATE`). |
| 19 | `PATCH` | `/api/tables/:id/status` | No (`401`) | `admin`, `waiter` | Cambia estado (`available`, `occupied`, `reserved`, `cleaning`) bloqueando cambios fuera de `occupied` si hay pedidos activos, y emite `table.updated`. |
| 20 | `DELETE` | `/api/tables/:id` | No (`401`) | `admin` | Elimina mesa sin historial de pedidos (`409` si tiene órdenes). |

### 2.5 Pedidos y Cocina KDS (6)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 21 | `GET` | `/api/orders` | No (`401`) | `admin`, `waiter`, `kitchen` | Lista pedidos filtrables por `status`, `tableId`, `limit` (`1..200`, default `50`). Retorna `{ ok: true, orders }`. |
| 22 | `GET` | `/api/orders/kitchen/queue` | No (`401`) | `admin`, `waiter`, `kitchen` | Cola activa para KDS (`pending`, `preparing`, `ready`) con ítems anidados. |
| 23 | `GET` | `/api/orders/:id` | No (`401`) | `admin`, `waiter`, `kitchen` | Detalle completo de orden e ítems (`{ ok: true, order }`). |
| 24 | `POST` | `/api/orders` | No (`401`) | `admin`, `waiter` | Crea orden ACID (`201`) con `Idempotency-Key`, cálculo `TAX_RATE` en centavos, mesa `occupied` y emite `order.created` + `table.updated`. |
| 25 | `PATCH` | `/api/orders/:id/status` | No (`401`) | `admin`, `waiter`, `kitchen` | Avanza o cancela orden validando RBAC antes de transiciones (`403`/`409`). Libera mesa al cancelar (`cancelled`) si 0 activas. |
| 26 | `PATCH` | `/api/orders/:id/items/:itemId/status` | No (`401`) | `admin`, `kitchen` | Avanza `item_status` (`queued` → `cooking`/`ready`, `cooking` → `ready`) y emite `order.updated`. |

### 2.6 Administración (1)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 27 | `GET` | `/api/admin/summary` | No (`401`) | `admin` | KPIs (`revenue_today`, `active_orders`, `avg_prep_minutes`, `avg_ticket`), `tables`, `top_dishes` (top 5) y `recent_history` (últimos 15). |

---

## 3. Ejemplos de Petición, Respuesta y Sobres de Error

### 3.1 `POST /api/auth/sse-ticket` → `GET /api/events?ticket=...`
```json
// Respuesta 200 OK de POST /api/auth/sse-ticket
{
  "ok": true,
  "ticket": "a3f9c2e10b74d8f29e014c6a8d3f2190b7e45c12a890de34",
  "expiresIn": 60
}
```

### 3.2 `POST /api/orders` (con `Idempotency-Key`)
```json
// Request Headers:
// Authorization: Bearer <jwt>
// Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
{
  "table_id": 3,
  "customer_notes": "Sin cebolla en la entrada",
  "items": [
    { "menu_item_id": 1, "quantity": 1, "notes": "Masa bien dorada" },
    { "menu_item_id": 13, "quantity": 2 }
  ]
}
```

```json
// Response 201 Created
{
  "ok": true,
  "order": {
    "id": 6,
    "table_id": 3,
    "status": "pending",
    "subtotal": 27.50,
    "tax": 4.40,
    "total": 31.90,
    "created_at": "2026-12-07T04:30:00.000Z",
    "items": [ ... ]
  }
}
```

### 3.3 Catálogo de Códigos de Error Estandarizados

| Código HTTP | Escenario | Sobre JSON Ejemplo |
|---|---|---|
| `400 Bad Request` | Parámetro/cuerpo inválido según Zod (`?categoryId=abc`, `?page=1`), JSON malformado o platillo agotado/inactivo | `{ "ok": false, "error": "Parámetros de consulta inválidos", "details": [...] }` |
| `401 Unauthorized` | Sin token, token expirado, usuario inactivo o ticket SSE usado/expirado | `{ "ok": false, "error": "Autenticación requerida" }` |
| `403 Forbidden` | Usuario autenticado sin rol suficiente para la operación | `{ "ok": false, "error": "Acceso denegado para el rol \"kitchen\"" }` |
| `404 Not Found` | Recurso inexistente o ruta `/api/*` no registrada | `{ "ok": false, "error": "Ruta de API no encontrada" }` |
| `409 Conflict` | Transición de estado inválida o restricción de unicidad/FK/mesa ocupada | `{ "ok": false, "error": "Transición inválida: cancelled -> preparing" }` |
| `413 Payload Too Large` | Cuerpo JSON superior a `100 KB` | `{ "ok": false, "error": "El cuerpo de la petición excede el tamaño máximo permitido (100 KB)" }` |
| `429 Too Many Requests` | Límite de peticiones o lockout superado (incluye cabecera `Retry-After`) | `{ "ok": false, "error": "Demasiadas solicitudes. Intenta nuevamente en unos segundos.", "retryAfter": 45 }` |
| `503 Service Unavailable` | Base de datos MySQL desconectada o deadlock persistente | `{ "ok": false, "db": "disconnected" }` |
