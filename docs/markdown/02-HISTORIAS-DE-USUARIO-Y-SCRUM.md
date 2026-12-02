# 02. Historias de Usuario (32 HU con CU), Backlog y Cronograma Scrum

**Proyecto:** Sistema de Pedidos para Restaurantes (*Brava & Brasa*)  
**Marco Metodológico:** Scrum simplificado en **4 Sprints semanales** para equipo de **3 a 4 aprendices ADSO**  
**Trazabilidad:** **32 Requisitos Funcionales Específicos (`RF-01`..`RF-32`)** ↔ **32 Historias de Usuario (`HU-01`..`HU-32`)** ↔ **32 Casos de Uso (`CU-01`..`CU-32`)**

---

## 1. Product Backlog Completo (32 Historias de Usuario)

| HU | CU | RF | Título Resumido | Actor Principal | Prioridad | Puntos | Sprint | Estado |
|---|---|---|---|---|---|---|---|---|
| **HU-01** | **CU-01** | RF-01 | Recorrido audiovisual del hero mediante scroll | Visitante | Media | 3 | Sprint 3 | Completada |
| **HU-02** | **CU-02** | RF-02 | Navegación por píldoras y alternancia espejo izquierda/derecha | Visitante | Media | 2 | Sprint 3 | Completada |
| **HU-03** | **CU-03** | RF-03 | Continuidad del *scrub* audiovisual con movimiento reducido | Visitante | Media | 2 | Sprint 4 | Completada |
| **HU-04** | **CU-04** | RF-04 | Especialidades destacadas y accesos rápidos en landing | Visitante | Media | 3 | Sprint 3 | Completada |
| **HU-05** | **CU-05** | RF-05 | Autenticación de usuario con Zod, bcryptjs y JWT | Staff | Alta | 5 | Sprint 2 | Completada |
| **HU-06** | **CU-06** | RF-06 | Accesos rápidos demo y restauración de sesión activa | Staff | Media | 2 | Sprint 3 | Completada |
| **HU-07** | **CU-07** | RF-07 | Protección de rutas y autorización por rol (RBAC) | Administrador | Crítica | 5 | Sprint 2 | Completada |
| **HU-08** | **CU-08** | RF-08 | Cierre de sesión seguro desde barra superior/lateral | Staff | Alta | 2 | Sprint 3 | Completada |
| **HU-09** | **CU-09** | RF-09 | Consulta pública de categorías activas ordenadas | Visitante | Alta | 2 | Sprint 2–3 | Completada |
| **HU-10** | **CU-10** | RF-10 | Búsqueda instantánea y filtrado por categoría/disponibilidad | Visitante / Mesero | Alta | 3 | Sprint 3 | Completada |
| **HU-11** | **CU-11** | RF-11 | Ficha visual detallada de platillo con tiempo y estado | Visitante / Mesero | Alta | 3 | Sprint 3 | Completada |
| **HU-12** | **CU-12** | RF-12 | Alternancia rápida de disponibilidad (*Disponible / Agotado*) | Cocina / Admin | Crítica | 3 | Sprint 2–3 | Completada |
| **HU-13** | **CU-13** | RF-13 | Envío directo de platillo del menú hacia nueva comanda | Mesero / Admin | Media | 2 | Sprint 3 | Completada |
| **HU-14** | **CU-14** | RF-14 | Visualización del mapa de mesas filtrado por zona | Mesero / Admin | Alta | 3 | Sprint 2–3 | Completada |
| **HU-15** | **CU-15** | RF-15 | Consulta de capacidad, estado y saldo activo por mesa | Mesero / Admin | Alta | 3 | Sprint 2–3 | Completada |
| **HU-16** | **CU-16** | RF-16 | Reserva y liberación controlada del estado de mesa | Mesero / Admin | Alta | 3 | Sprint 2–3 | Completada |
| **HU-17** | **CU-17** | RF-17 | Bloqueo de liberación de mesa con comandas activas | Sistema / Mesero | Crítica | 3 | Sprint 2 | Completada |
| **HU-18** | **CU-18** | RF-18 | Construcción interactiva de borrador de comanda y notas | Mesero / Admin | Crítica | 5 | Sprint 3 | Completada |
| **HU-19** | **CU-19** | RF-19 | Validación de stock y bloqueo de mesa en limpieza al pedir | Sistema / Mesero | Crítica | 5 | Sprint 2 | Completada |
| **HU-20** | **CU-20** | RF-20 | Creación ACID de comanda con cálculo de IVA (16%) en servidor | Mesero / Admin | Crítica | 8 | Sprint 2 | Completada |
| **HU-21** | **CU-21** | RF-21 | Consulta de pedidos activos y recientes con su detalle | Mesero / Cocina | Alta | 3 | Sprint 2–3 | Completada |
| **HU-22** | **CU-22** | RF-22 | Entrega (*Servido*) y cancelación controlada de órdenes | Mesero / Admin | Crítica | 5 | Sprint 2–3 | Completada |
| **HU-23** | **CU-23** | RF-23 | Tablero Kanban KDS en vivo priorizado por estado y antigüedad | Cocina / Admin | Crítica | 5 | Sprint 2–3 | Completada |
| **HU-24** | **CU-24** | RF-24 | Cronómetro en vivo, barra de avance y alerta por retraso KDS | Cocina | Alta | 3 | Sprint 3 | Completada |
| **HU-25** | **CU-25** | RF-25 | Avance por platillo en KDS con promoción automática y `Flip` | Cocina / Admin | Crítica | 8 | Sprint 2–3 | Completada |
| **HU-26** | **CU-26** | RF-26 | Avance de comanda completa (*Iniciar* / *Todo listo*) en KDS | Cocina / Admin | Alta | 5 | Sprint 2–3 | Completada |
| **HU-27** | **CU-27** | RF-27 | Visualización de 4 KPIs operativos diarios en Administración | Administrador | Alta | 5 | Sprint 2–3 | Completada |
| **HU-28** | **CU-28** | RF-28 | Ranking Top 5 de platillos y auditoría de transiciones | Administrador | Alta | 5 | Sprint 2–3 | Completada |
| **HU-29** | **CU-29** | RF-29 | Administración CRUD de platillos, categorías y mesas | Administrador | Alta | 8 | Sprint 2–3 | Completada |
| **HU-30** | **CU-30** | RF-30 | Actualización automática de vistas por SSE (`/api/events`) | Staff / Sistema | Crítica | 5 | Sprint 2–3 | Completada |
| **HU-31** | **CU-31** | RF-31 | Cambio persistente entre tema oscuro y tema claro | Todos | Media | 2 | Sprint 3 | Completada |
| **HU-32** | **CU-32** | RF-32 | Servicio unificado de producción (`npm start` y Docker) | Administrador / DevOps | Alta | 5 | Sprint 4 | Completada |

**Total Backlog:** 32 Historias de Usuario · 32 Casos de Uso · 126 Puntos de Historia completados.

---

## 2. Detalle de las 32 Historias de Usuario con Casos de Uso (HU-01/CU-01 a HU-32/CU-32)

### Bloque A — Hero Audiovisual y Experiencia de Entrada (`HU-01` a `HU-04`)

#### HU-01 / CU-01 — Recorrido audiovisual mediante scroll (`RF-01`)
- **Historia de Usuario (HU-01):** *Como* visitante, *quiero* que los **6 capítulos comerciales** avancen cuadro por cuadro al hacer scroll en la portada, *para* explorar la identidad culinaria del restaurante de forma inmersiva.
- **Criterios de Aceptación:** Dado el ingreso a `/`, cuando deslizo hacia abajo (`+=3000`), entonces el `<canvas>` dibuja fotogramas WebP consecutivos, espeja los capítulos impares (*Pizza, Burger, Bebida*) y alterna el título entre izquierda y derecha.
- **Caso de Uso (`CU-01` — Explorar comerciales por scroll):**
  - *Actor:* Visitante. *Precondiciones:* Navegador en `/` con **897 fotogramas** disponibles en `/frames/`.
  - *Flujo Principal:* 1) El sistema carga keyframes de los 6 capítulos y lanza precarga progresiva en `<canvas>`. 2) El visitante hace scroll vertical. 3) GSAP ScrollTrigger calcula el progreso y pinta el fotograma correspondiente en tiempo real (aplicando espejo horizontal en escenas impares).
  - *Flujo Alterno:* Si un fotograma aún está descargando, `paintFrame` muestra el fotograma cargado más cercano y repinta apenas finaliza la descarga.
  - *Postcondición:* El usuario visualiza la secuencia sincronizada y puede pasar a las secciones inferiores.

#### HU-02 / CU-02 — Navegación directa por capítulos (`RF-02`)
- **Historia de Usuario (HU-02):** *Como* visitante, *quiero* pulsar botones de capítulo (`01 Entrada` a `06 Bebida`), *para* saltar instantáneamente al comercial de mi interés viendo la transición lateral animada.
- **Criterios de Aceptación:** Dado que estoy en `/`, cuando hago clic en `03 Pasta`, entonces `ScrollTrigger` posiciona el scroll en ese capítulo, actualiza el título (`03 / 06`) y alterna la posición lateral del bloque informativo.
- **Caso de Uso (`CU-02` — Saltar a capítulo comercial):**
  - *Actor:* Visitante. *Precondiciones:* Stage del hero montado.
  - *Flujo Principal:* 1) El visitante pulsa una pestaña del selector inferior. 2) `jumpToChapter` calcula el frame representativo (`65%` del capítulo). 3) Sincroniza `st.scroll()`, completa `getTween()?.progress(1)` y actualiza copy e indicador.
  - *Flujo Alterno:* Si ScrollTrigger no está activo, pinta directamente el fotograma objetivo en `<canvas>`.
  - *Postcondición:* Escena y texto del platillo seleccionado visibles al instante.

#### HU-03 / CU-03 — Continuidad del video bajo movimiento reducido (`RF-03`)
- **Historia de Usuario (HU-03):** *Como* usuario con `prefers-reduced-motion: reduce` activado en mi sistema operativo, *quiero* seguir viendo el avance de los platillos al hacer scroll sin efectos bruscos, *para* no perder funcionalidad.
- **Criterios de Aceptación:** Dado `reducedMotion: 'reduce'`, cuando hago scroll `800 px`, entonces `canvas[data-frame]` avanza `1:1` (`1 → 202`) sin paralaje ni animaciones de entrada.
- **Caso de Uso (`CU-03` — Ejecutar scrub accesible 1:1):**
  - *Actor:* Visitante con preferencia de movimiento reducido. *Precondiciones:* Media query `prefers-reduced-motion: reduce` activa.
  - *Flujo Principal:* 1) El componente detecta la preferencia del SO. 2) Vincula `ScrollTrigger` con `scrub: true` omitiendo zoom/escalas secundarias. 3) El visitante recorre los fotogramas con control directo de su barra de scroll.
  - *Postcondición:* Funcionalidad completa preservada bajo criterios de accesibilidad.

#### HU-04 / CU-04 — Especialidades destacadas y accesos rápidos (`RF-04`)
- **Historia de Usuario (HU-04):** *Como* visitante, *quiero* ver debajo del hero los platillos destacados en vivo desde MySQL y accesos a los módulos, *para* navegar directamente al menú o pedido.
- **Criterios de Aceptación:** Dado el fin del recorrido hero, cuando aparecen las tarjetas destacadas, entonces muestran foto, precio, tiempo estimado y botón `Pedir`, animadas al entrar en pantalla.
- **Caso de Uso (`CU-04` — Consultar especialidades y acceder a módulos):**
  - *Actor:* Visitante / Staff. *Precondiciones:* API `/api/menu?availableOnly=true` operativa.
  - *Flujo Principal:* 1) La vista obtiene los 4 primeros platillos `is_featured`. 2) `ScrollTrigger.batch` revela las tarjetas al desplazarse hacia abajo. 3) El usuario pulsa `Pedir` (`/orders?add=ID`) o una tarjeta de módulo.
  - *Flujo Alterno:* Si la API falla temporalmente, la lista destacada queda vacía sin bloquear la navegación principal.
  - *Postcondición:* Usuario redirigido al módulo elegido.

---

### Bloque B — Autenticación, Sesión y RBAC (`HU-05` a `HU-08`)

#### HU-05 / CU-05 — Inicio de sesión validado con JWT (`RF-05`)
- **Historia de Usuario (HU-05):** *Como* colaborador del restaurante, *quiero* iniciar sesión con correo y contraseña validados, *para* obtener acceso seguro según mi rol.
- **Criterios de Aceptación:** Dado correo válido y clave correcta (`123456`), cuando envío `/login`, entonces el servidor verifica `bcryptjs`, emite JWT (`8h`) y redirige a mi módulo principal.
- **Caso de Uso (`CU-05` — Autenticar usuario):**
  - *Actor:* Colaborador (`admin`, `waiter`, `kitchen`). *Precondiciones:* Usuario activo en tabla `users`.
  - *Flujo Principal:* 1) Ingresa email y contraseña en `/login`. 2) Zod valida sintaxis en cliente y servidor. 3) `auth.service.js` compara hash `bcryptjs` y firma JWT. 4) El sistema guarda token y redirige según rol.
  - *Flujo Alterno:* Email mal formado → `400`; contraseña incorrecta o cuenta inactiva → `401 Credenciales inválidas`.
  - *Postcondición:* Sesión autenticada activa en `AuthContext`.

#### HU-06 / CU-06 — Accesos demo y restauración de sesión (`RF-06`)
- **Historia de Usuario (HU-06):** *Como* evaluador o usuario recurrente, *quiero* botones de acceso rápido demo en `/login` y que mi sesión sobreviva al recargar la página, *para* probar cada rol ágilmente sin perder trabajo.
- **Criterios de Aceptación:** Dado el clic en *Administración*, cuando carga `/admin`, entonces queda autenticado como `Valeria Mendoza`; al recargar F5, `GET /api/auth/me` mantiene la sesión.
- **Caso de Uso (`CU-06` — Acceso demo y persistencia de sesión):**
  - *Actor:* Colaborador / Evaluador. *Precondiciones:* Token guardado o formulario `/login` abierto.
  - *Flujo Principal:* 1) Pulsa botón rápido de rol o recarga el navegador. 2) `AuthContext` llama `POST /api/auth/login` o `GET /api/auth/me`. 3) Restaura usuario en memoria.
  - *Flujo Alterno:* Si el token almacenado expiró (`401`), limpia `localStorage` y muestra sesión cerrada.
  - *Postcondición:* Estado de usuario sincronizado con backend.

#### HU-07 / CU-07 — Protección de rutas y autorización RBAC (`RF-07`)
- **Historia de Usuario (HU-07):** *Como* administrador de seguridad, *quiero* que las rutas y endpoints validen el rol del token antes de responder, *para* evitar accesos indebidos entre salón, cocina y gerencia.
- **Criterios de Aceptación:** Dado un mesero (`waiter`), cuando consulta `/api/admin/summary` o intenta navegar a `/admin`, entonces el backend responde `403` y el frontend bloquea el módulo.
- **Caso de Uso (`CU-07` — Validar autorización por rol):**
  - *Actor:* Sistema (Middlewares `requireAuth` / `requireRole`, `ProtectedRoute`). *Precondiciones:* Petición hacia recurso protegido.
  - *Flujo Principal:* 1) Extrae `Authorization: Bearer <token>`. 2) Verifica firma JWT. 3) Comprueba pertenencia de `req.user.role` a la lista permitida. 4) Permite la ejecución del controlador.
  - *Flujo Alterno:* Sin token o expirado → `401`; rol no autorizado → `403 Acceso denegado`.
  - *Postcondición:* Solo roles autorizados ejecutan operaciones sensibles.

#### HU-08 / CU-08 — Cierre de sesión seguro (`RF-08`)
- **Historia de Usuario (HU-08):** *Como* usuario autenticado en terminal compartido, *quiero* cerrar mi sesión con un botón visible (*Salir*), *para* evitar que otro turno use mi cuenta.
- **Criterios de Aceptación:** Dado que pulso *Salir*, cuando se ejecuta `logout()`, entonces se elimina el token local y los módulos privados vuelven a exigir inicio de sesión.
- **Caso de Uso (`CU-08` — Cerrar sesión):**
  - *Actor:* Usuario autenticado. *Precondiciones:* Sesión activa en el navegador.
  - *Flujo Principal:* 1) Pulsa el botón de salir en topbar o rail lateral. 2) El cliente borra el JWT de `localStorage` y reinicia `user = null`. 3) Redirige a `/login` o ruta pública.
  - *Postcondición:* Sesión cerrada completamente en el dispositivo.

---

### Bloque C — Menú Digital (`HU-09` a `HU-13`)

#### HU-09 / CU-09 — Consulta pública de categorías activas (`RF-09`)
- **Historia de Usuario (HU-09):** *Como* visitante o mesero, *quiero* ver las categorías de la carta ordenadas lógicamente, *para* explorar pizzas, pastas, burgers, postres y bebidas sin desorden.
- **Criterios de Aceptación:** Dado `/menu`, cuando carga la página, entonces aparecen chips con `Todos` y las **6 categorías activas** ordenadas por `display_order` junto con los **18 platillos**.
- **Caso de Uso (`CU-09` — Listar categorías del menú):**
  - *Actor:* Visitante / Staff. *Precondiciones:* Categorías creadas en `categories`.
  - *Flujo Principal:* 1) Cliente solicita `GET /api/menu/categories`. 2) `menu.service.js` filtra `is_active = 1` y ordena por `display_order ASC`. 3) Interfaz renderiza botones de filtro.
  - *Postcondición:* Navegación categorizada lista para uso.

#### HU-10 / CU-10 — Búsqueda instantánea y filtros de menú (`RF-10`)
- **Historia de Usuario (HU-10):** *Como* mesero o comensal, *quiero* buscar platillos por nombre o ingrediente y filtrar *Solo disponibles*, *para* encontrar opciones válidas en segundos.
- **Criterios de Aceptación:** Dado el campo de búsqueda en `/menu`, cuando escribo "trufa" o activo *Solo disponibles*, entonces la grilla filtra al instante y ejecuta una entrada escalonada suave.
- **Caso de Uso (`CU-10` — Buscar y filtrar platillos):**
  - *Actor:* Visitante / Mesero. *Precondiciones:* Catálogo cargado en `/menu`.
  - *Flujo Principal:* 1) Selecciona categoría, chip *Solo disponibles* o escribe término. 2) El sistema filtra sobre `name` y `description`. 3) Muestra tarjetas coincidentes o estado vacío amigable (`No hay platillos...`).
  - *Postcondición:* Subconjunto exacto visible en pantalla.

#### HU-11 / CU-11 — Ficha visual detallada del platillo (`RF-11`)
- **Historia de Usuario (HU-11):** *Como* comensal, *quiero* ver imagen, descripción, precio unitario, tiempo estimado y disponibilidad de cada plato, *para* tomar decisiones informadas.
- **Criterios de Aceptación:** Dado un platillo listado en `/menu`, cuando reviso su tarjeta, entonces observo precio tabular (`$16.50`), tiempo (`14 min`) y etiqueta clara (`Disponible` / `Agotado`).
- **Caso de Uso (`CU-11` — Consultar detalle de platillo):**
  - *Actor:* Visitante / Mesero. *Precondiciones:* Platillos almacenados en `menu_items`.
  - *Flujo Principal:* 1) El sistema hidrata cada ítem con su `category_name` y frame WebP asociado. 2) Renderiza tarjeta M3E con contraste alto.
  - *Postcondición:* Información comercial y operativa visible.

#### HU-12 / CU-12 — Alternancia rápida de disponibilidad de stock (`RF-12`)
- **Historia de Usuario (HU-12):** *Como* cocinero o administrador, *quiero* marcar un platillo como *Agotado* o *Reactivar* directamente desde `/menu`, *para* impedir comandas sin ingredientes.
- **Criterios de Aceptación:** Dado rol `kitchen` o `admin`, cuando pulso *Marcar agotado*, entonces `PATCH /api/menu/:id/availability` persiste `is_available = 0` y notifica por SSE a todos.
- **Caso de Uso (`CU-12` — Cambiar disponibilidad de platillo):**
  - *Actor:* Cocina / Administrador. *Precondiciones:* Sesión autenticada con rol `kitchen` o `admin`.
  - *Flujo Principal:* 1) Pulsa el botón de alternancia en tarjeta. 2) Backend valida booleano con Zod y actualiza MySQL. 3) Emite SSE `menu.updated`. 4) Interfaz muestra toast de confirmación.
  - *Flujo Alterno:* Si `waiter` o público intenta llamar el endpoint → `403`.
  - *Postcondición:* Platillo bloqueado/habilitado para nuevos pedidos.

#### HU-13 / CU-13 — Envío directo del menú al constructor de comanda (`RF-13`)
- **Historia de Usuario (HU-13):** *Como* mesero, *quiero* pulsar *Comandar* en un plato disponible del menú, *para* pasar directo a `/orders` con ese plato ya cargado en el borrador.
- **Criterios de Aceptación:** Dado usuario `waiter` o `admin` en `/menu`, cuando pulsa *Comandar*, entonces navega a `/orders?add=ID`, agrega el plato al carrito y muestra notificación.
- **Caso de Uso (`CU-13` — Pre-cargar platillo en comanda):**
  - *Actor:* Mesero / Administrador. *Precondiciones:* Usuario autorizado y platillo con `is_available = true`.
  - *Flujo Principal:* 1) Pulsa *Comandar*. 2) Navega a `/orders?add=ID`. 3) `OrdersPage` localiza el ítem en el catálogo, lo añade al borrador (`quantity + 1`) y limpia la URL.
  - *Postcondición:* Borrador de comanda listo para seleccionar mesa y enviar.

---

### Bloque D — Gestión de Mesas y Zonas (`HU-14` a `HU-17`)

#### HU-14 / CU-14 — Mapa interactivo de mesas por zona (`RF-14`)
- **Historia de Usuario (HU-14):** *Como* mesero, *quiero* filtrar el mapa de mesas por *Salón Principal*, *Terraza* y *Barra*, *para* ubicar rápidamente mi sector asignado.
- **Criterios de Aceptación:** Dado ingreso a `/orders`, cuando selecciono *Terraza*, entonces solo se muestran las mesas `T-01`, `T-02` y `T-03`.
- **Caso de Uso (`CU-14` — Consultar mapa de mesas por zona):**
  - *Actor:* Mesero / Administrador / Cocina. *Precondiciones:* Sesión autenticada (`requireAuth`).
  - *Flujo Principal:* 1) `OrdersPage` consulta `GET /api/tables`. 2) El usuario pulsa chip de zona. 3) El mapa filtra las tarjetas de mesa manteniendo selección activa.
  - *Postcondición:* Vista enfocada en la zona operativa.

#### HU-15 / CU-15 — Estado operativo, capacidad y saldo activo de mesa (`RF-15`)
- **Historia de Usuario (HU-15):** *Como* mesero, *quiero* ver en cada tarjeta de mesa su capacidad, badge de estado y saldo acumulado de órdenes activas, *para* conocer la situación real del salón.
- **Criterios de Aceptación:** Dado `M-01` con una orden activa de `$26.10`, cuando visualizo la mesa, entonces muestra estado `Ocupada` y `1 orden · $26.10`.
- **Caso de Uso (`CU-15` — Consultar estado y saldo de mesa):**
  - *Actor:* Mesero / Administrador. *Precondiciones:* Mesas y órdenes registradas en MySQL.
  - *Flujo Principal:* 1) `tables.service.js` ejecuta subconsultas SQL contando órdenes en `pending/preparing/ready` y sumando su `total`. 2) Frontend renderiza tarjeta con `TableStatusBadge`.
  - *Postcondición:* Información financiera y operativa actualizada por mesa.

#### HU-16 / CU-16 — Reserva y liberación manual de mesa (`RF-16`)
- **Historia de Usuario (HU-16):** *Como* mesero, *quiero* marcar una mesa libre como *Reservada* o liberar una mesa terminada a *Disponible*, *para* coordinar la recepción de clientes.
- **Criterios de Aceptación:** Dado mesa `available` o `reserved` sin pedidos activos, cuando pulso *Reservar* o *Liberar mesa*, entonces cambia estado en MySQL y sincroniza por SSE `table.updated`.
- **Caso de Uso (`CU-16` — Actualizar estado de mesa):**
  - *Actor:* Mesero / Administrador. *Precondiciones:* Rol `waiter` o `admin`.
  - *Flujo Principal:* 1) Pulsa acción rápida sobre la mesa. 2) `PATCH /api/tables/:id/status` valida enum con Zod. 3) Actualiza MySQL y emite `table.updated`.
  - *Postcondición:* Estado de mesa reflejado en salón y administración.

#### HU-17 / CU-17 — Guardia contra liberación prematura de mesa (`RF-17`)
- **Historia de Usuario (HU-17):** *Como* administrador operativo, *quiero* que el sistema impida liberar o poner en limpieza una mesa que aún tiene comandas activas, *para* evitar perder el cobro o control de platillos en cocina.
- **Criterios de Aceptación:** Dado `M-03` con pedido en estado `pending`, cuando se intenta `PATCH /api/tables/3/status` a `available`, entonces la API responde `409 Conflict`.
- **Caso de Uso (`CU-17` — Validar bloqueo de mesa con órdenes activas):**
  - *Actor:* Sistema (`tables.service.js`). *Precondiciones:* Petición de cambio de estado hacia `available` o `cleaning`.
  - *Flujo Principal:* 1) Cuenta órdenes de esa mesa en `pending`, `preparing` o `ready`. 2) Si `cnt > 0`, lanza `AppError(..., 409)` bloqueando el cambio.
  - *Postcondición:* Integridad operativa preservada hasta servir o cancelar los pedidos.

---

### Bloque E — Pedidos y Comandas (`HU-18` a `HU-22`)

#### HU-18 / CU-18 — Constructor de borrador de comanda con notas (`RF-18`)
- **Historia de Usuario (HU-18):** *Como* mesero, *quiero* armar un borrador seleccionando mesa, sumando/restando cantidades y escribiendo notas por plato o mesa, *para* evitar errores de comunicación con cocina.
- **Criterios de Aceptación:** Dado `/orders`, cuando agrego platillos, ajusto cantidad (`+/-`) o escribo una nota, entonces el panel derecho muestra los ítems y totales estimados antes de confirmar.
- **Caso de Uso (`CU-18` — Armar borrador de comanda):**
  - *Actor:* Mesero / Administrador. *Precondiciones:* Catálogo disponible y mesa elegida.
  - *Flujo Principal:* 1) Selecciona tarjeta de mesa. 2) Pulsa platillos disponibles para sumar al borrador. 3) Ajusta cantidades (`1..50`) o notas (`max 255`). 4) Zod valida el borrador local antes de enviar.
  - *Flujo Alterno:* Borrador vacío o sin mesa muestra mensaje de validación inline.
  - *Postcondición:* Comanda lista para envío al servidor.

#### HU-19 / CU-19 — Validación de stock y estado de mesa al confirmar pedido (`RF-19`)
- **Historia de Usuario (HU-19):** *Como* sistema de pedidos, *quiero* validar en backend que la mesa no esté en limpieza y cada platillo siga disponible en el instante del envío, *para* impedir comandas inválidas por concurrencia.
- **Criterios de Aceptación:** Dado una mesa `cleaning` o el plato agotado #12, cuando envío `POST /api/orders`, entonces la API rechaza con `409` (limpieza) o `400` (agotado) sin insertar nada.
- **Caso de Uso (`CU-19` — Validar elegibilidad de mesa y existencias):**
  - *Actor:* Sistema (`orders.service.js`). *Precondiciones:* Payload validado por `createOrderSchema`.
  - *Flujo Principal:* 1) Bloquea fila de mesa (`FOR UPDATE`). 2) Verifica existencia y `status !== 'cleaning'`. 3) Verifica existencia y `is_available = 1` de cada platillo.
  - *Flujo Alterno:* Ante cualquier fallo dispara `ROLLBACK` automático devolviendo `400`/`404`/`409`.
  - *Postcondición:* Solo comandas válidas continúan al cálculo financiero.

#### HU-20 / CU-20 — Creación ACID de comanda y cálculo en servidor (`RF-20`)
- **Historia de Usuario (HU-20):** *Como* mesero y administrador, *quiero* que el servidor calcule el subtotal, IVA (16 %) y total dentro de una transacción ACID al crear el pedido, *para* garantizar exactitud financiera y auditoría inmediata.
- **Criterios de Aceptación:** Dado pedido `2× $16.50 + 1× $5.50`, cuando confirmo, entonces MySQL guarda `subtotal: 38.50`, `tax: 6.16`, `total: 44.66`, crea ítems en `queued`, registra historial y ocupa la mesa (`occupied`).
- **Caso de Uso (`CU-20` — Registrar comanda transaccional ACID):**
  - *Actor:* Mesero / Administrador. *Precondiciones:* Mesa válida y platillos disponibles (`CU-19`).
  - *Flujo Principal:* 1) Calcula montos en `orders.service.js` con `TAX_RATE = 0.16`. 2) Inserta fila en `orders` (`status = 'pending'`). 3) Inserta líneas en `order_items` (`item_status = 'queued'`). 4) Registra evento inicial en `order_status_history`. 5) Marca mesa `occupied` y hace `COMMIT`. 6) Emite SSE `order.created` y `table.updated`.
  - *Postcondición:* Comanda persistida atómicamente y visible en Cocina KDS.

#### HU-21 / CU-21 — Listado de pedidos activos y recientes (`RF-21`)
- **Historia de Usuario (HU-21):** *Como* mesero, *quiero* revisar los pedidos activos y recientes con sus platillos, estado y valor total, *para* responder dudas de los clientes y dar seguimiento a la entrega.
- **Criterios de Aceptación:** Dado `/orders`, cuando consulto la sección *Pedidos Activos y Recientes*, entonces observo folio `#ID`, mesa, `OrderStatusBadge`, detalle resumido y botones de acción según estado.
- **Caso de Uso (`CU-21` — Listar comandas con detalle):**
  - *Actor:* Mesero / Cocina / Administrador. *Precondiciones:* Sesión autenticada.
  - *Flujo Principal:* 1) Llama `GET /api/orders`. 2) `hydrateOrders` adjunta ítems y tiempos estimados. 3) Interfaz muestra tarjetas ordenadas por `created_at DESC`.
  - *Postcondición:* Trazabilidad operativa visible por comanda.

#### HU-22 / CU-22 — Entrega (*Servido*) y cancelación controlada (`RF-22`)
- **Historia de Usuario (HU-22):** *Como* mesero, *quiero* marcar como *Servido* un pedido listo o cancelar un pedido no cerrado, *para* completar el ciclo de atención y liberar la mesa si corresponde.
- **Criterios de Aceptación:** Dado pedido en `ready`, cuando pulso *Entregar (Servido)*, entonces pasa a `served`; si cancelo la única orden activa de una mesa, la mesa vuelve a `available`; saltar `pending → served` falla con `409`.
- **Caso de Uso (`CU-22` — Entregar o cancelar comanda):**
  - *Actor:* Mesero / Administrador. *Precondiciones:* Orden en estado no terminal.
  - *Flujo Principal:* 1) Solicita `PATCH /api/orders/:id/status` (`served` o `cancelled`). 2) Backend valida transición en `ALLOWED_ORDER_TRANSITIONS` y permisos de rol. 3) Actualiza estado y registra `order_status_history`. 4) Si es `cancelled` sin más órdenes activas, libera la mesa. 5) Emite SSE.
  - *Flujo Alterno:* Transición ilegal → `409`; cocina intentando marcar `served` → `403`.
  - *Postcondición:* Pedido finalizado y auditoría actualizada.

---

### Bloque F — Cocina en Tiempo Real KDS (`HU-23` a `HU-26`)

#### HU-23 / CU-23 — Tablero Kanban KDS en tiempo real (`RF-23`)
- **Historia de Usuario (HU-23):** *Como* jefe de cocina, *quiero* visualizar las comandas activas organizadas en *Pendientes*, *En preparación* y *Listos en pase* por orden de llegada, *para* coordinar la salida de platos.
- **Criterios de Aceptación:** Dado `/kitchen`, cuando llegan órdenes nuevas, entonces aparecen en *Pendientes* sin recargar página, ordenadas por estado y antigüedad ascendente (`created_at ASC`).
- **Caso de Uso (`CU-23` — Monitorear cola KDS):**
  - *Actor:* Cocina / Administrador. *Precondiciones:* Sesión autenticada con rol `kitchen` o `admin`.
  - *Flujo Principal:* 1) Llama `GET /api/orders/kitchen/queue`. 2) Agrupa tickets en 3 columnas Kanban. 3) Se mantiene escuchando SSE para recargar ante `order.created`/`order.updated`.
  - *Postcondición:* Cola de producción ordenada y sincronizada.

#### HU-24 / CU-24 — Cronómetro en vivo, progreso y alerta de demora (`RF-24`)
- **Historia de Usuario (HU-24):** *Como* cocinero, *quiero* ver un cronómetro que avanza cada segundo, barra de progreso del ticket y alerta visual si supera el tiempo estimado, *para* priorizar órdenes atrasadas.
- **Criterios de Aceptación:** Dado un ticket cuyo `elapsed > estimated_prep_minutes * 60`, cuando está pendiente o preparando, entonces su badge de reloj y borde se resaltan en color `tertiary`.
- **Caso de Uso (`CU-24` — Controlar tiempos y avance visual KDS):**
  - *Actor:* Cocina. *Precondiciones:* Comanda activa en KDS.
  - *Flujo Principal:* 1) Backend entrega `elapsed_seconds` calculado por MySQL y `estimated_prep_minutes` máximo entre ítems. 2) Frontend incrementa contador 1 s en vivo y dibuja barra `.kds-progress-fill`. 3) Marca visualmente tickets vencidos.
  - *Postcondición:* Priorización visual inmediata en estación de cocina.

#### HU-25 / CU-25 — Avance por platillo y promoción automática con `GSAP Flip` (`RF-25`)
- **Historia de Usuario (HU-25):** *Como* cocinero, *quiero* tocar cada platillo de un ticket para pasarlo de `En cola → Cocinando → Listo`, *para* que la orden avance sola cuando la estación termina.
- **Criterios de Aceptación:** Dado orden `pending` con 2 ítems, cuando paso el primero a `cooking`, la orden pasa a `preparing` y la tarjeta se desliza con `Flip`; al quedar todos `ready`, la orden asciende a `ready`.
- **Caso de Uso (`CU-25` — Avanzar estado individual de platillo):**
  - *Actor:* Cocina / Administrador. *Precondiciones:* Orden abierta (`status` distinto de `served`/`cancelled`).
  - *Flujo Principal:* 1) Captura estado layout (`Flip.getState`). 2) `PATCH /api/orders/:orderId/items/:itemId/status` valida `ALLOWED_ITEM_TRANSITIONS`. 3) Evalúa todos los ítems de la orden y promueve `pending → preparing` o `→ ready` si aplica, registrando historial y SSE. 4) `Flip.from` anima el movimiento entre columnas.
  - *Flujo Alterno:* Intentar modificar orden ya cerrada → `409`.
  - *Postcondición:* Progreso granular sincronizado entre cocina y mesero.

#### HU-26 / CU-26 — Avance masivo de comanda completa en KDS (`RF-26`)
- **Historia de Usuario (HU-26):** *Como* cocinero, *quiero* contar con un botón de *Iniciar preparación* o *Marcar todo listo* en la tarjeta KDS, *para* mover órdenes simples en un solo toque.
- **Criterios de Aceptación:** Dado ticket `pending`, cuando pulso *Iniciar preparación*, entonces la orden pasa a `preparing` y todos sus ítems en cola pasan a `cooking`.
- **Caso de Uso (`CU-26` — Avanzar comanda completa en cocina):**
  - *Actor:* Cocina / Administrador. *Precondiciones:* Ticket en `pending` o `preparing`.
  - *Flujo Principal:* 1) Pulsa botón principal del ticket. 2) `PATCH /api/orders/:id/status` cambia estado de orden e ítems asociados dentro de transacción ACID. 3) Registra historial y emite `order.updated`.
  - *Postcondición:* Comanda movida coherentemente a la siguiente columna.

---

### Bloque G — Administración, Analítica y CRUD (`HU-27` a `HU-29`)

#### HU-27 / CU-27 — Consulta de KPIs operativos del día (`RF-27`)
- **Historia de Usuario (HU-27):** *Como* administrador, *quiero* ver ventas servidas hoy, órdenes activas, ticket promedio y tiempo medio en cocina en `/admin`, *para* evaluar el rendimiento diario del negocio.
- **Criterios de Aceptación:** Dado ingreso como `admin` a `/admin`, cuando carga `GET /api/admin/summary`, entonces las 4 tarjetas KPI muestran cifras reales calculadas en MySQL sobre el día actual.
- **Caso de Uso (`CU-27` — Consultar resumen ejecutivo KPI):**
  - *Actor:* Administrador. *Precondiciones:* Rol `admin` autenticado.
  - *Flujo Principal:* 1) `admin.service.js` ejecuta agregaciones SQL sobre `orders`, `restaurant_tables` y `order_status_history`. 2) Muestra las 4 métricas y ocupación de mesas.
  - *Postcondición:* Gerencia visualiza estado financiero y operativo en tiempo real.

#### HU-28 / CU-28 — Ranking Top 5 de platillos y auditoría de estados (`RF-28`)
- **Historia de Usuario (HU-28):** *Como* administrador, *quiero* consultar los 5 platillos más vendidos con barra visual de ingresos y el historial de los últimos cambios de estado, *para* tomar decisiones de carta y auditar responsabilidades.
- **Criterios de Aceptación:** Dado `/admin`, cuando reviso la pestaña *Resumen y Auditoría*, entonces veo Top 5 ordenado por unidades/ingresos y las últimas 15 transiciones con usuario actor y fecha.
- **Caso de Uso (`CU-28` — Auditar historial y top platillos):**
  - *Actor:* Administrador. *Precondiciones:* Órdenes e historial registrados.
  - *Flujo Principal:* 1) Consulta `top_dishes` agrupado excluyendo `cancelled`. 2) Consulta `recent_history` unido con `users` y `restaurant_tables`. 3) Renderiza barras proporcionales `.admin-bar-fill` y badges.
  - *Postcondición:* Trazabilidad completa disponible para control interno.

#### HU-29 / CU-29 — Administración CRUD de menú, categorías y mesas (`RF-29`)
- **Historia de Usuario (HU-29):** *Como* administrador, *quiero* crear, editar o eliminar platillos, categorías y mesas desde `/admin`, *para* mantener actualizado el catálogo y la capacidad del restaurante.
- **Criterios de Aceptación:** Dado un formulario válido en `/admin` (pestañas *Menú* y *Mesas*), cuando guardo, entonces MySQL persiste el cambio (aceptando precios decimales válidos como `19.99`); si intento eliminar una categoría o platillo con dependencias o liberar una mesa editada con órdenes activas, devuelve `409`.
- **Caso de Uso (`CU-29` — Gestionar CRUD administrativo):**
  - *Actor:* Administrador. *Precondiciones:* Rol `admin` autenticado.
  - *Flujo Principal:* 1) Diligencia formulario validado por Zod en cliente. 2) Envía `POST`/`PUT`/`DELETE` a `/api/menu`, `/api/menu/categories` o `/api/tables`. 3) Servidor valida esquemas, aplica MySQL y emite evento SSE (`menu.updated` / `table.updated`).
  - *Flujo Alterno:* Precio negativo/inválido → `400`; código duplicado, categoría con platillos, mesa editada con pedidos activos o FK usada → `409`.
  - *Postcondición:* Catálogo, categorías o mapa de mesas actualizado globalmente.

---

### Bloque H — Transversal: Tiempo Real, Tema y Despliegue (`HU-30` a `HU-32`)

#### HU-30 / CU-30 — Sincronización en tiempo real mediante SSE (`RF-30`)
- **Historia de Usuario (HU-30):** *Como* usuario autenticado del sistema, *quiero* que los cambios de comandas, mesas y menú lleguen automáticamente mediante canal SSE protegido por JWT, *para* trabajar sobre datos vigentes sin exponer órdenes a visitantes anónimos.
- **Criterios de Aceptación:** Dado `/orders` y `/kitchen` abiertos tras iniciar sesión, cuando envío una comanda, entonces aparece al instante en `/kitchen`; si un cliente anónimo solicita `/api/events` sin JWT, responde `401`.
- **Caso de Uso (`CU-30` — Difundir y consumir eventos SSE):**
  - *Actor:* Sistema (`sse.js` + `requireSseAuth` + `RealtimeContext`). *Precondiciones:* Usuario autenticado con JWT válido conectado a `/api/events?token=...`.
  - *Flujo Principal:* 1) Cliente abre `EventSource`. 2) Backend registra respuesta y envía ping cada 25 s. 3) Tras cada mutación exitosa emite `order.created`, `order.updated`, `table.updated` o `menu.updated`. 4) Los módulos suscritos recargan sus datos automáticamente.
  - *Postcondición:* Todas las pantallas convergen en tiempo real.

#### HU-31 / CU-31 — Alternancia entre tema oscuro y claro (`RF-31`)
- **Historia de Usuario (HU-31):** *Como* usuario en turno diurno o nocturno, *quiero* cambiar entre tema oscuro y modo claro desde la navegación, *para* cuidar mi confort visual manteniendo alto contraste.
- **Criterios de Aceptación:** Dado que pulso *Alternar tema*, cuando cambia a modo claro, entonces toda la app aplica variables `--md-sys-color-*` claras (`#FCF8F2`) y guarda la preferencia.
- **Caso de Uso (`CU-31` — Cambiar tema visual M3E):**
  - *Actor:* Cualquier usuario. *Precondiciones:* `ThemeContext` inicializado.
  - *Flujo Principal:* 1) Pulsa botón de sol/luna en topbar/rail. 2) Cambia atributo `data-theme` en `<html>` y persiste en `localStorage`.
  - *Postcondición:* Interfaz adaptada de inmediato.

#### HU-32 / CU-32 — Despliegue unificado de producción y Docker (`RF-32`)
- **Historia de Usuario (HU-32):** *Como* responsable de despliegue, *quiero* ejecutar todo el sistema (frontend compilado + frames + API + SSE) desde un solo servidor Node.js o contenedores Docker, *para* publicarlo fácilmente en servidor real.
- **Criterios de Aceptación:** Dado `npm run build` y `npm start`, cuando consulto `http://localhost:4000/`, `/menu`, `/frames/pizza/frame_0052.webp` y `/api/health`, entonces responden HTTP `200`, y `/api/nope` responde JSON `404`.
- **Caso de Uso (`CU-32` — Servir aplicación unificada en producción):**
  - *Actor:* Administrador / DevOps. *Precondiciones:* `client/dist` compilado y MySQL activo.
  - *Flujo Principal:* 1) Express monta primero `/api/*`. 2) Para rutas inexistentes bajo `/api`, responde JSON `404`. 3) Sirve estáticos desde `client/dist` y resuelve rutas SPA con `index.html`.
  - *Postcondición:* Sistema listo para servidor VPS, Docker Compose o nube.

---

## 3. Cronograma de Trabajo Scrum (4 Semanas)

| Semana / Sprint | Actividades Ejecutadas | Roles Sugeridos (3–4 Aprendices) | Entregables Verificados |
|---|---|---|---|
| **Semana 1 — Sprint 1:** Análisis y diseño | • Problema, actores y delimitación de alcance.<br>• **32 RF Específicos**, **8 RNF**, **32 HU con 32 CU**.<br>• MER de 7 tablas, UML (Clases + Casos de Uso).<br>• Prototipo navegable HTML y paleta M3E desde videos locales. | • *PO/Analista:* RF, HU/CU.<br>• *Arquitecto BD:* MER + DDL.<br>• *UI/UX IA:* Wireframe + M3E. | • `docs/markdown/01-*.md` y `02-*.md`<br>• `docs/prototipo-sprint1/wireframe-navegacion.html`<br>• `database/schema.sql` & `docs/diagramas/` (6 PNG) |
| **Semana 2 — Sprint 2:** Desarrollo del backend | • Inicialización MySQL (`db:init`), pool y transacciones ACID.<br>• Auth JWT + `bcryptjs` + RBAC + `/api/auth/config`.<br>• Validadores Zod (`schemas.js`) y guardia de mesas.<br>• Broker SSE (`/api/events` con JWT) y Postman. | • *Backend Auth/BD:* `db`, `auth`, `admin`.<br>• *Backend Core:* `orders`, `tables`, `menu`.<br>• *QA/Docs:* API REST + Postman. | • Código en `server/src/`<br>• `docs/markdown/03-*.md`, `04-*.md`<br>• `docs/api/postman-collection.json` |
| **Semana 3 — Sprint 3:** Desarrollo del frontend | • Tokens M3E duales + Google Fonts.<br>• Hero ScrollTrigger (6 capítulos, 753 curados / 897 frames).<br>• Menú de 18 platillos + clips `720p` al hover.<br>• Módulos Pedidos, Cocina KDS (`Flip`), Login y Admin (CRUD platillos/categorías/mesas). | • *Frontend Hero:* `ShowcasePage`, CSS.<br>• *Frontend Salón:* `Menu`, `Orders`.<br>• *Frontend KDS/Admin:* `Kitchen`, `Admin`. | • Código en `client/src/` + `client/public/media/`<br>• Compilación `tsc -b && vite build` sin errores |
| **Semana 4 — Sprint 4:** Pruebas y despliegue | • Pruebas API (`api.test.js`), Playwright (`scripts/verify-e2e.mjs`) y smoke prod (`scripts/smoke-prod.mjs`).<br>• Servidor unificado (`npm start`), `Dockerfile`, `docker-compose.yml`, `.gitignore`.<br>• Evidencias visuales, SRS unificado y `.docx` Arial 12 negro.<br>• **Pendiente equipo:** *commits* por integrante en GitHub, servidor público y actas de usabilidad. | • *QA:* `api.test.js`, `verify-e2e.mjs`, actas.<br>• *DevOps/Docs:* Deploy, GitHub, SRS `.docx`.<br>• *Equipo:* Ensayo modificación en vivo. | • `docs/srs/SRS-Completo-Brava-y-Brasa.docx`<br>• 7 Word en `docs/documentos-word/`<br>• `scripts/verify-e2e.mjs`, `scripts/smoke-prod.mjs` + `evidencias-pantallas/` |

---

## 4. Autoevaluación contra la Rúbrica del Instructor (100 Puntos)

| Criterio del Instructor | Puntaje | Evidencias en el Repositorio |
|---|---:|---|
| Análisis de requisitos e historias de usuario | 10 | **32 RF Específicos + 8 RNF** (`docs/markdown/01`), **32 HU con 32 CU** (`docs/markdown/02`) y prototipo Sprint 1 (`docs/prototipo-sprint1/`). |
| Diseño de arquitectura y base de datos | 15 | **6 Diagramas técnicos** (incluyendo MER, Clases UML y Casos de Uso UML), diccionario de 7 tablas e InnoDB `schema.sql`. |
| Desarrollo del backend | 15 | Express + ACID `withTransaction`, Zod, JWT/RBAC, SSE autenticado (`/api/events`) y guía REST + Postman (`docs/api/`). |
| Desarrollo del frontend | 15 | React 19 + TS, M3 Expressive dual, Hero Scroll GSAP (6 capítulos, 897 WebP), 18 portadas/clips y 4 módulos responsivos. |
| Integración y funcionamiento | 15 | Flujo salón → MySQL → KDS en vivo + servidor unificado `npm start` + `Dockerfile` + `docker-compose.yml` *(despliegue público pendiente por el equipo)*. |
| Pruebas de software y calidad | 15 | `api.test.js`, `scripts/smoke-prod.mjs`, `tsc/vite build` y `scripts/verify-e2e.mjs` (con cero overflow en transiciones/móvil y capturas reales). |
| Uso responsable y documentado de IA | 5 | Cumplimiento de las 7 reglas de IA, prompts clave y bitácora (`docs/markdown/06` + `PROGRESO.md`) *(completar firmas/commits por aprendiz)*. |
| Sustentación y dominio técnico | 10 | Guía de defensa + 5 ejercicios guiados de cambio en vivo + `.docx` formal SRS Arial 12 negro *(completar portada con integrantes/ficha)*. |
| **Total** | **100** | Cobertura total de producto funcional, despliegue y paquete documental SENA ADSO. |
