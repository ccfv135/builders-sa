INSERT INTO clientes (nombre, email, telefono, idioma) VALUES
  ('James Whitfield', 'jwhitfield@example.co.uk', '+44 7700 900123', 'en');

INSERT INTO obras (cliente_id, referencia, titulo, direccion, zona, tipo_obra, fecha_inicio, fecha_entrega_prevista, estado, token_portal) VALUES
  (1, 'OB-2026-014', 'Terraza y solárium — Villamartín', 'Calle Aladino 12', 'Villamartín, Orihuela Costa', 'terraza', '2026-06-01', '2026-08-15', 'en_curso', 'REPLACE_WITH_RANDOM_TOKEN'); -- token real generado aparte, no versionado (ver nota abajo)

-- Fases: plantilla "Terraza / solárium" = 1 (demolicion), 4 (impermeabilizacion), 5 (alicatado), 9 (limpieza)
INSERT INTO obra_fases (obra_id, catalogo_fase_id, aplica, motivo_no_aplica, peso, orden, fecha_inicio_prev, fecha_fin_prev, fecha_inicio_real, fecha_fin_real, estado, pct_avance) VALUES
  (1, 1, 1, NULL, 15, 1, '2026-06-01', '2026-06-06', '2026-06-01', '2026-06-05', 'completado', 100),
  (1, 2, 0, 'No aplica a este tipo de obra', 0, 2, NULL, NULL, NULL, NULL, 'no_aplica', 0),
  (1, 3, 0, 'No aplica a este tipo de obra', 0, 3, NULL, NULL, NULL, NULL, 'no_aplica', 0),
  (1, 4, 1, NULL, 40, 4, '2026-06-06', '2026-07-04', '2026-06-06', NULL, 'en_curso', 60),
  (1, 5, 1, NULL, 35, 5, '2026-07-04', '2026-07-25', NULL, NULL, 'pendiente', 0),
  (1, 6, 0, 'No aplica a este tipo de obra', 0, 6, NULL, NULL, NULL, NULL, 'no_aplica', 0),
  (1, 7, 0, 'No aplica a este tipo de obra', 0, 7, NULL, NULL, NULL, NULL, 'no_aplica', 0),
  (1, 8, 0, 'No aplica a este tipo de obra', 0, 8, NULL, NULL, NULL, NULL, 'no_aplica', 0),
  (1, 9, 1, NULL, 10, 9, '2026-07-25', '2026-08-15', NULL, NULL, 'pendiente', 0);

INSERT INTO partidas (obra_id, obra_fase_id, nombre, orden, importe_presupuestado, importe_real, estado, pct_avance) VALUES
  (1, 1, 'Demolición de pavimento y solado antiguo', 1, 800, 780, 'completado', 100),
  (1, 4, 'Impermeabilización de cubierta transitable', 2, 3200, NULL, 'en_curso', 60),
  (1, 4, 'Formación de pendientes y sumideros', 3, 950, NULL, 'en_curso', 40),
  (1, 5, 'Suministro y colocación de solado de solárium', 4, 2600, NULL, 'pendiente', 0),
  (1, 9, 'Limpieza final de obra', 5, 300, NULL, 'pendiente', 0);
