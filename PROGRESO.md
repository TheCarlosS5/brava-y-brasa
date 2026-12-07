# Bitácora de Progreso — Brava & Brasa (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** [https://github.com/TheCarlosS5/brava-y-brasa](https://github.com/TheCarlosS5/brava-y-brasa)

---

## Estado Actual del Proyecto: Versión 2.0 Completa

### 1. Experiencia Pública & Medios Locales
- [x] *Showcase* interactivo en `/` con **6 capítulos** y **753 fotogramas WebP locales** en `<canvas>` (`GSAP ScrollTrigger` + `prefers-reduced-motion`).
- [x] Carta `/menu` con **6 categorías**, **18 platillos**, 18 portadas WebP locales, **18 clips MP4** al *hover* y modal accesible *Quick-View*.

### 2. Backend, Seguridad & Base de Datos
- [x] Esquema MySQL 8.0 de **7 tablas** en 3FN (`users`, `categories`, `menu_items`, `restaurant_tables`, `orders`, `order_items`, `order_status_history`) con `orders.idempotency_key`.
- [x] **27 endpoints** (26 REST + 1 SSE `/api/events`), incluyendo `GET /api/auth/me`, `POST /api/auth/sse-ticket` y `PUT /api/tables/:id`.
- [x] Endurecimiento: `Helmet` (`nosniff`, sin `X-Powered-By`), middleware propio `rateLimit.js` con *cooldown* `429` y lockout de login, `Idempotency-Key`, `TAX_RATE` configurable y RBAC estricto.

### 3. Operación en Tiempo Real (Sala, Cocina KDS & Admin)
- [x] `/orders`: Mapa de 10 mesas, constructor de comandas, filtro por estado/mesa con vista *Ver todos* y `ConfirmDialog` para cancelaciones.
- [x] `/kitchen`: Tablero KDS en tiempo real con `GSAP Flip`, filtros por zona y *Solo retrasadas*, y alertas sonoras Web Audio API.
- [x] `/admin`: KPIs diarios, CRUD de categorías/platillos/mesas y conmutador de tema oscuro/claro M3 Expressive.

### 4. QA Automatizado & Documentación SENA ADSO
- [x] `scripts/verify-e2e.mjs` portable (`playwright-core`, RBAC multi-rol, 6/6 capítulos, limpieza E2E y 9 capturas `01..09`).
- [x] `scripts/smoke-prod.mjs` con preflight `client/dist/index.html`, cabeceras de seguridad, `taxRate`, clips MP4 y `400` en `?categoryId=abc`.
- [x] Documentación completa: **36 RF**, **12 RNF**, **36 HU / CU** (plantilla SENA 12 campos), **24 CP** con Matriz de Trazabilidad de 6 columnas, **7 diagramas PNG**, **9 + 1 documentos Word**, Postman (**27 endpoints**) y wireframe (**6 vistas**).
