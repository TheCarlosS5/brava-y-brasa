# 03 — Arquitectura, Base de Datos (MER) y Modelado UML (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Arquitectura en Capas (v2.0)

**Brava & Brasa** adopta una arquitectura modular de tres niveles con separación estricta de responsabilidades:

1. **Capa de Presentación (`client/` — React 19 + TypeScript + Vite 6):**
   - *Showcase* de **6 capítulos y 753 fotogramas WebP locales** en `<canvas>` con `GSAP ScrollTrigger` y soporte `prefers-reduced-motion`.
   - Carta digital de 6 categorías / 18 platillos con portadas locales (`/media/dishes/*.webp`), clips de previsualización (`/media/clips/*.mp4`) y modal *Quick-View*.
   - Vistas operativas (`/orders`, `/kitchen`, `/admin`) estilizadas con tokens **Material Design 3 Expressive** (modo oscuro por defecto y tema claro conmutable).
   - Cliente SSE (`RealtimeContext`) que solicita tickets efímeros en `POST /api/auth/sse-ticket` y mantiene la conexión `GET /api/events?ticket=...`.
2. **Capa de Aplicación y Seguridad (`server/` — Node.js + Express 4):**
   - **Endurecimiento:** `helmet` (cabeceras seguras, supresión de `X-Powered-By`), `cors` con orígenes configurables y middleware propio `server/src/middlewares/rateLimit.js` (límite global, login IP/lockout, menú, pedidos, mutaciones y SSE con cabecera `Retry-After`).
   - **Enrutamiento y Validación:** `routes/` → `validators/` (esquemas `zod` estrictos para `body`, `params` y `query`) → `services/` (lógica de negocio y transacciones).
   - **Reglas de Negocio Server-Side:** Cálculo de impuestos mediante `TAX_RATE` configurable (respaldo `0.16`), prevención de duplicados mediante `Idempotency-Key`, máquina de estados estricta y registro de auditoría.
3. **Capa de Persistencia (`database/` — MySQL 8.0 InnoDB):**
   - Pool de conexiones `mysql2/promise` con transacciones ACID (`BEGIN`, `COMMIT`, `ROLLBACK`).
   - 7 tablas normalizadas en 3FN con llaves foráneas, restricciones `CHECK` e índices compuestos.

![Arquitectura en Capas Brava y Brasa](../diagramas/01-arquitectura-capas.png)

---

## 2. Diagrama Entidad-Relación (MER) y Diccionario de Datos (7 Tablas)

![Modelo Entidad Relación MER](../diagramas/02-modelo-entidad-relacion-mer.png)

### 2.1 `users`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Identificador único del usuario. |
| `name` | `VARCHAR(100)` | `NOT NULL` | Nombre completo del colaborador. |
| `email` | `VARCHAR(150)` | `NOT NULL, UNIQUE` | Correo corporativo de acceso. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Hash bcryptjs (costo 10). |
| `role` | `ENUM('admin','waiter','kitchen')` | `NOT NULL` | Rol operativo RBAC. |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Estado lógico de cuenta. |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Fecha de creación. |

### 2.2 `categories`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Identificador de categoría. |
| `name` | `VARCHAR(80)` | `NOT NULL, UNIQUE` | Nombre visible (ej. `Entradas & Tapas`). |
| `slug` | `VARCHAR(80)` | `NOT NULL, UNIQUE` | Identificador URL amigable. |
| `description` | `VARCHAR(240)` | `NULL` | Descripción corta de la categoría. |
| `display_order` | `INT` | `NOT NULL, DEFAULT 0` | Orden de presentación en carta. |
| `is_active` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Visibilidad pública. |
| `created_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Fecha de registro. |

### 2.3 `menu_items`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Identificador del platillo. |
| `category_id` | `INT` | `NOT NULL, FK → categories(id)` | Categoría padre (`ON DELETE RESTRICT`). |
| `name` | `VARCHAR(120)` | `NOT NULL` | Nombre del platillo. |
| `description` | `TEXT` | `NOT NULL` | Descripción gastronómica. |
| `price` | `DECIMAL(10,2)` | `NOT NULL, CHECK (price > 0)` | Precio unitario exacto. |
| `prep_time_minutes` | `INT` | `NOT NULL, DEFAULT 10, CHECK (1..180)` | Tiempo estimado en cocina. |
| `is_available` | `TINYINT(1)` | `NOT NULL, DEFAULT 1` | Disponibilidad inmediata. |
| `is_featured` | `TINYINT(1)` | `NOT NULL, DEFAULT 0` | Marca de platillo insignia (6 en seed). |
| `video_key` | `VARCHAR(40)` | `NULL` | Clave de capítulo: `entrada`, `pizza`, `pasta`, `burger`, `dessert`, `bebida`. |
| `image_url` | `VARCHAR(500)` | `NULL` | Ruta local `/media/dishes/<slug>.webp`. |
| `created_at` / `updated_at` | `DATETIME` | `NOT NULL` | Marcas temporales de auditoría. |

### 2.4 `restaurant_tables`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Identificador de mesa. |
| `table_number` | `VARCHAR(20)` | `NOT NULL, UNIQUE` | Código visible (`M-01`..`M-05`, `T-01`..`T-03`, `B-01`..`B-02`). |
| `capacity` | `INT` | `NOT NULL, CHECK (1..20)` | Número de puestos. |
| `zone` | `ENUM('Salón Principal','Terraza','Barra')` | `NOT NULL` | Zona física del restaurante. |
| `status` | `ENUM('available','occupied','reserved','cleaning')` | `NOT NULL, DEFAULT 'available'` | Estado operativo actual. |
| `created_at` / `updated_at` | `DATETIME` | `NOT NULL` | Marcas temporales. |

### 2.5 `orders`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Número de comanda. |
| `table_id` | `INT` | `NOT NULL, FK → restaurant_tables(id)` | Mesa asociada. |
| `waiter_id` | `INT` | `NULL, FK → users(id)` | Usuario que registró el pedido. |
| `status` | `ENUM('pending','preparing','ready','served','cancelled')` | `NOT NULL, DEFAULT 'pending'` | Estado del ciclo de vida. |
| `customer_notes` | `VARCHAR(255)` | `NULL` | Observaciones generales del cliente. |
| `subtotal` | `DECIMAL(10,2)` | `NOT NULL, CHECK (subtotal > 0)` | Suma de ítems sin impuestos. |
| `tax` | `DECIMAL(10,2)` | `NOT NULL, CHECK (tax >= 0)` | Impuesto calculado con `TAX_RATE`. |
| `total` | `DECIMAL(10,2)` | `NOT NULL, CHECK (total > 0)` | Total final (`subtotal + tax`). |
| `idempotency_key` | `VARCHAR(64)` | `NULL, UNIQUE` | Llave UUID v4 para evitar duplicación en reintentos. |
| `created_at` / `updated_at` | `DATETIME` | `NOT NULL` | Tiempos de creación y última actualización. |

### 2.6 `order_items`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Identificador de línea de pedido. |
| `order_id` | `INT` | `NOT NULL, FK → orders(id) ON DELETE CASCADE` | Pedido padre. |
| `menu_item_id` | `INT` | `NOT NULL, FK → menu_items(id)` | Platillo ordenado. |
| `quantity` | `INT` | `NOT NULL, CHECK (1..50)` | Cantidad solicitada. |
| `unit_price` | `DECIMAL(10,2)` | `NOT NULL, CHECK (> 0)` | Precio congelado al momento de ordenar. |
| `notes` | `VARCHAR(255)` | `NULL` | Instrucciones específicas de preparación. |
| `item_status` | `ENUM('queued','cooking','ready')` | `NOT NULL, DEFAULT 'queued'` | Estado individual en estación de cocina. |

### 2.7 `order_status_history`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `PK, AUTO_INCREMENT` | Identificador de evento de auditoría. |
| `order_id` | `INT` | `NOT NULL, FK → orders(id) ON DELETE CASCADE` | Pedido auditado. |
| `from_status` | `ENUM(...)` | `NULL` | Estado anterior (`NULL` en creación). |
| `to_status` | `ENUM(...)` | `NOT NULL` | Estado destino. |
| `changed_by` | `INT` | `NULL, FK → users(id)` | Usuario responsable del cambio. |
| `note` | `VARCHAR(255)` | `NULL` | Motivo o nota del cambio. |
| `changed_at` | `DATETIME` | `NOT NULL, DEFAULT CURRENT_TIMESTAMP` | Marca temporal del cambio. |

---

## 3. Diagrama de Clases UML y Casos de Uso

![Diagrama de Clases UML](../diagramas/03-diagrama-clases-uml.png)

### 3.1 Casos de Uso por Actor (Mermaid válido `flowchart LR`)

```mermaid
flowchart LR
  V["Visitante"] --> CU1["Showcase 6 Capítulos (753 frames)"]
  V --> CU2["Carta 6 Categorías / 18 Platillos + Quick-View"]
  M["Mesero (waiter)"] --> CU3["Login JWT + Ticket SSE"]
  M --> CU4["Mapa de Mesas y Comanda Idempotente"]
  M --> CU5["Cancelar con ConfirmDialog / Marcar Servido"]
  K["Cocina (kitchen)"] --> CU3
  K --> CU6["Tablero KDS (GSAP Flip + Audio)"]
  K --> CU7["Avanzar Pedido e Ítems"]
  A["Administrador (admin)"] --> CU3
  A --> CU8["KPIs Diarios y Auditoría"]
  A --> CU9["CRUD Categorías, Platillos y Mesas"]
```

![Diagrama de Casos de Uso UML](../diagramas/06-diagrama-casos-uso-uml.png)

---

## 4. Máquinas de Estado (Pedidos, Ítems y Mesas)

![Máquina de Estados de Comanda](../diagramas/04-maquina-estados-comanda.png)

```mermaid
stateDiagram-v2
  [*] --> pending : POST /api/orders (Idempotency-Key)
  pending --> preparing : Cocina inicia preparación
  pending --> cancelled : Mesero/Admin cancela (ConfirmDialog)
  preparing --> ready : Cocina marca listo
  preparing --> cancelled : Mesero/Admin cancela (ConfirmDialog)
  ready --> served : Mesero/Admin entrega en mesa
  ready --> cancelled : Mesero/Admin cancela (ConfirmDialog)
  served --> [*]
  cancelled --> [*]
```

- **Estados de Ítem (`order_items.item_status`):** `queued` → `cooking` → `ready` (estrictamente hacia adelante, sin reversión).
- **Estados de Mesa (`restaurant_tables.status`):** `available` ↔ `occupied` ↔ `cleaning` / `reserved` (transición automática a `occupied` al crear orden y retorno automático a `available` al cancelar `cancelled` el último pedido activo; en `served` la mesa se libera manualmente).

---

## 5. Secuencia Transaccional ACID, Idempotencia, Rate Limit y SSE

![Secuencia ACID y SSE](../diagramas/05-secuencia-acid-sse.png)

```mermaid
sequenceDiagram
  autonumber
  participant C as Cliente (/orders)
  participant R as Express + RateLimit + Auth
  participant S as orders.service.js
  participant DB as MySQL 8.0 (InnoDB)
  participant SSE as Canal SSE (/api/events)

  C->>R: POST /api/orders (Bearer JWT, Idempotency-Key)
  alt Límite de tasa excedido
    R-->>C: 429 Too Many Requests (Retry-After)
  else Petición autorizada
    R->>S: createOrder(payload, idempotencyKey)
    S->>DB: START TRANSACTION
    S->>DB: SELECT id FROM orders WHERE idempotency_key = ?
    alt Clave ya registrada
      DB-->>S: Orden existente
      S-->>C: 201 Created (Orden idempotente)
    else Nueva comanda
      S->>DB: SELECT price, is_available FROM menu_items
      alt Platillo agotado o categoría inactiva
        S->>DB: ROLLBACK
        S-->>C: 400 Bad Request
      else Válido
        S->>DB: INSERT orders (TAX_RATE), order_items, history
        S->>DB: UPDATE restaurant_tables SET status='occupied'
        S->>DB: COMMIT
        S->>SSE: broadcast('order.created' & 'table.updated')
        S-->>C: 201 Created
      end
    end
  end
```

---

## 6. Flujo de Seguridad Multicapa (Helmet, RateLimit, JWT, Ticket SSE y RBAC)

![Flujo de Seguridad SSE y RBAC](../diagramas/07-flujo-seguridad-sse-rbac.png)
