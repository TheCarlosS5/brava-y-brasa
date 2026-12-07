# 09 — Manual de Usuario por Rol — Brava & Brasa (v2.0)

**Autor / Aprendiz:** Carlos Stiven Gutiérrez Ramírez (`@TheCarlosS5`)  
**Programa:** Tecnología en Análisis y Desarrollo de Software (ADSO) — SENA  
**Ficha:** `3407799`  
**Fecha:** Diciembre de 2026 (`2026-12`)  
**Repositorio GitHub:** `https://github.com/TheCarlosS5/brava-y-brasa`

---

## 1. Rol Visitante / Comensal (Acceso Público)

### 1.1 Showcase Cinematográfico (`/`)
- Al ingresar a la página principal, el visitante explora **6 capítulos gastronómicos** (*Entradas & Tapas*, *Pizzas Artesanales*, *Pastas Frescas*, *Burgers de Autor*, *Postres & Dulce* y *Bebidas & Coctelería*).
- Puede desplazarse con la rueda del ratón o usar las pestañas numeradas (`01 / 06` a `06 / 06`). En dispositivos móviles (`375 px`), la vista se adapta automáticamente sin desbordamiento horizontal.

![Showcase Escritorio](../evidencias-pantallas/01-hero-desktop.png)
![Showcase Capítulo Pasta](../evidencias-pantallas/02-hero-scroll-pasta.png)
![Showcase Móvil](../evidencias-pantallas/03-hero-mobile.png)

### 1.2 Carta Digital y Vista Rápida (`/menu`)
- Desde la barra lateral o superior, pulse **Menú** (`/menu`) para ver los 18 platillos organizados en 6 categorías.
- Utilice los botones de categoría o el campo de búsqueda para filtrar en tiempo real.
- Pase el cursor sobre cualquier tarjeta para ver su clip MP4 o pulse **Vista rápida** para abrir el modal *Quick-View* (cierre con `Escape` o el botón Cerrar).

![Carta Digital Escritorio](../evidencias-pantallas/04-menu-desktop.png)

---

## 2. Inicio de Sesión y Protección de Cooldown (`/login`)

- Pulse **Acceso Staff** (`/login`) e ingrese su correo corporativo y contraseña.
- En entornos de demostración (`ALLOW_DEMO_LOGIN=true`), dispone de botones de acceso rápido para **Admin**, **Mesero** y **Cocina**.
- **Protección contra intentos fallidos:** Si supera el límite de intentos permitido, el sistema mostrará un aviso con temporizador de espera (*cooldown*) antes de rehabilitar el botón de ingreso.

![Inicio de Sesión](../evidencias-pantallas/05-login-desktop.png)

---

## 3. Rol Mesero (`/orders`)

1. **Seleccionar Mesa:** En el mapa superior agrupado por zona (*Salón Principal*, *Terraza*, *Barra*), haga clic en una mesa disponible (ej. `M-03`).
2. **Armar Comanda:** Pulse sobre los platillos del catálogo, ajuste cantidades, agregue notas por ítem o notas generales del cliente y verifique el cálculo automático de subtotal, impuesto y total.
3. **Enviar a Cocina:** Pulse **Enviar comanda a Cocina**. La mesa cambiará automáticamente a estado `occupied` y cocina recibirá la orden al instante.
4. **Entregar o Cancelar:** Cuando cocina marque un pedido como `ready`, pulse **Entregar (Servido)**. Si necesita cancelar un pedido (`pending`, `preparing` o `ready`), pulse **Cancelar** y confirme en el diálogo `ConfirmDialog`.

![Gestión de Mesas y Pedidos](../evidencias-pantallas/06-orders-desktop.png)

---

## 4. Rol Cocina — Tablero KDS (`/kitchen`)

1. **Columnas en Tiempo Real:** Visualice las comandas organizadas en **Pendientes**, **En Preparación** y **Listos en pase**.
2. **Filtros y Alerta Sonora:** Active el botón de sonido en la barra del KDS para escuchar un timbre discreto cuando ingrese una nueva orden y filtre por **zona** o **Solo retrasadas** si lo requiere.
3. **Avanzar Pedidos e Ítems:**
   - Pulse **Iniciar preparación** para mover una comanda de *Pendientes* a *En Preparación*.
   - Puede marcar cada plato individualmente (`queued` → `cooking` → `ready`) o pulsar **Marcar todo listo** para notificar al mesero.

![Tablero KDS Cocina](../evidencias-pantallas/07-kitchen-desktop.png)

---

## 5. Rol Administrador (`/admin`)

1. **Métricas del Día:** En la pestaña principal consulte ventas servidas hoy, pedidos activos, **Tiempo medio cocina** (`pending` → `ready`), ticket promedio, historial reciente y top 5 platillos.
2. **Gestión de Menú:** Cree, edite o elimine categorías y platillos (con soporte de precios decimales exactos como `19.99`); la disponibilidad en 1 clic también está disponible en `/menu` para `admin` y `kitchen`.
3. **Gestión de Mesas:** Cree nuevas mesas, edite su capacidad/zona o elimine mesas sin historial.
4. **Tema Oscuro / Claro:** Pulse el botón de cambio de tema en el *Navigation Rail* lateral (o en la barra superior en móvil) para cambiar entre modo oscuro y modo claro en cualquier momento.

![Panel Admin Modo Oscuro](../evidencias-pantallas/08-admin-desktop.png)
![Panel Admin Modo Claro](../evidencias-pantallas/09-admin-light.png)
