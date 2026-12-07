# 08 — Gestión de Riesgos, Costos, Licenciamiento y Conclusiones (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Matriz de Gestión de Riesgos (10 Riesgos)

| ID | Riesgo Identificado | Prob. | Impacto | Severidad | Estrategia de Mitigación Implementada |
|---|---|---|---|---|---|
| **R-01** | Duplicación de comandas por doble clic o reintento móvil | Media | Alto | Alta | Soporte `Idempotency-Key` (UUID v4) con índice único en `orders.idempotency_key`. |
| **R-02** | Ataques de fuerza bruta sobre `/api/auth/login` | Media | Alto | Alta | `rateLimit.js` (10 fallos / 15 min / IP + bloqueo correo tras 5 fallos por 10 min) + `Retry-After` y *cooldown* en UI. |
| **R-03** | Exposición del JWT en logs o historial al usar `EventSource` | Media | Alto | Alta | Tickets SSE efímeros de un solo uso (`POST /api/auth/sse-ticket`, hex 48 chars, TTL 60 s). |
| **R-04** | Manipulación de precios desde el navegador cliente | Baja | Crítico | Alta | `orders.service.js` ignora precios del payload y consulta `menu_items.price` en MySQL. |
| **R-05** | Desbordamiento de estado o venta de platos agotados | Media | Medio | Media | Transacción ACID verificando `is_available = 1` y `categories.is_active = 1` con `ROLLBACK` automático y respuesta `400`. |
| **R-06** | Caída o latencia de CDNs externos para imágenes/videos | Media | Medio | Media | 100% de fotogramas (753), portadas WebP (18) y clips MP4 (18) servidos localmente; fuentes/íconos vía Google Fonts CDN con degradación limpia. |
| **R-07** | Degradación de rendimiento en dispositivos de gama baja | Baja | Medio | Media | Precarga progresiva por lotes y respeto estricto de `prefers-reduced-motion: reduce`. |
| **R-08** | Escalación de privilegios entre roles (`waiter` → `admin`) | Baja | Crítico | Alta | Middleware `requireRole(...)` en backend + `ProtectedRoute` en frontend. |
| **R-09** | Desbordamiento visual horizontal en pantallas móviles (375 px) | Media | Bajo | Media | Suite `verify-e2e.mjs` valida `scrollWidth <= innerWidth` en cada vista y durante Flip. |
| **R-10** | Pérdida de datos ante reinicio del contenedor de base de datos | Baja | Crítico | Alta | Volumen persistente `mysql_data` en `docker-compose.yml` y respaldos periódicos `mysqldump`. |

---

## 2. Estimación de Infraestructura, Hardware y Costos

### 2.1 Escenario de Despliegue Recomendado (Restaurante PyME 10–25 Mesas)

| Concepto | Especificación Técnica | Costo Estimado (COP / USD) |
|---|---|---|
| **Licencias de Software Base** | Node.js, React, Express, MySQL Community, Docker (Open Source) | **$0** (Licencias MIT / GPLv2 / Apache 2.0) |
| **Servidor Cloud (VPS)** | 2 vCPU, 2 GB RAM, 40 GB SSD NVMe + Backups semanales | ~$12–$18 USD / mes (~$52.000–$78.000 COP / mes) |
| **Dominio + Certificado SSL** | Dominio `.com` / `.co` + Let's Encrypt TLS automático | ~$15 USD / año (~$65.000 COP / año) |
| **Hardware en Local (Opcional)** | 1 Pantalla táctil KDS 15–21" + 2–3 tabletas/móviles meseros + Router Wi-Fi 6 | ~$2.400.000 COP (inversión única en sala) |
| **Horas de Ingeniería (Referencia SENA)** | 240 horas de desarrollo, QA y documentación (4 Sprints) | Proyecto formativo ADSO (sin costo de licenciamiento) |

---

## 3. Licenciamiento y Cumplimiento Legal (Ley 1581 de 2012)

### 3.1 Licencias de Dependencias y del Proyecto
- **Proyecto Brava & Brasa:** Publicado bajo licencia **MIT** con fines académicos y demostrativos en `https://github.com/TheCarlosS5/brava-y-brasa`.
- **Dependencias principales:** React 19 (MIT), Vite (MIT), Express 4 (MIT), Zod (MIT), Helmet (MIT), `mysql2` (MIT), `bcryptjs` (MIT), `jsonwebtoken` (MIT), `GSAP` (Standard No-Charge License para aplicaciones web gratuitas/internas), MySQL 8.0 Community (GPLv2).

### 3.2 Cumplimiento de Protección de Datos (Ley 1581 de 2012 — Colombia)
- **Minimización de datos:** La vitrina pública (`/` y `/menu`) no recolecta datos personales ni cookies de rastreo publicitario.
- **Datos del personal operativo (`users`):** Solo almacena nombre, correo corporativo, rol y hash irreversible `bcryptjs` (factor 10), sin datos sensibles ni biométricos.
- **Control de acceso y auditoría:** Acceso restringido por RBAC y registro de acciones operativas en `order_status_history`.

---

## 4. Conclusiones y Recomendaciones

### Conclusiones
1. **Brava & Brasa v2.0** demuestra que es posible combinar una experiencia visual cinematográfica (753 fotogramas, M3 Expressive, Quick-View MP4) con una operación transaccional robusta (ACID, idempotencia, SSE en tiempo real).
2. La incorporación de tickets efímeros SSE, `Helmet`, el middleware propio `rateLimit.js` y `ConfirmDialog` eleva el proyecto desde un prototipo funcional hasta un producto listo para producción.
3. La automatización de pruebas (`npm test`, `qa:e2e`, `qa:smoke`) y la generación reproducible de diagramas y entregables Word garantizan trazabilidad y calidad sostenida.

### Recomendaciones Futuras (v3.0)
1. Integrar pasarela de pagos local (Wompi / MercadoPago) y generación de factura electrónica con código QR.
2. Añadir soporte de impresión térmica ESC/POS en cocina y caja mediante puente local.
3. Implementar reportes exportables a Excel/PDF por rango de fechas en `/admin`.

---

## 5. Bibliografía (Formato APA 7)

- Fielding, R. T. (2000). *Architectural Styles and the Design of Network-based Software Architectures* [Tesis doctoral, University of California, Irvine].
- Google. (2025). *Material Design 3 — Expressive Design System*. https://m3.material.io/
- IEEE. (1998). *IEEE Recommended Practice for Software Requirements Specifications (IEEE Std 830-1998)*. Institute of Electrical and Electronics Engineers.
- MySQL. (2025). *MySQL 8.0 Reference Manual: InnoDB Locking and Transaction Model*. Oracle Corporation. https://dev.mysql.com/doc/refman/8.0/en/
- Nielsen, J. (1994). *10 Usability Heuristics for User Interface Design*. Nielsen Norman Group. https://www.nngroup.com/articles/ten-usability-heuristics/
- OWASP Foundation. (2025). *OWASP Top 10 Web Application Security Risks & API Security Top 10*. https://owasp.org/
- República de Colombia. (2012). *Ley Estatutaria 1581 de 2012: Por la cual se dictan disposiciones generales para la protección de datos personales*. Diario Oficial No. 48.587.
- W3C. (2023). *Web Content Accessibility Guidelines (WCAG) 2.1*. World Wide Web Consortium. https://www.w3.org/TR/WCAG21/
