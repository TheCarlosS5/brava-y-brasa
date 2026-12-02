-- Datos iniciales (Seed) para restaurant_db
USE restaurant_db;

-- Contraseña demo para las 3 cuentas: 123456
INSERT INTO users (id, name, email, password_hash, role) VALUES
  (1, 'Valeria Mendoza', 'admin@restaurante.local', '$2a$10$gWRFmxkb5U3nfV8jU9qQouIhMA9Bas7Rb6wnYTV1NvZjLQNCUD7WO', 'admin'),
  (2, 'Mateo Ríos', 'mesero@restaurante.local', '$2a$10$gWRFmxkb5U3nfV8jU9qQouIhMA9Bas7Rb6wnYTV1NvZjLQNCUD7WO', 'waiter'),
  (3, 'Chef Elena Vargas', 'cocina@restaurante.local', '$2a$10$gWRFmxkb5U3nfV8jU9qQouIhMA9Bas7Rb6wnYTV1NvZjLQNCUD7WO', 'kitchen');

INSERT INTO categories (id, name, slug, description, display_order) VALUES
  (6, 'Entradas & Tapas', 'entradas', 'Bocados artesanales tibios y frescos para abrir el apetito.', 1),
  (1, 'Pizzas Artesanales', 'pizzas', 'Masa madre fermentada 48 horas y horneada a la piedra.', 2),
  (2, 'Pastas Frescas', 'pastas', 'Pasta elaborada diariamente con sémola de grano duro y huevo.', 3),
  (3, 'Burgers de Autor', 'burgers', 'Cortes madurados a la plancha en pan brioche horneado en casa.', 4),
  (4, 'Postres & Dulce', 'postres', 'Repostería cálida de cacao, vainilla y fruta fresca.', 5),
  (5, 'Bebidas & Coctelería', 'bebidas', 'Infusiones botánicas, sodas artesanales y café de especialidad.', 6);

INSERT INTO menu_items (id, category_id, name, description, price, prep_time_minutes, is_available, is_featured, video_key, image_url) VALUES
  -- Entradas & Tapas (category_id = 6)
  (16, 6, 'Burrata Brava & Tomates Asados', 'Burrata artesanal cremosa sobre salsa de albahaca, tomates cherry asados al fuego y tostas de masa madre.', 14.50, 8, 1, 1, 'entrada', '/media/dishes/entrada-burrata-brava.webp'),
  (17, 6, 'Focaccia de Romero & Aceite Trufado', 'Focaccia tibia de fermentación lenta horneada con romero fresco, sal en escamas y aceite de trufa blanca.', 9.50, 7, 1, 0, 'entrada', '/media/dishes/entrada-focaccia-trufada.webp'),
  (18, 6, 'Croquetas de Jamón Serrano & Aioli', 'Trío de croquetas doradas de bechamel cremosa con jamón serrano curado y emulsión de ajo rostizado.', 12.00, 9, 1, 0, 'entrada', '/media/dishes/entrada-croquetas-serrano.webp'),

  -- Pizzas Artesanales (category_id = 1)
  (1, 1, 'Pizza Margherita Di Bufala', 'Masa madre 48h, salsa pomodoro San Marzano, mozzarella di bufala, albahaca fresca y aceite extra virgen.', 16.50, 14, 1, 1, 'pizza', '/media/dishes/pizza-margherita.webp'),
  (2, 1, 'Pizza Pepperoni & Miel Picante', 'Pepperoni crujiente curado, mozzarella fior di latte, tomate cherry confitado y miel infusionada con chile.', 18.50, 15, 1, 0, 'pizza', '/media/dishes/pizza-pepperoni-miel.webp'),
  (3, 1, 'Pizza Trufa & Setas Silvestres', 'Crema de trufa negra, portobello asado, parmesano reggiano 24 meses y tomillo fresco.', 21.00, 16, 1, 0, 'pizza', '/media/dishes/pizza-trufa-setas.webp'),

  -- Pastas Frescas (category_id = 2)
  (4, 2, 'Tagliatelle Alfredo al Tartufo', 'Cintas frescas al huevo bañadas en emulsión cremosa de parmesano reggiano, mantequilla avellanada y albahaca.', 19.50, 12, 1, 1, 'pasta', '/media/dishes/pasta-alfredo.webp'),
  (5, 2, 'Rigatoni alla Vodka & Burrata', 'Salsa sedosa de tomate rostizado con toque de chile calabrés, coronado con burrata fresca.', 18.00, 14, 1, 0, 'pasta', '/media/dishes/pasta-rigatoni-vodka.webp'),
  (6, 2, 'Spaghetti Carbonara Tradizionale', 'Guanciale crujiente, yema curada, pecorino romano DOP y pimienta negra recién molida.', 17.50, 12, 1, 0, 'pasta', '/media/dishes/pasta-carbonara.webp'),

  -- Burgers de Autor (category_id = 3)
  (7, 3, 'Burger Obsidian Double Brioche', 'Doble smash wagyu, cheddar madurado, cebolla caramelizada, lechuga viva, tomate y pan brioche con ajonjolí.', 17.00, 11, 1, 1, 'burger', '/media/dishes/burger-obsidian.webp'),
  (8, 3, 'Burger Crispy Chicken Honey-Mustard', 'Pechuga marinada en suero de leche, miel-mostaza antigua y coleslaw crujiente de manzana verde.', 15.50, 10, 1, 0, 'burger', '/media/dishes/burger-crispy-chicken.webp'),
  (9, 3, 'Burger Portobello & Queso de Cabra', 'Portobello a la brasa glaseado, queso de cabra tibio, rúcula y cebolla morada encurtida.', 15.00, 11, 1, 0, 'burger', '/media/dishes/burger-portobello.webp'),

  -- Postres & Dulce (category_id = 4)
  (10, 4, 'Volcán de Chocolate 70% & Fresas', 'Bizcocho tibio de cacao oscuro con corazón líquido, ganache brillante, virutas y fresas frescas.', 11.50, 10, 1, 1, 'dessert', '/media/dishes/postre-volcan.webp'),
  (11, 4, 'Tiramisú Clásico al Espresso', 'Crema ligera de mascarpone, bizcotelas empapadas en espresso doble y cacao amargo.', 9.50, 5, 1, 0, 'dessert', '/media/dishes/postre-tiramisu.webp'),
  (12, 4, 'Panna Cotta de Vainilla & Frutos', 'Crema infusionada con vainilla natural y compota tibia de frutos rojos.', 9.00, 5, 0, 0, 'dessert', '/media/dishes/postre-panna-cotta.webp'),

  -- Bebidas & Coctelería (category_id = 5)
  (13, 5, 'Limonada de Albahaca & Jengibre', 'Jugo fresco de limón amarillo macerado con hojas de albahaca y toque picante de jengibre.', 5.50, 3, 1, 0, 'bebida', '/media/dishes/bebida-limonada-albahaca.webp'),
  (14, 5, 'Soda Italiana de Fresa & Romero', 'Reducción natural de fresas frescas, romero aromático y agua mineral con gas.', 6.00, 3, 1, 0, 'bebida', '/media/dishes/bebida-soda-fresa.webp'),
  (15, 5, 'Espresso Tonic Cítrico', 'Doble carga de espresso de tueste medio sobre agua tónica artesanal y cáscara de naranja.', 6.50, 4, 1, 1, 'bebida', '/media/dishes/bebida-espresso-tonic.webp');

INSERT INTO restaurant_tables (id, table_number, capacity, zone, status) VALUES
  (1, 'M-01', 2, 'Salón Principal', 'occupied'),
  (2, 'M-02', 4, 'Salón Principal', 'occupied'),
  (3, 'M-03', 4, 'Salón Principal', 'available'),
  (4, 'M-04', 6, 'Salón Principal', 'available'),
  (5, 'M-05', 2, 'Salón Principal', 'reserved'),
  (6, 'T-01', 4, 'Terraza', 'occupied'),
  (7, 'T-02', 4, 'Terraza', 'available'),
  (8, 'T-03', 6, 'Terraza', 'cleaning'),
  (9, 'B-01', 2, 'Barra', 'available'),
  (10, 'B-02', 2, 'Barra', 'available');

-- Pedidos activos + pedidos servidos del día para métricas inmediatas en Admin
INSERT INTO orders (id, table_id, waiter_id, status, customer_notes, subtotal, tax, total, created_at, updated_at) VALUES
  (1, 1, 2, 'pending', 'Cliente con prisa moderada', 22.50, 3.60, 26.10, DATE_SUB(NOW(), INTERVAL 4 MINUTE), DATE_SUB(NOW(), INTERVAL 4 MINUTE)),
  (2, 2, 2, 'preparing', 'Servir juntos pizza y pasta', 38.00, 6.08, 44.08, DATE_SUB(NOW(), INTERVAL 11 MINUTE), DATE_SUB(NOW(), INTERVAL 6 MINUTE)),
  (3, 6, 2, 'ready', 'Fresa extra al lado si es posible', 18.00, 2.88, 20.88, DATE_SUB(NOW(), INTERVAL 15 MINUTE), DATE_SUB(NOW(), INTERVAL 2 MINUTE)),
  (4, 3, 2, 'served', NULL, 51.00, 8.16, 59.16, DATE_SUB(NOW(), INTERVAL 90 MINUTE), DATE_SUB(NOW(), INTERVAL 76 MINUTE)),
  (5, 4, 2, 'served', NULL, 34.50, 5.52, 40.02, DATE_SUB(NOW(), INTERVAL 55 MINUTE), DATE_SUB(NOW(), INTERVAL 43 MINUTE));

INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, notes, item_status) VALUES
  (1, 7, 1, 17.00, 'Término medio, sin cebolla', 'queued'),
  (1, 13, 1, 5.50, 'Con poco hielo', 'queued'),

  (2, 2, 1, 18.50, 'Bien dorada de las orillas', 'cooking'),
  (2, 4, 1, 19.50, 'Parmesano aparte', 'cooking'),

  (3, 10, 1, 11.50, NULL, 'ready'),
  (3, 15, 1, 6.50, NULL, 'ready'),

  (4, 1, 2, 16.50, NULL, 'ready'),
  (4, 5, 1, 18.00, NULL, 'ready'),

  (5, 3, 1, 21.00, NULL, 'ready'),
  (5, 14, 1, 6.00, NULL, 'ready'),
  (5, 11, 1, 9.50, NULL, 'ready');

-- Nota: en orden 5 la suma es 21 + 6 + 9.5 = 36.50 -> ajustemos orden 5 arriba o en seed limpio:
UPDATE orders SET subtotal = 36.50, tax = 5.84, total = 42.34 WHERE id = 5;

INSERT INTO order_status_history (order_id, from_status, to_status, changed_by, note, changed_at) VALUES
  (1, NULL, 'pending', 2, 'Pedido creado desde mesa M-01', DATE_SUB(NOW(), INTERVAL 4 MINUTE)),
  (2, NULL, 'pending', 2, 'Pedido creado desde mesa M-02', DATE_SUB(NOW(), INTERVAL 11 MINUTE)),
  (2, 'pending', 'preparing', 3, 'Entró a horno y estación caliente', DATE_SUB(NOW(), INTERVAL 6 MINUTE)),
  (3, NULL, 'pending', 2, 'Pedido creado desde terraza T-01', DATE_SUB(NOW(), INTERVAL 15 MINUTE)),
  (3, 'pending', 'preparing', 3, 'En preparación', DATE_SUB(NOW(), INTERVAL 10 MINUTE)),
  (3, 'preparing', 'ready', 3, 'Listo en pase de cocina', DATE_SUB(NOW(), INTERVAL 2 MINUTE)),
  (4, NULL, 'pending', 2, 'Pedido creado', DATE_SUB(NOW(), INTERVAL 90 MINUTE)),
  (4, 'pending', 'preparing', 3, 'En cocina', DATE_SUB(NOW(), INTERVAL 87 MINUTE)),
  (4, 'preparing', 'ready', 3, 'Listo', DATE_SUB(NOW(), INTERVAL 78 MINUTE)),
  (4, 'ready', 'served', 2, 'Entregado al cliente', DATE_SUB(NOW(), INTERVAL 76 MINUTE)),
  (5, NULL, 'pending', 2, 'Pedido creado', DATE_SUB(NOW(), INTERVAL 55 MINUTE)),
  (5, 'pending', 'preparing', 3, 'En cocina', DATE_SUB(NOW(), INTERVAL 52 MINUTE)),
  (5, 'preparing', 'ready', 3, 'Listo', DATE_SUB(NOW(), INTERVAL 45 MINUTE)),
  (5, 'ready', 'served', 2, 'Entregado al cliente', DATE_SUB(NOW(), INTERVAL 43 MINUTE));
