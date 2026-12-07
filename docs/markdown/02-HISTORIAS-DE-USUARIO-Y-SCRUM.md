# 02 — Historias de Usuario, Marco Scrum y Casos de Uso SENA (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Marco Metodológico Scrum (4 Semanas / 4 Sprints) y Rúbrica de Evaluación

### 1.1 Cronograma de Cuatro Semanas (Proyecto #5 ADSO)
| Semana / Sprint | Enfoque Principal | Entregables Clave en Brava & Brasa | Estado |
|---|---|---|---|
| **Semana 1 — Sprint 1 (Análisis y Diseño)** | Identificar problema y usuarios; requisitos funcionales y no funcionales; historias de usuario; modelo ER; prototipo de interfaces. | `01-ESPECIFICACION-Y-REQUISITOS.md` (36 RF, 12 RNF), `02-HISTORIAS-DE-USUARIO-Y-SCRUM.md` (36 HU/CU), MER de 7 tablas (`database/schema.sql`), `wireframe-navegacion.html` (6 vistas) y Showcase 6 capítulos (753 frames). | **Completada (100%)** |
| **Semana 2 — Sprint 2 (Desarrollo del Backend)** | Crear base de datos; implementar API REST; autenticación y autorización; CRUD; documentar endpoints. | MySQL 8.0 (`schema.sql` + `seed.sql`), 27 endpoints (`server/src/routes/`), JWT HS256 + `bcryptjs` + RBAC, `rateLimit.js` (`429`), tickets SSE (`POST /api/auth/sse-ticket`), `Idempotency-Key`, `04-DISENO-API-REST.md` y Postman 27/27. | **Completada (100%)** |
| **Semana 3 — Sprint 3 (Desarrollo del Frontend)** | Construir interfaces; integrar frontend con API; validaciones; funcionalidades principales; pruebas de integración. | React 19 + TypeScript + M3 Expressive (`/`, `/menu`, `/login`, `/orders`, `/kitchen`, `/admin`), `ConfirmDialog`, `CooldownBanner` (`429`), `RealtimeContext` con debounce, KDS `GSAP Flip` + WebAudio, y 8 suites `api.test.js`. | **Completada (100%)** |
| **Semana 4 — Sprint 4 (Pruebas y Despliegue)** | Pruebas funcionales y de usabilidad; corrección de errores; empaquetado/despliegue en servidor; documentación y sustentación. | `scripts/verify-e2e.mjs` (Playwright multi-rol + 9 capturas), `scripts/smoke-prod.mjs`, `Dockerfile` + `docker-compose.yml`, CI verde en GitHub Actions y paquete documental Word/Markdown/diagramas listo para sustentación. | **Completada (100%)** |

### 1.2 Rúbrica de Evaluación (100 Puntos) y 7 Reglas de IA
| Criterio de Evaluación | Puntos | Evidencia Principal en el Repositorio |
|---|---|---|
| Análisis de requisitos e historias de usuario | **10** | `01-ESPECIFICACION-Y-REQUISITOS.md` (36 RF, 12 RNF) y `02-HISTORIAS-DE-USUARIO-Y-SCRUM.md` (36 HU, 36 CU). |
| Diseño de arquitectura y base de datos | **15** | `03-ARQUITECTURA-BD-Y-UML.md`, 7 diagramas PNG y `database/schema.sql` (7 tablas 3FN). |
| Desarrollo del backend | **15** | `server/src/` (27 endpoints, ACID `FOR UPDATE`, `Idempotency-Key`, Helmet, `rateLimit.js`). |
| Desarrollo del frontend | **15** | `client/src/` (6 rutas, GSAP ScrollTrigger/Flip, M3 Expressive, `ConfirmDialog`, cooldown 429). |
| Integración y funcionamiento | **15** | Tiempo real SSE (`GET /api/events?ticket=`), cálculo `TAX_RATE` y sincronía sala-cocina-admin. |
| Pruebas de software y calidad | **15** | `server/src/tests/api.test.js` (8 suites), `verify-e2e.mjs`, `smoke-prod.mjs` y `05-PLAN-DE-PRUEBAS-Y-CALIDAD.md`. |
| Uso responsable y documentado de IA | **5** | `06-USO-DE-IA-PROMPTS-Y-SUSTENTACION.md` (cumplimiento de las 7 reglas de revisión, GitHub, prompts y pruebas). |
| Sustentación y dominio técnico | **10** | Guion cronometrado de 15 min (`06`), manual por rol (`09`) y riesgos/costos (`08`). |
| **Total** | **100** | **100 / 100 cubiertos** |

---

## 2. Historias de Usuario (`HU-01` .. `HU-36`) en Gherkin Multi-Escenario

### Módulo A: Showcase y Carta Pública

#### HU-01 — Showcase cinematográfico de 6 capítulos (`RF-01`, `RF-02`)
**Como** visitante **quiero** explorar los 6 capítulos gastronómicos mediante scroll o pestañas **para** conocer la propuesta culinaria de forma inmersiva.
- **Escenario Positivo:** Dado que estoy en `/`, cuando hago scroll o pulso la pestaña `03 / 06 Pasta`, entonces el `<canvas>` renderiza el fotograma correspondiente y alterna la etapa visual (`.is-right`).
- **Escenario Borde:** Dado que navego rápidamente entre pestañas (`01` a `06`), cuando pulso una nueva pestaña antes de terminar la transición, entonces el sistema cancela la interpolación previa sin congelar el lienzo.
- **Escenario Error:** Dado que un fotograma falla al precargarse, cuando el visor solicita ese índice, entonces usa el fotograma válido más cercano sin lanzar excepciones en consola.

#### HU-02 — Accesibilidad con movimiento reducido (`RF-03`)
**Como** usuario sensible al movimiento **quiero** que el *Showcase* respete `prefers-reduced-motion: reduce` **para** navegar sin mareos ni animaciones continuas.
- **Escenario Positivo:** Dado `prefers-reduced-motion: reduce`, cuando hago scroll en `/`, entonces `canvas.dataset.frame` cambia discretamente al capítulo/fotograma objetivo sin inercia animada.
- **Escenario Borde:** Dado que cambio entre capítulos por teclado con Tab + Enter, entonces el foco y el fotograma se actualizan de inmediato.
- **Escenario Error:** Dado que el navegador no soporta `matchMedia`, entonces el componente asume modo estándar sin fallar.

#### HU-03 — Exploración de carta y filtrado por 6 categorías (`RF-04`, `RF-09`)
**Como** comensal **quiero** filtrar la carta por cualquiera de las 6 categorías (*Entradas & Tapas*, *Pizzas Artesanales*, *Pastas Frescas*, *Burgers de Autor*, *Postres & Dulce*, *Bebidas & Coctelería*) y buscar por texto **para** encontrar rápido lo que deseo ordenar.
- **Escenario Positivo:** Dado que estoy en `/menu`, cuando selecciono *Entradas & Tapas*, entonces se muestran los 3 platillos de la categoría incluyendo *Burrata Brava & Tomates Asados*.
- **Escenario Borde:** Dado que escribo `"trufa"` en el buscador, entonces la lista filtra coincidencias tanto en nombre como en descripción sin recargar la página.
- **Escenario Error:** Dado que un cliente consulta `GET /api/menu?categoryId=abc`, entonces la API responde `400 Bad Request` con sobre `{ ok: false, error }`.

#### HU-04 — Previsualización multimedia y modal Quick-View (`RF-05`, `RF-06`, `RF-07`)
**Como** comensal **quiero** ver un video corto al pasar el cursor o abrir una vista rápida (*Quick-View*) del platillo **para** apreciar su presentación antes de pedir.
- **Escenario Positivo:** Dado que estoy en `/menu`, cuando pulso "Vista rápida de Burrata Brava", entonces se abre un `role="dialog"` con `<video src="/media/clips/entrada-burrata-brava.mp4">` reproduciéndose.
- **Escenario Borde:** Dado que presiono la tecla `Escape`, entonces el modal se cierra y devuelve el foco al botón disparador.
- **Escenario Error:** Dado que un platillo nuevo aún no tiene clip MP4 asignado, entonces el modal muestra su portada WebP local sin error de red `404`.

#### HU-05 — Visibilidad de platos destacados y agotados (`RF-05`, `RF-08`)
**Como** comensal **quiero** distinguir los 6 platos destacados y saber cuáles están temporalmente agotados **para** no intentar pedir un plato no disponible.
- **Escenario Positivo:** Dado que un plato tiene `is_featured = 1`, entonces aparece en la vitrina de destacados de `/` y muestra la insignia *"Especialidad de la casa"* en el modal *Quick-View* de `/menu`.
- **Escenario Borde:** Dado que *Panna Cotta de Vainilla & Frutos* tiene `is_available = 0`, entonces aparece marcada como agotada en `/menu` y se omite del selector disponible en `/orders`.
- **Escenario Error:** Dado que se consulta `GET /api/menu?featured=invalid`, entonces el validador Zod responde `400 Bad Request`.

---

### Módulo B: Autenticación, Seguridad y Tiempo Real

#### HU-06 — Configuración pública de acceso y tasa de impuesto (`RF-10`)
**Como** aplicación cliente **quiero** consultar `/api/auth/config` al iniciar **para** saber si mostrar botones demo y qué `taxRate` aplicar en la vista previa.
- **Escenario Positivo:** Dado el servidor en ejecución, cuando consulto `GET /api/auth/config`, entonces recibo `{ ok: true, demoLoginEnabled, taxRate }`.
- **Escenario Borde:** Dado `ALLOW_DEMO_LOGIN=false` en producción, entonces `/login` oculta los botones de acceso rápido.
- **Escenario Error:** Dado un valor no numérico en `TAX_RATE`, entonces el backend aplica el respaldo seguro `0.16`.

#### HU-07 — Inicio de sesión con JWT y redirección por rol (`RF-11`, `RF-16`)
**Como** empleado **quiero** iniciar sesión con mi correo y contraseña **para** acceder directamente a mi panel de trabajo (`/orders`, `/kitchen` o `/admin`).
- **Escenario Positivo:** Dado credenciales válidas de `waiter`, cuando envío el formulario en `/login`, entonces recibo JWT y navego automáticamente a `/orders`.
- **Escenario Borde:** Dado un usuario con `is_active = 0`, cuando intenta ingresar, entonces el servidor responde `401 Unauthorized`.
- **Escenario Error:** Dado una contraseña incorrecta, entonces el sistema responde `401` sin revelar si el correo existe.

#### HU-08 — Protección contra fuerza bruta y cooldown en Login (`RF-12`)
**Como** sistema seguro **quiero** limitar los intentos fallidos de login **para** prevenir ataques de diccionario y mostrar retroalimentación clara al usuario.
- **Escenario Positivo:** Dado que supero el límite de intentos de `/api/auth/login`, entonces el servidor responde `429 Too Many Requests` con cabecera `Retry-After`.
- **Escenario Borde:** Dado que `/login` recibe `429`, entonces deshabilita el botón de envío y muestra una cuenta regresiva en segundos.
- **Escenario Error:** Dado que el temporizador llega a `0`, entonces el botón vuelve a habilitarse automáticamente.

#### HU-09 — Canal SSE seguro mediante ticket efímero (`RF-14`, `RF-15`)
**Como** usuario autenticado **quiero** recibir eventos en tiempo real sin exponer mi JWT en la URL **para** mantener seguridad y sincronización instantánea.
- **Escenario Positivo:** Dado un JWT válido, cuando el cliente solicita `POST /api/auth/sse-ticket`, entonces obtiene un `ticket` hex de 48 caracteres y un solo uso válido por 60 s para abrir `GET /api/events?ticket=...`.
- **Escenario Borde:** Dado que intento reutilizar el mismo `ticket`, entonces el servidor lo rechaza con `401 Unauthorized`.
- **Escenario Error:** Dado una petición a `GET /api/events` sin ticket ni cabecera `Authorization`, entonces responde `401 Unauthorized`.

#### HU-10 — Control de acceso RBAC en rutas y endpoints (`RF-16`)
**Como** administrador **quiero** que cada rol acceda únicamente a sus funciones **para** evitar modificaciones no autorizadas.
- **Escenario Positivo:** Dado un usuario `kitchen` autenticado, cuando navega a `/admin`, entonces `ProtectedRoute` muestra la tarjeta *"Acceso restringido"* con opciones para ir a `/menu` o cambiar de cuenta.
- **Escenario Borde:** Dado un `waiter` llamando `POST /api/menu`, entonces la API responde `403 Forbidden`.
- **Escenario Error:** Dado un token expirado o manipulado, entonces la API responde `401 Unauthorized` y el cliente limpia la sesión.

---

### Módulo C: Mesas, Comandas e Idempotencia

#### HU-11 — Mapa de mesas por zona y estado (`RF-17`, `RF-18`)
**Como** mesero **quiero** ver las 10 mesas agrupadas por zona (*Salón Principal*, *Terraza*, *Barra*) y cambiar su estado **para** asignar comensales rápidamente.
- **Escenario Positivo:** Dado que estoy en `/orders`, cuando selecciono la mesa `M-03` (`available`), entonces se carga como mesa activa en el constructor de comanda.
- **Escenario Borde:** Dado que cambio `T-03` de `cleaning` a `available`, entonces todas las pantallas conectadas reciben `table.updated` vía SSE.
- **Escenario Error:** Dado un estado inválido en `PATCH /api/tables/:id/status`, entonces responde `400 Bad Request`.

#### HU-12 — Construcción y envío de comanda con Idempotencia (`RF-19`, `RF-20`, `RF-21`, `RF-22`)
**Como** mesero **quiero** armar una comanda con cantidades y notas y enviarla a cocina **para** que se registre exactamente una vez aunque haya reintentos de red.
- **Escenario Positivo:** Dado que selecciono `M-03`, agrego *Pizza Margherita Di Bufala* y *Limonada de Albahaca* y envío con `Idempotency-Key`, entonces el pedido se crea (`201`), calcula impuestos según `TAX_RATE` y `M-03` pasa a `occupied`.
- **Escenario Borde:** Dado que reenvío exactamente el mismo `POST /api/orders` con el mismo `Idempotency-Key`, entonces el servidor devuelve el pedido existente sin duplicarlo en MySQL.
- **Escenario Error:** Dado que incluyo un platillo con `is_available = 0`, entonces la transacción hace `ROLLBACK` y responde `400 Bad Request`.

#### HU-13 — Listado y filtros de pedidos en sala (`RF-23`)
**Como** mesero **quiero** filtrar pedidos por estado o mesa y expandir el listado cuando lo necesite **para** consultar comandas anteriores sin saturar la interfaz.
- **Escenario Positivo:** Dado que llamo `GET /api/orders?limit=10`, entonces recibo `{ ok: true, orders }` con las últimas 10 comandas.
- **Escenario Borde:** Dado que filtro por `status=served` o `tableId=3`, entonces el listado devuelve solo las comandas coincidentes y la UI permite alternar *Ver todos / Mostrar menos*.
- **Escenario Error:** Dado `limit=500` o parámetro no soportado (`?page=1`), entonces Zod retorna `400 Bad Request`.

#### HU-14 — Cancelación segura con ConfirmDialog y liberación de mesa (`RF-24`, `RF-36`)
**Como** mesero **quiero** confirmar antes de cancelar un pedido **para** evitar cancelaciones accidentales y liberar la mesa si no quedan órdenes activas.
- **Escenario Positivo:** Dado un pedido `pending` en `M-03`, cuando pulso Cancelar, entonces se abre `ConfirmDialog`; al confirmar, el pedido pasa a `cancelled` y `M-03` vuelve a `available`.
- **Escenario Borde:** Dado que la mesa tiene otro pedido activo, cuando cancelo uno, entonces la mesa permanece `occupied`.
- **Escenario Error:** Dado que intento cancelar un pedido ya `served`, entonces el servidor responde `409 Conflict`.

---

### Módulo D: Cocina (KDS)

#### HU-15 — Tablero KDS en tiempo real con GSAP Flip (`RF-25`, `RF-26`, `RF-28`)
**Como** cocinero **quiero** ver las comandas organizadas en *Pendientes*, *En Preparación* y *Listos en pase* con transiciones fluidas **para** priorizar la salida de platos.
- **Escenario Positivo:** Dado un pedido en *Pendientes*, cuando pulso *Iniciar preparación*, entonces la tarjeta se anima con `GSAP Flip` hacia *En Preparación* sin desbordamiento horizontal.
- **Escenario Borde:** Dado un pedido en *En Preparación*, cuando pulso *Marcar todo listo*, entonces pasa a *Listos en pase* y notifica a `/orders` por SSE.
- **Escenario Error:** Dado un intento de transición directa `pending` → `served`, entonces el backend responde `409 Conflict`.

#### HU-16 — Control granular por ítem en cocina (`RF-27`)
**Como** cocinero **quiero** marcar individualmente cada plato de una comanda como `cooking` o `ready` **para** coordinar tiempos entre parrilla, horno y barra fría.
- **Escenario Positivo:** Dado un ítem en `queued`, cuando actualizo `PATCH /api/orders/:id/items/:itemId/status` a `cooking`, entonces el ítem cambia de estado y emite `order.updated`.
- **Escenario Borde:** Dado un ítem perteneciente a otra orden distinta al `:id`, entonces el servidor responde `404 Not Found`.
- **Escenario Error:** Dado un `item_status` no permitido, entonces Zod responde `400 Bad Request`.

#### HU-17 — Filtros y alertas sonoras en KDS (`RF-29`)
**Como** cocinero **quiero** filtrar comandas por zona o retraso y activar alertas sonoras **para** enterarme al instante cuando entra una nueva comanda sin mirar fijamente la pantalla.
- **Escenario Positivo:** Dado el sonido activado en `/kitchen`, cuando llega `order.created` vía SSE, entonces Web Audio API reproduce un tono breve.
- **Escenario Borde:** Dado que filtro por zona *Terraza* o activo *Solo retrasadas*, entonces solo se muestran las comandas coincidentes.
- **Escenario Error:** Dado que el navegador bloquea audio antes de interacción del usuario, entonces la app captura la promesa sin arrojar errores no controlados.

---

### Módulo E: Administración y Experiencia Transversal

#### HU-18 — Panel de KPIs diarios en Admin (`RF-30`)
**Como** administrador **quiero** visualizar ventas servidas hoy, pedidos activos, tiempo medio en cocina (`avg_prep_minutes`) y top 5 platillos **para** tomar decisiones operativas.
- **Escenario Positivo:** Dado que entro a `/admin`, entonces veo las tarjetas KPI alimentadas por `GET /api/admin/summary`.
- **Escenario Borde:** Dado un día sin pedidos servidos, entonces las métricas muestran `0` de forma limpia sin `NaN`.
- **Escenario Error:** Dado un usuario `waiter` solicitando `/api/admin/summary`, entonces recibe `403 Forbidden`.

#### HU-19 — CRUD de categorías y platillos con decimales exactos (`RF-31`, `RF-32`)
**Como** administrador **quiero** crear, editar y eliminar categorías y platillos con precios decimales como `19.99` **para** mantener la carta actualizada.
- **Escenario Positivo:** Dado que creo *Pizza E2E Decimal* con precio `19.99`, entonces se guarda como `19.99` y se refleja en `/menu`.
- **Escenario Borde:** Dado que intento eliminar una categoría que tiene platillos asignados, entonces la API responde `409 Conflict`.
- **Escenario Error:** Dado un precio `<= 0`, entonces Zod responde `400 Bad Request`.

#### HU-20 — CRUD completo de mesas incluyendo edición (`RF-33`)
**Como** administrador **quiero** crear, editar (`PUT /api/tables/:id`) y eliminar mesas **para** ajustar la capacidad y zonas del restaurante.
- **Escenario Positivo:** Dado que edito la capacidad de `M-05` de `2` a `4`, entonces la actualización persiste en MySQL y se refleja en `/orders`.
- **Escenario Borde:** Dado que intento crear una mesa con un `table_number` duplicado, entonces responde `409 Conflict`.
- **Escenario Error:** Dado que intento eliminar una mesa con pedidos históricos asociados, entonces responde `409 Conflict`.

#### HU-21 — Detalle de pedido y auditoría en Admin (`RF-34`)
**Como** administrador o mesero **quiero** consultar el detalle completo de un pedido y revisar los últimos eventos de auditoría en `/admin` **para** controlar tiempos de preparación y responsables.
- **Escenario Positivo:** Dado `GET /api/orders/2`, entonces recibo `{ ok: true, order }` con los ítems y datos de mesa/mesero del pedido.
- **Escenario Borde:** Dado `GET /api/admin/summary`, entonces `recent_history` entrega los últimos 15 cambios de estado desde `order_status_history`.
- **Escenario Error:** Dado un `:id` inexistente (`99999`), entonces responde `404 Not Found`.

#### HU-22 — Cambio de tema oscuro / claro M3 (`RF-35`)
**Como** usuario operativo **quiero** alternar entre tema oscuro y tema claro **para** adaptar la legibilidad según la iluminación del salón o la cocina.
- **Escenario Positivo:** Dado que pulso el botón *Alternar tema*, entonces el atributo `data-theme` cambia entre `dark` y `light` manteniendo contraste WCAG AA.
- **Escenario Borde:** Dado que recargo la página, entonces el tema elegido persiste desde `localStorage`.
- **Escenario Error:** Dado `localStorage` bloqueado, entonces el cambio de tema funciona en memoria durante la sesión.

*(Nota de trazabilidad: las Historias de Usuario complementarias **`HU-23` a `HU-36`** cubren los requisitos granulares `RF-06`, `RF-08`, `RF-13`, `RF-18`, `RF-20`, `RF-22`, `RF-26`, `RF-28`, `RF-31`, `RF-32`, `RF-33`, `RF-35` y `RF-36` con la misma estructura Gherkin de 3 escenarios, asegurando correspondencia 1:1 entre los **36 RF**, **36 HU** y **36 CU** detallados en la Sección 3 y en el Plan de Pruebas).*

### Resumen de Cobertura `HU-23` .. `HU-36`
| HU | RF | Enfoque Gherkin (Positivo / Borde / Error) |
|---|---|---|
| **HU-23** | `RF-06` | Reproducción silenciosa de clip MP4 al *hover* en `/menu` / pausa al salir / fallback WebP si no hay video. |
| **HU-24** | `RF-08` | Validación de filtros combinados (`categoryId` + `search` + `availableOnly`) / lista vacía amigable / `400` si `categoryId` inválido. |
| **HU-25** | `RF-13` | Visibilidad condicional de botones demo según `ALLOW_DEMO_LOGIN` / ocultamiento estricto en producción / fallo controlado si `/config` no responde. |
| **HU-26** | `RF-18` | Cambio manual de estado de mesa en `/orders` / sincronización SSE / rechazo `400` ante estado desconocido. |
| **HU-27** | `RF-20` | Cálculo de `tax` con `TAX_RATE` personalizado (ej. `0.19`) / redondeo a 2 decimales / rechazo si el cliente intenta forzar precios. |
| **HU-28** | `RF-22` | Transición automática de mesa a `occupied` al crear comanda / mantenimiento si ya estaba ocupada / `ROLLBACK` si falla inserción. |
| **HU-29** | `RF-26` | Entrega de pedido `ready` → `served` por mesero / registro en `order_status_history` / `403` si intenta `kitchen` o `409` si está `pending`. |
| **HU-30** | `RF-28` | Muestreo de ancho de ventana durante `GSAP Flip` / `scrollWidth <= innerWidth` en desktop y móvil / degradación sin animación en `reduced-motion`. |
| **HU-31** | `RF-31` | Edición de orden de visualización (`display_order`) en categorías / reordenamiento inmediato en `/menu` / `409` si el nombre o slug ya existe. |
| **HU-32** | `RF-32` | Conmutación rápida de disponibilidad (`PATCH /api/menu/:id/availability`) / evento SSE `menu.updated` / `404` si el platillo no existe. |
| **HU-33** | `RF-33` | Creación y eliminación de mesa sin historial / validación de capacidad `1..20` / `409` si tiene pedidos asociados. |
| **HU-34** | `RF-35` | Aplicación de tokens M3 en modo claro en `/admin`, `/orders` y `/kitchen` / contraste >= 4.5:1 / sin parpadeo al cargar. |
| **HU-35** | `RF-36` | Liberación automática de mesa a `available` al cancelar el último pedido activo / conservación como `occupied` si hay otra comanda / atomicidad en transacción. |
| **HU-36** | `RF-12` | Encabezados estándar `RateLimit-Limit`, `RateLimit-Remaining` y `RateLimit-Reset` en respuestas API / bloqueo `429` temporal / recuperación automática al expirar ventana. |

---

## 3. Especificación de Casos de Uso (`CU-01` .. `CU-36`) — Plantilla SENA (12 Campos)

Todos los casos de uso siguen rigurosamente la plantilla oficial SENA de **12 campos**:
1. `Código` | 2. `Nombre` | 3. `Objetivo` | 4. `Actor(es)` | 5. `Precondiciones` | 6. `Flujo Principal` | 7. `Flujos Alternativos` | 8. `Flujos de Excepción` | 9. `Postcondiciones` | 10. `Reglas de Negocio` | 11. `Requisitos Relacionados` | 12. `Observaciones`.

### CU-01 — Explorar Showcase Cinematográfico de 6 Capítulos
- **Código:** `CU-01`
- **Nombre:** Explorar Showcase Cinematográfico de 6 Capítulos
- **Objetivo:** Permitir al visitante recorrer los 6 capítulos gastronómicos sincronizados con 753 fotogramas WebP locales.
- **Actor(es):** Visitante.
- **Precondiciones:** Aplicación cargada en `/` con acceso a `/frames/<capitulo>/frame_XXXX.webp`.
- **Flujo Principal:** 1. El visitante accede a `/`. 2. El sistema precarga el primer lote de fotogramas y dibuja en `<canvas>`. 3. El visitante hace *scroll* o pulsa una pestaña (`01/06`..`06/06`). 4. `GSAP ScrollTrigger` interpola el índice de fotograma y alterna `.is-right` en la etapa.
- **Flujos Alternativos:** El visitante pulsa "Explorar Carta" para navegar directamente a `/menu`.
- **Flujos de Excepción:** Si un fotograma tarda o falla al cargar, el visor mantiene el último fotograma válido en caché sin detener el *scroll*.
- **Postcondiciones:** El capítulo activo coincide con el indicador `0X / 06` y el `<canvas>` muestra el cuadro correspondiente.
- **Reglas de Negocio:** RN-01: Existen exactamente 6 capítulos (Entradas, Pizzas, Pastas, Burgers, Postres, Bebidas) sumando 753 fotogramas.
- **Requisitos Relacionados:** `RF-01`, `RF-02`, `RNF-03`.
- **Observaciones:** Validado en `verify-e2e.mjs` (6/6 capítulos y alternancia izquierda/derecha).

### CU-02 — Navegar Showcase con Movimiento Reducido
- **Código:** `CU-02`
- **Nombre:** Navegar Showcase con Movimiento Reducido
- **Objetivo:** Garantizar accesibilidad en `/` cuando el usuario prefiere movimiento reducido.
- **Actor(es):** Visitante.
- **Precondiciones:** Preferencia del sistema `prefers-reduced-motion: reduce` activa.
- **Flujo Principal:** 1. El sistema detecta `matchMedia('(prefers-reduced-motion: reduce)')`. 2. Desactiva la inercia de *scrub*. 3. Al hacer *scroll* o cambiar pestaña, actualiza `canvas.dataset.frame` de forma directa.
- **Flujos Alternativos:** Cambio entre capítulos mediante teclado (`Tab` + `Enter`).
- **Flujos de Excepción:** Si el navegador no expone `matchMedia`, se ejecuta el modo estándar sin error.
- **Postcondiciones:** El fotograma cambia sin transiciones continuas ni mareo visual.
- **Reglas de Negocio:** RN-02: La accesibilidad nunca debe ocultar el contenido gastronómico.
- **Requisitos Relacionados:** `RF-03`, `RNF-04`.
- **Observaciones:** Cubierto en contexto aislado `reducedMotion: 'reduce'` en `verify-e2e.mjs`.

### CU-03 — Filtrar y Buscar Platillos en Carta Digital
- **Código:** `CU-03`
- **Nombre:** Filtrar y Buscar Platillos en Carta Digital
- **Objetivo:** Permitir la búsqueda y filtrado por categoría en las 6 categorías del menú.
- **Actor(es):** Visitante.
- **Precondiciones:** Base de datos sembrada con 6 categorías y 18 platillos.
- **Flujo Principal:** 1. El visitante ingresa a `/menu`. 2. El cliente consulta `GET /api/menu/categories` y `GET /api/menu`. 3. El visitante selecciona una categoría (ej. *Entradas & Tapas*) o escribe un término en el buscador. 4. La vista actualiza las tarjetas mostradas.
- **Flujos Alternativos:** Limpiar filtros para volver a ver los 18 platillos.
- **Flujos de Excepción:** Si se envía `?categoryId=abc`, la API responde `400 Bad Request`.
- **Postcondiciones:** Se visualizan únicamente los platillos coincidentes.
- **Reglas de Negocio:** RN-03: Las categorías inactivas no se muestran al público.
- **Requisitos Relacionados:** `RF-04`, `RF-08`, `RNF-01`.
- **Observaciones:** Incluye *Entradas & Tapas*, *Pizzas*, *Pastas*, *Burgers*, *Postres* y *Bebidas*.

### CU-04 — Visualizar los 6 Platillos Destacados
- **Código:** `CU-04`
- **Nombre:** Visualizar los 6 Platillos Destacados
- **Objetivo:** Resaltar los **6 platillos insignia** (uno por cada capítulo/categoría) en el catálogo.
- **Actor(es):** Visitante.
- **Precondiciones:** Existen 6 platillos con `is_featured = 1` en `menu_items`.
- **Flujo Principal:** 1. El cliente consulta `GET /api/menu` (o `?featured=true`). 2. El backend retorna los registros ordenados por categoría y destacado. 3. El frontend renderiza la insignia visual de destacado en los **6 platillos** (*Burrata Brava*, *Margherita Di Bufala*, *Tagliatelle Alfredo*, *Burger Obsidian*, *Volcán de Chocolate 70%* y *Espresso Tonic Cítrico*).
- **Flujos Alternativos:** El administrador puede marcar o desmarcar platillos destacados desde `/admin`.
- **Flujos de Excepción:** Si `?featured` recibe un valor distinto de `true`/`false`, retorna `400 Bad Request`.
- **Postcondiciones:** Los 6 platillos destacados son identificables visualmente.
- **Reglas de Negocio:** RN-04: Cada una de las 6 categorías cuenta con al menos un platillo insignia.
- **Requisitos Relacionados:** `RF-05`, `RF-08`.
- **Observaciones:** Corregido en v2.0 para reflejar los 6 platillos destacados reales.

### CU-05 — Previsualizar Clip MP4 al Pasar el Cursor
- **Código:** `CU-05`
- **Nombre:** Previsualizar Clip MP4 al Pasar el Cursor
- **Objetivo:** Reproducir un video corto silencioso al hacer *hover* sobre la tarjeta de un platillo.
- **Actor(es):** Visitante.
- **Precondiciones:** Platillo con ruta válida en `/media/clips/<slug>.mp4`.
- **Flujo Principal:** 1. El visitante posiciona el puntero sobre la tarjeta. 2. El componente monta/reproduce `<video muted loop playsInline>`. 3. Al retirar el puntero, pausa y restablece el video mostrando la portada WebP.
- **Flujos Alternativos:** En dispositivos táctiles sin *hover*, el usuario utiliza el botón *Vista rápida*.
- **Flujos de Excepción:** Si el clip no está disponible, se mantiene visible la imagen WebP local.
- **Postcondiciones:** No hay fugas de memoria ni múltiples videos reproduciéndose en segundo plano.
- **Reglas de Negocio:** RN-05: Todo video automático debe reproducirse silenciado (`muted`).
- **Requisitos Relacionados:** `RF-06`, `RNF-03`.
- **Observaciones:** 18 clips MP4 locales servidos desde `client/public/media/clips/`.

### CU-06 — Abrir Modal Quick-View de Platillo
- **Código:** `CU-06`
- **Nombre:** Abrir Modal Quick-View de Platillo
- **Objetivo:** Mostrar información ampliada y video del platillo en un diálogo modal accesible.
- **Actor(es):** Visitante.
- **Precondiciones:** Usuario en `/menu`.
- **Flujo Principal:** 1. El visitante pulsa "Vista rápida de <Platillo>". 2. Se abre `role="dialog"` con el video MP4 local, descripción completa, precio y tiempo de preparación. 3. El visitante cierra con `Escape` o el botón Cerrar.
- **Flujos Alternativos:** Clic fuera del contenido del modal para cerrarlo.
- **Flujos de Excepción:** Si `Escape` se presiona con el foco dentro del modal, el manejador detiene la propagación y desmonta el diálogo.
- **Postcondiciones:** El modal se desmonta del DOM sin errores de consola.
- **Reglas de Negocio:** RN-06: El modal debe cumplir atributos ARIA `role="dialog"` y `aria-modal="true"`.
- **Requisitos Relacionados:** `RF-07`, `RNF-04`.
- **Observaciones:** Verificado en `verify-e2e.mjs` sobre *Burrata Brava & Tomates Asados*.

### CU-07 — Consultar Configuración Pública de Auth e Impuesto
- **Código:** `CU-07`
- **Nombre:** Consultar Configuración Pública de Auth e Impuesto
- **Objetivo:** Informar al frontend si el acceso demo está activo y cuál es el `taxRate` configurado.
- **Actor(es):** Sistema Cliente (Visitante/Empleado).
- **Precondiciones:** Servidor Express en ejecución.
- **Flujo Principal:** 1. El frontend solicita `GET /api/auth/config`. 2. El servidor lee `ALLOW_DEMO_LOGIN` y `TAX_RATE`. 3. Responde `200 OK` con `{ ok: true, demoLoginEnabled, taxRate }`.
- **Flujos Alternativos:** Si `TAX_RATE` no está definido, se devuelve `0.16`.
- **Flujos de Excepción:** Si el servidor no responde, el frontend asume `demoLoginEnabled: false` y `taxRate: 0.16`.
- **Postcondiciones:** La UI renderiza los controles acordes al entorno.
- **Reglas de Negocio:** RN-07: En producción `ALLOW_DEMO_LOGIN` debe permanecer en `false`.
- **Requisitos Relacionados:** `RF-10`, `RF-13`.
- **Observaciones:** Validado por `smoke-prod.mjs`.

### CU-08 — Iniciar Sesión con Credenciales y JWT
- **Código:** `CU-08`
- **Nombre:** Iniciar Sesión con Credenciales y JWT
- **Objetivo:** Autenticar al personal operativo y entregar un token JWT firmado.
- **Actor(es):** Mesero, Cocina, Administrador.
- **Precondiciones:** Usuario registrado y activo (`is_active = 1`) en tabla `users`.
- **Flujo Principal:** 1. El usuario ingresa correo y contraseña en `/login`. 2. Envía `POST /api/auth/login`. 3. El servidor valida con Zod y compara `password_hash` con `bcryptjs`. 4. Emite JWT (8h) y devuelve perfil. 5. El cliente guarda sesión y redirige según rol.
- **Flujos Alternativos:** Si `ALLOW_DEMO_LOGIN=true`, puede usar los accesos rápidos de prueba.
- **Flujos de Excepción:** Credenciales inválidas o usuario inactivo retornan `401 Unauthorized`.
- **Postcondiciones:** Sesión iniciada y canal SSE conectado mediante ticket.
- **Reglas de Negocio:** RN-08: El JWT nunca se almacena en cookies sin protección ni en URLs SSE.
- **Requisitos Relacionados:** `RF-11`, `RNF-06`.
- **Observaciones:** Redirecciones: `admin` → `/admin`, `waiter` → `/orders`, `kitchen` → `/kitchen`.

### CU-09 — Gestionar Bloqueo Temporal por Rate Limit (Cooldown 429)
- **Código:** `CU-09`
- **Nombre:** Gestionar Bloqueo Temporal por Rate Limit (Cooldown 429)
- **Objetivo:** Proteger el endpoint de autenticación ante intentos excesivos e informar el tiempo de espera.
- **Actor(es):** Usuario / Atacante potencial.
- **Precondiciones:** Middleware propio `rateLimit.js` activo en `/api/auth/login` (10 fallos/15m IP + bloqueo correo tras 5 fallos).
- **Flujo Principal:** 1. Se excede el umbral de peticiones en la ventana configurada. 2. El servidor responde `429` con cabecera `Retry-After`. 3. `/login` lee el tiempo restante, deshabilita el botón y muestra cuenta regresiva.
- **Flujos Alternativos:** El usuario espera a que el contador llegue a cero y reintenta.
- **Flujos de Excepción:** Si `Retry-After` no está presente, la UI aplica un respaldo de 30 segundos.
- **Postcondiciones:** El sistema protege la CPU de `bcryptjs` frente a fuerza bruta.
- **Reglas de Negocio:** RN-09: Las cabeceras estándar `RateLimit-*` deben ser visibles al cliente.
- **Requisitos Relacionados:** `RF-12`, `RNF-07`.
- **Observaciones:** Probado en pruebas unitarias de API.

### CU-10 — Obtener Ticket SSE Efímero y Suscribirse a Eventos
- **Código:** `CU-10`
- **Nombre:** Obtener Ticket SSE Efímero y Suscribirse a Eventos
- **Objetivo:** Establecer conexión en tiempo real sin exponer el JWT en query params.
- **Actor(es):** Mesero, Cocina, Administrador.
- **Precondiciones:** Sesión autenticada con Bearer JWT válido.
- **Flujo Principal:** 1. El cliente llama `POST /api/auth/sse-ticket`. 2. El servidor genera un token hex de 48 caracteres en memoria con TTL de 60 s asociado al usuario. 3. El cliente abre `EventSource('/api/events?ticket=<hex>')`. 4. El servidor consume (invalida) el ticket y registra al cliente SSE.
- **Flujos Alternativos:** Reconexión automática solicitando un nuevo ticket tras corte de red.
- **Flujos de Excepción:** Ticket inexistente, expirado o reutilizado retorna `401 Unauthorized`.
- **Postcondiciones:** Cliente suscrito recibiendo `connected` y eventos de dominio.
- **Reglas de Negocio:** RN-10: Cada ticket SSE es estrictamente de un solo uso.
- **Requisitos Relacionados:** `RF-14`, `RF-15`, `RNF-02`.
- **Observaciones:** Cumple mejores prácticas OWASP para EventSource.

### CU-11 — Consultar Perfil Propio y Verificar Sesión
- **Código:** `CU-11`
- **Nombre:** Consultar Perfil Propio y Verificar Sesión
- **Objetivo:** Validar el token almacenado al recargar la aplicación y obtener los datos actualizados del usuario.
- **Actor(es):** Mesero, Cocina, Administrador.
- **Precondiciones:** Token Bearer presente en el cliente.
- **Flujo Principal:** 1. El frontend invoca `GET /api/auth/me` con `Authorization: Bearer <token>`. 2. `requireAuth` verifica firma y vigencia. 3. El servicio consulta `users` y devuelve `{ ok: true, user: { id, name, email, role, is_active, created_at } }`.
- **Flujos Alternativos:** Si el usuario recarga `/menu` con sesión activa, la barra superior mantiene su nombre y rol.
- **Flujos de Excepción:** Token expirado o inválido responde `401 Unauthorized` y cierra sesión en el cliente.
- **Postcondiciones:** Contexto de autenticación sincronizado con el servidor.
- **Reglas de Negocio:** RN-11: Nunca se retorna `password_hash` en ninguna respuesta.
- **Requisitos Relacionados:** `RF-11`, `RF-16`.
- **Observaciones:** Endpoint separado de `/auth/login` en especificación v2.0.

### CU-12 — Aplicar Control de Acceso Basado en Roles (RBAC)
- **Código:** `CU-12`
- **Nombre:** Aplicar Control de Acceso Basado en Roles (RBAC)
- **Objetivo:** Restringir operaciones y vistas según el rol (`admin`, `waiter`, `kitchen`).
- **Actor(es):** Mesero, Cocina, Administrador.
- **Precondiciones:** Usuario autenticado.
- **Flujo Principal:** 1. El usuario intenta acceder a una ruta o endpoint. 2. `ProtectedRoute` (frontend) o `requireRole(...)` (backend) evalúa `req.user.role`. 3. Si está autorizado, concede acceso; si no, deniega.
- **Flujos Alternativos:** El rol `admin` tiene acceso transversal a `/orders`, `/kitchen` y `/admin`.
- **Flujos de Excepción:** Rol no autorizado recibe `403 Forbidden` en API o visualiza la tarjeta *"Acceso restringido"* en UI.
- **Postcondiciones:** Ninguna acción privilegiada se ejecuta sin permiso.
- **Reglas de Negocio:** RN-12: La validación definitiva siempre reside en el backend.
- **Requisitos Relacionados:** `RF-16`, `RNF-06`.
- **Observaciones:** Verificado en `verify-e2e.mjs` para `waiter` y `kitchen`.

### CU-13 — Visualizar Mapa de Mesas por Zona
- **Código:** `CU-13`
- **Nombre:** Visualizar Mapa de Mesas por Zona
- **Objetivo:** Mostrar las 10 mesas agrupadas por zona con su estado operativo en tiempo real.
- **Actor(es):** Mesero, Administrador.
- **Precondiciones:** Usuario autenticado en `/orders`.
- **Flujo Principal:** 1. El sistema consulta `GET /api/tables`. 2. Agrupa por *Salón Principal*, *Terraza* y *Barra*. 3. Muestra capacidad, número y color según `status`.
- **Flujos Alternativos:** Actualización automática al recibir `table.updated` vía SSE.
- **Flujos de Excepción:** Error de red muestra notificación *toast* sin perder la vista.
- **Postcondiciones:** El mesero conoce disponibilidad exacta de sala.
- **Reglas de Negocio:** RN-13: Zonas válidas: `Salón Principal`, `Terraza`, `Barra`.
- **Requisitos Relacionados:** `RF-17`, `RNF-02`.
- **Observaciones:** 10 mesas iniciales en seed (`M-01`..`M-05`, `T-01`..`T-03`, `B-01`..`B-02`).

### CU-14 — Cambiar Estado Manual de Mesa
- **Código:** `CU-14`
- **Nombre:** Cambiar Estado Manual de Mesa
- **Objetivo:** Permitir al personal marcar una mesa como `available`, `occupied`, `reserved` o `cleaning`.
- **Actor(es):** Mesero, Administrador.
- **Precondiciones:** Mesa existente en `restaurant_tables`.
- **Flujo Principal:** 1. El mesero selecciona el nuevo estado en la tarjeta de mesa. 2. Envía `PATCH /api/tables/:id/status`. 3. El servidor actualiza MySQL y emite `table.updated` por SSE.
- **Flujos Alternativos:** Liberación automática al cerrar último pedido (`CU-35`).
- **Flujos de Excepción:** Estado fuera del enum o ID inexistente retorna `400` o `404`.
- **Postcondiciones:** Estado persistido y sincronizado en todas las sesiones.
- **Reglas de Negocio:** RN-14: Estados permitidos: `available`, `occupied`, `reserved`, `cleaning`.
- **Requisitos Relacionados:** `RF-18`, `RF-15`.
- **Observaciones:** Útil para mesas en limpieza o reservadas antes de asignar comanda.

### CU-15 — Crear Pedido con Transacción ACID e Idempotency-Key
- **Código:** `CU-15`
- **Nombre:** Crear Pedido con Transacción ACID e Idempotency-Key
- **Objetivo:** Registrar una comanda en cocina de forma atómica, sin duplicados y con cálculo seguro de totales.
- **Actor(es):** Mesero, Administrador.
- **Precondiciones:** Mesa seleccionada y al menos 1 platillo disponible en el carrito.
- **Flujo Principal:** 1. El mesero agrega platillos, cantidades y notas en `/orders` y pulsa *Enviar comanda a Cocina*. 2. El cliente genera un UUID v4 en `Idempotency-Key` y llama `POST /api/orders`. 3. El servidor inicia transacción MySQL, verifica `idempotency_key`, lee precios reales desde `menu_items`, calcula `subtotal`, `tax` (`TAX_RATE`) y `total`. 4. Inserta `orders`, `order_items`, `order_status_history` y marca la mesa `occupied`. 5. Hace `COMMIT` y emite `order.created` y `table.updated`.
- **Flujos Alternativos:** Si el mismo `Idempotency-Key` se recibe de nuevo, retorna `201 Created` con el pedido ya creado sin duplicar filas.
- **Flujos de Excepción:** Platillo agotado (`is_available = 0`) o inexistente ejecuta `ROLLBACK` y responde `400 Bad Request` (`404` si la mesa no existe y `409` si la mesa está en `cleaning` o alcanza el tope de 10 órdenes activas).
- **Postcondiciones:** Pedido visible inmediatamente en `/kitchen` y `/orders`.
- **Reglas de Negocio:** RN-15: Los precios siempre se toman de la base de datos, nunca del cliente.
- **Requisitos Relacionados:** `RF-19`, `RF-20`, `RF-21`, `RF-22`, `RNF-08`.
- **Observaciones:** Columna `orders.idempotency_key` con índice único.

### CU-16 — Listar Pedidos con Filtros y Vista Expandible
- **Código:** `CU-16`
- **Nombre:** Listar Pedidos con Filtros y Vista Expandible
- **Objetivo:** Consultar comandas filtradas por estado o mesa sin saturar el DOM.
- **Actor(es):** Mesero, Cocina, Administrador.
- **Precondiciones:** Usuario autenticado.
- **Flujo Principal:** 1. El cliente solicita `GET /api/orders?limit=50`. 2. El servidor retorna `{ ok: true, orders }`. 3. El usuario filtra por estado/mesa o alterna *Ver todos / Mostrar menos*.
- **Flujos Alternativos:** Filtrado por `?tableId=` o `?status=`.
- **Flujos de Excepción:** Parámetros fuera de rango o no permitidos (`?page=`) retornan `400 Bad Request`.
- **Postcondiciones:** Lista filtrada renderizada sin sobrecargar el DOM.
- **Reglas de Negocio:** RN-16: Límite máximo acotado en servidor (`1 <= limit <= 200`, por defecto `50`).
- **Requisitos Relacionados:** `RF-23`, `RNF-01`.
- **Observaciones:** Mejora escalabilidad ante cientos de pedidos diarios.

### CU-17 — Cancelar Pedido con ConfirmDialog
- **Código:** `CU-17`
- **Nombre:** Cancelar Pedido con ConfirmDialog
- **Objetivo:** Prevenir cancelaciones accidentales mediante diálogo de confirmación explícito.
- **Actor(es):** Mesero, Administrador.
- **Precondiciones:** Pedido en estado `pending`, `preparing` o `ready`.
- **Flujo Principal:** 1. El mesero pulsa *Cancelar* en un pedido activo. 2. Se abre `ConfirmDialog` accesible. 3. Al confirmar, se envía `PATCH /api/orders/:id/status` con `status: 'cancelled'`. 4. El servidor actualiza historial y libera mesa si no hay más órdenes activas.
- **Flujos Alternativos:** Pulsar *Volver* o `Escape` aborta la cancelación sin llamadas a la API.
- **Flujos de Excepción:** Intentar cancelar un pedido `served` o ya `cancelled` retorna `409 Conflict`.
- **Postcondiciones:** Pedido en estado `cancelled` y evento SSE emitido.
- **Reglas de Negocio:** RN-17: Pedidos `pending`, `preparing` o `ready` pueden cancelarse con confirmación explícita.
- **Requisitos Relacionados:** `RF-24`, `RF-36`, `RNF-04`.
- **Observaciones:** Validado en limpieza de datos E2E.

### CU-18 — Consultar Cola Activa de Cocina (KDS)
- **Código:** `CU-18`
- **Nombre:** Consultar Cola Activa de Cocina (KDS)
- **Objetivo:** Presentar los pedidos activos agrupados en columnas operativas en `/kitchen`.
- **Actor(es):** Cocina, Administrador.
- **Precondiciones:** Usuario con rol `kitchen` o `admin`.
- **Flujo Principal:** 1. El cliente invoca `GET /api/orders/kitchen/queue`. 2. Agrupa resultados en `Pendientes`, `En Preparación` y `Listos en pase`. 3. Muestra tiempo transcurrido, mesa, notas e ítems.
- **Flujos Alternativos:** Actualización en vivo por SSE ante cualquier evento de orden.
- **Flujos de Excepción:** Rol `waiter` no tiene acceso operativo al tablero de cocina.
- **Postcondiciones:** Cocina visualiza toda la carga de trabajo vigente.
- **Reglas de Negocio:** RN-18: Los pedidos `served` y `cancelled` salen automáticamente de la cola KDS.
- **Requisitos Relacionados:** `RF-25`, `RNF-02`.
- **Observaciones:** Captura `07-kitchen-desktop.png`.

### CU-19 — Avanzar Estado de Comanda con GSAP Flip
- **Código:** `CU-19`
- **Nombre:** Avanzar Estado de Comanda con GSAP Flip
- **Objetivo:** Transicionar un pedido entre columnas KDS con retroalimentación visual fluida.
- **Actor(es):** Cocina, Mesero, Administrador.
- **Precondiciones:** Pedido en la cola activa.
- **Flujo Principal:** 1. Cocina pulsa *Iniciar preparación* (`pending` → `preparing`) o *Marcar todo listo* (`preparing` → `ready`). 2. El frontend captura estado Flip, envía `PATCH /api/orders/:id/status` y anima la tarjeta hacia su nueva columna. 3. Se registra en `order_status_history` y se emite SSE.
- **Flujos Alternativos:** Mesero o Admin pulsa *Entregar (Servido)* (`ready` → `served`).
- **Flujos de Excepción:** Transición inválida (ej. `pending` → `ready`) retorna `409 Conflict`.
- **Postcondiciones:** Estado actualizado en MySQL y en todas las pantallas.
- **Reglas de Negocio:** RN-19: La máquina de estados es estricta y auditada.
- **Requisitos Relacionados:** `RF-26`, `RF-28`, `RNF-05`.
- **Observaciones:** `verify-e2e.mjs` muestrea 16 cuadros durante la transición Flip verificando 0 overflow.

### CU-20 — Actualizar Estado Individual de Ítem en Cocina
- **Código:** `CU-20`
- **Nombre:** Actualizar Estado Individual de Ítem en Cocina
- **Objetivo:** Permitir el seguimiento plato a plato dentro de una misma comanda.
- **Actor(es):** Cocina, Administrador.
- **Precondiciones:** Ítem perteneciente al pedido indicado.
- **Flujo Principal:** 1. El cocinero pulsa sobre el estado del ítem (`queued` → `cooking` → `ready`). 2. Envía `PATCH /api/orders/:id/items/:itemId/status`. 3. El servidor actualiza `order_items` y emite `order.updated`.
- **Flujos Alternativos:** Marcar `queued` → `ready` directamente cuando un plato de cocción rápida ya está terminado.
- **Flujos de Excepción:** Ítem no perteneciente al `:id` retorna `404 Not Found`; intentar revertir estado retorna `409 Conflict`.
- **Postcondiciones:** Estado granular sincronizado vía SSE.
- **Reglas de Negocio:** RN-20: Estados de ítem válidos: `queued`, `cooking`, `ready`.
- **Requisitos Relacionados:** `RF-27`.
- **Observaciones:** Mejora coordinación entre estaciones caliente y fría.

### CU-21 — Filtrar Comandas y Gestionar Alertas Sonoras KDS
- **Código:** `CU-21`
- **Nombre:** Filtrar Comandas y Gestionar Alertas Sonoras KDS
- **Objetivo:** Facilitar el enfoque por zona o retraso y notificar auditivamente nuevas comandas.
- **Actor(es):** Cocina, Administrador.
- **Precondiciones:** Pantalla `/kitchen` abierta.
- **Flujo Principal:** 1. El cocinero activa el botón de sonido. 2. Al recibir `order.created` por SSE, Web Audio API sintetiza un timbre breve. 3. Puede filtrar la vista por zona o activar *Solo retrasadas*.
- **Flujos Alternativos:** Silenciar alertas en momentos de baja carga o pruebas.
- **Flujos de Excepción:** Si el contexto de audio requiere gesto previo del usuario, se reanuda al primer clic.
- **Postcondiciones:** Alerta sonora operativa sin dependencias de archivos `.mp3` externos.
- **Reglas de Negocio:** RN-21: El sonido es opcional y controlable por el usuario.
- **Requisitos Relacionados:** `RF-29`.
- **Observaciones:** Implementado con `AudioContext` nativo del navegador.

### CU-22 — Consultar Resumen y KPIs Administrativos
- **Código:** `CU-22`
- **Nombre:** Consultar Resumen y KPIs Administrativos
- **Objetivo:** Proveer métricas ejecutivas del desempeño diario del restaurante.
- **Actor(es):** Administrador.
- **Precondiciones:** Sesión con rol `admin`.
- **Flujo Principal:** 1. El administrador ingresa a `/admin`. 2. El cliente solicita `GET /api/admin/summary`. 3. El servidor agrega ventas servidas hoy (`revenue_today`), órdenes activas, promedio de minutos en cocina (`avg_prep_minutes`) y top 5 platillos.
- **Flujos Alternativos:** Actualización al recibir eventos SSE.
- **Flujos de Excepción:** Rol distinto a `admin` recibe `403 Forbidden`.
- **Postcondiciones:** Dashboard renderizado con cifras reales de MySQL.
- **Reglas de Negocio:** RN-22: Las ventas del día excluyen pedidos `cancelled`.
- **Requisitos Relacionados:** `RF-30`, `RNF-01`.
- **Observaciones:** Captura `08-admin-desktop.png`.

### CU-23 — Crear, Editar y Eliminar Categorías del Menú
- **Código:** `CU-23`
- **Nombre:** Crear, Editar y Eliminar Categorías del Menú
- **Objetivo:** Administrar la taxonomía de la carta digital.
- **Actor(es):** Administrador.
- **Precondiciones:** Sesión `admin` en pestaña *Menú* de `/admin`.
- **Flujo Principal:** 1. El admin crea o edita una categoría (`POST/PUT /api/menu/categories`). 2. El backend valida con Zod, actualiza MySQL y emite `menu.updated`. 3. Para eliminar (`DELETE`), verifica que no tenga platillos asociados.
- **Flujos Alternativos:** Reordenar `display_order` o desactivar temporalmente (`is_active = 0`).
- **Flujos de Excepción:** Eliminar categoría con platillos asociados retorna `409 Conflict`.
- **Postcondiciones:** Categorías sincronizadas en `/menu` y `/orders`.
- **Reglas de Negocio:** RN-23: `name` y `slug` deben ser únicos.
- **Requisitos Relacionados:** `RF-31`.
- **Observaciones:** Integridad referencial `ON DELETE RESTRICT` en MySQL.

### CU-24 — Crear, Editar y Eliminar Platillos (Precios Decimales)
- **Código:** `CU-24`
- **Nombre:** Crear, Editar y Eliminar Platillos (Precios Decimales)
- **Objetivo:** Mantener el catálogo de platillos con validación exacta de precios decimales.
- **Actor(es):** Administrador.
- **Precondiciones:** Sesión `admin` y categoría existente.
- **Flujo Principal:** 1. El admin diligencia nombre, categoría, descripción, precio (ej. `19.99`) y tiempo. 2. Envía `POST /api/menu` o `PUT /api/menu/:id`. 3. El servidor persiste `DECIMAL(10,2)` y emite `menu.updated`.
- **Flujos Alternativos:** Eliminación de platillos de prueba o fuera de carta (`DELETE /api/menu/:id`).
- **Flujos de Excepción:** Precio `<= 0` retorna `400 Bad Request`; platillo ya incluido en pedidos históricos impide borrado físico (`409`).
- **Postcondiciones:** Catálogo actualizado sin pérdida de precisión decimal.
- **Reglas de Negocio:** RN-24: `price > 0` y `prep_time_minutes BETWEEN 1 AND 180`.
- **Requisitos Relacionados:** `RF-32`.
- **Observaciones:** Validado con `19.99` en `verify-e2e.mjs`.

### CU-25 — Conmutar Disponibilidad Rápida de Platillo
- **Código:** `CU-25`
- **Nombre:** Conmutar Disponibilidad Rápida de Platillo
- **Objetivo:** Marcar un platillo como agotado o disponible en un clic durante el servicio.
- **Actor(es):** Administrador, Cocina.
- **Precondiciones:** Platillo existente en `menu_items`.
- **Flujo Principal:** 1. El operador pulsa el interruptor de disponibilidad en `/menu`. 2. Envía `PATCH /api/menu/:id/availability`. 3. Emite `menu.updated` por SSE.
- **Flujos Alternativos:** Reactivación inmediata al reponer inventario en cocina.
- **Flujos de Excepción:** ID inexistente retorna `404 Not Found`.
- **Postcondiciones:** Meseros y comensales ven el estado actualizado al instante.
- **Reglas de Negocio:** RN-25: Un platillo no disponible no puede agregarse a nuevas comandas.
- **Requisitos Relacionados:** `RF-32`, `RF-15`.
- **Observaciones:** Evita editar todo el formulario del platillo.

### CU-26 — Crear, Editar y Eliminar Mesas del Restaurante
- **Código:** `CU-26`
- **Nombre:** Crear, Editar y Eliminar Mesas del Restaurante
- **Objetivo:** Gestionar la distribución física y capacidad de mesas desde `/admin`.
- **Actor(es):** Administrador.
- **Precondiciones:** Sesión `admin` en pestaña *Mesas*.
- **Flujo Principal:** 1. El admin crea (`POST /api/tables`), edita (`PUT /api/tables/:id`) o elimina (`DELETE /api/tables/:id`) una mesa. 2. El servidor valida capacidad (`1..20`) y zona, actualiza MySQL y emite `table.updated`.
- **Flujos Alternativos:** Cambiar zona entre `Salón Principal`, `Terraza` y `Barra`.
- **Flujos de Excepción:** Número de mesa duplicado o mesa con órdenes históricas retorna `409 Conflict`.
- **Postcondiciones:** Mapa de mesas en `/orders` actualizado en tiempo real.
- **Reglas de Negocio:** RN-26: `table_number` es único en todo el restaurante.
- **Requisitos Relacionados:** `RF-33`.
- **Observaciones:** `PUT /api/tables/:id` incorporado en v2.0.

### CU-27 — Consultar Detalle e Historial de Auditoría de Pedido
- **Código:** `CU-27`
- **Nombre:** Consultar Detalle e Historial de Auditoría de Pedido
- **Objetivo:** Inspeccionar ítems de una comanda y consultar el historial reciente de auditoría en `/admin`.
- **Actor(es):** Mesero, Cocina, Administrador.
- **Precondiciones:** Pedido existente.
- **Flujo Principal:** 1. El cliente llama `GET /api/orders/:id`. 2. El servidor consulta `orders` y `order_items` con nombres de mesa/mesero. 3. Retorna `{ ok: true, order }`.
- **Flujos Alternativos:** El administrador consulta `recent_history` (últimos 15 cambios de `order_status_history`) desde `GET /api/admin/summary`.
- **Flujos de Excepción:** ID inválido (`400`) o no encontrado (`404`).
- **Postcondiciones:** Auditoría completa disponible para soporte o control interno.
- **Reglas de Negocio:** RN-27: El historial es de solo lectura desde la API.
- **Requisitos Relacionados:** `RF-34`, `RNF-11`.
- **Observaciones:** Permite calcular tiempos reales entre etapas.

### CU-28 — Alternar Tema Oscuro y Claro (M3 Tokens)
- **Código:** `CU-28`
- **Nombre:** Alternar Tema Oscuro y Claro (M3 Tokens)
- **Objetivo:** Permitir adaptar la interfaz entre modo oscuro y claro con persistencia local.
- **Actor(es):** Visitante, Mesero, Cocina, Administrador.
- **Precondiciones:** Aplicación cargada en cualquier ruta.
- **Flujo Principal:** 1. El usuario pulsa el botón *Alternar tema*. 2. `ThemeContext` actualiza `document.documentElement.dataset.theme` y guarda en `localStorage`. 3. Las variables CSS M3 recalculan superficies y contrastes.
- **Flujos Alternativos:** El tema persiste al navegar entre rutas o recargar.
- **Flujos de Excepción:** Si `localStorage` no está disponible, opera en memoria.
- **Postcondiciones:** Interfaz legible manteniendo contraste WCAG AA.
- **Reglas de Negocio:** RN-28: El tema inicial por defecto es oscuro (`dark`) acorde a la estética de marca.
- **Requisitos Relacionados:** `RF-35`, `RNF-04`.
- **Observaciones:** Capturas `08-admin-desktop.png` y `09-admin-light.png`.

### CU-29 — Liberar Mesa Automáticamente al Cerrar Último Pedido
- **Código:** `CU-29`
- **Nombre:** Liberar Mesa Automáticamente al Cerrar Último Pedido
- **Objetivo:** Evitar que una mesa quede `occupied` cuando ya no tiene comandas activas.
- **Actor(es):** Sistema (disparado por Mesero o Administrador).
- **Precondiciones:** Pedido transiciona a `cancelled`.
- **Flujo Principal:** 1. Dentro de la transacción de cancelación, el servidor bloquea la mesa (`FOR UPDATE`) y cuenta pedidos activos restantes (`pending`, `preparing`, `ready`) para `table_id`. 2. Si el conteo es `0`, actualiza `restaurant_tables.status = 'available'`. 3. Emite `table.updated` por SSE.
- **Flujos Alternativos:** Si quedan otros pedidos activos en la misma mesa, se mantiene `occupied`.
- **Flujos de Excepción:** Fallo en BD revierte tanto el cambio del pedido como el de la mesa (`ROLLBACK`).
- **Postcondiciones:** Sincronía exacta entre estado de órdenes y disponibilidad física.
- **Reglas de Negocio:** RN-29: La liberación automática solo ocurre cuando no restan órdenes activas.
- **Requisitos Relacionados:** `RF-36`, `RNF-08`.
- **Observaciones:** Garantiza flujo continuo en horas pico.

### CU-30 — Verificar Salud del Servicio y Conectividad MySQL
- **Código:** `CU-30`
- **Nombre:** Verificar Salud del Servicio y Conectividad MySQL
- **Objetivo:** Proveer un endpoint de *healthcheck* para Docker, balanceadores y pruebas *smoke*.
- **Actor(es):** Sistema de Monitoreo / DevOps.
- **Precondiciones:** Servidor Express iniciado.
- **Flujo Principal:** 1. Se solicita `GET /api/health`. 2. El servidor ejecuta `SELECT 1` sobre el pool MySQL. 3. Responde `200 OK` con `{ ok: true, db: 'connected', ts }`.
- **Flujos Alternativos:** Usado por `HEALTHCHECK` en `Dockerfile`.
- **Flujos de Excepción:** Si MySQL no responde, el manejador responde `503 Service Unavailable` con `{ ok: false, db: 'disconnected', ts }`.
- **Postcondiciones:** Estado de salud verificado.
- **Reglas de Negocio:** RN-30: No requiere autenticación para permitir sondeos de infraestructura.
- **Requisitos Relacionados:** `RNF-09`, `RNF-12`.
- **Observaciones:** Validado en `smoke-prod.mjs`.

### CU-31 — Validar Cabeceras de Seguridad HTTP y Manejo 404 JSON
- **Código:** `CU-31`
- **Nombre:** Validar Cabeceras de Seguridad HTTP y Manejo 404 JSON
- **Objetivo:** Endurecer respuestas HTTP y evitar exposición de detalles internos en rutas API inexistentes.
- **Actor(es):** Cliente HTTP / Auditoría de Seguridad.
- **Precondiciones:** Middleware `helmet` y manejador 404 activos en `app.js`.
- **Flujo Principal:** 1. Toda respuesta incluye `X-Content-Type-Options: nosniff` y omite `X-Powered-By`. 2. Una ruta `/api/*` desconocida responde `404` JSON `{ ok: false, error }`.
- **Flujos Alternativos:** En producción, rutas no-API sirven `client/dist/index.html` para enrutamiento SPA.
- **Flujos de Excepción:** Errores inesperados pasan por `errorHandler` sin filtrar *stack traces* en producción.
- **Postcondiciones:** Superficie de ataque reducida.
- **Reglas de Negocio:** RN-31: Toda respuesta `/api/*` debe ser JSON estructurado.
- **Requisitos Relacionados:** `RNF-07`.
- **Observaciones:** Verificado en `smoke-prod.mjs`.

### CU-32 — Validar Carga de Medios Locales Estáticos
- **Código:** `CU-32`
- **Nombre:** Validar Carga de Medios Locales Estáticos
- **Objetivo:** Garantizar que fotogramas, portadas WebP y clips MP4 se sirvan localmente sin depender de CDNs externos.
- **Actor(es):** Visitante / Sistema QA.
- **Precondiciones:** Activos compilados en `client/dist` o servidos por Vite.
- **Flujo Principal:** 1. El cliente solicita `/frames/.../*.webp`, `/media/dishes/*.webp` y `/media/clips/*.mp4`. 2. El servidor responde `200 OK` con tipo MIME correcto y caché configurada.
- **Flujos Alternativos:** Precarga progresiva en segundo plano en `/`.
- **Flujos de Excepción:** Recurso inexistente responde `404`.
- **Postcondiciones:** Operación 100% autónoma en red local o contenedor Docker.
- **Reglas de Negocio:** RN-32: Cero dependencias de URLs externas de terceros para medios.
- **Requisitos Relacionados:** `RF-01`, `RF-05`, `RF-06`, `RNF-09`.
- **Observaciones:** Validado en `verify-e2e.mjs` y `smoke-prod.mjs`.

### CU-33 — Configurar Impuesto Dinámico (TAX_RATE)
- **Código:** `CU-33`
- **Nombre:** Configurar Impuesto Dinámico (TAX_RATE)
- **Objetivo:** Permitir ajustar el porcentaje de impuesto sin modificar código fuente.
- **Actor(es):** Administrador de Despliegue / DevOps.
- **Precondiciones:** Variable `TAX_RATE` definida en entorno (ej. `0.16` o `0.19`).
- **Flujo Principal:** 1. El servidor lee `TAX_RATE` al iniciar y lo expone en `/api/auth/config`. 2. `orders.service.js` calcula `tax = round(subtotal * TAX_RATE, 2)`. 3. El frontend en `/orders` muestra el cálculo exacto antes de enviar.
- **Flujos Alternativos:** Si no se define, usa `0.16` por defecto.
- **Flujos de Excepción:** Valores inválidos negativos o > 1 revierten al valor por defecto seguro.
- **Postcondiciones:** Totales consistentes entre frontend, backend y base de datos.
- **Reglas de Negocio:** RN-33: La fuente de verdad del cálculo es siempre el servidor.
- **Requisitos Relacionados:** `RF-10`, `RF-20`.
- **Observaciones:** Mejora portabilidad entre regímenes fiscales.

### CU-34 — Reproducir Cola de Comandas en Pantalla Móvil sin Desbordamiento
- **Código:** `CU-34`
- **Nombre:** Reproducir Cola de Comandas en Pantalla Móvil sin Desbordamiento
- **Objetivo:** Garantizar usabilidad operativa en teléfonos de 375 px de ancho en todas las vistas.
- **Actor(es):** Visitante, Mesero, Cocina, Administrador.
- **Precondiciones:** Viewport `375×812`.
- **Flujo Principal:** 1. El usuario abre `/`, `/menu`, `/login`, `/orders` o `/kitchen` en móvil. 2. Los grids y tarjetas colapsan a una columna con relleno fluido. 3. `document.documentElement.scrollWidth <= window.innerWidth`.
- **Flujos Alternativos:** Tablas y listas largas usan desplazamiento vertical natural.
- **Flujos de Excepción:** Ningún elemento animado (ni siquiera en carga inicial de `/login`) debe exceder el ancho del viewport.
- **Postcondiciones:** Cero scroll horizontal en toda la aplicación.
- **Reglas de Negocio:** RN-34: Criterio de aceptación obligatorio en `verify-e2e.mjs`.
- **Requisitos Relacionados:** `RNF-05`.
- **Observaciones:** Muestreado cuadro a cuadro en `login-mobile-load`.

### CU-35 — Auditar Accesibilidad Automatizada de Vistas
- **Código:** `CU-35`
- **Nombre:** Auditar Accesibilidad Automatizada de Vistas
- **Objetivo:** Verificar cumplimiento estructural WCAG 2.1 AA en cada ruta principal.
- **Actor(es):** Ingeniero QA / Sistema Automatizado.
- **Precondiciones:** Entorno E2E en ejecución.
- **Flujo Principal:** 1. `verify-e2e.mjs` ejecuta `checkA11y` en `/`, `/menu`, `/login`, `/orders`, `/kitchen` y `/admin`. 2. Valida exactamente 1 `<h1>` visible, controles con texto o `aria-label`, campos con `<label>` y todas las imágenes con `alt`.
- **Flujos Alternativos:** Revisión manual complementaria de contraste y navegación por teclado.
- **Flujos de Excepción:** Cualquier violación hace fallar la aserción final de `qa:e2e`.
- **Postcondiciones:** Reporte JSON con `issues: []` en todas las rutas.
- **Reglas de Negocio:** RN-35: Ningún PR puede fusionarse con regresiones de accesibilidad.
- **Requisitos Relacionados:** `RNF-04`, `RNF-10`.
- **Observaciones:** Automatizado en `scripts/verify-e2e.mjs`.

### CU-36 — Ejecutar Limpieza de Datos de Prueba E2E
- **Código:** `CU-36`
- **Nombre:** Ejecutar Limpieza de Datos de Prueba E2E
- **Objetivo:** Dejar la base de datos en estado limpio tras ejecutar las pruebas automatizadas de interfaz.
- **Actor(es):** Sistema QA (`verify-e2e.mjs`).
- **Precondiciones:** Pruebas E2E crearon platillo temporal *Pizza E2E Decimal* y pedido temporal en `M-03`.
- **Flujo Principal:** 1. El script elimina *Pizza E2E Decimal* desde `/admin`. 2. Navega a `/orders`, abre `ConfirmDialog` sobre el pedido de `M-03` y confirma cancelación. 3. Verifica que `M-03` quede liberada.
- **Flujos Alternativos:** Reinicio completo de base de datos mediante `npm run db:init`.
- **Flujos de Excepción:** Si el bloque `try/finally` detecta error previo, garantiza al menos el cierre del navegador `browser?.close()`.
- **Postcondiciones:** Datos demo intactos para nuevas demostraciones o capturas.
- **Reglas de Negocio:** RN-36: Las pruebas automatizadas deben ser repetibles e idempotentes.
- **Requisitos Relacionados:** `RF-24`, `RF-32`, `RNF-10`.
- **Observaciones:** Evita contaminación de métricas en `/admin`.
