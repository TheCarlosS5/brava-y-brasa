# 03. Arquitectura de Software, Modelo Entidad-Relación (MER) y Diagramas UML

**Proyecto:** Brava & Brasa — Sistema de Pedidos para Restaurantes  
**Esquema SQL fuente:** [database/schema.sql](../../database/schema.sql) · **Backend fuente:** [server/src/app.js](../../server/src/app.js)

---

## 1. Arquitectura de Software por Capas

El sistema sigue una arquitectura **cliente–servidor desacoplada en capas** con canal paralelo de eventos en tiempo real (**Server-Sent Events / SSE**):

```mermaid
flowchart TB
  subgraph Client["Capa de Presentacion - React 19 + Vite (:5173)"]
    UI["Paginas Operativas (Showcase GSAP, Menu, Orders, Kitchen KDS, Admin, Login)"]
    CTX["Contextos (AuthContext, ThemeContext, RealtimeContext)"]
    API["Cliente HTTP Tipado + Zod Client Validation"]
    UI --> CTX
    UI --> API
  end

  Proxy["Vite Dev Proxy (/api -> localhost:4000)"]
  API -->|"JSON + Bearer JWT"| Proxy
  CTX <-->|"EventSource /api/events"| Proxy

  subgraph Server["Capa de Aplicacion - Node.js + Express (:4000)"]
    MW["Middlewares (CORS, express.json, validateBody/Params, requireAuth/Role)"]
    RT["Rutas REST (auth, menu, tables, orders, admin)"]
    SV["Servicios de Dominio (auth, menu, tables, orders, admin)"]
    SSE["Broker SSE (registerSseClient, broadcastEvent)"]
    ERR["Manejador Central (errorHandler.js)"]
    Proxy --> MW --> RT --> SV
    SV --> SSE
    RT -.->|"Errores AppError / MySQL"| ERR
  end

  subgraph Data["Capa de Persistencia - MySQL 8.0 (:3306)"]
    DBPool["Pool mysql2/promise + Transacciones ACID (withTransaction)"]
    Tables["restaurant_db (7 Tablas InnoDB + FK + CHECK + Indices)"]
    SV --> DBPool --> Tables
  end
```

### Decisiones Arquitectónicas Clave
1. **Fuente única de verdad en servidor:** el cliente muestra subtotales estimados en pantalla, pero `orders.service.js` consulta precios y disponibilidad vigentes directamente en `menu_items`, aplica `TAX_RATE` (`0.16`) y persiste los montos reales dentro de una transacción ACID (`withTransaction`).
2. **Validación en tres anillos:** formularios React con Zod → middlewares Express (`validateBody` / `validateParams`) con Zod → restricciones `CHECK`, `ENUM` y `FOREIGN KEY` en MySQL 8.0 InnoDB.
3. **Tiempo real ligero sin complejidad extra:** en lugar de configurar un broker externo para un restaurante único, `sse.js` mantiene un conjunto en memoria de respuestas HTTP abiertas (`text/event-stream`) con *heartbeat* cada 25 segundos y emite eventos dominio tras confirmar transacciones (`commit`).

---

## 2. Modelo Entidad-Relación (MER)

```mermaid
erDiagram
  users {
    INT id PK
    VARCHAR name
    VARCHAR email UK
    VARCHAR password_hash
    ENUM role
    TINYINT is_active
    DATETIME created_at
  }

  categories {
    INT id PK
    VARCHAR name UK
    VARCHAR slug UK
    VARCHAR description
    INT display_order
    TINYINT is_active
    DATETIME created_at
  }

  menu_items {
    INT id PK
    INT category_id FK
    VARCHAR name
    TEXT description
    DECIMAL price
    INT prep_time_minutes
    TINYINT is_available
    TINYINT is_featured
    VARCHAR video_key
    VARCHAR image_url
    DATETIME created_at
    DATETIME updated_at
  }

  restaurant_tables {
    INT id PK
    VARCHAR table_number UK
    INT capacity
    ENUM zone
    ENUM status
    DATETIME created_at
    DATETIME updated_at
  }

  orders {
    INT id PK
    INT table_id FK
    INT waiter_id FK
    ENUM status
    VARCHAR customer_notes
    DECIMAL subtotal
    DECIMAL tax
    DECIMAL total
    DATETIME created_at
    DATETIME updated_at
  }

  order_items {
    INT id PK
    INT order_id FK
    INT menu_item_id FK
    INT quantity
    DECIMAL unit_price
    VARCHAR notes
    ENUM item_status
  }

  order_status_history {
    INT id PK
    INT order_id FK
    ENUM from_status
    ENUM to_status
    INT changed_by FK
    VARCHAR note
    DATETIME changed_at
  }

  categories ||--o{ menu_items : "clasifica"
  restaurant_tables ||--o{ orders : "recibe"
  users |o--o{ orders : "atiende"
  orders ||--o{ order_items : "contiene"
  menu_items ||--o{ order_items : "referencia"
  orders ||--o{ order_status_history : "audita"
  users |o--o{ order_status_history : "registra"
```

---

## 3. Diccionario de Datos (`restaurant_db`)

### Tabla `users`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Identificador único de usuario. |
| `name` | `VARCHAR(100)` | `NOT NULL` | Nombre completo del colaborador. |
| `email` | `VARCHAR(150)` | `NOT NULL UNIQUE` | Correo corporativo usado en login. |
| `password_hash` | `VARCHAR(255)` | `NOT NULL` | Contraseña hasheada con `bcryptjs`. |
| `role` | `ENUM('admin','waiter','kitchen')` | `NOT NULL` | Rol de acceso RBAC. |
| `is_active` | `TINYINT(1)` | `NOT NULL DEFAULT 1` | Bandera lógica de cuenta habilitada. |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Fecha de alta. |

### Tabla `categories`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Identificador de categoría. |
| `name` | `VARCHAR(80)` | `NOT NULL UNIQUE` | Nombre visible (*Pizzas Artesanales*, *Pastas Frescas*, etc.). |
| `slug` | `VARCHAR(80)` | `NOT NULL UNIQUE` | Identificador URL amigable generado automáticamente. |
| `description` | `VARCHAR(240)` | `NULL` | Descripción de la categoría. |
| `display_order` | `INT` | `NOT NULL DEFAULT 0` | Orden de despliegue en menú y comandos. |
| `is_active` | `TINYINT(1)` | `NOT NULL DEFAULT 1` | Visibilidad en carta pública. |
| `created_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Fecha de registro. |

### Tabla `menu_items`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Identificador del platillo. |
| `category_id` | `INT` | `NOT NULL`, FK `categories(id)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Categoría asociada. |
| `name` | `VARCHAR(120)` | `NOT NULL` | Nombre del platillo. |
| `description` | `TEXT` | `NOT NULL` | Ingredientes y preparación. |
| `price` | `DECIMAL(10,2)` | `NOT NULL`, `CHECK (price > 0)` | Precio unitario sin IVA. |
| `prep_time_minutes` | `INT` | `NOT NULL DEFAULT 10`, `CHECK (prep_time_minutes BETWEEN 1 AND 180)` | Meta estimada de cocina. |
| `is_available` | `TINYINT(1)` | `NOT NULL DEFAULT 1` | Disponibilidad inmediata (`1` disponible, `0` agotado). |
| `is_featured` | `TINYINT(1)` | `NOT NULL DEFAULT 0` | Destacado en landing hero (`/`). |
| `video_key` | `VARCHAR(40)` | `NULL` | Vinculación opcional con set de fotogramas (`pizza`, `pasta`, `burger`, `dessert`). |
| `image_url` | `VARCHAR(500)` | `NULL` | URL externa opcional. |
| `created_at` / `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` / `ON UPDATE` | Trazabilidad temporal. |

### Tabla `restaurant_tables`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Identificador de mesa. |
| `table_number` | `VARCHAR(20)` | `NOT NULL UNIQUE` | Código visible (`M-01`, `T-01`, `B-01`). |
| `capacity` | `INT` | `NOT NULL`, `CHECK (capacity BETWEEN 1 AND 20)` | Puestos de la mesa. |
| `zone` | `ENUM('Salón Principal','Terraza','Barra')` | `NOT NULL DEFAULT 'Salón Principal'` | Zona física del local. |
| `status` | `ENUM('available','occupied','reserved','cleaning')` | `NOT NULL DEFAULT 'available'` | Estado operativo actual. |
| `created_at` / `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` / `ON UPDATE` | Trazabilidad temporal. |

### Tabla `orders`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Número de comanda/orden. |
| `table_id` | `INT` | `NOT NULL`, FK `restaurant_tables(id)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Mesa atendida. |
| `waiter_id` | `INT` | `NULL`, FK `users(id)` (`ON UPDATE CASCADE ON DELETE SET NULL`) | Usuario que levantó la orden. |
| `status` | `ENUM('pending','preparing','ready','served','cancelled')` | `NOT NULL DEFAULT 'pending'` | Estado global de la comanda. |
| `customer_notes` | `VARCHAR(255)` | `NULL` | Indicaciones generales del comensal. |
| `subtotal` / `tax` / `total` | `DECIMAL(10,2)` | `NOT NULL`, `CHECK (subtotal >= 0 AND tax >= 0 AND total >= 0)` | Importes calculados en servidor (`tax = subtotal * 0.16`). |
| `created_at` / `updated_at` | `DATETIME` | `DEFAULT CURRENT_TIMESTAMP` / `ON UPDATE` | Base para cronómetro KDS y KPIs. |

### Tabla `order_items`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Identificador de línea de comanda. |
| `order_id` | `INT` | `NOT NULL`, FK `orders(id)` (`ON UPDATE CASCADE ON DELETE CASCADE`) | Orden padre. |
| `menu_item_id` | `INT` | `NOT NULL`, FK `menu_items(id)` (`ON UPDATE CASCADE ON DELETE RESTRICT`) | Platillo solicitado. |
| `quantity` | `INT` | `NOT NULL`, `CHECK (quantity BETWEEN 1 AND 50)` | Unidades pedidas. |
| `unit_price` | `DECIMAL(10,2)` | `NOT NULL`, `CHECK (unit_price > 0)` | Precio congelado al momento de crear la orden. |
| `notes` | `VARCHAR(255)` | `NULL` | Especificaciones por platillo (*sin cebolla*, etc.). |
| `item_status` | `ENUM('queued','cooking','ready')` | `NOT NULL DEFAULT 'queued'` | Estado individual en estación de cocina. |

### Tabla `order_status_history`
| Columna | Tipo | Restricciones | Descripción |
|---|---|---|---|
| `id` | `INT` | `AUTO_INCREMENT PRIMARY KEY` | Identificador de evento histórico. |
| `order_id` | `INT` | `NOT NULL`, FK `orders(id)` (`ON UPDATE CASCADE ON DELETE CASCADE`) | Orden auditada. |
| `from_status` | `ENUM(...)` | `NULL` | Estado anterior (`NULL` al crear la comanda). |
| `to_status` | `ENUM(...)` | `NOT NULL` | Nuevo estado registrado. |
| `changed_by` | `INT` | `NULL`, FK `users(id)` (`ON UPDATE CASCADE ON DELETE SET NULL`) | Actor que realizó el cambio. |
| `note` | `VARCHAR(255)` | `NULL` | Motivo o detalle de la transición. |
| `changed_at` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Marca de tiempo para calcular tiempo medio de cocina. |

**Índices definidos:** `idx_orders_status_created`, `idx_orders_table_status`, `idx_menu_category_avail`, `idx_history_order`.

---

## 4. Diagrama de Clases UML (Dominio y Servicios)

```mermaid
classDiagram
  class User {
    +number id
    +string name
    +string email
    +UserRole role
    +boolean is_active
  }

  class Category {
    +number id
    +string name
    +string slug
    +number display_order
    +boolean is_active
  }

  class MenuItem {
    +number id
    +number category_id
    +string name
    +string description
    +number price
    +number prep_time_minutes
    +boolean is_available
    +boolean is_featured
    +VideoKey video_key
  }

  class RestaurantTable {
    +number id
    +string table_number
    +number capacity
    +TableZone zone
    +TableStatus status
    +number active_orders_count
    +number active_balance
  }

  class Order {
    +number id
    +number table_id
    +number waiter_id
    +OrderStatus status
    +number subtotal
    +number tax
    +number total
    +number elapsed_seconds
    +number estimated_prep_minutes
  }

  class OrderItem {
    +number id
    +number order_id
    +number menu_item_id
    +number quantity
    +number unit_price
    +string notes
    +OrderItemStatus item_status
  }

  class OrdersService {
    +listOrders(filters)
    +getKitchenQueue()
    +getOrderById(id)
    +createOrder(userId, payload)
    +updateOrderStatus(orderId, user, payload)
    +updateOrderItemStatus(orderId, itemId, user, payload)
  }

  class TablesService {
    +listTables()
    +createTable(data)
    +updateTable(id, data)
    +updateTableStatus(id, status)
    +deleteTable(id)
  }

  class MenuService {
    +listCategories(opts)
    +listMenuItems(filters)
    +createMenuItem(data)
    +updateMenuItem(id, data)
    +toggleMenuItemAvailability(id, available)
    +deleteMenuItem(id)
  }

  class AdminService {
    +getAdminSummary()
  }

  class AuthService {
    +loginUser(credentials)
    +getUserProfile(userId)
  }

  class SseBroker {
    +registerSseClient(req, res)
    +broadcastEvent(event, payload)
  }

  Category "1" --> "0..*" MenuItem : agrupa
  RestaurantTable "1" --> "0..*" Order : tiene
  User "0..1" --> "0..*" Order : registra
  Order "1" *-- "1..*" OrderItem : compone
  MenuItem "1" --> "0..*" OrderItem : instancia
  OrdersService ..> Order : gestiona ACID
  OrdersService ..> SseBroker : emite eventos
  TablesService ..> RestaurantTable : gestiona
  TablesService ..> SseBroker : emite table.updated
  MenuService ..> MenuItem : gestiona
  MenuService ..> SseBroker : emite menu.updated
  AdminService ..> Order : agrega KPIs
  AuthService ..> User : autentica JWT
```

---

## 5. Máquina de Estados y Flujo Transaccional

### 5.1 Estados Permitidos de Comanda (`ALLOWED_ORDER_TRANSITIONS`)

```mermaid
stateDiagram-v2
  [*] --> pending : "createOrder (mesero/admin)"
  pending --> preparing : "cocina inicia o avanza primer item"
  pending --> cancelled : "mesero/admin cancela"
  preparing --> ready : "cocina marca listo o completa todos los items"
  preparing --> cancelled : "mesero/admin cancela"
  ready --> served : "mesero/admin entrega"
  ready --> cancelled : "mesero/admin cancela"
  served --> [*]
  cancelled --> [*]
```

### 5.2 Secuencia ACID de Creación y Cocina en Vivo

```mermaid
sequenceDiagram
  actor Mesero as "Mesero (OrdersPage)"
  participant API as "Express + Zod"
  participant Svc as "orders.service.js"
  participant DB as "MySQL 8.0 (InnoDB)"
  participant SSE as "sse.js (/api/events)"
  actor Cocina as "Cocina (KitchenPage)"

  Mesero->>API: POST /api/orders (Bearer JWT)
  API->>API: validateBody(createOrderSchema) + requireRole
  API->>Svc: createOrder(userId, payload)
  Svc->>DB: BEGIN TRANSACTION
  Svc->>DB: SELECT table FOR UPDATE
  alt Mesa en limpieza (cleaning)
    DB-->>Svc: status = cleaning
    Svc-->>API: ROLLBACK + 409 Conflict
  else Mesa valida
    Svc->>DB: SELECT menu_items (precio e is_available)
    Svc->>Svc: Calcular subtotal, IVA 16% y total
    Svc->>DB: INSERT orders + order_items + order_status_history
    Svc->>DB: UPDATE restaurant_tables SET status = occupied
    Svc->>DB: COMMIT
    Svc->>SSE: broadcastEvent("order.created" y "table.updated")
    SSE-->>Cocina: Push SSE automatico en KDS
    Svc-->>API: 201 Created (order hidratada)
  end
```

---

## 6. Diagrama de Casos de Uso UML (CU-01 a CU-32)

```mermaid
usecaseDiagram
  actor "Visitante / Comensal" as V
  actor "Mesero (waiter)" as M
  actor "Cocina (kitchen)" as C
  actor "Administrador (admin)" as A
```

| Grupo de Casos de Uso | Rango | Actores Principales | Cobertura Funcional |
|---|---|---|---|
| Hero Comercial e Intro | `CU-01` – `CU-04` | Visitante, Todos | Scroll-video GSAP (6 capítulos, 753 frames curados / 897 extraídos), salto por capítulo, soporte `reduced-motion` y especialidades. |
| Sesión y Seguridad RBAC | `CU-05` – `CU-08` | Mesero, Cocina, Admin | Login Zod + JWT, accesos demo, protección de rutas/endpoints y cierre de sesión. |
| Menú Digital y Stock | `CU-09` – `CU-13` | Visitante, Mesero, Cocina, Admin | Categorías, búsqueda, detalle, alternancia *Disponible/Agotado* y paso directo a comanda. |
| Gestión de Mesas | `CU-14` – `CU-17` | Mesero, Admin | Mapa por zonas, saldos activos, reservas y bloqueo ante órdenes abiertas. |
| Pedidos y Comandas | `CU-18` – `CU-22` | Mesero, Admin | Borrador Zod, validación stock/limpieza, cálculo ACID servidor (`IVA 16%`), entrega y cancelación. |
| Cocina en Tiempo Real (KDS) | `CU-23` – `CU-26` | Cocina, Admin | Tablero Kanban SSE, cronómetro/alertas, avance ítem por ítem (`Flip`) y comanda completa. |
| Administración, SSE y Despliegue | `CU-27` – `CU-32` | Admin, Todos | KPIs diarios, ranking Top 5, auditoría histórica, CRUD completo, SSE, tema dual y producción. |
