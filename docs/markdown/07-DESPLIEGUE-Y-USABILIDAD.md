# 07 — Despliegue, Operación y Evaluación de Usabilidad (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Opciones de Despliegue

### 1.1 Despliegue Local (Desarrollo y QA)
1. **Clonar repositorio:**
   `git clone https://github.com/TheCarlosS5/brava-y-brasa.git`
2. **Instalar dependencias (raíz, servidor y cliente):**
   - `npm install`
   - `npm --prefix server install`
   - `npm --prefix client install`
3. **Configurar variables de entorno (`server/.env`):**
   Definir `PORT=4000`, `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=restaurant_db`, `JWT_SECRET` (mínimo 32 caracteres), `TAX_RATE=0.16` y `ALLOW_DEMO_LOGIN=true` (solo en desarrollo/demo).
4. **Inicializar MySQL 8.0 (esquema + datos semilla):**
   `npm run db:init`
5. **Ejecutar en desarrollo:**
   `npm run dev` (levanta API en `:4000` y Vite en `:5173`).

### 1.2 Despliegue en Producción Monolítica (Node + `client/dist`)
1. Compilar frontend: `npm run build` (genera `client/dist/index.html`).
2. Ejecutar prueba *smoke* de producción: `npm run qa:smoke`.
3. Iniciar servidor: `NODE_ENV=production ALLOW_DEMO_LOGIN=false npm start`.

### 1.3 Despliegue Contenedorizado con Docker Compose
```bash
docker compose up --build -d
```
- Levanta el servicio `mysql` (MySQL 8.0 con volumen persistente y carga automática de `database/schema.sql` y `database/seed.sql`) y el servicio `app` (multi-stage build `node:22-alpine` exponiendo puerto `4000` con `HEALTHCHECK` en `/api/health`).

### 1.4 Integración Continua (GitHub Actions)
El flujo en `.github/workflows/ci.yml` automatiza:
- Compilación completa del frontend (`npm --prefix client run build`, que ejecuta `tsc -b && vite build`).
- Levantamiento de MySQL 8.0 en contenedor de servicio y ejecución de `npm --prefix server test` contra la base aislada `restaurant_db_test`.

---

## 2. Verificación Heurística de Usabilidad (Nielsen) — Evaluación Completa

| # | Heurística de Nielsen | Evidencia Implementada en Brava & Brasa | Estado |
|---|---|---|---|
| **1** | **Visibilidad del estado del sistema** | Indicador de conexión SSE en barra superior, tarjetas KDS con tiempo transcurrido, cuenta regresiva de *cooldown* (`429`) y toasts de confirmación. | **Cumple (100%)** |
| **2** | **Coincidencia sistema-mundo real** | Vocabulario gastronómico claro (*Entradas & Tapas*, *Salón Principal*, *Comanda*, *En Preparación*, *Listos en pase*), precios decimales e íconos Material Symbols Rounded. | **Cumple (100%)** |
| **3** | **Control y libertad del usuario** | Cierre de modales con `Escape`, botón de retorno en `ConfirmDialog` antes de cancelar órdenes y filtro/búsqueda reversible en `/menu`. | **Cumple (100%)** |
| **4** | **Consistencia y estándares** | Sistema de diseño unificado **Material Design 3 Expressive**, tokens consistentes en modo oscuro/claro y convenciones HTTP/REST estándar. | **Cumple (100%)** |
| **5** | **Prevención de errores** | `ConfirmDialog` en cancelación de pedidos, bloqueo de platillos agotados en `/orders`, validación Zod en tiempo real y llaves `Idempotency-Key`. | **Cumple (100%)** |
| **6** | **Reconocimiento antes que recuerdo** | Portadas WebP + clips MP4 en `/menu`, mapa visual de mesas por zona y pestañas numeradas `01/06..06/06` en el *Showcase*. | **Cumple (100%)** |
| **7** | **Flexibilidad y eficiencia de uso** | Acceso rápido por rol tras login, conmutador de disponibilidad en 1 clic en `/menu` (`admin`/`kitchen`), filtros por zona/*Solo retrasadas* y alertas sonoras en `/kitchen`. | **Cumple (100%)** |
| **8** | **Diseño estético y minimalista** | Tipografía editorial limpia, jerarquía clara por contraste, ausencia de ruido visual y alternancia equilibrada en el *Showcase*. | **Cumple (100%)** |
| **9** | **Ayuda a reconocer, diagnosticar y recuperarse de errores** | Mensajes de error legibles en español (`400`, `401`, `403`, `409`, `429`), temporizador de espera en login y reconexión automática SSE. | **Cumple (100%)** |
| **10** | **Ayuda y documentación** | Manual de Usuario por rol (`09-MANUAL-DE-USUARIO.md`), prototipo wireframe de 6 vistas y colección Postman documentada de 27 endpoints. | **Cumple (100%)** |

---

## 3. Índice de Evidencias Visuales (`docs/evidencias-pantallas/`)

| # | Archivo de Evidencia | Resolución | Descripción |
|---|---|---|---|
| **01** | `01-hero-desktop.png` | `1440×900` | *Showcase* cinematográfico inicial (capítulo `01 / 06` Entradas). |
| **02** | `02-hero-scroll-pasta.png` | `1440×900` | *Showcase* tras *scrubbing* GSAP en capítulo `03 / 06` Pasta. |
| **03** | `03-hero-mobile.png` | `375×812` | *Showcase* responsivo en móvil sin desbordamiento horizontal. |
| **04** | `04-menu-desktop.png` | `1440×900` | Carta digital con 6 categorías, 18 portadas WebP y acceso a *Quick-View*. |
| **05** | `05-login-desktop.png` | `1440×900` | Pantalla de acceso operativo con diseño M3 Expressive. |
| **06** | `06-orders-desktop.png` | `1440×900` | Vista de sala `/orders`: mapa de mesas y constructor de comandas. |
| **07** | `07-kitchen-desktop.png` | `1440×900` | Tablero KDS `/kitchen` en tres columnas con actualizaciones SSE. |
| **08** | `08-admin-desktop.png` | `1440×900` | Panel `/admin` en modo oscuro con KPIs del día. |
| **09** | `09-admin-light.png` | `1440×900` | Panel `/admin` en modo claro con tokens M3 dinámicos. |
