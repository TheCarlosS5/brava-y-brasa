# 05. Plan de Pruebas, Calidad y Evidencias Verificadas

**Suite Backend:** `node --test` + `supertest` contra MySQL real ([api.test.js](../../server/src/tests/api.test.js))  
**Compilación Estática:** TypeScript (`tsc -b`) + Vite Production Build (`vite build`)  
**Suite Navegador E2E / Responsividad:** Chromium headless vía Playwright ([scripts/verify-e2e.mjs](../../scripts/verify-e2e.mjs))  
**Smoke Test Producción Unificada:** servidor Node en modo `production` ([scripts/smoke-prod.mjs](../../scripts/smoke-prod.mjs))

---

## 1. Estrategia de Pruebas (4 Niveles)

1. **Pruebas de Integración Backend & Base de Datos:** reinicializan la base configurada en `DB_NAME` mediante `initDatabase()` en `before()` y `after()` (se recomienda aislar ejecutando `DB_NAME=restaurant_db_test`), realizan peticiones HTTP reales sobre `createApp()` y validan persistencia en MySQL 8.0, transacciones ACID, Zod, RBAC y canal SSE protegido.
2. **Validación de Tipos y Empaquetado Frontend:** verifican cero errores de tipado estricto TypeScript y generación de *chunks* optimizados de producción.
3. **Pruebas E2E, Scroll-Video y Responsividad en Navegador:** recorren las 6 rutas (`/`, `/menu`, `/login`, `/admin`, `/orders`, `/kitchen`) en escritorio (`1440×900`) y móvil (`375×812`), miden píxeles en `<canvas>`, scroll por rueda del ratón, 6 capítulos, modo `reducedMotion: 'reduce'`, creación de pedido, transición KDS frame-a-frame sin overflow, carga móvil de login y errores de consola/red.
4. **Revisión de Accesibilidad y Producción:** contrastes WCAG 2 en tokens M3E, estructura `<h1>`, controles accesibles, campos etiquetados, `alt` en imágenes y servidor unificado `NODE_ENV=production`.

---

## 2. Matriz de Casos de Prueba y Trazabilidad (`RF` / `HU`)

| ID | Módulo / Capa | RF / HU Cubiertos | Escenario Evaluado | Resultado Esperado y Observado |
|---|---|---|---|---|
| **CP-01** | Salud y Menú Público | `RF-09`, `RF-10`, `HU-09` | `GET /api/health`, `/api/menu/categories`, `/api/menu` y `/api/auth/config` | HTTP `200`, `db: "connected"`, `>= 6` categorías, `>= 18` platillos y config booleana. (**Aprobado** — `api.test.js`) |
| **CP-02** | Protección Canal SSE | `RF-30`, `HU-30` | `GET /api/events` sin token, con token inválido y con JWT válido | `401` sin JWT o JWT inválido; `200 text/event-stream` (`event: connected`) con JWT válido. (**Aprobado** — `api.test.js`) |
| **CP-03** | Auth + Zod | `RF-05`, `HU-05` | `POST /api/auth/login` con correo mal formado o clave errónea | HTTP `400` en formato inválido; HTTP `401` en clave incorrecta. (**Aprobado** — `api.test.js`) |
| **CP-04** | Seguridad RBAC | `RF-07`, `HU-07` | `waiter` consulta `/api/admin/summary`; `kitchen` intenta `POST /api/orders` | HTTP `403 Acceso denegado` en ambos casos. (**Aprobado** — `api.test.js`) |
| **CP-05** | Pedidos (Zod + Stock) | `RF-18`, `RF-19`, `HU-19` | Envío de orden vacía `[]` o con platillo #12 (*Panna Cotta*, agotado) | HTTP `400` rechazado por Zod / regla de inventario. (**Aprobado** — `api.test.js`) |
| **CP-06** | Mesas (Limpieza) | `RF-17`, `RF-19`, `HU-17` | Crear orden en mesa #8 (`T-03`, estado `cleaning`) | HTTP `409 Conflict`, sin crear orden en MySQL. (**Aprobado** — `api.test.js`) |
| **CP-07** | Pedidos ACID + Totales | `RF-20`, `HU-20` | Crear comanda en `M-03` (`2× $16.50 + 1× $5.50`) | HTTP `201`, `subtotal: 38.5`, `tax: 6.16`, `total: 44.66`, mesa pasa a `occupied`. (**Aprobado** — `api.test.js`) |
| **CP-08** | Máquina de Estados | `RF-22`, `HU-22` | Intentar pasar orden `pending → served` directamente | HTTP `409 Transición inválida`. (**Aprobado** — `api.test.js`) |
| **CP-09** | Guardia de Mesa Activa (`PATCH` & `PUT`) | `RF-17`, `RF-29`, `HU-17` | Intentar liberar `M-03` con orden activa vía `PATCH /status` y `PUT /tables/:id` | HTTP `409 Conflict` bloqueando liberación prematura por ambas vías. (**Aprobado** — `api.test.js`) |
| **CP-10** | Cocina (Promoción Automática) | `RF-22`, `RF-25`, `HU-25` | Avanzar ítem 1 a `cooking` y ambos ítems a `ready`; servir y liberar | Promoción automática `preparing → ready`; tras `served`, libera `M-03` (`200`). (**Aprobado** — `api.test.js`) |
| **CP-11** | Admin CRUD Platillos (`19.99`) | `RF-27`, `RF-28`, `RF-29`, `HU-29` | Precio `-5` y `19.999` vs precio válido `19.99` en `POST /api/menu` + borrado + KPIs | `400` en `-5` y `19.999`; `201` con `price: 19.99`; `revenue_today > 0`. (**Aprobado** — `api.test.js`) |
| **CP-12** | Admin CRUD Categorías | `RF-29`, `HU-29` | `DELETE` en categoría poblada (`#1`); `POST`, `PUT` y `DELETE` en categoría nueva | `409` si tiene platillos; `201`, `200` (`is_active: false`) y `200` al borrar vacía. (**Aprobado** — `api.test.js`) |
| **CP-13** | Hero Scroll 6 Capítulos & Reducido | `RF-01..RF-04`, `HU-01..HU-04` | Scroll de rueda `650 px` en `/` + saltos `06..03` (espejo/alternancia `isRight`) + `reducedMotion: 'reduce'` | Píxeles en `<canvas>`, `wheelScrubWorked: true`, `4/4` capítulos `06/06..03/06` (`isRight: true/false/true/false`), `canvas[data-frame] 1 → 202` reducido. (**Aprobado** — `verify-e2e.mjs`) |
| **CP-14** | Menú 18 Portadas Únicas | `RF-09..RF-13`, `HU-09..HU-13` | Carga de `/menu` comprobando tarjetas e imágenes WebP locales | `cardCount: 18`, `imgCount: 18`, `uniqueImgCount: 18`. (**Aprobado** — `verify-e2e.mjs`) |
| **CP-15** | Flujo E2E UI Admin, Pedidos y KDS | `RF-18..RF-31`, `HU-18..HU-31` | Login formulario, tema claro/oscuro, creación `$19.99` y controles de categoría en Admin, comanda en `/orders`, cola `/kitchen` | Flujo completo sin fallos; `adminHasCategoryControls: true`. (**Aprobado** — `verify-e2e.mjs`) |
| **CP-16** | Responsividad Dual y Transiciones | `RNF-05`, `HU-25`, `HU-31` | Medición `scrollWidth <= innerWidth` (incluye carga `/login` móvil y transición `GSAP Flip` en `/kitchen`) | **12/12** mediciones con `overflow: false` (`login-mobile-load: 375`, `kitchen-flip-transition: 1440`). (**Aprobado** — `verify-e2e.mjs`) |
| **CP-17** | Accesibilidad Estructural DOM | `RNF-04`, `HU-03`, `HU-31` | Revisión de `<h1>`, botones/enlaces, `<label>` y `alt` en las 6 rutas | **6/6** rutas con `h1Count: 1`, `issues: []`, `errors: []`, `failedRequests: []`. (**Aprobado** — `verify-e2e.mjs`) |
| **CP-18** | Servidor Unificado Producción | `RF-06`, `RF-30`, `RF-32`, `RNF-08` | `npm run qa:smoke` (`NODE_ENV=production`) consultando `/`, `/menu`, media, `/api/health`, `/api/auth/config`, `/api/events`, `/api/nope` | Home/Menu/Frames/Media `200`, `demoLoginEnabled: false`, SSE sin JWT `401`, `/api/nope` `404` JSON. (**Aprobado** — `smoke-prod.mjs`) |

---

## 3. Registro Real de Ejecución Final

Comandos reproducibles ejecutados sobre la versión actual del repositorio:

1. **Pruebas Backend en BD aislada (`$env:DB_NAME='restaurant_db_test'; npm test`):**
   - **Resultado:** `tests 5, pass 5, fail 0, cancelled 0, skipped 0` — duración `3630.60 ms`.
2. **Compilación TypeScript + Vite (`npm run build`):**
   - **Resultado:** `tsc -b && vite build` exitoso, `77` módulos transformados en `5.53 s` (`dist/assets/*`, 0 errores).
3. **Verificación E2E Chromium (`npm run qa:e2e` vía `scripts/verify-e2e.mjs`):**
   - `canvasActive: true`, `pastaCanvasActive: true`, `wheelScrubWorked: true`, `reducedMotionWorked: true` (`canvas[data-frame] 1 → 202`).
   - `menuStats`: `cardCount: 18`, `uniqueImgCount: 18`; `chapterChecks`: `4/4` `matched: true` (verificado `isRight: true/false`); `adminHasCategoryControls: true`.
   - `overflowChecks`: **`12/12` en `false`** (incluyendo `login-mobile-load` y `kitchen-flip-transition`).
   - `a11yChecks`: `6/6` rutas con `issues: []`; `errors: []`, `failedRequests: []`.
4. **Smoke Test de Producción (`npm run qa:smoke` vía `scripts/smoke-prod.mjs`):**
   - `homeStatus: 200`, `menuStatus: 200`, `health.db: "connected"`, `demoLoginEnabled: false`, `sseUnauthStatus: 401`, `frameStatus: 200`, `dishCoverStatus: 200`, `api404Status: 404`.
5. **Restauración de Semilla Limpia (`npm run db:init`):**
   - `Base de datos restaurant_db inicializada y poblada correctamente.`

---

## 4. Protocolo Manual de Aceptación / Demostración en Clase

Para validar manualmente durante la sustentación en vivo:
1. Abrir `http://localhost:5173/` y deslizar suavemente hacia abajo para recorrer los **6 capítulos** (*Entrada, Pizza, Pasta, Burger, Volcán, Bebida*) o usar las píldoras de salto directo.
2. Ingresar a `/login` con **Mesero** (`mesero@restaurante.local`), crear una comanda en `/orders` sobre mesa `M-03` y observar su llegada instantánea vía SSE autenticado a `/kitchen` (en otra pestaña con **Cocina**).
3. En `/kitchen`, pulsar los platillos hasta `Listo` para ver la promoción automática a *Listos en pase*.
4. En `/orders`, pulsar **Entregar (Servido)** y verificar en `/admin` (**Administración**) el incremento en *Ventas servidas hoy*, *Top platillos*, *Auditoría de Estados* y el CRUD completo de platillos (`$19.99`), categorías y mesas.
