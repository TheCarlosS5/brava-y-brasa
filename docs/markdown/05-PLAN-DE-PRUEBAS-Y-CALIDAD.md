# 05 — Plan de Pruebas, Calidad y Matriz de Trazabilidad (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Estrategia, Criterios de Entrada/Salida y Gestión de Defectos

### 1.1 Niveles de Prueba
1. **Pruebas de API e Integración (`npm test`):** Ejecutadas con `node --test` en `server/src/tests/api.test.js` contra MySQL real/contenedorizado (health, auth, SSE tickets, idempotencia, RBAC, validaciones Zod, transiciones y `429`).
2. **Pruebas End-to-End en Navegador (`npm run qa:e2e`):** Ejecutadas con `playwright-core` (`scripts/verify-e2e.mjs`) cubriendo Showcase (6/6 capítulos), Quick-View, RBAC multi-rol (`waiter`, `kitchen`, `admin`), creación y limpieza de pedidos/platillos, GSAP Flip, `reduced-motion`, accesibilidad WCAG y captura de 9 evidencias.
3. **Pruebas Smoke de Producción (`npm run qa:smoke`):** Ejecutadas con `scripts/smoke-prod.mjs` levantando el servidor compilado en `NODE_ENV=production`, verificando preflight `client/dist/index.html`, cabeceras Helmet, `ALLOW_DEMO_LOGIN`, `taxRate`, medios locales (`/frames/*`, `/media/dishes/*`, `/media/clips/*`) y manejo `400`/`404`.

### 1.2 Criterios de Entrada y Salida
- **Criterios de Entrada:** Base de datos inicializada (`schema.sql` + `seed.sql`), compilación limpia de frontend (`npm run build`) y variables `.env` configuradas.
- **Criterios de Salida (Release Gate v2.0):**
  - `100%` de pruebas `npm test` aprobadas sin omisiones.
  - `0` errores de consola JavaScript, `0` peticiones HTTP `>= 400` no esperadas y `0` problemas de accesibilidad en `verify-e2e.mjs`.
  - `0` desbordamientos horizontales (`scrollWidth <= innerWidth`) en `375×812` y `1440×900`.
  - `smoke-prod.mjs` finalizando con código de salida `0`.

### 1.3 Gestión de Defectos
Todo hallazgo se clasifica en **Crítico (P0)** (caída de servidor, fuga RBAC, corrupción ACID), **Alto (P1)** (fallo funcional sin bloqueo total), **Medio (P2)** (desajuste visual o de responsividad) y **Bajo (P3)** (mejora estética). Ningún defecto P0 o P1 puede permanecer abierto al cierre de sprint.

---

## 2. Casos de Prueba (`CP-01` .. `CP-24`)

| ID | Título del Caso de Prueba | Tipo | Resultado Esperado |
|---|---|---|---|
| **CP-01** | Carga de Showcase 6/6 capítulos y 753 fotogramas en `<canvas>` | E2E | `canvasActive === true` y coincidencia `01/06`..`06/06` con alternancia `.is-right`. |
| **CP-02** | Scrubbing de Showcase con `prefers-reduced-motion: reduce` | E2E | `canvas.dataset.frame` cambia discretamente al hacer *scroll* sin errores. |
| **CP-03** | Catálogo `/menu` con 6 categorías y 18 portadas WebP únicas | E2E | `cardCount >= 18`, `uniqueImgCount >= 18`, filtro por *Entradas & Tapas* operativo. |
| **CP-04** | Modal *Quick-View* y reproducción de clip MP4 + cierre con `Escape` | E2E | `role="dialog"` visible con `<video src="...entrada-burrata-brava.mp4">` y desmontado con `Escape`. |
| **CP-05** | Validación de parámetro inválido `GET /api/menu?categoryId=abc` | Smoke/API | Respuesta `400 Bad Request` con `{ ok: false }`. |
| **CP-06** | Consulta de configuración pública `GET /api/auth/config` | Smoke/API | Retorna `demoLoginEnabled` acorde a `ALLOW_DEMO_LOGIN` y `taxRate` numérico. |
| **CP-07** | Login exitoso con credenciales válidas y redirección por rol | E2E/API | `admin` → `/admin`, `waiter` → `/orders`, `kitchen` → `/kitchen`. |
| **CP-08** | Bloqueo por fuerza bruta (`429`) y cabecera `Retry-After` en `/login` | API | Al superar umbral responde `429` con `Retry-After` y el botón entra en *cooldown*. |
| **CP-09** | Emisión y consumo único de ticket SSE (`POST /api/auth/sse-ticket`) | API | Ticket válido abre `GET /api/events`; segundo uso del mismo ticket retorna `401`. |
| **CP-10** | Aislamiento RBAC para `waiter` y `kitchen` sobre `/admin` | E2E/API | Vista `/admin` muestra tarjeta *"Acceso restringido"*; llamadas API protegidas retornan `403`. |
| **CP-11** | Consulta de perfil autenticado `GET /api/auth/me` | API | Sin token retorna `401`; con Bearer válido retorna `{ ok: true, user }` sin `password_hash`. |
| **CP-12** | Creación de pedido ACID con `Idempotency-Key` y `TAX_RATE` | E2E/API | Primer envío crea orden (`201`) y ocupa mesa; reenvío con misma clave retorna `201` sin duplicar. |
| **CP-13** | Rechazo de pedido con platillo agotado (`is_available = 0`) | API | Transacción ejecuta `ROLLBACK` y retorna `400 Bad Request`. |
| **CP-14** | Listado de pedidos `GET /api/orders?limit=10` y detalle `/api/orders/:id` | API | Retorna `{ ok: true, orders }` dentro de límites (`1..200`, `?page=` retorna `400`) y detalle con ítems. |
| **CP-15** | Cancelación de pedido en `/orders` mediante `ConfirmDialog` | E2E | Diálogo solicita confirmación; al confirmar cancela pedido y libera mesa `M-03`. |
| **CP-16** | Flujo KDS en `/kitchen` y transición `GSAP Flip` sin overflow | E2E | Tarjeta pasa de *Pendientes* a *En Preparación* con `scrollWidth <= innerWidth`. |
| **CP-17** | Actualización granular de ítem `PATCH /api/orders/:id/items/:itemId/status` | API | Estado de ítem cambia (`queued` → `cooking` → `ready`) y emite evento SSE. |
| **CP-18** | Intento de transición de orden inválida (`pending` → `served`) | API | Backend rechaza con `409 Conflict`. |
| **CP-19** | KPIs diarios en `/admin` (`GET /api/admin/summary`) | E2E/API | Muestra ventas servidas hoy, órdenes activas, promedio y top 5 platillos. |
| **CP-20** | CRUD de platillo con decimal exacto (`19.99`) y limpieza en `/admin` | E2E | Crea *Pizza E2E Decimal* a `19.99`, aparece en lista y se elimina limpiamente. |
| **CP-21** | CRUD de categoría y bloqueo `409` al eliminar categoría con platillos | API | `POST`/`PUT` exitosos; `DELETE` sobre categoría ocupada retorna `409`. |
| **CP-22** | Edición de mesa (`PUT /api/tables/:id`) y cambio manual de estado | API | Actualiza capacidad/zona y sincroniza estado vía SSE. |
| **CP-23** | Conmutación de tema oscuro/claro M3 y auditoría WCAG en 6 rutas | E2E | `0` errores `checkA11y` (1 `<h1>`, labels, `alt`) y tema claro funcional. |
| **CP-24** | Verificación de producción (`smoke-prod.mjs`): Helmet, medios y 404 | Smoke | `X-Content-Type-Options: nosniff`, sin `X-Powered-By`, `/media/clips/*.mp4` `200`, `/api/nope` `404`. |

---

## 3. Matriz de Trazabilidad Bidireccional Completa (6 Columnas: `RF ↔ HU ↔ CU ↔ Endpoint ↔ Tabla BD ↔ CP`)

| RF | HU | CU | Endpoint / Ruta Principal | Tabla(s) BD | CP |
|---|---|---|---|---|---|
| `RF-01` | `HU-01` | `CU-01` | `GET /` (`/frames/.../*.webp`) | `categories`, `menu_items` | `CP-01`, `CP-24` |
| `RF-02` | `HU-01` | `CU-01` | `GET /` (tabs `01..06`) | `categories` | `CP-01` |
| `RF-03` | `HU-02` | `CU-02` | `GET /` (`reducedMotion`) | `—` | `CP-02` |
| `RF-04` | `HU-03` | `CU-03` | `GET /api/menu/categories`, `/menu` | `categories`, `menu_items` | `CP-03` |
| `RF-05` | `HU-05` | `CU-04` | `GET /api/menu` (`/media/dishes/*.webp`) | `menu_items` | `CP-03` |
| `RF-06` | `HU-23` | `CU-05` | `GET /media/clips/*.mp4` | `menu_items` | `CP-04`, `CP-24` |
| `RF-07` | `HU-04` | `CU-06` | `/menu` (Modal Quick-View) | `menu_items` | `CP-04` |
| `RF-08` | `HU-24` | `CU-03` | `GET /api/menu?categoryId=...` | `menu_items`, `categories` | `CP-05` |
| `RF-09` | `HU-03` | `CU-01` | `GET /`, `/menu`, `/login` | `—` | `CP-01`, `CP-03` |
| `RF-10` | `HU-06` | `CU-07` | `GET /api/auth/config` | `—` | `CP-06` |
| `RF-11` | `HU-07` | `CU-08`, `CU-11` | `POST /api/auth/login`, `GET /api/auth/me` | `users` | `CP-07`, `CP-11` |
| `RF-12` | `HU-08`, `HU-36` | `CU-09` | `POST /api/auth/login` (`429`) | `users` | `CP-08` |
| `RF-13` | `HU-25` | `CU-07` | `GET /api/auth/config`, `/login` | `—` | `CP-06` |
| `RF-14` | `HU-09` | `CU-10` | `POST /api/auth/sse-ticket` | `users` | `CP-09` |
| `RF-15` | `HU-09` | `CU-10` | `GET /api/events?ticket=...` | `orders`, `restaurant_tables` | `CP-09` |
| `RF-16` | `HU-10` | `CU-12` | Middlewares `requireAuth` / `requireRole` | `users` | `CP-10` |
| `RF-17` | `HU-11` | `CU-13` | `GET /api/tables` | `restaurant_tables` | `CP-12`, `CP-22` |
| `RF-18` | `HU-26` | `CU-14` | `PATCH /api/tables/:id/status` | `restaurant_tables` | `CP-22` |
| `RF-19` | `HU-12` | `CU-15` | `/orders` + `POST /api/orders` | `orders`, `order_items` | `CP-12` |
| `RF-20` | `HU-27` | `CU-15`, `CU-33` | `POST /api/orders` (`TAX_RATE`) | `orders`, `menu_items` | `CP-12`, `CP-13` |
| `RF-21` | `HU-12` | `CU-15` | `POST /api/orders` (`Idempotency-Key`) | `orders` | `CP-12` |
| `RF-22` | `HU-28` | `CU-15` | `POST /api/orders` | `restaurant_tables`, `order_status_history` | `CP-12` |
| `RF-23` | `HU-13` | `CU-16` | `GET /api/orders?status=&tableId=&limit=` | `orders` | `CP-14` |
| `RF-24` | `HU-14` | `CU-17`, `CU-36` | `PATCH /api/orders/:id/status` (`cancelled`) | `orders`, `order_status_history` | `CP-15` |
| `RF-25` | `HU-15` | `CU-18` | `GET /api/orders/kitchen/queue` | `orders`, `order_items` | `CP-16` |
| `RF-26` | `HU-29` | `CU-19` | `PATCH /api/orders/:id/status` | `orders`, `order_status_history` | `CP-16`, `CP-18` |
| `RF-27` | `HU-16` | `CU-20` | `PATCH /api/orders/:id/items/:itemId/status` | `order_items` | `CP-17` |
| `RF-28` | `HU-30` | `CU-19`, `CU-34` | `/kitchen` (`GSAP Flip`) | `—` | `CP-16` |
| `RF-29` | `HU-17` | `CU-21` | `/kitchen` (Filtros + WebAudio) | `—` | `CP-16` |
| `RF-30` | `HU-18` | `CU-22` | `GET /api/admin/summary` | `orders`, `order_items`, `menu_items` | `CP-19` |
| `RF-31` | `HU-19`, `HU-31` | `CU-23` | `POST/PUT/DELETE /api/menu/categories` | `categories` | `CP-21` |
| `RF-32` | `HU-19`, `HU-32` | `CU-24`, `CU-25` | `POST/PUT/DELETE /api/menu`, `PATCH /api/menu/:id/availability` | `menu_items` | `CP-20` |
| `RF-33` | `HU-20`, `HU-33` | `CU-26` | `POST/PUT/DELETE /api/tables` | `restaurant_tables` | `CP-22` |
| `RF-34` | `HU-21` | `CU-27` | `GET /api/orders/:id`, `GET /api/admin/summary` (`recent_history`) | `orders`, `order_items`, `order_status_history` | `CP-14`, `CP-19` |
| `RF-35` | `HU-22`, `HU-34` | `CU-28` | Barra superior (Tema claro/oscuro) | `—` | `CP-23` |
| `RF-36` | `HU-14`, `HU-35` | `CU-29` | `PATCH /api/orders/:id/status` | `orders`, `restaurant_tables` | `CP-15` |
