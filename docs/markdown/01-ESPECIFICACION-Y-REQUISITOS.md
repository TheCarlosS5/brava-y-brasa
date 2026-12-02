# 01. Especificación Técnica, Alcance y Requisitos (32 RF Específicos)

**Proyecto Formativo #5 — Sistema de Pedidos para Restaurantes (*Brava & Brasa*)**  
**Programa:** Análisis y Desarrollo de Software (ADSO) — SENA  
**Categoría:** Proyectos de gestión empresarial (Nivel básico–intermedio con tiempo real)  
**Stack Tecnológico:** React 19 + TypeScript + Vite + GSAP · Node.js + Express + Zod + JWT + SSE · MySQL 8.0 (`mysql2/promise`)  
**Foco de Inteligencia Artificial:** Generación asistida de interfaces (M3 Expressive + Google Fonts + GSAP Scroll Hero) y validaciones multicapa (Zod + restricciones SQL + reglas de negocio)

---

## 1. Planteamiento del Problema

En restaurantes con atención simultánea en salón, terraza y barra que todavía operan con comandas en papel, mensajes verbales o hojas de cálculo sueltas, se producen fallas críticas en las franjas de mayor afluencia:

1. **Desincronización entre salón y cocina:** las comandas tardan en llegar a la estación caliente, se pierden anotaciones específicas del comensal (alergias, término de cocción, sin ingredientes) y el mesero desconoce en qué momento exacto está listo un platillo.
2. **Errores de disponibilidad y facturación manual:** se ofrecen platos agotados o se cometen equivocaciones al sumar precios, calcular impuestos (IVA 16 %) o liberar mesas que mantienen órdenes activas.
3. **Ausencia de trazabilidad administrativa:** sin historial de cambios de estado ni métricas consolidadas, la administración carece de datos objetivos sobre ventas servidas, ticket promedio, ranking de platillos y tiempos reales de preparación.

El sistema **Brava & Brasa** resuelve esta problemática centralizando menú, mesas, pedidos, tablero KDS de cocina en tiempo real y administración sobre MySQL 8.0 con transacciones ACID, autenticación JWT/RBAC y difusión inmediata por Server-Sent Events (SSE).

---

## 2. Objetivos

### 2.1 Objetivo General
Desarrollar e integrar una aplicación web funcional y desplegable para la gestión integral de pedidos en restaurantes (menú, pedidos/mesas, cocina en tiempo real y administración), utilizando React, Node.js y MySQL 8.0, con interfaces asistidas por IA bajo Material Design 3 Expressive y validación estricta multicapa.

### 2.2 Objetivos Específicos
1. **Modelar e implementar la base de datos relacional en MySQL 8.0** con 7 tablas InnoDB, integridad referencial (`FOREIGN KEY`), restricciones `CHECK`, índices de consulta y datos semilla (`database/schema.sql`, `database/seed.sql`).
2. **Construir una API REST segura en Node.js + Express** con autenticación JWT (`bcryptjs`), control de acceso basado en roles (`admin`, `waiter`, `kitchen`), validación de esquemas con Zod, cálculo exclusivo de totales en servidor y difusión SSE (`/api/events`).
3. **Diseñar e implementar una interfaz web responsiva y accesible** con la paleta Material Design 3 Expressive extraída de los videos comerciales locales del restaurante, fuentes Google Fonts y un hero introductorio en `<canvas>` impulsado por GSAP ScrollTrigger.
4. **Integrar los 4 módulos operativos** (`Menú`, `Pedidos y Mesas`, `Cocina KDS`, `Administración`) junto con el servidor unificado de producción (`client/dist` + `/api/*`), garantizando cero desbordamientos en escritorio (`1440×900`) y móvil (`375×812`).
5. **Validar la calidad del software y documentar la ingeniería completa** mediante pruebas automatizadas API (`node --test`), pruebas E2E/smoke en navegador y producción, colección Postman y trazabilidad transparente del uso de Inteligencia Artificial.

---

## 3. Alcance y Restricciones

### 3.1 Dentro del Alcance (Incluido)
- **Hero Comercial Interactivo (`/`):** recorrido audiovisual de **6 capítulos** (*Entrada, Pizza, Pasta, Burger, Volcán, Bebida*) con alternancia izquierda ↔ derecha y espejo horizontal en 3 escenas (*Pizza, Burger, Bebida*) sobre **753 fotogramas curados** (**897 WebP** en `client/public/frames/`) en `<canvas>` con GSAP ScrollTrigger (`+=3000`), accesos rápidos y 6 especialidades en vivo.
- **Módulo Menú (`/menu`):** catálogo público con **6 categorías** y **18 platillos**, portadas WebP locales + previews MP4 `720p` al pasar el cursor, búsqueda instantánea, filtro de disponibles, alternancia de stock y envío a comanda.
- **Módulo Pedidos y Mesas (`/orders`):** mapa interactivo por zonas, cambio controlado de estado de mesa, constructor de comandas con cálculo en servidor (`subtotal`, `IVA 16%`, `total`), entrega (`served`) y cancelación.
- **Módulo Cocina KDS (`/kitchen`):** tablero Kanban en vivo con cronómetro, barra de progreso por ítem, alertas por demora y avance por platillo o por orden completa con `GSAP Flip`.
- **Módulo Administración (`/admin`):** KPIs diarios, ranking Top 5 de platillos, auditoría histórica de estados y CRUD de platillos, categorías y mesas.
- **Tema Dual y Despliegue:** modo oscuro principal, modo claro diurno, modo producción unificado (`npm start`) y contenedores Docker (`Dockerfile`, `docker-compose.yml`).

### 3.2 Fuera del Alcance (Restricciones Explícitas del MVP)
- **No integra pasarela bancaria real** (datáfono, PSE, Stripe ni Webhooks financieros).
- **No genera facturación electrónica tributaria oficial** (DIAN / SAT / XML) ni impresión ESC-POS directa.
- **No controla inventario de materia prima por gramaje ni nómina/contabilidad**.
- **No cubre domicilios externos con rastreo GPS**; su alcance se concentra en operación en restaurante (*Salón Principal, Terraza, Barra*).

---

## 4. Actores y Perfiles de Usuario (RBAC)

| Actor / Rol (`role`) | Credencial Demo | Responsabilidades y Permisos |
|---|---|---|
| **Visitante / Comensal** *(público)* | No requiere login | Explora el Hero comercial (`/`), consulta el menú público (`/menu`), categorías, precios y tiempos. |
| **Mesero (`waiter`)** | `mesero@restaurante.local` / `123456` | Consulta mesas, reserva o libera mesas elegibles, arma y envía comandas, entrega pedidos listos (`served`) o cancela órdenes activas. |
| **Cocina (`kitchen`)** | `cocina@restaurante.local` / `123456` | Monitorea cola KDS en vivo, cambia disponibilidad de platillos (*Disponible / Agotado*), avanza cocción ítem por ítem (`queued → cooking → ready`) u orden completa (`preparing` / `ready`). |
| **Administrador (`admin`)** | `admin@restaurante.local` / `123456` | Acceso total a KPIs diarios, Top 5 platillos, auditoría de estados, CRUD de menú/categorías/mesas y todas las acciones operativas de salón y cocina. |

---

## 5. Requisitos Funcionales Específicos (RF-01 a RF-32)

### 5.1 Módulo Hero Audiovisual y Experiencia de Entrada
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-01** | Reproducción secuencial de fotogramas de los **6 capítulos comerciales** (*Entrada, Pizza, Pasta, Burger, Volcán, Bebida*) controlada mediante scroll vertical en `<canvas>`. | Media | CU-01 | Precarga prioritaria por keyframes y lotes rápidos sobre **753 fotogramas curados** (**897 extraídos** en `client/public/frames/`). |
| **RF-02** | Selección directa de capítulo mediante **6 píldoras interactivas centradas (`01..06`)** y alternancia animada izquierda ↔ derecha con 3 capítulos en espejo (*Pizza, Burger, Bebida*). | Media | CU-02 | Al cambiar de capítulo por scroll o clic, `<canvas>` espeja las escenas impares (`scale(-1, 1)`), desplaza la viñeta y anima la entrada lateral del texto. |
| **RF-03** | Continuidad del *scrub* audiovisual `1:1` cuando el sistema operativo del usuario tiene activada la preferencia `prefers-reduced-motion: reduce`. | Media | CU-03 | Usa `scrub: true` desactivando animaciones secundarias de entrada, escala o paralaje para garantizar accesibilidad sin perder funcionalidad. |
| **RF-04** | Despliegue dinámico de especialidades destacadas (`is_featured = true`) desde MySQL y accesos rápidos a `/menu`, `/orders` y `/kitchen`. | Media | CU-04 | Carga `GET /api/menu?availableOnly=true`; revela tarjetas con `ScrollTrigger.batch` y enlace directo `Pedir` hacia `/orders?add=ID`. |

### 5.2 Módulo Autenticación, Sesión y Autorización (RBAC)
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-05** | Inicio de sesión mediante correo electrónico y contraseña contra MySQL, verificando hash `bcryptjs` y generando token JWT firmado. | Alta | CU-05 | Zod exige email válido y contraseña `>= 4` chars (`400`); credenciales erróneas o usuario inactivo responden `401`. |
| **RF-06** | Accesos rápidos de demostración en `/login` condicionados al entorno (`ALLOW_DEMO_LOGIN`) y restauración automática de sesión al recargar. | Media | CU-06 | `GET /api/auth/config` habilita botones demo en desarrollo o entornos autorizados y los oculta en producción; `GET /api/auth/me` valida el JWT almacenado (`401` limpia sesión). |
| **RF-07** | Protección de rutas privadas en frontend (`ProtectedRoute`) y autorización estricta por rol en backend (`requireAuth`, `requireRole`). | Crítica | CU-07 | Bloquea el acceso de `waiter` a `/api/admin/summary` (`403`) y el de `kitchen` a `POST /api/orders` (`403`). |
| **RF-08** | Cierre de sesión seguro desde la barra superior o lateral eliminando credenciales locales y redirigiendo a ruta segura. | Alta | CU-08 | Limpia `token` y contexto `AuthContext` dejando disponibles únicamente las rutas públicas (`/` y `/menu`). |

### 5.3 Módulo Menú Digital
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-09** | Consulta pública de categorías activas ordenadas por prioridad de visualización (`display_order ASC`). | Alta | CU-09 | Endpoint público `GET /api/menu/categories`; admite `?includeInactive=true` para administración. |
| **RF-10** | Búsqueda textual en tiempo real y filtrado de platillos por categoría y estado de disponibilidad (`Solo disponibles`). | Alta | CU-10 | Filtrado instantáneo en cliente y soporte de consulta API `GET /api/menu?categoryId=&availableOnly=&search=`. |
| **RF-11** | Visualización detallada de cada platillo: categoría, precio unitario, descripción, tiempo estimado (`prep_time_minutes`), fotografía y estado. | Alta | CU-11 | Muestra distintivo verde `Disponible` o rojo `Agotado` e iconos Material Symbols Rounded. |
| **RF-12** | Cambio rápido de disponibilidad de un platillo (*Marcar agotado* / *Reactivar*) autorizado exclusivamente a `kitchen` y `admin`. | Crítica | CU-12 | Endpoint `PATCH /api/menu/:id/availability` con validación booleana Zod; difunde evento SSE `menu.updated`. |
| **RF-13** | Envío directo de un platillo disponible desde la tarjeta de menú hacia el constructor de comanda (`/orders?add=ID`). | Media | CU-13 | Visible para `waiter` y `admin`; al abrir `/orders` añade automáticamente 1 unidad al borrador activo y limpia el query param. |

### 5.4 Módulo Gestión de Mesas y Zonas
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-14** | Visualización del mapa interactivo de mesas con filtro por zona física (*Todas*, *Salón Principal*, *Terraza*, *Barra*). | Alta | CU-14 | Endpoint autenticado `GET /api/tables` ordenado por `zone ASC, table_number ASC`. |
| **RF-15** | Consulta en tiempo real por cada mesa de su capacidad, estado (`available`, `occupied`, `reserved`, `cleaning`), conteo de órdenes activas y saldo acumulado. | Alta | CU-15 | Calculado en SQL mediante subconsultas sobre órdenes `pending`, `preparing` y `ready`. |
| **RF-16** | Cambio controlado del estado de mesa (*Reservar*, *Liberar mesa*) autorizado a `waiter` y `admin`. | Alta | CU-16 | Endpoint `PATCH /api/tables/:id/status` validado con `tableStatusSchema`; emite SSE `table.updated`. |
| **RF-17** | Bloqueo de integridad que impide liberar (`available`) o pasar a limpieza (`cleaning`) una mesa mientras tenga órdenes activas sin cerrar. | Crítica | CU-17 | Responde HTTP `409 Conflict` indicando que deben servirse o cancelarse sus pedidos activos primero. |

### 5.5 Módulo Pedidos y Comandas
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-18** | Armado interactivo de borrador de comanda: seleccionar mesa, agregar/quitar platillos, ajustar cantidades (`1..50`) y escribir notas por ítem y nota general. | Crítica | CU-18 | Validado previamente en cliente con `orderDraftSchema` (Zod) mostrando error inline si falta mesa o ítems. |
| **RF-19** | Validación estricta en backend al recibir una comanda (`POST /api/orders`) rechazando platillos inexistentes o agotados y mesas en estado `cleaning`. | Crítica | CU-19 | `createOrderSchema` rechaza arreglos vacíos (`400`); mesa en limpieza retorna `409`; platillo agotado retorna `400`. |
| **RF-20** | Persistencia transaccional ACID de la comanda calculando `subtotal`, `IVA (16 %)` y `total` exclusivamente en servidor a partir de precios vigentes en MySQL. | Crítica | CU-20 | Usa `withTransaction` + `SELECT ... FOR UPDATE` sobre la mesa, inserta `orders`, `order_items`, `order_status_history` y actualiza mesa a `occupied`. |
| **RF-21** | Consulta filtrable del listado de pedidos activos y recientes con detalle de mesa, mesero, estado, ítems solicitados y total. | Alta | CU-21 | Endpoint `GET /api/orders?status=&tableId=&limit=50` hidratado en orden descendente de creación. |
| **RF-22** | Entrega de pedidos listos (`ready → served`) y cancelación controlada (`pending/preparing/ready → cancelled`) por salón o administración. | Crítica | CU-22 | Valida `ALLOWED_ORDER_TRANSITIONS` (`409` si intenta saltar `pending → served`); al cancelar última orden activa, libera la mesa a `available`. |

### 5.6 Módulo Cocina en Tiempo Real (KDS)
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-23** | Tablero Kanban KDS en `/kitchen` dividido en columnas *Pendientes*, *En preparación* y *Listos en pase* con cola activa en vivo. | Crítica | CU-23 | Endpoint `GET /api/orders/kitchen/queue` ordenado por prioridad (`pending`, `preparing`, `ready`) y antigüedad (`created_at ASC`). |
| **RF-24** | Cronómetro por segundo en cada comanda KDS, barra visual de progreso por ítems y resaltado de alerta cuando supera `estimated_prep_minutes`. | Alta | CU-24 | Calcula `elapsed_seconds` desde el servidor en MySQL y actualiza el minutero cada segundo en cliente. |
| **RF-25** | Avance individual por platillo en KDS (`queued → cooking → ready`) con promoción automática de la comanda padre y transición animada `GSAP Flip`. | Crítica | CU-25 | Primer ítem fuera de `queued` asciende la orden `pending → preparing`; todos `ready` la ascienden a `ready` registrando historial y SSE `order.updated`. |
| **RF-26** | Avance masivo de comanda completa en KDS (*Iniciar preparación* y *Marcar todo listo*) autorizado a `kitchen` y `admin`. | Alta | CU-26 | Sincroniza en la misma transacción todos los `order_items` coherentes (`cooking` o `ready`) y registra en `order_status_history`. |

### 5.7 Módulo Administración, Analítica y CRUD
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-27** | Cálculo y visualización de 4 KPIs del día en `/admin`: *Ventas servidas hoy*, *Órdenes activas*, *Ticket promedio* y *Tiempo medio de cocina*. | Alta | CU-27 | Endpoint exclusivo `admin` `GET /api/admin/summary`; considera solo órdenes `served` del día para ventas y ticket promedio. |
| **RF-28** | Ranking Top 5 de platillos más pedidos con barras proporcionales de ingreso y bitácora cronológica de los últimos 15 cambios de estado. | Alta | CU-28 | Excluye órdenes `cancelled` en el ranking; une `order_status_history` con `users`, `orders` y `restaurant_tables`. |
| **RF-29** | Gestión CRUD administrativa completa de platillos (`POST/PUT/DELETE /api/menu`), categorías (`POST/PUT/DELETE /api/menu/categories`) y mesas (`POST/PUT/DELETE /api/tables`). | Alta | CU-29 | Validación Zod completa (`price > 0` con tolerancia exacta a 2 decimales como `19.99`, `capacity 1..20`), bloqueo `409` al liberar mesas editadas con órdenes activas o eliminar categorías con platillos. |

### 5.8 Módulo Transversal: Tiempo Real, Usabilidad y Despliegue
| Código | Requisito Funcional Específico | Prioridad | CU | Regla de Negocio / Validación |
|---|---|---|---|---|
| **RF-30** | Sincronización automática autenticada vía Server-Sent Events (`GET /api/events` con JWT) ante eventos de orden, mesa y menú. | Crítica | CU-30 | Rechaza conexiones sin JWT válido (`401`), mantiene heartbeat cada 25 s y muestra indicador `En vivo` al personal autenticado. |
| **RF-31** | Alternancia persistente entre modo oscuro (principal) y modo claro diurno en toda la aplicación operativa. | Media | CU-31 | Guarda preferencia en `localStorage` y aplica `data-theme="light|dark"` manteniendo contraste WCAG AA/AAA. |
| **RF-32** | Operación unificada de producción y contenedores donde Node.js/Express sirve el frontend compilado (`client/dist`), los frames WebP y `/api/*`. | Alta | CU-32 | Fallback SPA para rutas cliente y JSON `404` exclusivo para `/api/*`; listo en `npm start` y `docker compose up`. |

---

## 6. Requisitos No Funcionales (RNF-01 a RNF-08)

| Código | Categoría | Criterio Verificable |
|---|---|---|
| **RNF-01** | **Rendimiento Multimedia** | Los **897 fotogramas WebP** (`1280 px`, `753` curados en Hero) y 18 portadas/clips locales en `client/public/media/` deben cargarse de forma progresiva para lograr *scrub* fluido a 60 fps. |
| **RNF-02** | **Seguridad e Integridad** | Contraseñas hasheadas con `bcryptjs`, tokens JWT firmados (`8h`), canal SSE autenticado (`/api/events`), accesos demo desactivables (`ALLOW_DEMO_LOGIN`), SQL parametrizado y transacciones ACID. |
| **RNF-03** | **Validación Triple** | Validación instantánea en cliente (Zod), validación estricta en middlewares Express (Zod) y barrera final de restricciones `CHECK`, `ENUM` y `FOREIGN KEY` en MySQL 8.0. |
| **RNF-04** | **Usabilidad y Accesibilidad** | Contrastes WCAG AA/AAA (`> 7.0:1` oscuro y `> 6.1:1` claro), 1 `<h1>` visible por vista, controles accesibles, campos etiquetados y navegación por teclado. |
| **RNF-05** | **Responsividad** | Cero desbordamiento horizontal (`scrollWidth === innerWidth`) en escritorio (`1440×900`, Navigation Rail lateral) y móvil (`375×812`, Navigation Bar inferior). |
| **RNF-06** | **Mantenibilidad** | Arquitectura modular en capas (`routes → validators → services → config/realtime`) y tipado estricto TypeScript (`tsc -b`) en React. |
| **RNF-07** | **Trazabilidad y Calidad** | Suite automatizada `node --test` + `supertest` contra MySQL real (aislable con `DB_NAME`), `scripts/verify-e2e.mjs` (Chromium) y `scripts/smoke-prod.mjs`. |
| **RNF-08** | **Portabilidad y Despliegue** | Ejecución reproducible en desarrollo (`npm run dev`), producción unificada (`npm run build && npm start`) y contenedores (`Dockerfile` + `docker-compose.yml`). |
