# 01 — Especificación de Requisitos de Software (SRS — IEEE 830)

## 1. Control Documental

| Campo | Valor |
|---|---|
| **Proyecto** | Brava & Brasa — Sistema Integral de Pedidos y Operación Gastronómica |
| **Versión** | `2.0.0` |
| **Fecha** | Diciembre de 2026 (`2026-12`) |
| **Autor / Aprendiz** | Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`) |
| **Programa** | Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA |
| **Ficha** | `3407799` |
| **Repositorio GitHub** | `https://github.com/TheCarlosS5/brava-y-brasa` |
| **Estándar de Referencia** | IEEE 830-1998 / ISO/IEC/IEEE 29148 |

---

## 2. Resumen Ejecutivo

**Brava & Brasa** es una plataforma web full-stack diseñada para digitalizar la experiencia gastronómica de un restaurante artesanal desde dos frentes complementarios:

1. **Experiencia Comercial (Front-of-House):** Un *Showcase* cinematográfico interactivo de 6 capítulos y 753 fotogramas locales sincronizados con *scroll* (`GSAP ScrollTrigger`), acompañado de una carta digital de 6 categorías y 18 platillos con portadas WebP locales, previsualización en video MP4 al pasar el cursor y modal *Quick-View*.
2. **Operación Interna en Tiempo Real (Back-of-House):** Un ecosistema autenticado por roles (`waiter`, `kitchen`, `admin`) respaldado por Node.js, Express 4, MySQL 8.0 (transacciones ACID e idempotencia) y *Server-Sent Events* (SSE) con tickets efímeros de un solo uso para sincronizar sala, cocina (KDS) y administración sin recargas manuales.

---

## 3. Descripción General del Proyecto

### 3.1 Planteamiento del Problema
En restaurantes de servicio completo con alta rotación, la toma manual de comandas en papel o sistemas desconectados genera cuatro cuellos de botella críticos:
- **Pérdida y ambigüedad de comandas:** Notas ilegibles o modificaciones verbales que provocan reprocesos en cocina.
- **Desincronización sala-cocina:** El mesero desconoce en qué momento exacto un plato pasa a preparación o está listo para entrega.
- **Sobrecarga visual y fricción de uso:** Interfaces obsoletas con múltiples pantallas bloqueantes que ralentizan al personal en horas pico.
- **Ausencia de trazabilidad e idempotencia:** Doble envío accidental de pedidos en conexiones móviles inestables y falta de historial auditable de estados.

### 3.2 Propósito
Proveer una aplicación web progresiva, segura, responsiva y auditada bajo principios de **Material Design 3 Expressive** que unifique la vitrina gastronómica pública con la operación transaccional en tiempo real de meseros, cocineros y administradores.

### 3.3 Justificación
- **Técnica:** Demuestra dominio integral del ciclo de vida de software ADSO (modelado relacional 3FN, API RESTful validada con Zod, seguridad multicapa con Helmet/RateLimit/JWT, SSE en tiempo real, animaciones de alto rendimiento a 60 fps y pruebas automatizadas E2E + smoke).
- **Operativa:** Reduce el tiempo entre toma de comanda y visualización en cocina a menos de 300 ms, elimina duplicados mediante `Idempotency-Key` y automatiza el cálculo de impuestos configurables (`TAX_RATE`).
- **Experiencia de Usuario:** Eleva la percepción de marca mediante narrativa visual cinematográfica con soporte estricto para `prefers-reduced-motion` y accesibilidad WCAG 2.1 AA.

### 3.4 Objetivos

#### Objetivo General
Desarrollar e implantar el sistema web **Brava & Brasa v2.0** para gestionar el catálogo gastronómico, la toma de pedidos en mesa, el despacho en cocina (KDS) y la administración operativa en tiempo real bajo estándares de calidad SENA ADSO.

#### Objetivos Específicos
1. Construir una vitrina pública interactiva con *scroll-scrubbing* de 6 capítulos (753 fotogramas WebP locales) y una carta digital de 18 platillos con clips MP4 y modal *Quick-View*.
2. Implementar autenticación stateless con JWT, control de acceso basado en roles (RBAC), limitación de tasa (*rate limiting*) y tickets efímeros para conexiones SSE.
3. Garantizar la integridad transaccional (ACID) en la creación de pedidos con `Idempotency-Key`, cálculo dinámico de impuestos (`TAX_RATE`) y actualización automática de estados de mesa.
4. Desplegar un tablero KDS en cocina con transiciones fluidas (`GSAP Flip`), filtros por zona / pedidos retrasados y alertas sonoras sintetizadas mediante Web Audio API.
5. Proveer un panel administrativo para CRUD completo de categorías, platillos y mesas, además de métricas operativas diarias y soporte de tema claro/oscuro.
6. Validar la calidad mediante pruebas unitarias/integración de API, pruebas E2E multi-rol con `playwright-core` y pruebas *smoke* de producción.

### 3.5 Alcance
El sistema cubre:
- Portal público (`/`, `/menu`) sin autenticación requerida.
- Portal operativo protegido (`/login`, `/orders`, `/kitchen`, `/admin`).
- API RESTful de 26 endpoints + 1 canal SSE (`/api/events`) documentados en Postman y Markdown.
- Base de datos relacional MySQL 8.0 con 7 tablas e historial completo de transiciones.
- Empaquetado reproducible con Docker (`Dockerfile` y `docker-compose.yml`) y suite de QA automatizada.

Quedan fuera del alcance de la versión 2.0: pasarela de pagos con tarjeta bancaria en línea, facturación electrónica DIAN y aplicación móvil nativa compilada (iOS/Android).

### 3.6 Perspectiva del Producto
Brava & Brasa opera como aplicación monolítica modular en producción (el servidor Express sirve tanto `/api/*` como los activos estáticos compilados de Vite en `client/dist` y los medios locales `/frames/*` y `/media/*`) o en modo desacoplado durante desarrollo (`localhost:5173` con proxy hacia `localhost:4000`).

### 3.7 Suposiciones y Dependencias
- Disponibilidad de **Node.js 20+** (validado en v26.13.1), **MySQL 8.0+** y **Python 3.12+** (para generación de diagramas y entregables Word).
- Navegadores modernos con soporte ES2022, Canvas 2D, `EventSource` (SSE) y Web Audio API.
- Variables de entorno configuradas (`.env` en `server/` con `JWT_SECRET`, credenciales MySQL, `TAX_RATE` y `ALLOW_DEMO_LOGIN`).

---

## 4. Interfaces Externas (IEEE 830 §3.1)

| Tipo (IEEE 830 §3.1) | Especificación Técnica en Brava & Brasa |
|---|---|
| **3.1.1 Interfaces de Usuario** | SPA construida en React 19 + TypeScript con tokens **Material Design 3 Expressive** (tema oscuro por defecto y conmutador a tema claro persistente en `localStorage`). Diseño responsivo sin desbordamiento horizontal desde `375×812` (móvil) hasta `1440×900` (escritorio). Incluye barra de navegación superior con estado de conexión SSE, *Navigation Rail* lateral en escritorio (con accesos por rol y botón de tema) y barra inferior en móvil, diálogos modales accesibles (`role="dialog"` / `role="alertdialog"`, cierre con `Escape`), notificaciones *toast* no bloqueantes y soporte para `prefers-reduced-motion`. |
| **3.1.2 Interfaces de Hardware** | Servidor Linux/Windows x64 o ARM64 (mínimo 1 vCPU, 512 MB RAM para Node.js + MySQL). Terminales cliente: tabletas o pantallas táctiles de cocina (KDS 1080p con salida de audio), teléfonos móviles de meseros (375 px+) y estaciones de administración. |
| **3.1.3 Interfaces de Software** | - **Frontend:** React 19, React Router 7, GSAP 3 (`ScrollTrigger`, `Flip`), Vite 6.<br>- **Backend:** Node.js, Express 4, `mysql2/promise`, `zod`, `bcryptjs`, `jsonwebtoken`, `helmet`, `cors` y middleware propio `rateLimit.js`.<br>- **Base de Datos:** MySQL 8.0+ (motor InnoDB, juego de caracteres `utf8mb4_unicode_ci`).<br>- **QA y Documentación:** `playwright-core`, `node:test`, Python 3.12 (`Pillow 13.0.0`, `python-docx 1.2.0`). |
| **3.1.4 Interfaces de Comunicación** | - Protocolo **HTTP/1.1** (o HTTPS detrás de proxy inverso) con cargas JSON UTF-8 (`Content-Type: application/json`, límite **100 KB**).<br>- Canal **Server-Sent Events (`text/event-stream`)** unidireccional servidor→cliente en `GET /api/events?ticket=<48-hex>` con *heartbeat* periódico cada 25 s.<br>- Cabeceras estándar de seguridad (`X-Content-Type-Options: nosniff`, CSP/Helmet), control de tasa (`RateLimit-*`, `Retry-After`) e idempotencia (`Idempotency-Key`). |

---

## 5. Requisitos Funcionales (36 RF)

### Módulo A: Showcase y Carta Pública (`RF-01` .. `RF-09`)
| ID | Requisito Funcional | Prioridad |
|---|---|---|
| **RF-01** | El sistema debe presentar un *Showcase* cinematográfico interactivo en `/` compuesto por **6 capítulos** (*Entradas & Tapas*, *Pizzas Artesanales*, *Pastas Frescas*, *Burgers de Autor*, *Postres & Dulce* y *Bebidas & Coctelería*) respaldados por **753 fotogramas WebP locales** renderizados en `<canvas>`. | Alta |
| **RF-02** | El usuario debe poder desplazarse con el *scroll* (GSAP `ScrollTrigger`) o seleccionar pestañas (`role="tab"`) para navegar entre los 6 capítulos con alternancia visual izquierda/derecha (`.is-right`). | Alta |
| **RF-03** | Cuando el sistema operativo o navegador tenga activado `prefers-reduced-motion: reduce`, el *Showcase* debe deshabilitar interpolaciones suaves de inercia y actualizar el fotograma de forma discreta sin bloquear la navegación. | Alta |
| **RF-04** | En `/menu`, el sistema debe listar las **6 categorías activas** ordenadas por `display_order`, permitiendo filtrar por categoría y buscar platillos por nombre o descripción en tiempo real. | Alta |
| **RF-05** | Cada tarjeta de platillo en `/menu` debe mostrar su portada WebP local (`/media/dishes/*.webp`), precio formateado, tiempo estimado de preparación y estado de disponibilidad (`is_available`), destacando los 6 platillos insignia (`is_featured`) en `/` y en la insignia *"Especialidad de la casa"* del modal *Quick-View*. | Alta |
| **RF-06** | Al pasar el cursor sobre la tarjeta de un platillo con clip disponible, el sistema debe reproducir de forma silenciosa y en bucle el video MP4 local correspondiente (`/media/clips/*.mp4`). | Media |
| **RF-07** | Al pulsar "Vista rápida" en un platillo, el sistema debe abrir un modal accesible (`role="dialog"`) *Quick-View* con video MP4, descripción completa, precio y cierre mediante tecla `Escape` o botón de cierre. | Alta |
| **RF-08** | El catálogo público debe consultar `GET /api/menu/categories` y `GET /api/menu` validando parámetros opcionales (`categoryId`, `category`, `search`, `availableOnly`, `includeUnavailable`, `includeInactive`, `featured`) y retornando error `400` ante parámetros malformados o HPP. | Alta |
| **RF-09** | El visitante debe poder navegar entre `/` (Showcase), `/menu` (Carta) y `/login` (Acceso operativo) sin requerir autenticación previa. | Alta |

### Módulo B: Autenticación, Seguridad y Tiempo Real (`RF-10` .. `RF-16`)
| ID | Requisito Funcional | Prioridad |
|---|---|---|
| **RF-10** | El sistema debe exponer `GET /api/auth/config` informando si el acceso demo está habilitado (`demoLoginEnabled`) y la tasa de impuesto vigente (`taxRate`). | Alta |
| **RF-11** | En `/login`, el usuario debe autenticarse con correo y contraseña (`POST /api/auth/login`) verificados mediante `bcryptjs`, recibiendo un token JWT HS256 (`12h`) y sus datos de perfil. | Alta |
| **RF-12** | El sistema debe proteger `POST /api/auth/login` con limitación de tasa por IP (`10 fallos / 15 min`), bloqueo por correo (`5 fallos -> 10 min`) y mostrar en `/login` un temporizador de *cooldown* cuando el servidor responda `429 Too Many Requests` con cabecera `Retry-After`. | Alta |
| **RF-13** | Si `ALLOW_DEMO_LOGIN=true`, `/login` debe ofrecer botones de acceso rápido para los tres roles (`admin`, `waiter`, `kitchen`); si es `false`, debe ocultarlos completamente. | Media |
| **RF-14** | El sistema debe emitir tickets SSE efímeros de un solo uso (TTL `60 s`, hex de 48 caracteres) mediante `POST /api/auth/sse-ticket` para evitar exponer el JWT principal en la URL de `EventSource`. | Alta |
| **RF-15** | El endpoint `GET /api/events` debe validar el ticket efímero (o Bearer JWT en pruebas) y mantener un flujo SSE con eventos `connected`, `order.created`, `order.updated`, `table.updated` y `menu.updated`. | Alta |
| **RF-16** | El sistema debe aplicar control de acceso basado en roles (RBAC) tanto en los endpoints de API (`403 Forbidden`) como en las rutas protegidas del frontend (mostrando tarjeta *"Acceso restringido"* con navegación segura cuando el rol no coincide). | Alta |

### Módulo C: Gestión de Mesas y Pedidos en Sala (`RF-17` .. `RF-24`)
| ID | Requisito Funcional | Prioridad |
|---|---|---|
| **RF-17** | En `/orders` (`waiter`, `admin`), el mesero debe visualizar el mapa de mesas agrupado por zona (`Salón Principal`, `Terraza`, `Barra`) con código de color por estado (`available`, `occupied`, `reserved`, `cleaning`). | Alta |
| **RF-18** | El mesero debe poder cambiar manualmente el estado de una mesa (`PATCH /api/tables/:id/status`) con validación de esquema. | Media |
| **RF-19** | Al seleccionar una mesa, el constructor de comanda debe permitir agregar platillos disponibles, ajustar cantidades (`1..50`), añadir notas por ítem y notas generales de cliente. | Alta |
| **RF-20** | El sistema debe calcular en servidor `subtotal`, `tax` (usando `TAX_RATE` configurable, por defecto `0.16`) y `total` dentro de una transacción MySQL ACID, ignorando cualquier precio enviado desde el cliente. | Alta |
| **RF-21** | Al crear un pedido (`POST /api/orders`), el sistema debe soportar la cabecera `Idempotency-Key` (UUID v4 generado por el cliente) para evitar duplicación de comandas ante reintentos de red. | Alta |
| **RF-22** | Al crear un pedido, la tabla `restaurant_tables` debe actualizar automáticamente el estado de la mesa a `occupied` y registrar la entrada inicial en `order_status_history`. | Alta |
| **RF-23** | La vista `/orders` debe listar los pedidos consultados con `GET /api/orders?status=&tableId=&limit=` (`1..200`, por defecto `50`), ofreciendo filtros por estado/mesa y botón *Ver todos / Mostrar menos*. | Media |
| **RF-24** | Antes de cancelar un pedido (`pending`, `preparing` o `ready` → `cancelled`), la interfaz debe solicitar confirmación explícita mediante un componente `ConfirmDialog` accesible. | Alta |

### Módulo D: Tablero de Cocina KDS (`RF-25` .. `RF-29`)
| ID | Requisito Funcional | Prioridad |
|---|---|---|
| **RF-25** | En `/kitchen` (`kitchen`, `admin`), el tablero KDS debe consultar `GET /api/orders/kitchen/queue` y organizar los pedidos activos en tres columnas: `Pendientes`, `En Preparación` y `Listos en pase`. | Alta |
| **RF-26** | El personal de cocina debe poder avanzar el estado de un pedido (`pending` → `preparing` → `ready`) y el mesero/admin marcarlo como entregado (`ready` → `served`), validando transiciones permitidas (`409 Conflict` si es inválida). | Alta |
| **RF-27** | El personal de cocina debe poder actualizar el estado individual de cada ítem (`queued` → `cooking` → `ready`) mediante `PATCH /api/orders/:id/items/:itemId/status`. | Alta |
| **RF-28** | El tablero KDS debe animar los cambios de columna de tarjetas usando `GSAP Flip` sin generar desbordamiento horizontal en ningún instante de la transición. | Media |
| **RF-29** | El KDS debe incluir filtros por zona y *Solo retrasadas*, además de un conmutador de alertas sonoras (Web Audio API) que emita un tono discreto al recibir un nuevo pedido vía SSE. | Media |

### Módulo E: Panel Administrativo y Auditoría (`RF-30` .. `RF-36`)
| ID | Requisito Funcional | Prioridad |
|---|---|---|
| **RF-30** | En `/admin` (`admin`), el sistema debe mostrar el resumen operativo del día (`GET /api/admin/summary`): ventas servidas hoy (`revenue_today`), pedidos activos, tiempo medio en cocina (`avg_prep_minutes`), ticket promedio, top 5 platillos e historial reciente (`recent_history`). | Alta |
| **RF-31** | El administrador debe poder crear, editar y eliminar categorías (`POST/PUT/DELETE /api/menu/categories`), impidiendo eliminar categorías con platillos asociados (`409 Conflict`). | Alta |
| **RF-32** | El administrador debe poder crear, editar y eliminar platillos (`POST/PUT/DELETE /api/menu`), así como `admin` y `kitchen` alternar disponibilidad (`PATCH /api/menu/:id/availability`) aceptando precios decimales exactos (ej. `19.99`). | Alta |
| **RF-33** | El administrador debe poder crear, editar (`PUT /api/tables/:id`) y eliminar (`DELETE /api/tables/:id`) mesas del restaurante, validando unicidad de `table_number` y ausencia de pedidos históricos. | Alta |
| **RF-34** | El usuario autenticado debe poder consultar el detalle e ítems de cualquier pedido mediante `GET /api/orders/:id` (y el administrador los últimos 15 eventos de auditoría `order_status_history` en `/api/admin/summary`). | Media |
| **RF-35** | El sistema debe permitir alternar entre modo oscuro (por defecto) y modo claro desde el *Navigation Rail* en escritorio (y barra superior en móvil), aplicando tokens M3 dinámicos en todas las vistas operativas. | Media |
| **RF-36** | Al cancelar (`cancelled`) el último pedido activo de una mesa, el sistema debe liberar automáticamente la mesa a estado `available` si no quedan otras comandas abiertas (las órdenes `served` dejan la mesa ocupada hasta liberación manual del mesero). | Alta |

---

## 6. Requisitos No Funcionales Cuantificables (12 RNF)

| ID | Categoría | Requisito No Funcional y Métrica Verificable |
|---|---|---|
| **RNF-01** | Rendimiento API | El 95% de las peticiones REST (`GET /api/menu`, `GET /api/orders`, `POST /api/orders`) debe responder en **< 150 ms** en red local con MySQL 8.0. |
| **RNF-02** | Tiempo Real | La latencia de propagación de eventos SSE (`order.created`, `order.updated`, `table.updated`) entre servidor y clientes suscritos debe ser **< 300 ms**. |
| **RNF-03** | Fluidez Gráfica | El *scrubbing* del `<canvas>` en `/` y las transiciones `GSAP Flip` en `/kitchen` deben mantenerse en **60 fps** (presupuesto de cuadro ≤ 16.6 ms) gracias al precargado por lotes de los 753 fotogramas WebP. |
| **RNF-04** | Accesibilidad (WCAG 2.1 AA) | Todas las pantallas deben presentar exactamente **1 `<h1>` visible**, etiquetas asociadas en todos los controles de formulario, atributo `alt` en todas las imágenes y contraste mínimo **4.5:1** en texto normal. |
| **RNF-05** | Responsividad | Ninguna ruta (`/`, `/menu`, `/login`, `/orders`, `/kitchen`, `/admin`) debe presentar desbordamiento horizontal (`scrollWidth <= innerWidth`) en `375×812` ni en `1440×900`, incluso durante animaciones de carga o Flip. |
| **RNF-06** | Seguridad Criptográfica | Todas las contraseñas deben almacenarse con hash **bcryptjs (factor de costo 10)** y los tokens JWT HS256 firmarse con secreto de al menos 32 caracteres en producción y expiración explícita (`12h`). |
| **RNF-07** | Endurecimiento HTTP | El servidor debe incorporar cabeceras `Helmet` (`X-Content-Type-Options: nosniff`, `X-Frame-Options`, etc.), ocultar `X-Powered-By` y aplicar *rate limiting* diferenciando rutas generales, menú, pedidos y autenticación. |
| **RNF-08** | Integridad de Datos | Toda creación o transición de pedido debe ejecutarse en transacciones MySQL `InnoDB` con bloqueo `FOR UPDATE` (`ROLLBACK` automático ante error) y soporte de `Idempotency-Key`. |
| **RNF-09** | Portabilidad | El sistema completo debe poder levantarse con un único comando (`docker compose up --build`) sirviendo los 753 fotogramas WebP, 18 portadas y 18 clips MP4 localmente (con fuentes e íconos Material Symbols Rounded desde Google Fonts CDN). |
| **RNF-10** | Mantenibilidad | Arquitectura separada en capas (`routes` → `validators` → `services` → `db`), tipado estricto TypeScript en frontend y cobertura de pruebas automatizadas (`npm test`, `qa:e2e`, `qa:smoke`). |
| **RNF-11** | Observabilidad | Cada cambio de estado de pedido debe quedar registrado en `order_status_history` con `from_status`, `to_status`, `changed_by`, `note` y marca temporal UTC/local. |
| **RNF-12** | Disponibilidad y Recuperación | El cliente SSE debe reconectarse automáticamente ante cortes de red solicitando un nuevo ticket efímero y sincronizando el estado vigente desde la API REST. |
