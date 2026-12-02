# 06. Uso Responsable de Inteligencia Artificial, Bitácora de Prompts y Guía de Sustentación

Este documento cumple con las **Secciones 6, 7 y 8** establecidas por el instructor ADSO: evidenciar cómo la Inteligencia Artificial acompañó el ciclo de desarrollo con enfoque en **generación de interfaces y validaciones**, mantener transparencia sobre los *prompts* clave, documentar el flujo Git en equipo y preparar al equipo para **modificaciones en vivo durante la sustentación**.

---

## 1. Cumplimiento de las 7 Reglas de Trabajo con IA

| Regla del Instructor | Cómo se cumplió en el proyecto *Brava & Brasa* |
|---|---|
| **1. Todo código generado con IA debe ser revisado y explicado por el aprendiz.** | Cada capa (`schema.sql`, `orders.service.js`, `schemas.js`, `ShowcasePage.tsx`) cuenta con estructura modular comentada, tipado estricto TypeScript y explicación detallada en [03-ARQUITECTURA-BD-Y-UML.md](./03-ARQUITECTURA-BD-Y-UML.md). |
| **2. Mantener repositorio GitHub del equipo.** | Proyecto organizado en monorepo limpio (`database/`, `server/`, `client/`, `docs/`, `scripts/`, `PROGRESO.md`). *(El equipo debe crear los commits por rama/autor y publicar el enlace remoto en GitHub antes de entregar.)* |
| **3. Documentar los prompts más importantes.** | Registrados en la Sección 3 de este documento junto con las decisiones técnicas resultantes. |
| **4. No entregar código que el equipo no pueda explicar.** | Se incluye guía de defensa por archivo y mecanismo ACID/SSE/Zod en la Sección 4. |
| **5. Participación demostrable de cada integrante.** | Distribución sugerida en [02-HISTORIAS-DE-USUARIO-Y-SCRUM.md](./02-HISTORIAS-DE-USUARIO-Y-SCRUM.md) y plantilla de registro individual de revisiones/commits en la Sección 6. |
| **6. La aplicación debe tener pruebas funcionales.** | Verificado con `npm test`, `npm run build`, `npm run qa:e2e` ([scripts/verify-e2e.mjs](../../scripts/verify-e2e.mjs)) y `npm run qa:smoke` ([scripts/smoke-prod.mjs](../../scripts/smoke-prod.mjs)) documentados en [05-PLAN-DE-PRUEBAS-Y-CALIDAD.md](./05-PLAN-DE-PRUEBAS-Y-CALIDAD.md). |
| **7. La sustentación incluye modificaciones en vivo.** | Documentados 5 ejercicios concretos de modificación rápida en vivo en la Sección 5. |

---

## 2. Mapa de Herramientas Utilizadas en el Ciclo

- **Análisis e Ideación / Código y Documentación (Gemini / Antigravity / ChatGPT):** levantamiento de requisitos, diseño relacional MySQL, arquitectura Express + transacciones ACID, generación de interfaz React M3 Expressive, esquemas de validación Zod, pruebas automatizadas y documentación técnica.
- **Análisis Multimedia Local (`FFmpeg 9.1` + `Python 3.12 / Pillow`):** inspección de los videos comerciales en `videos/`, extracción de **897 fotogramas WebP** (**753 curados** en 6 capítulos Hero), **18 portadas locales (`1280px`)** y **18 clips `720p`** (`client/public/media/`).
- **Validación de API REST (Postman + `supertest`):** colección exportada en [docs/api/postman-collection.json](../api/postman-collection.json) y pruebas automatizadas en [api.test.js](../../server/src/tests/api.test.js).
- **Control de Calidad Visual (Playwright + Chromium):** verificación responsiva desktop/móvil, *scroll-scrub* en `<canvas>` y revisión estructural DOM.
- **Asistencia en Editor y Versionamiento (GitHub Copilot / GitHub):** autocompletado puntual en editor y flujo colaborativo por *Pull Requests*.

---

## 3. Catálogo de Prompts Clave Utilizados (Resumen Trazable)

> En cumplimiento del foco IA del Proyecto #5 (**generación de interfaces y validaciones**), se documentan los prompts orientadores más relevantes y la verificación humana realizada sobre su salida.

### Prompt 1 — Inspección de videos, extracción de fotogramas y paleta M3 Expressive
- **Intención:** derivar una paleta Material Design 3 Expressive directamente de los videos comerciales locales y preparar los fotogramas para scroll interactivo con GSAP y previews locales de platillos.
- **Prompt resumido:** *"Revisa los videos comerciales MP4 generados, extrae sus fotogramas en WebP optimizados para scroll en canvas con GSAP ScrollTrigger más portadas y clips locales organizados para el menú, selecciona una paleta M3 Expressive oscura con tokens WCAG."*
- **Validación y ajuste humano/técnico:** se comprobaron los ratios de contraste (`17.10:1` superficie oscura, `9.31:1` primario `#E2B574`, `6.13:1+` modo claro), se configuró `ScrollTrigger` compatible con `prefers-reduced-motion` (`scrub: true`), y se amplió finalmente a **6 capítulos (`+=3000`, `753` fotogramas curados de `897` totales)** más **18 portadas WebP y 18 clips `720p`**.

### Prompt 2 — Esquema MySQL 8.0, transacciones ACID y seguridad
- **Intención:** asegurar integridad de datos entre salón y cocina sin depender de cálculos en el navegador ni exposiciones indebidas.
- **Prompt resumido:** *"Diseña el esquema MySQL 8.0 (InnoDB) para menú, mesas, pedidos, ítems e historial de estados, junto con validadores Zod en Node.js/Express, SSE autenticado por JWT y transacciones ACID que calculen subtotal, IVA 16% y total exclusivamente en servidor."*
- **Validación y ajuste humano/técnico:** se corrigió la precisión decimal flotante de `price` en Zod (`19.99 * 100 === 1998.9999...` resuelta mediante tolerancia epsilon), se extendió la guardia de órdenes activas también a `PUT /api/tables/:id`, y se exigió JWT en `/api/events` más control de accesos demo (`ALLOW_DEMO_LOGIN`).

### Prompt 3 — Módulos operativos responsivos y tiempo real SSE
- **Intención:** construir los 4 módulos (`Menú`, `Pedidos`, `Cocina KDS`, `Administración`) con actualización en vivo, CRUD completo y adaptados a móvil (`375px`).
- **Prompt resumido:** *"Genera los 4 módulos operativos en React + TypeScript conectados por SSE (`/api/events?token=`), tablero KDS con cronómetro y GSAP Flip, CRUD de platillos/categorías/mesas en Admin y Navigation Rail / Bar."*
- **Validación y ajuste humano/técnico:** las auditorías en Chromium detectaron desbordamiento horizontal temporal en la transición `Flip` de `/kitchen` y al cargar `/login` en móvil; se corrigió con `overflow-x: clip` en `html`, `.app-main` y el tablero Kanban, además de `minmax(min(100%, 300px), 1fr)` en Login y controles de edición/eliminación de categorías en Admin.

### Prompt 4 — Pruebas integrales y documentación ADSO
- **Intención:** consolidar evidencias reproducibles y toda la documentación exigida para sustentación SENA.
- **Prompt resumido:** *"Implementa pruebas automáticas de API y navegador cubriendo RBAC, validaciones Zod, estado de mesas, KDS y accesibilidad DOM, y documenta especificación, SCRUM, MER, UML, API REST, Postman y guía de sustentación."*

---

## 4. Puntos Clave para Explicar en la Sustentación Técnica

1. **¿Por qué no calculan el total en React?** React muestra una vista previa informativa, pero `orders.service.js` (`createOrder`) consulta los precios directamente en `menu_items` dentro de una transacción `withTransaction` (`BEGIN ... COMMIT / ROLLBACK`), evitando manipulación de precios desde el cliente.
2. **¿Cómo evitan vender un plato agotado o pedir en una mesa en limpieza?** `createOrder` verifica `table.status === 'cleaning'` (responde `409`) y `dbItem.is_available` (responde `400`). Además, `restaurant_tables` tiene bloqueo `FOR UPDATE` mientras dura la transacción.
3. **¿Cómo funciona Cocina en Tiempo Real?** Cuando `createOrder`, `updateOrderStatus` o `updateOrderItemStatus` hace `COMMIT`, llama a `broadcastEvent('order.created' | 'order.updated', ...)`. `RealtimeContext.tsx` escucha `/api/events` con `EventSource` y dispara la recarga automática en KDS y Pedidos; `KitchenPage.tsx` anima el cambio de columna con `GSAP Flip`.
4. **¿Qué aporta Zod frente a MySQL `CHECK`?** Zod valida formato, tipos y rangos antes de abrir conexión (`validate.js` devuelve `400` con lista detallada de campos), mientras MySQL garantiza la última barrera de integridad (`CHECK (price > 0)`, `CHECK (quantity BETWEEN 1 AND 50)` y llaves foráneas `RESTRICT`/`CASCADE`).

---

## 5. Ejercicios Prácticos para Modificaciones en Vivo (Regla 7)

Si el instructor solicita un cambio en vivo frente al código, estos 5 puntos permiten modificar y comprobar al instante (Vite HMR recarga el frontend automáticamente y `node --watch-path=src` reinicia la API):

| Posible solicitud del instructor | Archivo exacto | Qué cambiar y verificar |
|---|---|---|
| **1. Cambiar el porcentaje de IVA (p. ej. 16 % → 19 %)** | [orders.service.js](../../server/src/services/orders.service.js) (`TAX_RATE`) y `server/.env` | Ajustar `0.16` → `0.19` (y etiqueta visual en `OrdersPage.tsx`). Crear pedido nuevo y comprobar el nuevo cálculo automático en respuesta JSON y tarjeta. |
| **2. Cambiar umbral de alerta en Cocina (p. ej. alerta 3 min antes)** | [KitchenPage.tsx](../../client/src/pages/KitchenPage.tsx) (`delayed`) | Modificar `const delayed = elapsed > order.estimated_prep_minutes * 60` (ej. `* 30` para demo rápida) y observar el resaltado `tertiary` inmediato en `/kitchen`. |
| **3. Cambiar velocidad/recorrido del Scroll Video Hero** | [ShowcasePage.tsx](../../client/src/pages/ShowcasePage.tsx) | Ajustar `end: '+=3000'` (por ej. `'+=1800'` más rápido o `'+=3600'` más pausado) en el `ScrollTrigger` principal y recargar `/`. |
| **4. Cambiar color primario o acento M3E** | [m3-tokens.css](../../client/src/styles/m3-tokens.css) | Editar `--md-sys-color-primary` (en `:root` o `[data-theme='light']`) y validar que botones, rail activo y bordes cambien globalmente en vivo. |
| **5. Agregar validación de longitud mínima o regla Zod** | [schemas.js](../../server/src/validators/schemas.js) | Ajustar p. ej. `max(50)` en `quantity` o `min(2)` en `menuItemSchema.name`, probar desde Postman o el formulario `/admin` y confirmar respuesta HTTP `400`. |

---

## 6. Participación Individual y Flujo GitHub (Completar por el Equipo)

> **Nota para la entrega:** Antes de enviar la versión final al instructor, cada aprendiz debe registrar sus *commits* reales en el repositorio remoto de GitHub y completar esta tabla de autoría y revisión humana.

| Aprendiz (Nombre y Documento) | Rol / Módulo Asignado | Prompts / Archivos Revisados | Rama / Hash de Commit o PR |
|---|---|---|---|
| *[Completar Aprendiz 1]* | Backend Auth, BD y Seguridad (`/api/auth`, `schema.sql`, `sse.js`) | `database/*`, `auth.*`, `sse.js`, `api.test.js` | *[Pendiente: rama/commit GitHub]* |
| *[Completar Aprendiz 2]* | Lógica de Salón y Cocina (`orders.*`, `tables.*`, `/orders`, `/kitchen`) | `orders.service.js`, `OrdersPage.tsx`, `KitchenPage.tsx` | *[Pendiente: rama/commit GitHub]* |
| *[Completar Aprendiz 3]* | Hero Audiovisual, Menú y M3E (`ShowcasePage`, `MenuPage`, `AdminPage`) | `ShowcasePage.tsx`, `dishMedia.ts`, `AdminPage.tsx` | *[Pendiente: rama/commit GitHub]* |
| *[Completar Aprendiz 4]* | QA, Pruebas E2E, Despliegue y Documentación (`docs/`, `scripts/`) | `verify-e2e.mjs`, `smoke-prod.mjs`, `SRS .docx` | *[Pendiente: rama/commit GitHub]* |

```powershell
# Flujo estándar por integrante hacia el remoto del equipo:
git checkout -b feat/modulo-asignado
git add .
git commit -m "feat(modulo): descripcion del cambio revisado"
git push -u origin feat/modulo-asignado
```
