# 06 — Uso de IA, Bitácora de Prompts y Guion de Sustentación (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Declaración Ética y Metodología de Ingeniería Asistida por IA

El desarrollo de **Brava & Brasa v2.0** empleó herramientas de Inteligencia Artificial Generativa bajo un enfoque de **co-ingeniería supervisada**, donde el aprendiz **Carlos Stiven Gutiérrez Ramírez** mantuvo el control arquitectónico, la revisión línea por línea de cada Pull Request y la validación empírica mediante pruebas automatizadas (`npm test`, `qa:e2e`, `qa:smoke`).

Principios aplicados:
1. **Validación Empírica Obligatoria:** Ningún código o afirmación generada por IA se integró sin pasar pruebas contra MySQL 8.0 real y navegador headless Chromium.
2. **Transparencia de Autoría:** Todos los artefactos, commits y PRs (#1 a #9) están trazados en `https://github.com/TheCarlosS5/brava-y-brasa`.
3. **Privacidad de Datos:** No se enviaron secretos (`.env`, `JWT_SECRET`, credenciales de producción) en prompts.

---

## 2. Bitácora de Prompts y Evolución por Pull Requests (`PR #1` .. `PR #9`)

| PR | Rama / Hito | Propósito Técnico y Prompts Clave | Verificación Aplicada |
|---|---|---|---|
| **PR #1** | `feat/db-schema-seed` | Diseño 3FN de 7 tablas MySQL (`schema.sql`) y datos semilla (`seed.sql`) con 6 categorías, 18 platillos y 10 mesas. | `npm run db:init` + inspección de llaves foráneas. |
| **PR #2** | `feat/api-core-acid` | Servidor Express 4, validadores Zod, autenticación JWT + bcryptjs, transacciones ACID en pedidos e historial. | `node --test server/src/tests/api.test.js`. |
| **PR #3** | `feat/sse-realtime` | Canal `GET /api/events` con *heartbeat* de 25 s y difusión de eventos de pedidos, ítems, mesas y menú. | Prueba de suscripción SSE multi-cliente. |
| **PR #4** | `feat/showcase-753-frames` | *Showcase* cinematográfico de 6 capítulos (753 fotogramas WebP locales) con `GSAP ScrollTrigger` y soporte `reduced-motion`. | `verify-e2e.mjs` (6/6 capítulos + canvas pixels). |
| **PR #5** | `feat/menu-media-quickview` | Carta interactiva con 18 portadas WebP locales, clips MP4 al *hover* y modal accesible *Quick-View*. | Verificación de 18 imágenes únicas y cierre `Escape`. |
| **PR #6** | `feat/orders-kds-flip` | Toma de pedidos en `/orders` y tablero KDS en `/kitchen` con `GSAP Flip` y cero desbordamiento horizontal. | Muestreo de 16 cuadros Flip + `375×812`. |
| **PR #7** | `feat/admin-m3-themes` | Panel `/admin` con KPIs, CRUD completo de menú/mesas y conmutador de tema oscuro/claro M3 Expressive. | Prueba CRUD decimal (`19.99`) y captura modo claro. |
| **PR #8** | `feat/security-hardening-v2` | Endurecimiento v2.0: `helmet`, middleware propio `rateLimit.js` con *cooldown* en `/login`, `POST /api/auth/sse-ticket`, `Idempotency-Key`, `TAX_RATE`, `PUT /api/tables/:id`, `ConfirmDialog`, audio KDS. | Suite API v2 + `smoke-prod.mjs` con cabeceras. |
| **PR #9** | `docs/sena-v2-complete` | Suite QA portable (`playwright-core`), 7 diagramas Pillow, 9 documentos SENA + SRS Word, Postman 27 endpoints y wireframe 6 vistas. | `generate-diagrams.py`, `build-docs.py`, `qa:e2e`. |

---

## 3. Guion Cronometrado de Sustentación Oral (15 Minutos)

| Tiempo | Bloque | Qué Mostrar y Explicar |
|---|---|---|
| **00:00 – 02:00** | **1. Contexto y Problema** | Presentación del aprendiz (Carlos Stiven Gutiérrez Ramírez, Ficha `3407799`), problemática de restaurantes tradicionales (comandas perdidas, desincronización sala-cocina) y objetivos de **Brava & Brasa v2.0**. |
| **02:00 – 04:30** | **2. Experiencia Pública (/)** | Demostración en vivo del *Showcase* de 6 capítulos y 753 fotogramas WebP en `<canvas>`, alternancia izquierda/derecha, responsividad `375px` y transición a `/menu` con modal *Quick-View* MP4. |
| **04:30 – 07:30** | **3. Arquitectura, BD y Seguridad** | Explicación del diagrama de capas (`React 19 → Express 4 → MySQL 8`), 7 tablas en 3FN, `Helmet`, `RateLimit` (`429`), tickets efímeros SSE (`POST /api/auth/sse-ticket`) y RBAC. |
| **07:30 – 11:00** | **4. Demo Operativa en Tiempo Real** | Dos ventanas lado a lado: Mesero en `/orders` creando comanda en `M-03` (`Idempotency-Key`, `TAX_RATE`) → aparición instantánea por SSE en Cocina `/kitchen` (audio + `GSAP Flip`) → actualización de KPIs y tema claro/oscuro en `/admin`. |
| **11:00 – 13:30** | **5. Calidad, QA y Documentación** | Ejecución o reporte de `npm test`, `npm run qa:e2e` (9 capturas, 0 errores a11y/overflow) y `npm run qa:smoke`; muestra de la matriz de trazabilidad (36 RF ↔ 24 CP) y colección Postman de 27 endpoints. |
| **13:30 – 15:00** | **6. Cierre y Preguntas** | Conclusiones técnicas, cumplimiento Ley 1581, despliegue con Docker Compose y espacio para preguntas del comité evaluador. |
