# Brava & Brasa — Sistema Integral de Pedidos y Operación Gastronómica (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** [https://github.com/TheCarlosS5/brava-y-brasa](https://github.com/TheCarlosS5/brava-y-brasa)

---

## Descripción General

**Brava & Brasa v2.0** es una aplicación web full-stack (**React 19 + TypeScript + GSAP + Material Design 3 Expressive + Node.js/Express 4 + MySQL 8.0 + SSE**) diseñada para cubrir tanto la vitrina comercial pública como la operación interna en tiempo real de sala, cocina (KDS) y administración.

### Métricas Clave de la Versión 2.0
- **Showcase Cinematográfico:** 6 capítulos gastronómicos, **753 fotogramas WebP locales**, soporte `prefers-reduced-motion` y alternancia visual izquierda/derecha.
- **Carta Digital:** 6 categorías (*Entradas & Tapas*, *Pizzas Artesanales*, *Pastas Frescas*, *Burgers de Autor*, *Postres & Dulce*, *Bebidas & Coctelería*), **18 platillos** con portadas WebP locales, **18 clips MP4** de previsualización y modal *Quick-View*.
- **API & Tiempo Real:** **27 endpoints** (26 REST + 1 canal SSE `/api/events`), tickets SSE efímeros (`POST /api/auth/sse-ticket`, TTL `60 s`), `Idempotency-Key`, `TAX_RATE` configurable, `Helmet`, middleware de *rate limiting* (`server/src/middlewares/rateLimit.js`) con *cooldown* `429` + bloqueo tras 5 fallos de login y RBAC (`admin`, `waiter`, `kitchen`).
- **Documentación SENA ADSO:** **36 RF**, **12 RNF**, **36 HU / CU**, **24 Casos de Prueba**, **7 diagramas técnicos**, **9 capturas de pantalla**, **9 documentos Word + 1 SRS consolidado**, colección Postman de **27 endpoints** y prototipo wireframe de **6 vistas**.

---

## Requisitos Previos

- **Node.js 20+** (validado en v26.13.1)
- **MySQL 8.0+** (o Docker Compose)
- **Python 3.12+** con `Pillow 13.0.0` y `python-docx 1.2.0` (solo para regenerar diagramas y documentos Word)

---

## Instalación y Puesta en Marcha

```bash
# 1. Instalar dependencias (raíz, servidor y cliente)
npm install
npm --prefix server install
npm --prefix client install

# 2. Inicializar esquema y datos semilla en MySQL 8.0
npm run db:init

# 3. Levantar entorno de desarrollo (API :4000 + Vite :5173)
npm run dev
```

### Despliegue con Docker Compose

Configura `JWT_SECRET` (aleatorio, de al menos 32 caracteres), `DB_PASSWORD` y `MYSQL_ROOT_PASSWORD` con valores distintos en el entorno de Compose. En un volumen MySQL existente, crea primero el usuario `brava_app` con acceso a `restaurant_db` y configura su contraseña en `DB_PASSWORD`. Las variables de inicialización de MySQL solo se aplican a volúmenes nuevos.

```bash
docker compose up --build -d
```

---

## Scripts de QA y Generación de Documentación

| Comando | Descripción |
|---|---|
| `npm test` | Ejecuta pruebas unitarias e integración de la API (`server/src/tests/api.test.js`). |
| `npm run build` | Compila el frontend de producción en `client/dist/`. |
| `npm run qa:e2e` | Ejecuta la suite E2E multi-rol con `playwright-core` (`scripts/verify-e2e.mjs`) y genera 9 capturas. |
| `npm run qa:smoke` | Ejecuta verificación de producción (`scripts/smoke-prod.mjs`: Helmet, `ALLOW_DEMO_LOGIN`, `taxRate`, medios y 400/404). |
| `npm run docs:diagrams` | Genera los 7 diagramas PNG en `docs/diagramas/` (`scripts/generate-diagrams.py`). |
| `npm run docs:build` | Compila los 9 Word + SRS consolidado (`scripts/build-docs.py`) con auto-validación de formato. |

---

## Documentación del Proyecto

Consulta el índice maestro en [docs/00-INDICE-DOCUMENTACION.md](docs/00-INDICE-DOCUMENTACION.md).
