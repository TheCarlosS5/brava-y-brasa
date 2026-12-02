# Progreso del Proyecto — Sistema de Pedidos para Restaurantes (Brava & Brasa)

> Registro vivo de lo inspeccionado, construido y verificado paso a paso durante el desarrollo.

---

## Fase 1 — Análisis de Videos, Fotogramas y Paleta M3 Expressive ✅

- **Herramientas instaladas:** `FFmpeg 9.1` (`Gyan.FFmpeg`) + `Python 3.12 / Pillow` para muestreo cromático.
- **Videos revisados en `videos/`:**
  1. `Pizza_dough_being_assembled_4a95334b_1080p.mp4` (`1920×1080`, 24 fps, 190 frames, 7.93 s) — Masa madre girando, salsa pomodoro, pepperoni, mozzarella, cherry, albahaca y cocción final con vapor.
  2. `Pasta_descending_into_bowl_07d32295_1080p.mp4` (`1920×1080`, 24 fps, 190 frames, 7.93 s) — Tagliatelle dorado descendiendo hacia bowl negro mate con crema, parmesano y albahaca.
  3. `Hamburger_floating_layers_animation_0cf1a387_t9.2-15.mp4` (`1280×720`, 24 fps, 139 frames, 5.79 s) — Semillas de sésamo, capas cayendo en slow-motion (carne, cheddar, tomate, lechuga, brioche) y vapor.
  4. `Chocolate_lava_cake_flowing_molten_b03f4783_1080p.mp4` (`1920×1080`, 24 fps, 190 frames, 7.93 s) — Volcán de chocolate con fresas, virutas y ganache fundido.
- **Fotogramas extraídos:** 709 archivos `.webp` (`1280px`) en `client/public/frames/{pizza,pasta,burger,dessert}/` (`21.72 MB` total) listos para *scrubbing* suave en `<canvas>` con GSAP ScrollTrigger.
- **Paleta M3E derivada del estudio oscuro de los videos (WCAG AA/AAA verificada):**
  - `surface`: `#0D0C0A` / `surface-container`: `#171512` (`onSurface`: `#F5EFE6`, contraste **17.10:1**)
  - `primary`: `#E2B574` — Brioche Dorado (`onPrimary`: `#241604`, contraste **9.31:1**)
  - `secondary`: `#A7C77E` — Albahaca Fresca (`onSecondary`: `#15210B`, contraste **8.86:1**)
  - `tertiary`: `#F08C75` — Pomodoro & Fresa (`onTertiary`: `#3B0B06`, contraste **7.05:1**)
  - Modo claro complementario (`#FCF8F2`, `#8A5618`, `#435E24`, `#A63221`) con contrastes > **6.1:1**.

---

## Fase 2 — Base de Datos MySQL 8.0 (`database/`) ✅

- **Motor verificado:** MySQL `8.0.30` (Laragon) ejecutándose en `localhost:3306`.
- `database/schema.sql` creado y ejecutado con 7 tablas InnoDB (`users`, `categories`, `menu_items`, `restaurant_tables`, `orders`, `order_items`, `order_status_history`), llaves foráneas, índices y `CHECK` constraints.
- `database/seed.sql` ejecutado mediante `npm run db:init` (`server/src/scripts/initDb.js`):
  - **3 usuarios demo** (`admin@restaurante.local`, `mesero@restaurante.local`, `cocina@restaurante.local`, contraseña `123456` hasheada con `bcryptjs`).
  - **5 categorías y 15 platillos** (vinculados a los 4 videos del hero: `pizza`, `pasta`, `burger`, `dessert`, más `bebidas`).
  - **10 mesas** (`Salón Principal`, `Terraza`, `Barra`) y **5 pedidos iniciales** (`pending`, `preparing`, `ready` y `served`) con historial de estados verificado vía `mysql.exe`.

---

## Fase 3 — Backend Node.js (`server/`) ✅

- API modular en Express + ESM con pool `mysql2/promise` y transacciones ACID (`withTransaction`).
- Validaciones **Zod** en cuerpo y parámetros (`schemas.js` + `validate.js`), máquina de estados estricta (`ALLOWED_ORDER_TRANSITIONS` y `ALLOWED_ITEM_TRANSITIONS`) y cálculo de subtotal/IVA/total verificado exclusivamente en servidor.
- Autenticación **JWT + bcryptjs** con control de roles (`admin`, `waiter`, `kitchen`).
- Canal en tiempo real **SSE (`/api/events`)** emitiendo `order.created`, `order.updated`, `table.updated` y `menu.updated`.

---

## Fase 4 — Pruebas de Integración Backend ✅

- Ejecutado `npm test` (`node --test src/tests/*.test.js` contra MySQL real): **4/4 pruebas aprobadas (0 fallos, 0 omitidas)** en `1695.92 ms`:
  1. Conectividad MySQL y catálogo público (`GET /api/health` y menú).
  2. Validación de autenticación JWT y bloqueos por rol (RBAC).
  3. Validación Zod, control de stock y mesas en limpieza, totales calculados en servidor, flujo en cocina y cierre de mesa.
  4. CRUD de menú en Administración y métricas agregadas del día (`/api/admin/summary`).

---

## Fase 5 — Frontend React + M3 Expressive + Google Fonts + GSAP ✅

- Instalados React 19, Vite 6, TypeScript, React Router, GSAP + `@gsap/react` y Zod en `client/`.
- Configuradas **Google Fonts** (`Fraunces`, `Plus Jakarta Sans`, `JetBrains Mono` y `Material Symbols Rounded`) en `client/index.html`.
- Implementados los tokens M3E oscuros y claros (`client/src/styles/m3-tokens.css` y `global.css`), cliente HTTP tipado con manejo de errores Zod (`api/client.ts`), contexto de autenticación JWT (`AuthContext`), contexto de tema (`ThemeContext`) y suscripción SSE en vivo (`RealtimeContext`).

---

## Fase 6 — Hero Scroll GSAP + 4 Módulos Operativos ✅

- Implementado `LayoutShell.tsx` adaptativo M3E: barra flotante en el Hero (`/`) + Navigation Rail en escritorio / Navigation Bar inferior en móvil (`< 960px`) + toggle de tema claro/oscuro + indicador SSE `En vivo`.
- Implementado `ShowcasePage.tsx` (`/`): canvas GSAP ScrollTrigger con *scrubbing* progresivo sobre los **709 fotogramas WebP** de los 4 comerciales (Pizza, Pasta, Burger, Volcán de chocolate), selector rápido de capítulos, tarjetas destacadas en vivo desde MySQL y accesos a los 4 módulos.
- Implementados los módulos operativos completos:
  - `LoginPage.tsx` (`/login`): formulario validado con Zod + 3 accesos rápidos demo (`admin`, `waiter`, `kitchen`).
  - `MenuPage.tsx` (`/menu`): catálogo por categorías, búsqueda instantánea, switch rápido de disponibilidad (Admin/Cocina) y envío directo a comanda.
  - `OrdersPage.tsx` (`/orders`): mapa interactivo de mesas por zona, constructor de comanda con validación Zod y notas por platillo, entrega (`Servido`) y cancelación.
  - `KitchenPage.tsx` (`/kitchen`): tablero KDS en tiempo real (SSE) con cronómetro en vivo, alertas de retraso, avance ítem por ítem y transiciones GSAP `Flip`.
  - `AdminPage.tsx` (`/admin`): KPIs del día, top platillos, auditoría de estados y CRUD de menú/mesas con Zod.
- Verificada compilación TypeScript y bundle de producción: `tsc -b && vite build` exitoso (0 errores, 76 módulos en 3.34 s).

---

## Fase 7 — Verificación en Navegador, Responsive y Accesibilidad ✅

- **Hero Scroll GSAP (`ShowcasePage.tsx`):** corregida la sincronización entre el tween scrub de `0.2 s` y el salto directo por pestañas (`01 Pizza`, `02 Pasta`, `03 Burger`, `04 Volcán`), confirmando renderizado activo en `<canvas>` (`canvasActive: true`, `pastaCanvasActive: true`) y transiciones `04 / 04`, `03 / 04` y `02 / 04`.
- **Responsividad (`1440×900` escritorio y `375×812` móvil):** **10/10 comprobaciones sin desbordamiento horizontal (`scrollWidth === innerWidth`)** cubriendo `/`, `/menu`, `/login`, `/admin`, `/orders` y `/kitchen`, en modo oscuro y modo claro.
- **Accesibilidad estructural y salud en vivo:** **0 errores** de consola, **0 peticiones HTTP fallidas** y **0 incidencias** de accesibilidad DOM (1 `<h1>` visible por ruta, controles con nombre accesible, campos de formulario etiquetados).
- **Prueba funcional en vivo + limpieza:** creada la comanda `#6` en mesa `M-03` (`$25.52`) desde `/orders`, verificada en `/kitchen` (KDS SSE) y restaurada la semilla limpia con `npm run db:init`.

---

## Fase 8 — Dinamismo Visual, Scroll Video Ágil y Microinteracciones M3E ✅

- **Scroll-video más reactivo y visible (`ShowcasePage.tsx` y `ShowcasePage.css`):**
  - Rango de scroll ajustado de `+=3600` a `+=2400` (`~600 px` por platillo) para respuesta inmediata con la rueda del ratón, manteniendo `scrub: true` (1:1) incluso si el sistema tiene `prefers-reduced-motion: reduce` activo.
  - Precarga prioritaria más rápida (`24` frames / `16 ms` tras keyframes) con repintado automático apenas llega el fotograma actual.
  - Barra superior de progreso continuo, relleno por capítulo en cada píldora, contador en vivo (`F 001/585`), transición GSAP de textos al cambiar de escena, escala sutil en `<canvas>`, iluminación derecha optimizada y `ScrollTrigger.batch` en tarjetas inferiores con botón directo `Pedir`.
- **Dinamismo en los módulos operativos (`global.css`, `MenuPage.tsx`, `OrdersPage.tsx`, `KitchenPage.tsx`, `AdminPage.tsx`):**
  - Elevación y bordes interactivos `.m3-interactive-card`, zoom fotográfico `.dish-media-frame`, pulso en indicador `En vivo` y entradas escalonadas GSAP al filtrar el menú.
  - Barras de avance de cocción por ticket en Cocina KDS y barras proporcionales de ingresos en *Platillos más pedidos* del panel Admin.
- **Re-verificación tras la edición final:** `npm test` (`4/4` en `1850.61 ms`), `npm run build` (`76` módulos en `3.98 s`), `verify.mjs` (`wheelScrubWorked: true` de `F 001/585` a `F 159/585`, `10/10` vistas sin overflow, `6/6` rutas sin incidencias DOM, `0` errores) y prueba extra confirmada bajo `reducedMotion: 'reduce'` (`F 001/585` -> `F 194/585`).

---

## Fase 9 — Documentación Formal ADSO / SENA Completa ✅

- Generada toda la documentación solicitada en las pautas del instructor dentro de `docs/` y la raíz del proyecto, organizada en carpetas temáticas (`docs/00-INDICE-DOCUMENTACION.md`):
  - `README.md`: visión general, arquitectura del repositorio, comandos de instalación/ejecución, cuentas demo e índice completo de documentos.
  - `docs/srs/SRS-Completo-Brava-y-Brasa.docx`: **SRS Maestro Unificado (IEEE 830 / ADSO)** en formato **Arial 12 color negro (`#000000`)**, portada formal, tabla de contenido y **14 imágenes** (6 diagramas + 8 capturas).
  - `docs/documentos-word/*.docx`: **7 documentos Word independientes aparte** (`01` a `07`) igualmente verificados con **0 violaciones** (`18,261` bloques XML comprobados: 100 % **Arial 12 color negro `#000000`**).
  - `docs/markdown/`: fuentes Markdown ampliadas a **32 Requisitos Funcionales Específicos (`RF-01..RF-32`)**, **8 RNF**, **32 Historias de Usuario con sus 32 Casos de Uso completos (`HU-01/CU-01..HU-32/CU-32`)**, Diagrama de Casos de Uso UML, `15` casos de prueba (`CP-15` producción), despliegue y usabilidad.
  - `docs/api/postman-collection.json`: colección Postman v2.1 importable con login automático JWT.
  - `docs/diagramas/*.png` y `docs/evidencias-pantallas/*.png`: 6 diagramas técnicos PNG sobre fondo blanco y 8 capturas reales verificadas en escritorio/móvil.

---

## Fase 10 — Despliegue en Servidor, Usabilidad y Cierre de Sprints ✅

- **Servidor unificado de producción (`server/src/app.js` + `package.json`):** Express sirve `client/dist` (incluyendo `/frames/*.webp` y fallback SPA) y `/api/*` en un solo puerto (`npm run build && npm start`), verificando HTTP `200` en `/`, `/menu` y `/frames/pizza/frame_0052.webp`, `/api/health` conectado y JSON `404` en `/api/nope` (`smoke_prod.mjs`).
- **Infraestructura de despliegue y Git:** creados `server/.env.example`, `.gitignore`, `Dockerfile`, `docker-compose.yml` (Node 22 + MySQL 8.0) e inicializado repositorio Git local (`git init -b main`).
- **Verificación tras últimos cambios de código:** `npm run build` (`76` módulos, `14.41 s`), `npm test` (`4/4` aprobadas en `4.73 s`), `smoke_prod.mjs` exitoso y auditoría XML de los 8 `.docx` con **0 violaciones**.

---

## Fase 11 — Almacenamiento Local de Portadas y Mejoras de Experiencia ✅

- **Almacenamiento local organizado (`client/public/media/dishes/` + `client/src/utils/dishMedia.ts`):** creadas las portadas `.webp` locales (`pizza-margherita.webp`, `pasta-alfredo.webp`, `burger-obsidian.webp`, `postre-volcan.webp`) y el resolvedor unificado `getDishImageUrl` (prioriza `image_url` local sobre `video_key`), conectado en `ShowcasePage`, `MenuPage`, `OrdersPage` y `AdminPage`.
- **Pedidos (`OrdersPage.tsx`):** buscador rápido dentro de *Nueva Comanda*, miniaturas + tiempos en botones de platillo y panel derecho fijo (`sticky-order-panel`) en escritorio.
- **Cocina KDS (`KitchenPage.tsx` + `RealtimeContext.tsx`):** aviso sonoro opcional (*Web Audio API*) al llegar `order.created` con botón `Sonido KDS activo` y meta estimada visible (`Meta X min`).
- **Administración (`AdminPage.tsx`):** selector local de portada + ruta local con vista previa en vivo, buscador de catálogo, alta rápida de categorías y alternancia `Limpieza / Disponible` en mesas.
- **Build y verificación final:** `vite build` con `manualChunks` (`react-vendor`, `zod-vendor`, `gsap-vendor`, todos `< 365 kB` en `5.33 s`), `npm test` (`4/4` en `2782.58 ms`), Playwright (`10/10` sin overflow, `6/6` rutas a11y DOM sin incidencias, `wheelScrubWorked: true`, `0` errores) y `smoke_prod.mjs` (`200`/`404` OK).

---

## Fase 12 — Integración de 14 Nuevos Comerciales (Google Flow), 18 Platillos y 6 Capítulos Hero ✅

- **Procesamiento multimedia (`videos/nuevos-videos/` → FFmpeg):** a partir de los 14 MP4 generados en Google Flow (`1920×1080`, `24 fps`, `3.92 s`) se extrajeron:
  - **18 portadas `.webp` únicas** (`1280 px`, `26–58 KB`) en `client/public/media/dishes/`.
  - **18 clips cortos `720p` sin audio** (`119–350 KB`, `crf 28`, `+faststart`) en `client/public/media/clips/` para reproducción automática al hacer *hover* sobre las tarjetas en `/menu` (`MenuPage.tsx`, respetando `prefers-reduced-motion`).
  - **2 nuevas secuencias de fotogramas** (`entrada` y `bebida`, `94` frames cada una → **897 fotogramas WebP** totales en `client/public/frames/`), ampliando `ShowcasePage.tsx` a **6 capítulos (`01 Entrada` a `06 Bebida`)** con `753` frames curados y `6` tarjetas destacadas.
- **Base de datos y validaciones (`database/seed.sql`, `schemas.js`, `types/index.ts`, `AdminPage.tsx`):** añadida la categoría `Entradas & Tapas` (**6 categorías** y **18 platillos** totales con `image_url` local único y `video_key` ampliado).
- **Verificación tras los cambios:** `vite build` (`5.46 s`, `77` módulos), `npm test` (`4/4` aprobadas en `3049.88 ms`), Playwright (`menuStats`: `18` tarjetas y `18` portadas únicas, **6/6** capítulos validados, `wheelScrubWorked: true` de `F 001/753` a `F 164/753`, `10/10` vistas sin overflow, `0` errores), `smoke_prod.mjs` (`200`/`404` OK) y base restaurada con `npm run db:init`.

---

## Fase 13 — Correcciones de Auditoría, Endurecimiento de Seguridad y Sincronización Documental ✅

- **Backend & Seguridad:**
  - Corregido el validador Zod de `price` (`schemas.js`) mediante tolerancia epsilon para aceptar exactamente precios de 2 decimales afectados por coma flotante IEEE-754 (p. ej. `19.99`).
  - Extendida la guardia `assertTableCanSetStatus` en `tables.service.js` para bloquear liberación/limpieza con pedidos activos también desde `PUT /api/tables/:id`.
  - Añadido `DELETE /api/menu/categories/:id` (con protección `409` si existen platillos asociados) y ampliada `api.test.js` (**5/5 pruebas** sobre BD aislada `DB_NAME=restaurant_db_test`).
  - Protegido `GET /api/events` con JWT (`requireSseAuth`: cabecera `Bearer` o `?token=` para `EventSource`, rechazando anónimos con `401`) y añadido `GET /api/auth/config` + `ALLOW_DEMO_LOGIN` para deshabilitar botones demo por defecto en producción (`NODE_ENV=production`).
- **Frontend & Fluidez:**
  - Actualizado `AdminPage.tsx` (`video_key` con 6 capítulos, validación decimal en `price` y CRUD completo de categorías: crear, editar, ocultar y eliminar).
  - Eliminados desbordamientos horizontales transitorios en transición `GSAP Flip` de Cocina (`/kitchen`) y carga móvil de `/login` mediante `overflow-x: clip` (`html`, `.app-main`, tablero Kanban), `minWidth: 0` y ajuste de `ToastProvider`.
- **QA Reproducible & Documentación Sincronizada:**
  - Añadidos `scripts/verify-e2e.mjs` (`npm run qa:e2e`), `scripts/smoke-prod.mjs` (`npm run qa:smoke`) y prototipo interactivo Sprint 1 ([docs/prototipo-sprint1/wireframe-navegacion.html](docs/prototipo-sprint1/wireframe-navegacion.html)).
  - Eliminadas rutas absolutas locales en `docs/markdown/`, actualizadas cifras reales (`6` capítulos, `897` fotogramas / `753` curados, `18` platillos en `6` categorías), trazabilidad `CP-01..CP-18 → RF/HU`, portada editable de equipo/ficha/instructor, tabla de contenido visible y actas explícitas para diligenciar participantes reales.
  - Verificación final: `$env:DB_NAME='restaurant_db_test'; npm test` (**5/5**), `npm run build` (**77** módulos en `6.83 s`), `npm run qa:e2e` (**12/12** checks sin overflow incluyendo `login-mobile-load` y `kitchen-flip-transition`, **6/6** rutas a11y `issues: []`), `npm run qa:smoke` (`200`/`401`/`404` OK) y auditoría XML de los 8 `.docx` (**0 violaciones** Arial 12 negro).
