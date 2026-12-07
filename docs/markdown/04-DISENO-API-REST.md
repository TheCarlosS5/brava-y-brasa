# 04 — Diseño de API RESTful y Canal SSE (27 Endpoints — v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Convenciones Generales, Seguridad y Cabeceras

- **Base URL Local:** `http://localhost:4000/api` (o vía proxy Vite en `http://localhost:5173/api`).
- **Formato de Respuesta:** JSON UTF-8 con sobre estándar:
  - Éxito: `{ "ok": true, "data": ... }` (o propiedades planas en `/health` y `/auth/config`).
  - Error: `{ "ok": false, "error": "Mensaje descriptivo", "details"?: [...] }`.
- **Cabeceras de Seguridad (Helmet):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, supresión estricta de `X-Powered-By`.
- **Idempotencia (`POST /api/orders`):** Cabecera opcional recomendada `Idempotency-Key: <uuid-v4>`. Si la clave ya existe en `orders.idempotency_key`, el servidor retorna el pedido original sin duplicar registros.
- **Control de Tasa (*Rate Limiting*):**

| Ámbito | Ventana | Límite | Cabeceras Emitidas | Código Exceso |
|---|---|---|---|---|
| **API General (`/api/*`)** | 15 minutos | 300 req / IP | `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` | `429` |
| **Autenticación (`POST /api/auth/login`)** | 15 minutos | 20 req / IP | `RateLimit-Limit`, `RateLimit-Remaining`, `Retry-After` | `429` |

---

## 2. Catálogo Completo de Endpoints (27 Endpoints: 26 REST + 1 SSE)

### 2.1 Infraestructura y Tiempo Real (2)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 1 | `GET` | `/api/health` | Sí | Todos | Verifica conectividad con MySQL (`SELECT 1`) y marca temporal `2026-12-...`. |
| 2 | `GET` | `/api/events` | No (`401`) | `admin`, `waiter`, `kitchen` | Canal **SSE** (`text/event-stream`). Requiere `?ticket=<uuid>` efímero (o Bearer JWT en pruebas). |

### 2.2 Autenticación y Configuración (4)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 3 | `GET` | `/api/auth/config` | Sí | Todos | Retorna `{ ok: true, demoLoginEnabled, taxRate }`. |
| 4 | `POST` | `/api/auth/login` | Sí | Todos | Autentica email/contraseña con `bcryptjs` y retorna JWT (8h) + perfil. |
| 5 | `GET` | `/api/auth/me` | **No (`401`)** | `admin`, `waiter`, `kitchen` | Retorna perfil actualizado del usuario autenticado (`Bearer <jwt>`). |
| 6 | `POST` | `/api/auth/sse-ticket` | No (`401`) | `admin`, `waiter`, `kitchen` | Emite un ticket efímero de un solo uso (TTL 30 s) para abrir `GET /api/events`. |

### 2.3 Menú y Categorías (9)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 7 | `GET` | `/api/menu/categories` | Sí | Todos | Lista categorías activas ordenadas por `display_order`. |
| 8 | `GET` | `/api/menu` | Sí | Todos | Lista platillos filtrables por `categoryId`, `search`, `featured`, `available`. Retorna `400` si `categoryId=abc`. |
| 9 | `POST` | `/api/menu/categories` | No (`401`) | `admin` | Crea una nueva categoría y emite `menu.updated`. |
| 10 | `PUT` | `/api/menu/categories/:id` | No (`401`) | `admin` | Actualiza categoría existente (`409` si slug/nombre duplicado). |
| 11 | `DELETE` | `/api/menu/categories/:id` | No (`401`) | `admin` | Elimina categoría sin platillos (`409` si tiene ítems asociados). |
| 12 | `POST` | `/api/menu/items` | No (`401`) | `admin` | Crea platillo validando `price > 0` (ej. `19.99`) y `prep_time_minutes`. |
| 13 | `PUT` | `/api/menu/items/:id` | No (`401`) | `admin` | Actualiza datos completos de un platillo. |
| 14 | `PATCH` | `/api/menu/items/:id/availability` | No (`401`) | `admin` | Alterna `is_available` (`true`/`false`) y notifica por SSE. |
| 15 | `DELETE` | `/api/menu/items/:id` | No (`401`) | `admin` | Elimina platillo (`409` si está referenciado en órdenes históricas). |

### 2.4 Mesas del Restaurante (5)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 16 | `GET` | `/api/tables` | No (`401`) | `admin`, `waiter`, `kitchen` | Lista las mesas ordenadas por zona y código. |
| 17 | `POST` | `/api/tables` | No (`401`) | `admin` | Crea nueva mesa (`table_number`, `capacity` `1..20`, `zone`). |
| 18 | `PUT` | `/api/tables/:id` | No (`401`) | `admin` | Edita número, capacidad y zona de una mesa existente. |
| 19 | `PATCH` | `/api/tables/:id/status` | No (`401`) | `admin`, `waiter` | Cambia estado (`available`, `occupied`, `reserved`, `cleaning`) y emite `table.status_changed`. |
| 20 | `DELETE` | `/api/tables/:id` | No (`401`) | `admin` | Elimina mesa sin historial de pedidos (`409` si tiene órdenes). |

### 2.5 Pedidos y Cocina KDS (6)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 21 | `GET` | `/api/orders` | No (`401`) | `admin`, `waiter`, `kitchen` | Lista pedidos paginados (`page`, `limit`, `status`, `tableId`). |
| 22 | `GET` | `/api/orders/kitchen/queue` | No (`401`) | `admin`, `waiter`, `kitchen` | Cola activa para KDS (`pending`, `preparing`, `ready`) con ítems anidados. |
| 23 | `GET` | `/api/orders/:id` | No (`401`) | `admin`, `waiter`, `kitchen` | Detalle completo de orden, ítems e historial `order_status_history`. |
| 24 | `POST` | `/api/orders` | No (`401`) | `admin`, `waiter` | Crea orden ACID con `Idempotency-Key`, cálculo `TAX_RATE` y mesa `occupied`. |
| 25 | `PATCH` | `/api/orders/:id/status` | No (`401`) | `admin`, `waiter`, `kitchen` | Avanza o cancela orden según matriz de transiciones y RBAC (`409`/`403`). |
| 26 | `PATCH` | `/api/orders/:id/items/:itemId/status` | No (`401`) | `admin`, `kitchen` | Actualiza `item_status` (`queued` → `cooking` → `ready`) y emite SSE. |

### 2.6 Administración (1)
| # | Método | Ruta | Público | Roles Permitidos | Descripción |
|---|---|---|---|---|---|
| 27 | `GET` | `/api/admin/summary` | No (`401`) | `admin` | KPIs del día: ventas servidas, órdenes activas, promedio de servicio y top 5 platillos. |

---

## 3. Ejemplos de Petición, Respuesta y Sobres de Error

### 3.1 `POST /api/auth/sse-ticket` → `GET /api/events?ticket=...`
```json
// Respuesta 200 OK de POST /api/auth/sse-ticket
{
  "ok": true,
  "data": {
    "ticket": "8f14e45f-ceea-467a-8a36-1d82c6f4b901",
    "expiresInSeconds": 30
  }
}
```

### 3.2 `POST /api/orders` (con `Idempotency-Key`)
```json
// Request Headers:
// Authorization: Bearer <jwt>
// Idempotency-Key: 550e8400-e29b-41d4-a716-446655440000
{
  "tableId": 3,
  "customerNotes": "Sin cebolla en la entrada",
  "items": [
    { "menuItemId": 1, "quantity": 1, "notes": "Masa bien dorada" },
    { "menuItemId": 13, "quantity": 2 }
  ]
}
```

```json
// Response 201 Created
{
  "ok": true,
  "data": {
    "id": 6,
    "tableId": 3,
    "status": "pending",
    "subtotal": 27.50,
    "tax": 4.40,
    "total": 31.90,
    "createdAt": "2026-12-07T18:30:00.000Z"
  }
}
```

### 3.3 Catálogo de Códigos de Error Estandarizados

| Código HTTP | Escenario | Sobre JSON Ejemplo |
|---|---|---|
| `400 Bad Request` | Parámetro o cuerpo inválido según Zod (`?categoryId=abc`, `price <= 0`) | `{ "ok": false, "error": "Parámetros de consulta inválidos", "details": [...] }` |
| `401 Unauthorized` | Sin token, token expirado, credenciales inválidas o ticket SSE usado/expirado | `{ "ok": false, "error": "No autorizado" }` |
| `403 Forbidden` | Usuario autenticado sin rol suficiente para la operación | `{ "ok": false, "error": "No tienes permisos para esta acción" }` |
| `404 Not Found` | Recurso inexistente o ruta `/api/*` no registrada | `{ "ok": false, "error": "Ruta de API no encontrada" }` |
| `409 Conflict` | Transición de estado inválida, platillo agotado o restricción de llave única/foránea | `{ "ok": false, "error": "Transición de estado no permitida" }` |
| `429 Too Many Requests` | Límite de peticiones superado (incluye cabecera `Retry-After`) | `{ "ok": false, "error": "Demasiados intentos. Intenta nuevamente más tarde." }` |
