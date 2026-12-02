# 07. Despliegue en Servidor, Pruebas de Usabilidad y Evidencias Visuales

Este documento cierra las actividades finales del **Sprint 1 (evidencia de interfaces/prototipos)** y **Sprint 4 (pruebas de usabilidad, despliegue en servidor y control de versiones Git)**.

---

## 1. Arquitectura y Guía de Despliegue en Servidor (Producción)

A diferencia del modo desarrollo (`npm run dev` con Vite en `:5173` + API en `:4000`), el proyecto soporta **despliegue unificado de producción** donde Express entrega la API (`/api/*`), el canal SSE autenticado (`/api/events?token=...`) y el bundle compilado de React (`client/dist/`, **897 fotogramas WebP** y **36 archivos multimedia** en `media/`) desde un único puerto HTTP.

### 1.1 Configuración previa de entorno (`server/.env.example`)
El repositorio incluye [server/.env.example](../../server/.env.example) sin credenciales reales (el archivo `.env` está excluido en `.gitignore`):

- `PORT`: puerto HTTP del servidor unificado (`4000` por defecto).
- `CLIENT_ORIGIN`: origen permitido en CORS (`http://localhost:4000` o dominio público del servidor).
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`: credenciales MySQL 8.0 (`DB_NAME` permite apuntar a una BD aislada como `restaurant_db_test` durante pruebas).
- `JWT_SECRET`, `JWT_EXPIRES_IN`: clave secreta larga única y duración de sesión (`8h`).
- `ALLOW_DEMO_LOGIN`: en `NODE_ENV=production` permanece desactivado (`false`) por defecto; solo se define `true` en entornos controlados de clase/evaluación.
- `TAX_RATE`: impuesto aplicado en servidor (`0.16`).

### 1.2 Opción A — Despliegue Directo en Servidor Node.js / VPS / Laragon Producción

```powershell
# 1. Instalar dependencias y compilar cliente React/Vite
npm install
npm --prefix server install --omit=dev
npm --prefix client install
npm run build

# 2. Inicializar tablas y datos semilla en MySQL 8.0
npm run db:init

# 3. Levantar servidor unificado de producción (:4000)
npm start
```
Al ingresar a `http://localhost:4000/` (o dominio/IP del servidor detrás de Nginx/Caddy), Express sirve `client/dist/index.html`, los fotogramas `/frames/...` y enruta `/api/*` con caché desactivado en `index.html`.

### 1.3 Opción B — Despliegue en Contenedores (`Dockerfile` + `docker-compose.yml`)
El repositorio incluye [Dockerfile](../../Dockerfile) multietapa (`node:22-alpine`) y [docker-compose.yml](../../docker-compose.yml) que orquesta **MySQL 8.0** (cargando automáticamente `database/schema.sql` y `database/seed.sql`) junto al contenedor `app` *(la verificación con `docker compose up` requiere el motor Docker Desktop encendido)*:

```powershell
docker compose up --build -d
```

### 1.4 Control de Versiones y Acceso de Evaluación (Pendiente de Registro Final)
- El repositorio local está inicializado con `.gitignore` excluyendo `node_modules/`, `.env`, `server/.env`, `client/dist/` y archivos temporales del sistema operativo.
- **Datos de despliegue público (completar por el equipo antes de entregar):**
  - *URL pública del servidor / IP de evaluación:* `[COMPLETAR POR EL EQUIPO]`
  - *URL del repositorio remoto en GitHub:* `[COMPLETAR POR EL EQUIPO]`

---

## 2. Plan, Validación Heurística y Acta de Pruebas de Usabilidad (Sprint 4)

### 2.1 Verificación Técnica y Heurística Ejecutada en Navegador (Playwright / Chromium)
La estructura visual, contraste WCAG, feedback de errores y cero desbordamiento en escritorio (`1440×900`) y móvil (`375×812`) se validaron de forma automatizada con [scripts/verify-e2e.mjs](../../scripts/verify-e2e.mjs):

| Escenario | Rol / Usuario | Qué evalúa | Verificación Técnica Automatizada |
|---|---|---|---|
| **U-01: Descubrimiento audiovisual** | Visitante | Recorrer los **6 capítulos** (*Entrada, Pizza, Pasta, Burger, Volcán, Bebida*) por scroll o pestañas. | **Verificado:** 6 píldoras centradas de salto directo, 3 capítulos en espejo horizontal, texto alternado izquierda ↔ derecha animado y soporte `prefers-reduced-motion: reduce`. |
| **U-02: Búsqueda y disponibilidad** | Visitante / Cocina | Localizar cualquiera de los **18 platillos** en **6 categorías**, distinguir disponibilidad y previsualizar clip `720p`. | **Verificado:** buscador instantáneo, filtros por categoría/disponibles, badge `Disponible`/`Agotado` y 18 portadas WebP únicas. |
| **U-03: Acceso seguro y feedback Zod** | Staff | Validar entradas de login y ocultar accesos rápidos demo en producción (`ALLOW_DEMO_LOGIN=false`). | **Verificado:** mensajes inline Zod por campo y `0 px` de desbordamiento al cargar `/login` en móvil (`375 px`). |
| **U-04: Toma de comanda en salón** | Mesero (`waiter`) | Seleccionar mesa, filtrar platillos con miniatura, enviar comanda y bloquear mesas en limpieza. | **Verificado:** creación real en `/orders`, cálculo exclusivo en servidor y bloqueo `409` en mesas `cleaning`. |
| **U-05: Lectura y fluidez en Cocina KDS** | Cocina (`kitchen`) | Identificar órdenes por estado, escuchar alerta sonora opcional y mover tarjetas entre columnas. | **Verificado:** cronómetro monoespaciado tabular, barra de progreso por ítem, aviso `Meta X min` y `0 px` de overflow durante transición `GSAP Flip`. |

### 2.2 Acta de Sesión con Participantes Reales (Pendiente de Registro Grupal)
Para documentar la evaluación empírica con usuarios reales en clase o restaurante piloto, diligenciar la siguiente tabla con el participante, la fecha y el cronómetro real observado:

| Escenario | Participante / Rol | Fecha | Tiempo Medido (s) | Meta (s) | ¿Completado sin ayuda? / Observaciones |
|---|---|---|---:|---:|---|
| **U-01** Explorar Hero e ir a `/menu` | *[Completar nombre]* | *[YYYY-MM-DD]* | *[Medir]* | `< 20 s` | *[Pendiente de prueba con usuario]* |
| **U-02** Buscar platillo en `/menu` | *[Completar nombre]* | *[YYYY-MM-DD]* | *[Medir]* | `< 15 s` | *[Pendiente de prueba con usuario]* |
| **U-03** Iniciar sesión en `/login` | *[Completar nombre]* | *[YYYY-MM-DD]* | *[Medir]* | `< 20 s` | *[Pendiente de prueba con usuario]* |
| **U-04** Crear comanda en `/orders` | *[Completar nombre]* | *[YYYY-MM-DD]* | *[Medir]* | `< 45 s` | *[Pendiente de prueba con usuario]* |
| **U-05** Avanzar ticket en `/kitchen` | *[Completar nombre]* | *[YYYY-MM-DD]* | *[Medir]* | `< 15 s` | *[Pendiente de prueba con usuario]* |

### 2.3 Revisión Heurística (Nielsen)
- **Visibilidad del estado del sistema:** indicador `En vivo` (cuando hay sesión SSE activa), cronómetros por segundo en KDS y notificaciones *toast* al confirmar acciones.
- **Prevención de errores:** validaciones Zod antes de enviar formularios y bloqueo de liberación prematura de mesas (vía `PATCH` o `PUT`) o eliminación de categorías con platillos.
- **Estética y diseño minimalista:** jerarquía tipográfica `Fraunces` + `Plus Jakarta Sans` + `JetBrains Mono`, contraste WCAG AA/AAA (`> 7.0:1` oscuro / `> 6.1:1` claro) y modo claro diurno con un clic.

---

## 3. Evidencias Visuales y Prototipos Implementados

- **Prototipo interactivo Sprint 1:** [docs/prototipo-sprint1/wireframe-navegacion.html](../prototipo-sprint1/wireframe-navegacion.html) *(estructura navegable de baja fidelidad para las 5 vistas del sistema)*.
- **Capturas verificadas del sistema en `docs/evidencias-pantallas/`:**
  - `01-hero-desktop.png` — Hero audiovisual capítulo `01 / 06` (*Entrada*) en escritorio (`1440×900`).
  - `02-hero-scroll-pasta.png` — Hero capítulo `03 / 06` (*Pasta*) tras salto directo por píldoras centradas y alternancia izquierda ↔ derecha (`753` frames curados).
  - `03-hero-mobile.png` — Vista móvil adaptativa (`375×812`) con barra inferior M3.
  - `04-menu-desktop.png` — Módulo de Menú con **6 categorías** y **18 platillos** con portadas WebP locales únicas.
  - `08-orders-desktop.png` — Módulo de Pedidos y Mesas con buscador, miniaturas y panel sticky de comanda.
  - `10-kitchen-desktop.png` — Módulo Cocina KDS con alerta sonora opcional, meta estimada (`Meta X min`), barras de avance y cronómetros.
  - `07-admin-desktop.png` y `07b-admin-light.png` — Panel de Administración en modo oscuro y modo claro.
