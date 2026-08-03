-- Núcleo
CREATE TABLE clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre TEXT NOT NULL,
  email TEXT,
  telefono TEXT,
  idioma TEXT NOT NULL DEFAULT 'es',
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE obras (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER NOT NULL REFERENCES clientes(id),
  referencia TEXT NOT NULL UNIQUE,
  titulo TEXT NOT NULL,
  direccion TEXT,
  zona TEXT,
  tipo_obra TEXT NOT NULL,
  fecha_inicio TEXT,
  fecha_entrega_prevista TEXT,
  estado TEXT NOT NULL DEFAULT 'planificacion',
  token_portal TEXT NOT NULL UNIQUE,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_obras_cliente ON obras(cliente_id);
CREATE INDEX idx_obras_token ON obras(token_portal);

-- Catálogo fijo de las 9 fases de ejecución (global, no por obra)
CREATE TABLE catalogo_fases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL UNIQUE,
  nombre_es TEXT NOT NULL,
  orden INTEGER NOT NULL,
  activa INTEGER NOT NULL DEFAULT 1
);

-- Instancia de fase POR OBRA. Aquí se descartan las que no apliquen.
CREATE TABLE obra_fases (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obras(id),
  catalogo_fase_id INTEGER NOT NULL REFERENCES catalogo_fases(id),
  aplica INTEGER NOT NULL DEFAULT 1,
  motivo_no_aplica TEXT,
  peso REAL NOT NULL DEFAULT 0,
  orden INTEGER NOT NULL DEFAULT 0,
  fecha_inicio_prev TEXT,
  fecha_fin_prev TEXT,
  fecha_inicio_real TEXT,
  fecha_fin_real TEXT,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  pct_avance INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_obra_fases_obra ON obra_fases(obra_id);

CREATE TABLE partidas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obras(id),
  obra_fase_id INTEGER REFERENCES obra_fases(id),
  nombre TEXT NOT NULL,
  orden INTEGER NOT NULL DEFAULT 0,
  importe_presupuestado REAL,
  importe_real REAL,
  estado TEXT NOT NULL DEFAULT 'pendiente',
  pct_avance INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_partidas_obra ON partidas(obra_id);

-- Fotos y visión
CREATE TABLE fotos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obras(id),
  r2_key TEXT NOT NULL,
  r2_key_thumb TEXT,
  subida_por TEXT,
  subida_en TEXT NOT NULL DEFAULT (datetime('now')),
  lat REAL,
  lng REAL,
  hash_perceptual TEXT,
  es_duplicada INTEGER NOT NULL DEFAULT 0,
  caras_difuminadas INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_fotos_obra ON fotos(obra_id);

CREATE TABLE foto_analisis (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  foto_id INTEGER NOT NULL REFERENCES fotos(id),
  fase_detectada TEXT,
  partida_detectada TEXT,
  estancia TEXT,
  calidad_score REAL,
  incidencias_json TEXT,
  confianza REAL,
  modelo TEXT,
  latencia_ms INTEGER
);

-- Informes
CREATE TABLE informes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obras(id),
  semana TEXT NOT NULL,
  pct_avance_estimado INTEGER,
  pct_avance_confirmado INTEGER,
  texto_es TEXT,
  texto_idioma_cliente TEXT,
  pdf_r2_key TEXT,
  estado TEXT NOT NULL DEFAULT 'borrador',
  generado_en TEXT NOT NULL DEFAULT (datetime('now')),
  revisado_por TEXT,
  revisado_en TEXT,
  minutos_revision REAL
);
CREATE INDEX idx_informes_obra ON informes(obra_id);

-- Documentos (presupuesto firmado, licencia, certificados, garantía, facturas)
CREATE TABLE documentos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obras(id),
  nombre TEXT NOT NULL,
  tipo TEXT NOT NULL,
  r2_key TEXT NOT NULL,
  subido_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_documentos_obra ON documentos(obra_id);

-- Mensajes (hilo directo cliente <-> responsable)
CREATE TABLE mensajes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  obra_id INTEGER NOT NULL REFERENCES obras(id),
  autor TEXT NOT NULL, -- 'cliente' | 'empresa'
  texto TEXT NOT NULL,
  leido INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_mensajes_obra ON mensajes(obra_id);

-- Apps públicas
CREATE TABLE estimaciones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion TEXT NOT NULL,
  tipo_obra TEXT,
  m2_declarados REAL,
  calidad TEXT,
  fotos_json TEXT,
  resultado_json TEXT,
  rango_min REAL,
  rango_max REAL,
  email TEXT,
  convertido_en_lead INTEGER NOT NULL DEFAULT 0,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

-- App 01 — Estimador Visual: tabla de precios base editable (§5 de la spec)
CREATE TABLE catalogo_precios (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo_obra TEXT NOT NULL UNIQUE,
  modo TEXT NOT NULL DEFAULT 'm2', -- 'm2' (precio_base = €/m2) | 'flat' (precio_base = € total para m2_referencia)
  precio_base REAL NOT NULL,
  m2_referencia REAL,
  plazo_semanas_min INTEGER,
  plazo_semanas_max INTEGER,
  actualizado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE patologias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion TEXT NOT NULL,
  foto_r2_key TEXT,
  tipo_detectado TEXT,
  severidad TEXT,
  urgencia TEXT,
  servicio_recomendado TEXT,
  confianza REAL,
  email TEXT,
  convertido_en_lead INTEGER NOT NULL DEFAULT 0,
  resultado_json TEXT,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Trazabilidad de IA (obligatoria)
CREATE TABLE inferencias (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  app TEXT NOT NULL,
  entrada_hash TEXT,
  modelo TEXT,
  tokens_in INTEGER,
  tokens_out INTEGER,
  coste_estimado REAL,
  latencia_ms INTEGER,
  valido_schema INTEGER NOT NULL DEFAULT 1,
  corregido_por_humano INTEGER NOT NULL DEFAULT 0,
  correccion_json TEXT,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Catálogo fijo de las 9 fases (§2.1)
INSERT INTO catalogo_fases (slug, nombre_es, orden, activa) VALUES
  ('demolicion', 'Demolición y retirada', 1, 1),
  ('estructura', 'Estructura y albañilería', 2, 1),
  ('instalaciones', 'Instalaciones', 3, 1),
  ('impermeabilizacion', 'Impermeabilización y aislamiento', 4, 1),
  ('alicatado', 'Alicatado y pavimento', 5, 1),
  ('carpinteria', 'Carpintería', 6, 1),
  ('mobiliario', 'Mobiliario y sanitarios', 7, 1),
  ('pintura', 'Pintura y acabados', 8, 1),
  ('limpieza', 'Limpieza y repaso', 9, 1);
