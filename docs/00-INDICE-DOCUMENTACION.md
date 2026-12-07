# Índice Maestro de Documentación — Brava & Brasa (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** [https://github.com/TheCarlosS5/brava-y-brasa](https://github.com/TheCarlosS5/brava-y-brasa)

---

## 1. Documentos Markdown Fuente (`docs/markdown/`)

| # | Archivo | Contenido Principal |
|---|---|---|
| 01 | [01-ESPECIFICACION-Y-REQUISITOS.md](markdown/01-ESPECIFICACION-Y-REQUISITOS.md) | Control documental v2.0, IEEE 830 §3.1 Interfaces, 36 RF (`RF-01`..`RF-36`) y 12 RNF cuantificables. |
| 02 | [02-HISTORIAS-DE-USUARIO-Y-SCRUM.md](markdown/02-HISTORIAS-DE-USUARIO-Y-SCRUM.md) | Marco Scrum (4 sprints), 36 Historias de Usuario (`HU-01`..`HU-36`) en Gherkin multi-escenario y 36 Casos de Uso (`CU-01`..`CU-36`) con plantilla SENA de 12 campos. |
| 03 | [03-ARQUITECTURA-BD-Y-UML.md](markdown/03-ARQUITECTURA-BD-Y-UML.md) | Arquitectura en capas (Helmet, RateLimit, SSE tickets, `TAX_RATE`, `Idempotency-Key`, 753 fotogramas / 6 capítulos), diccionario de 7 tablas MySQL, UML, máquinas de estados y secuencia ACID/SSE. |
| 04 | [04-DISENO-API-REST.md](markdown/04-DISENO-API-REST.md) | Especificación completa de los **27 endpoints** (26 REST + 1 SSE), `POST /api/auth/sse-ticket`, `Idempotency-Key`, cabeceras `RateLimit-*`, `Retry-After` y sobres de error. |
| 05 | [05-PLAN-DE-PRUEBAS-Y-CALIDAD.md](markdown/05-PLAN-DE-PRUEBAS-Y-CALIDAD.md) | Criterios de entrada/salida, gestión de defectos, 24 Casos de Prueba (`CP-01`..`CP-24`) y Matriz de Trazabilidad Bidireccional de 6 columnas (`RF ↔ HU ↔ CU ↔ Endpoint ↔ Tabla BD ↔ CP`). |
| 06 | [06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md](markdown/06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md) | Bitácora de ingeniería asistida por IA, historial de PRs #1..#9 y guion cronometrado de sustentación (15 minutos). |
| 07 | [07-DESPLIEGUE-Y-USABILIDAD.md](markdown/07-DESPLIEGUE-Y-USABILIDAD.md) | Guía de despliegue local, Docker y CI/CD, verificación heurística y de usabilidad completa, e índice de 9 capturas de pantalla (`01..09`). |
| 08 | [08-RIESGOS-COSTOS-LICENCIAMIENTO.md](markdown/08-RIESGOS-COSTOS-LICENCIAMIENTO.md) | Matriz de 10 riesgos, estimación de infraestructura y costos, licenciamiento open-source y cumplimiento Ley 1581 de 2012 (Habeas Data), conclusiones y bibliografía APA 7. |
| 09 | [09-MANUAL-DE-USUARIO.md](markdown/09-MANUAL-DE-USUARIO.md) | Manual ilustrado por rol (Visitante, Login/Cooldown, Mesero, Cocina KDS y Administrador) referenciando capturas `01..09`. |

---

## 2. Documentos Word Entregables (`docs/documentos-word/` y `docs/srs/`)

| # | Archivo Word | Generado desde |
|---|---|---|
| 01 | `docs/documentos-word/01-Especificacion-y-Requisitos.docx` | `01-ESPECIFICACION-Y-REQUISITOS.md` |
| 02 | `docs/documentos-word/02-Historias-de-Usuario-Scrum-y-Rubrica.docx` | `02-HISTORIAS-DE-USUARIO-Y-SCRUM.md` |
| 03 | `docs/documentos-word/03-Arquitectura-BD-MER-y-UML.docx` | `03-ARQUITECTURA-BD-Y-UML.md` |
| 04 | `docs/documentos-word/04-Diseno-API-REST-y-SSE.docx` | `04-DISENO-API-REST.md` |
| 05 | `docs/documentos-word/05-Plan-de-Pruebas-y-Calidad.docx` | `05-PLAN-DE-PRUEBAS-Y-CALIDAD.md` |
| 06 | `docs/documentos-word/06-Uso-de-IA-Prompts-y-Sustentacion.docx` | `06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md` |
| 07 | `docs/documentos-word/07-Despliegue-Usabilidad-y-Evidencias.docx` | `07-DESPLIEGUE-Y-USABILIDAD.md` |
| 08 | `docs/documentos-word/08-Riesgos-Costos-y-Licenciamiento.docx` | `08-RIESGOS-COSTOS-LICENCIAMIENTO.md` |
| 09 | `docs/documentos-word/09-Manual-de-Usuario.docx` | `09-MANUAL-DE-USUARIO.md` |
| SRS | `docs/srs/SRS-Completo-Brava-y-Brasa.docx` | Compendio consolidado (01..09 + portada + tabla de contenido) |

---

## 3. Diagramas Técnicos (`docs/diagramas/`)

1. `01-arquitectura-capas.png` — Arquitectura en capas (React 19 + Express 4 + MySQL 8 + SSE + Helmet/RateLimit).
2. `02-modelo-entidad-relacion-mer.png` — Modelo Entidad-Relación (7 tablas, PK, FK, índices e `idempotency_key`).
3. `03-diagrama-clases-uml.png` — Diagrama de Clases UML de dominio y servicios.
4. `04-maquina-estados-comanda.png` — Máquinas de estado de Pedido, Ítem y Mesa.
5. `05-secuencia-acid-sse.png` — Secuencia transaccional ACID (`ROLLBACK`, `409`, `429`, `Idempotency-Key`) y difusión SSE.
6. `06-diagrama-casos-uso-uml.png` — Casos de Uso por actor (`Visitante`, `Mesero`, `Cocina`, `Administrador`).
7. `07-flujo-seguridad-sse-rbac.png` — Flujo de seguridad multicapa (Helmet, RateLimit, JWT, Ticket SSE efímero y RBAC).

---

## 4. Evidencias de Pantalla (`docs/evidencias-pantallas/`)

| # | Archivo | Vista / Escenario |
|---|---|---|
| 01 | `01-hero-desktop.png` | Showcase cinematográfico en escritorio (1440×900, capítulo 01/06) |
| 02 | `02-hero-scroll-pasta.png` | Showcase scrub GSAP en capítulo Pasta (03/06) |
| 03 | `03-hero-mobile.png` | Showcase responsivo en móvil (375×812) |
| 04 | `04-menu-desktop.png` | Carta interactiva (6 categorías, 18 platillos WebP + Quick-View) |
| 05 | `05-login-desktop.png` | Inicio de sesión M3 Expressive con protección de cooldown |
| 06 | `06-orders-desktop.png` | Gestión de mesas y toma de pedidos en sala |
| 07 | `07-kitchen-desktop.png` | Tablero KDS de cocina en tiempo real (GSAP Flip + audio) |
| 08 | `08-admin-desktop.png` | Panel administrativo (KPIs y CRUD) en modo oscuro |
| 09 | `09-admin-light.png` | Panel administrativo en modo claro (tokens M3 dinámicos) |

---

## 5. Artefactos Interactivos y QA

- **Colección Postman (27 endpoints):** [docs/api/postman-collection.json](api/postman-collection.json)
- **Prototipo Wireframe (6 vistas interactivas):** [docs/prototipo-sprint1/wireframe-navegacion.html](prototipo-sprint1/wireframe-navegacion.html)
- **Scripts de QA y Generación:** `scripts/verify-e2e.mjs`, `scripts/smoke-prod.mjs`, `scripts/generate-diagrams.py`, `scripts/build-docs.py`
