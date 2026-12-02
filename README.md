# Brava & Brasa — Sistema de Pedidos para Restaurantes

> **Proyecto Formativo ADSO #5:** Gestión de menú, pedidos, mesas y estados de preparación en tiempo real.  
> **Stack:** React 19 + TypeScript + Vite + GSAP · Node.js + Express + Zod + JWT + SSE · MySQL 8.0 (`mysql2/promise`)

---

## 1. Módulos del Sistema

1. **Intro Audiovisual Interactiva (`/`):** recorrido de 6 capítulos comerciales (*Entrada, Pizza, Pasta, Burger, Volcán, Bebida*) en `<canvas>` con **GSAP ScrollTrigger** sobre **753 fotogramas curados** (**897 archivos WebP** extraídos en `client/public/frames/`), alternancia espejo izquierda ↔ derecha cada capítulo y 6 tarjetas de especialidades en vivo.
2. **Menú Digital (`/menu`):** catálogo por 6 categorías y 18 platillos con portadas WebP locales + previews MP4 `720p` al pasar el cursor, búsqueda instantánea, filtro de disponibles, switch de disponibilidad (`Disponible` / `Agotado` para `admin` y `kitchen`) y envío rápido a comanda.
3. **Pedidos y Mesas (`/orders`):** mapa interactivo por zonas (*Salón Principal, Terraza, Barra*), control de estados de mesa, armado de comandas validado con **Zod**, cálculo exclusivo en servidor (`subtotal`, `IVA 16 %`, `total`), entrega (`Servido`) y cancelación segura.
4. **Cocina en Tiempo Real — KDS (`/kitchen`):** tablero Kanban sincronizado por **Server-Sent Events (`/api/events` autenticado con JWT)** (*Pendientes*, *En preparación*, *Listos en pase*), alerta sonora opcional (Web Audio), cronómetro por segundo, barra de progreso por ítem, alertas de retraso y transiciones animadas con **GSAP Flip**.
5. **Administración (`/admin`):** indicadores del día (*ventas servidas, órdenes activas, ticket promedio, tiempo medio cocina*), Top 5 de platillos, auditoría de transiciones (`order_status_history`) y CRUD completo de **platillos, categorías (crear/editar/ocultar/eliminar) y mesas**.

---

## 2. Documentación Técnica y Entregables ADSO (`docs/`)

Toda la documentación solicitada por el instructor se encuentra organizada por tipo en [docs/00-INDICE-DOCUMENTACION.md](docs/00-INDICE-DOCUMENTACION.md):

### Documento Unificado SRS (Word `.docx` — Arial 12 negro)
- **[docs/srs/SRS-Completo-Brava-y-Brasa.docx](docs/srs/SRS-Completo-Brava-y-Brasa.docx)** — Especificación completa tipo IEEE 830 / ADSO con portada, tabla de contenido, diagramas incrustados y todos los capítulos consolidados.

### Documentos Word Individuales (`docs/documentos-word/` — Arial 12 negro)
- [01-Especificacion-y-Requisitos.docx](docs/documentos-word/01-Especificacion-y-Requisitos.docx) *(32 RF Específicos + 8 RNF)*
- [02-Historias-de-Usuario-Scrum-y-Rubrica.docx](docs/documentos-word/02-Historias-de-Usuario-Scrum-y-Rubrica.docx) *(32 HU con 32 Casos de Uso + Scrum)*
- [03-Arquitectura-BD-MER-y-UML.docx](docs/documentos-word/03-Arquitectura-BD-MER-y-UML.docx) *(Arquitectura, MER, UML y 6 diagramas)*
- [04-Diseno-API-REST-y-SSE.docx](docs/documentos-word/04-Diseno-API-REST-y-SSE.docx) *(Endpoints REST, Zod, RBAC y SSE)*
- [05-Plan-de-Pruebas-y-Calidad.docx](docs/documentos-word/05-Plan-de-Pruebas-y-Calidad.docx) *(15 Casos de Prueba y Evidencias)*
- [06-Uso-de-IA-Prompts-y-Sustentacion.docx](docs/documentos-word/06-Uso-de-IA-Prompts-y-Sustentacion.docx) *(Reglas IA, Prompts y Sustentación)*
- [07-Despliegue-Usabilidad-y-Evidencias.docx](docs/documentos-word/07-Despliegue-Usabilidad-y-Evidencias.docx) *(Despliegue, Usabilidad y 8 capturas UI)*

### Fuentes Markdown, API, Diagramas y Evidencias (`docs/markdown/`, `docs/api/`, `docs/diagramas/`, `docs/evidencias-pantallas/`)

| Documento / Recurso | Contenido Principal |
|---|---|
| [docs/markdown/01-ESPECIFICACION-Y-REQUISITOS.md](docs/markdown/01-ESPECIFICACION-Y-REQUISITOS.md) | Problema, objetivos, alcance y restricciones, actores RBAC, **32 RF Específicos (`RF-01..RF-32`)** y **8 RNF (`RNF-01..RNF-08`)**. |
| [docs/markdown/02-HISTORIAS-DE-USUARIO-Y-SCRUM.md](docs/markdown/02-HISTORIAS-DE-USUARIO-Y-SCRUM.md) | Product Backlog, **32 Historias de Usuario con sus 32 Casos de Uso (`CU-01..CU-32`)**, cronograma Scrum de 4 semanas y rúbrica de 100 pts. |
| [docs/markdown/03-ARQUITECTURA-BD-Y-UML.md](docs/markdown/03-ARQUITECTURA-BD-Y-UML.md) | Arquitectura por capas, MER, diccionario de 7 tablas MySQL, Diagrama de Clases UML, Casos de Uso UML, estados y secuencia ACID/SSE. |
| [docs/markdown/04-DISENO-API-REST.md](docs/markdown/04-DISENO-API-REST.md) | Especificación de endpoints REST, esquemas Zod, matriz RBAC, códigos HTTP y eventos SSE (`/api/events`). |
| [docs/api/postman-collection.json](docs/api/postman-collection.json) | Colección Postman v2.1 lista para importar con login automático JWT. |
| [docs/markdown/05-PLAN-DE-PRUEBAS-Y-CALIDAD.md](docs/markdown/05-PLAN-DE-PRUEBAS-Y-CALIDAD.md) | Estrategia de pruebas, trazabilidad RF/HU y casos verificados (`api.test.js`, `verify-e2e.mjs`, `smoke-prod.mjs`). |
| [docs/markdown/06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md](docs/markdown/06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md) | Cumplimiento de las 7 reglas de IA, bitácora de prompts, flujo Git y **5 ejercicios de modificación en vivo** para sustentación. |
| [docs/markdown/07-DESPLIEGUE-Y-USABILIDAD.md](docs/markdown/07-DESPLIEGUE-Y-USABILIDAD.md) | Guía de despliegue unificado (`npm start` / Docker), plan y protocolo de usabilidad e índice de evidencias visuales. |
| [docs/prototipo-sprint1/wireframe-navegacion.html](docs/prototipo-sprint1/wireframe-navegacion.html) | Prototipo navegable de baja fidelidad del Sprint 1 con las 5 vistas diseñadas. |
| [docs/diagramas/](docs/diagramas/) | 6 diagramas técnicos PNG de alta resolución (Arquitectura, MER, Clases UML, Estados, Secuencia y Casos de Uso). |
| [docs/evidencias-pantallas/](docs/evidencias-pantallas/) | 8 capturas verificadas de prototipos e interfaces en escritorio, móvil, modo oscuro y modo claro. |
| [PROGRESO.md](PROGRESO.md) | Registro cronológico paso a paso del desarrollo y verificaciones. |

---

## 3. Estructura del Proyecto

```text
proyecto-restaurante/
├── client/                  # Frontend React 19 + TypeScript + Vite + GSAP + M3 Expressive
│   ├── public/
│   │   ├── frames/          # 897 fotogramas WebP para Hero Scroll (6 capítulos)
│   │   └── media/           # 18 portadas locales (dishes/*.webp) y clips hover (clips/*.mp4)
│   └── src/
│       ├── api/             # Cliente HTTP tipado
│       ├── components/      # LayoutShell (Navigation Rail / Bar), StatusBadge, ProtectedRoute, Toast
│       ├── context/         # AuthContext (JWT), ThemeContext (Oscuro/Claro), RealtimeContext (SSE)
│       ├── pages/           # ShowcasePage, MenuPage, OrdersPage, KitchenPage, AdminPage, LoginPage
│       ├── styles/          # Tokens Material Design 3 Expressive (m3-tokens.css) y global.css
│       └── utils/           # dishMedia.ts (resolvedor de portadas locales y clips hover)
├── database/
│   ├── schema.sql           # Esquema InnoDB MySQL 8.0 (7 tablas, FK, CHECK e índices)
│   └── seed.sql             # 3 usuarios, 6 categorías, 18 platillos, 10 mesas y 5 órdenes semilla
├── docs/                    # Documentación formal ADSO + colección Postman
├── server/                  # Backend Express ESM + mysql2/promise + Zod + JWT + SSE
│   └── src/
│       ├── config/          # Pool MySQL y helper transaccional ACID withTransaction
│       ├── middlewares/     # auth.js (JWT/RBAC), validate.js (Zod), errorHandler.js
│       ├── realtime/        # sse.js (Server-Sent Events)
│       ├── routes/          # auth, menu, tables, orders, admin
│       ├── scripts/         # initDb.js (npm run db:init)
│       ├── services/        # Lógica de negocio y consultas SQL parametrizadas
│       ├── tests/           # Pruebas automatizadas API contra MySQL (node --test + supertest)
│       └── validators/      # Esquemas Zod compartidos y máquinas de estado
└── videos/                  # 4 videos comerciales MP4 originales
```

---

## 4. Instalación y Ejecución Local

### Requisitos Previos
- **Node.js 20+** y **npm**
- **MySQL 8.0** activo en `localhost:3306` (p. ej. Laragon con usuario `root` sin contraseña, configurado en `server/.env`)

### Comandos Principales

```powershell
# 1. Instalar dependencias (raíz, servidor y cliente)
npm install
npm --prefix server install
npm --prefix client install

# 2. Inicializar o restablecer base de datos MySQL (restaurant_db)
npm run db:init

# 3. Ejecutar Backend (:4000) + Frontend (:5173) en desarrollo
npm run dev

# 4. O modo producción unificado en un solo servidor (:4000)
npm run build
npm start

# 5. O despliegue completo en contenedores (App + MySQL 8.0)
docker compose up --build -d
```

- **Desarrollo:** `http://localhost:5173` | **Producción unificada:** `http://localhost:4000` | **API Health:** `http://localhost:4000/api/health`

### Pruebas y Compilación

> ⚠️ **Advertencia sobre `npm test`:** la suite de integración (`api.test.js`) ejecuta `initDatabase()` al inicio y al final, lo que **borra y vuelve a sembrar** las tablas de la base definida en `DB_NAME` (por defecto `restaurant_db`). Si deseas conservar datos operativos previos, apunta a una **base de datos aislada**:
> ```powershell
> $env:DB_NAME = "restaurant_db_test"
> npm test
> ```

```powershell
# Suite de integración API contra MySQL real
npm test

# Verificación de tipos TypeScript + bundle de producción Vite
npm run build

# Verificación E2E en navegador Chromium (requiere npm run dev activo)
npm run qa:e2e

# Smoke test del servidor unificado de producción (requiere npm run build previo)
npm run qa:smoke
```

---

## 5. Seguridad, Accesos Demo (`/login`) y Canal SSE

- **Canal SSE protegido:** `GET /api/events` exige JWT válido (`Authorization: Bearer` o `?token=<jwt>` usado por `EventSource` tras iniciar sesión). Sin sesión devuelve `401`.
- **Accesos rápidos demo controlados:** las tarjetas de acceso rápido en `/login` se muestran únicamente en desarrollo (`NODE_ENV !== 'production'`) o cuando `ALLOW_DEMO_LOGIN=true` en `server/.env`. En producción (`ALLOW_DEMO_LOGIN=false`), solo se muestra el formulario estándar de correo y contraseña.

| Rol | Correo | Contraseña semilla |
|---|---|---|
| **Administrador** (`admin`) | `admin@restaurante.local` | `123456` |
| **Mesero** (`waiter`) | `mesero@restaurante.local` | `123456` |
| **Cocina** (`kitchen`) | `cocina@restaurante.local` | `123456` |
