"""Generador reproducible de los 7 diagramas técnicos PNG de Brava & Brasa v2.0."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "docs" / "diagramas"
OUT_DIR.mkdir(parents=True, exist_ok=True)

W, H = 1600, 960
BG = "#F8FAFC"
NAVY = "#1E293B"
DARK = "#0F172A"
ACCENT = "#D96B27"
ACCENT_SOFT = "#FFF7ED"
BLUE = "#2563EB"
BLUE_SOFT = "#EFF6FF"
TEAL = "#0D9488"
TEAL_SOFT = "#F0FDFA"
PURPLE = "#7C3AED"
PURPLE_SOFT = "#F5F3FF"
BORDER = "#CBD5E1"
MUTED = "#475569"
WHITE = "#FFFFFF"


def load_font(size: int, bold: bool = False):
    candidates = [
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
    ]
    for p in candidates:
        if Path(p).exists():
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()


F_TITLE = load_font(30, True)
F_SUB = load_font(18, False)
F_HEAD = load_font(20, True)
F_BODY = load_font(16, False)
F_SMALL = load_font(14, False)


def new_canvas(title: str, subtitle: str):
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, 96], fill=DARK)
    d.rectangle([0, 92, W, 96], fill=ACCENT)
    d.text((40, 20), title, font=F_TITLE, fill=WHITE)
    d.text((40, 58), subtitle, font=F_SUB, fill="#CBD5E1")
    d.text((40, H - 32), "Brava & Brasa v2.0 | Carlos Stiven Gutiérrez Ramírez (@TheCarlosS5) | ADSO SENA Ficha 3407799 | 2026-12", font=F_SMALL, fill=MUTED)
    return img, d


def box(d, x, y, w, h, title, lines, fill=WHITE, outline=BORDER, head_fill=NAVY, head_text=WHITE):
    d.rounded_rectangle([x, y, x + w, y + h], radius=14, fill=fill, outline=outline, width=2)
    d.rounded_rectangle([x, y, x + w, y + 40], radius=14, fill=head_fill)
    d.rectangle([x, y + 26, x + w, y + 40], fill=head_fill)
    d.text((x + 14, y + 9), title, font=F_HEAD, fill=head_text)
    cy = y + 52
    for line in lines:
        d.text((x + 14, cy), line, font=F_BODY, fill=DARK)
        cy += 24


def arrow(d, x1, y1, x2, y2, color=NAVY, label=""):
    d.line([x1, y1, x2, y2], fill=color, width=3)
    import math
    ang = math.atan2(y2 - y1, x2 - x1)
    ah = 12
    p1 = (x2 - ah * math.cos(ang - 0.45), y2 - ah * math.sin(ang - 0.45))
    p2 = (x2 - ah * math.cos(ang + 0.45), y2 - ah * math.sin(ang + 0.45))
    d.polygon([(x2, y2), p1, p2], fill=color)
    if label:
        mx, my = (x1 + x2) // 2, (y1 + y2) // 2 - 22
        d.text((mx - len(label) * 3, my), label, font=F_SMALL, fill=color)


def gen_01():
    img, d = new_canvas("01. Arquitectura en Capas (v2.0)", "React 19 + Express 4 + Helmet/RateLimit + SSE Tickets + MySQL 8.0")
    box(d, 60, 140, 420, 700, "Capa Presentación (client/)", [
        "• React 19 + TypeScript + Vite 6",
        "• Material Design 3 Expressive (Dark/Light)",
        "• Showcase 6 Capítulos / 753 Frames WebP",
        "• Carta 6 Cat. / 18 Platillos + Quick-View MP4",
        "• GSAP ScrollTrigger & GSAP Flip",
        "• Vistas: /, /menu, /login, /orders, /kitchen, /admin",
        "• ConfirmDialog + Toast + WebAudio KDS",
        "• RealtimeContext (Ticket SSE + Reconexión)",
    ], fill=BLUE_SOFT, outline=BLUE, head_fill=BLUE)

    box(d, 580, 140, 440, 700, "Capa Aplicación y Seguridad (server/)", [
        "• Node.js + Express 4 (26 REST + 1 SSE = 27)",
        "• Helmet (nosniff, sin X-Powered-By) + CORS",
        "• rateLimit.js (120/m global, Login 10/15m + lockout 5)",
        "• Auth JWT HS256 (12h) + bcryptjs (cost 10) + RBAC",
        "• POST /api/auth/sse-ticket (TTL 60s, hex 48, 1 uso)",
        "• Validación Zod (body, params, query)",
        "• Idempotency-Key + TAX_RATE configurable",
        "• SSE Broker (/api/events, heartbeat 25s)",
    ], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)

    box(d, 1120, 140, 420, 700, "Capa Persistencia (database/)", [
        "• MySQL 8.0+ (Motor InnoDB, utf8mb4)",
        "• Pool mysql2/promise + Transacciones ACID",
        "• 7 Tablas Normalizadas (3FN):",
        "  1. users",
        "  2. categories",
        "  3. menu_items (video_key, image_url)",
        "  4. restaurant_tables",
        "  5. orders (idempotency_key UNIQUE)",
        "  6. order_items (item_status)",
        "  7. order_status_history (Auditoría)",
    ], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)

    arrow(d, 480, 360, 580, 360, BLUE, "HTTP/JSON")
    arrow(d, 580, 520, 480, 520, ACCENT, "SSE Stream")
    arrow(d, 1020, 440, 1120, 440, TEAL, "SQL ACID")
    img.save(OUT_DIR / "01-arquitectura-capas.png")


def gen_02():
    img, d = new_canvas("02. Modelo Entidad-Relación (MER — 7 Tablas)", "Esquema MySQL 8.0 InnoDB en Tercera Forma Normal (3FN)")
    box(d, 60, 140, 330, 220, "users", ["PK id (INT)", "name, email (UNIQUE)", "password_hash", "role (admin|waiter|kitchen)", "is_active, created_at"], fill=BLUE_SOFT, outline=BLUE, head_fill=BLUE)
    box(d, 60, 420, 330, 220, "categories", ["PK id (INT)", "name (UNIQUE)", "slug (UNIQUE)", "description, display_order", "is_active, created_at"], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)
    box(d, 470, 420, 360, 260, "menu_items", ["PK id (INT)", "FK category_id -> categories.id", "name, description, price (10,2)", "prep_time_minutes, is_available", "is_featured, video_key, image_url"], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)
    box(d, 470, 140, 360, 220, "restaurant_tables", ["PK id (INT)", "table_number (UNIQUE)", "capacity (1..20)", "zone (Salón|Terraza|Barra)", "status (available|occupied|...)"], fill=PURPLE_SOFT, outline=PURPLE, head_fill=PURPLE)
    box(d, 930, 140, 610, 250, "orders", ["PK id (INT)", "FK table_id -> restaurant_tables.id | FK waiter_id -> users.id", "status (pending|preparing|ready|served|cancelled)", "subtotal, tax, total (DECIMAL 10,2)", "UNIQUE idempotency_key (VARCHAR 64)", "customer_notes, created_at, updated_at"], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)
    box(d, 930, 450, 310, 230, "order_items", ["PK id (INT)", "FK order_id -> orders.id", "FK menu_item_id -> menu_items.id", "quantity, unit_price, notes", "item_status (queued|cooking|ready)"], fill=WHITE, outline=NAVY, head_fill=NAVY)
    box(d, 1270, 450, 270, 230, "order_status_history", ["PK id (INT)", "FK order_id -> orders.id", "from_status -> to_status", "FK changed_by -> users.id", "note, changed_at"], fill=WHITE, outline=NAVY, head_fill=NAVY)

    arrow(d, 390, 520, 470, 520, TEAL, "1:N")
    arrow(d, 830, 230, 930, 230, PURPLE, "1:N")
    arrow(d, 390, 190, 930, 190, BLUE, "1:N")
    arrow(d, 1080, 390, 1080, 450, ACCENT, "1:N")
    arrow(d, 1400, 390, 1400, 450, ACCENT, "1:N")
    arrow(d, 830, 560, 930, 560, TEAL, "1:N")
    img.save(OUT_DIR / "02-modelo-entidad-relacion-mer.png")


def gen_03():
    img, d = new_canvas("03. Diagrama de Clases UML de Dominio y Servicios", "Entidades principales, servicios transaccionales y middlewares")
    box(d, 60, 140, 340, 230, "AuthService", ["+ login(email, password)", "+ getMe(userId)", "+ issueSseTicket(user)", "+ consumeSseTicket(ticket)"], fill=BLUE_SOFT, outline=BLUE, head_fill=BLUE)
    box(d, 440, 140, 360, 230, "MenuService", ["+ listCategories()", "+ listMenuItems(filters)", "+ create/update/deleteCategory()", "+ create/update/deleteItem()", "+ toggleAvailability(id, bool)"], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)
    box(d, 840, 140, 340, 230, "TablesService", ["+ listTables()", "+ createTable(data)", "+ updateTable(id, data)", "+ updateTableStatus(id, status)", "+ deleteTable(id)"], fill=PURPLE_SOFT, outline=PURPLE, head_fill=PURPLE)
    box(d, 1220, 140, 320, 230, "AdminService", ["+ getDailySummary()", "  - revenue_today", "  - active_orders", "  - avg_prep_minutes", "  - top_dishes[5] / history[15]"], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)

    box(d, 160, 450, 620, 310, "OrdersService (ACID + Idempotency + TAX_RATE)", [
        "+ listOrders(status, tableId, limit)",
        "+ getKitchenQueue()",
        "+ getOrderById(id) : OrderWithItems",
        "+ createOrder(payload, waiterId, idempotencyKey)",
        "+ updateOrderStatus(id, toStatus, user, note)",
        "+ updateOrderItemStatus(orderId, itemId, itemStatus)",
        "- libera mesa si 0 activas al cancelar (cancelled)",
    ], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)

    box(d, 860, 450, 580, 310, "SseBroker & SecurityMiddlewares", [
        "+ registerSseClient(req, res)",
        "+ broadcast(eventName, payload)",
        "+ heartbeatInterval (25000 ms)",
        "+ requireAuth(req, res, next)",
        "+ requireSseAuth(req, res, next)",
        "+ requireRole(...roles)",
        "+ validateBody / validateParams / validateQuery (Zod)",
    ], fill=WHITE, outline=NAVY, head_fill=NAVY)

    arrow(d, 780, 600, 860, 600, ACCENT, "notifica")
    arrow(d, 620, 370, 480, 450, TEAL, "consulta")
    arrow(d, 980, 370, 740, 450, PURPLE, "ocupa/libera")
    img.save(OUT_DIR / "03-diagrama-clases-uml.png")


def gen_04():
    img, d = new_canvas("04. Máquinas de Estado (Pedidos, Ítems y Mesas)", "Transiciones válidas, auditoría y liberación automática")
    box(d, 80, 180, 220, 120, "pending", ["Comanda recién creada", "Mesa -> occupied"], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)
    box(d, 430, 180, 230, 120, "preparing", ["Cocina inicia", "preparación en KDS"], fill=BLUE_SOFT, outline=BLUE, head_fill=BLUE)
    box(d, 790, 180, 220, 120, "ready", ["Platos listos en", "pase de cocina"], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)
    box(d, 1140, 180, 240, 120, "served", ["Entregado al cliente", "Mesero libera mesa"], fill="#DCFCE7", outline="#16A34A", head_fill="#16A34A")
    box(d, 430, 400, 250, 120, "cancelled", ["ConfirmDialog requerido", "Libera mesa si 0 activas"], fill="#FEE2E2", outline="#DC2626", head_fill="#DC2626")

    arrow(d, 300, 240, 430, 240, NAVY, "Cocina")
    arrow(d, 660, 240, 790, 240, NAVY, "Cocina")
    arrow(d, 1010, 240, 1140, 240, "#16A34A", "Mesero")
    arrow(d, 190, 300, 430, 450, "#DC2626", "Cancelar")
    arrow(d, 555, 300, 555, 400, "#DC2626", "Cancelar")
    arrow(d, 850, 300, 680, 440, "#DC2626", "Cancelar")

    box(d, 80, 610, 680, 200, "Estados de Ítem (order_items.item_status)", [
        "queued (en cola)  --->  cooking (en estación)  --->  ready (listo)",
        "• Endpoint: PATCH /api/orders/:id/items/:itemId/status",
        "• Evento SSE emitido: order.updated",
    ], fill=WHITE, outline=NAVY, head_fill=NAVY)

    box(d, 820, 610, 680, 200, "Estados de Mesa (restaurant_tables.status)", [
        "available  <--->  occupied  <--->  cleaning  /  reserved",
        "• Automático: POST /api/orders -> occupied",
        "• Automático: último pedido cancelled -> available",
    ], fill=WHITE, outline=PURPLE, head_fill=PURPLE)
    img.save(OUT_DIR / "04-maquina-estados-comanda.png")


def gen_05():
    img, d = new_canvas("05. Secuencia Transaccional ACID, Idempotencia, RateLimit y SSE", "Flujo completo desde POST /api/orders hasta difusión en tiempo real")
    actors = [("Cliente /orders", 140), ("RateLimit + Auth", 460), ("orders.service", 780), ("MySQL InnoDB", 1100), ("Canal SSE", 1420)]
    for name, cx in actors:
        d.rounded_rectangle([cx - 110, 130, cx + 110, 180], radius=10, fill=NAVY)
        d.text((cx - 80, 145), name, font=F_BODY, fill=WHITE)
        d.line([cx, 180, cx, 870], fill=BORDER, width=2)

    arrow(d, 140, 230, 460, 230, BLUE, "1. POST /api/orders + Idempotency-Key")
    arrow(d, 460, 290, 140, 290, "#DC2626", "2a. Si excede tasa -> 429 Retry-After")
    arrow(d, 460, 350, 780, 350, BLUE, "2b. JWT + Zod válidos")
    arrow(d, 780, 410, 1100, 410, TEAL, "3. START TRANSACTION + check idempotency_key")
    arrow(d, 1100, 470, 780, 470, ACCENT, "4a. Si clave existe -> retorna existente (201)")
    arrow(d, 1100, 540, 780, 540, "#DC2626", "4b. Si plato agotado -> ROLLBACK + 400 Bad Request")
    arrow(d, 780, 610, 1100, 610, TEAL, "5. INSERT orders(TAX_RATE), items, history")
    arrow(d, 780, 670, 1100, 670, TEAL, "6. UPDATE restaurant_tables = occupied + COMMIT")
    arrow(d, 780, 740, 1420, 740, ACCENT, "7. broadcast(order.created, table.updated)")
    arrow(d, 780, 810, 140, 810, "#16A34A", "8. 201 Created (subtotal, tax, total)")
    img.save(OUT_DIR / "05-secuencia-acid-sse.png")


def gen_06():
    img, d = new_canvas("06. Diagrama de Casos de Uso por Actor (UML)", "Cobertura funcional de los 4 roles del sistema")
    box(d, 60, 140, 330, 690, "Visitante (Público)", [
        "• CU-01 Showcase 6 Capítulos",
        "• CU-02 Reduced Motion",
        "• CU-03 Filtrar Carta 6 Cat.",
        "• CU-04 Ver 6 Destacados",
        "• CU-05 Hover Clips MP4",
        "• CU-06 Modal Quick-View",
        "• CU-28 Tema Oscuro/Claro",
    ], fill=BLUE_SOFT, outline=BLUE, head_fill=BLUE)

    box(d, 440, 140, 340, 690, "Mesero (waiter)", [
        "• CU-08/09 Login + Cooldown 429",
        "• CU-10 Ticket SSE Efímero",
        "• CU-13 Mapa 10 Mesas",
        "• CU-14 Cambiar Estado Mesa",
        "• CU-15 Crear Pedido Idempotente",
        "• CU-16 Listado y Filtros Pedidos",
        "• CU-17 Cancelar (ConfirmDialog)",
        "• CU-29 Liberar Mesa Autom.",
    ], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)

    box(d, 830, 140, 330, 690, "Cocina (kitchen)", [
        "• CU-08/10 Auth + SSE",
        "• CU-18 Cola KDS en Vivo",
        "• CU-19 Avanzar con GSAP Flip",
        "• CU-20 Estado por Ítem",
        "• CU-21 Zona/Retraso y WebAudio",
        "• CU-25 Disponibilidad 1-Clic",
    ], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)

    box(d, 1210, 140, 330, 690, "Administrador (admin)", [
        "• Acceso Total RBAC",
        "• CU-22 KPIs Operativos",
        "• CU-23 CRUD Categorías",
        "• CU-24 CRUD Platillos (19.99)",
        "• CU-25 Disponibilidad 1-Clic",
        "• CU-26 CRUD Mesas (PUT)",
        "• CU-30..36 Salud, QA y Auditoría",
    ], fill=PURPLE_SOFT, outline=PURPLE, head_fill=PURPLE)
    img.save(OUT_DIR / "06-diagrama-casos-uso-uml.png")


def gen_07():
    img, d = new_canvas("07. Flujo de Seguridad Multicapa (Helmet, RateLimit, SSE Ticket y RBAC)", "Defensa en profundidad para API REST y EventSource")
    box(d, 60, 180, 270, 250, "1. Helmet + CORS", ["• X-Content-Type-Options:", "  nosniff", "• Sin X-Powered-By", "• Orígenes CORS válidos"], fill=BLUE_SOFT, outline=BLUE, head_fill=BLUE)
    box(d, 370, 180, 280, 250, "2. Rate Limiter", ["• Global: 120 req/1 min", "• Login: 10/15m + lockout 5", "• HTTP 429 + Retry-After", "• Cooldown en /login"], fill=ACCENT_SOFT, outline=ACCENT, head_fill=ACCENT)
    box(d, 690, 180, 280, 250, "3. Auth JWT + Zod", ["• bcryptjs (cost 10)", "• JWT HS256 (12h)", "• Validación estricta", "  body/params/query -> 400"], fill=TEAL_SOFT, outline=TEAL, head_fill=TEAL)
    box(d, 1010, 180, 260, 250, "4. Ticket SSE", ["• POST /auth/sse-ticket", "• Hex 48 chars, TTL 60s", "• Consumo único (1 uso)", "• Evita JWT en URL"], fill=PURPLE_SOFT, outline=PURPLE, head_fill=PURPLE)
    box(d, 1310, 180, 230, 250, "5. RBAC + ACID", ["• requireRole(...)", "• 403 Forbidden", "• Idempotency-Key", "• MySQL ROLLBACK"], fill=WHITE, outline=NAVY, head_fill=NAVY)

    arrow(d, 330, 305, 370, 305, NAVY)
    arrow(d, 650, 305, 690, 305, NAVY)
    arrow(d, 970, 305, 1010, 305, NAVY)
    arrow(d, 1270, 305, 1310, 305, NAVY)

    box(d, 60, 520, 1480, 260, "Controles Verificados Automáticamente en CI y QA", [
        "• scripts/smoke-prod.mjs: verifica x-content-type-options: nosniff, ausencia de x-powered-by, ALLOW_DEMO_LOGIN, taxRate y 400 en ?categoryId=abc.",
        "• scripts/verify-e2e.mjs: valida bloqueo RBAC ('Acceso restringido') para waiter y kitchen al acceder a /admin y limpieza E2E.",
        "• server/src/tests/api.test.js: valida emisión y rechazo de reuso de sse-ticket, idempotencia de órdenes, 403 RBAC y 429 Rate Limit.",
    ], fill=WHITE, outline=BORDER, head_fill=DARK)
    img.save(OUT_DIR / "07-flujo-seguridad-sse-rbac.png")


if __name__ == "__main__":
    gen_01()
    gen_02()
    gen_03()
    gen_04()
    gen_05()
    gen_06()
    gen_07()
    print("Generated 7 PNG diagrams in", OUT_DIR)
