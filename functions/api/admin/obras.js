import { construirObraFases, TIPOS_OBRA } from '../../lib/obra-templates.js';
import { checkAdminAuth, jsonResponse } from '../../lib/admin-auth.js';

const REQUIRED_FIELDS = ['cliente_nombre', 'referencia', 'titulo', 'tipo_obra', 'fecha_inicio', 'fecha_entrega_prevista'];

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function onRequestPost({ request, env }) {
  if (!checkAdminAuth(request, env)) {
    return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }

  for (const field of REQUIRED_FIELDS) {
    if (!data[field] || !String(data[field]).trim()) {
      return jsonResponse({ ok: false, error: 'missing_field', field }, 400);
    }
  }
  if (!TIPOS_OBRA.includes(data.tipo_obra)) {
    return jsonResponse({ ok: false, error: 'invalid_tipo_obra', valid: TIPOS_OBRA }, 400);
  }
  if (data.fecha_entrega_prevista <= data.fecha_inicio) {
    return jsonResponse({ ok: false, error: 'invalid_date_range' }, 400);
  }

  const db = env.DB;

  try {
    const clienteResult = await db
      .prepare('INSERT INTO clientes (nombre, email, telefono, idioma) VALUES (?, ?, ?, ?)')
      .bind(data.cliente_nombre, data.cliente_email || null, data.cliente_telefono || null, data.cliente_idioma || 'es')
      .run();
    const clienteId = clienteResult.meta.last_row_id;

    const token = randomToken();
    const obraResult = await db
      .prepare(
        `INSERT INTO obras (cliente_id, referencia, titulo, direccion, zona, tipo_obra, fecha_inicio, fecha_entrega_prevista, estado, token_portal)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'planificacion', ?)`
      )
      .bind(
        clienteId,
        data.referencia,
        data.titulo,
        data.direccion || null,
        data.zona || null,
        data.tipo_obra,
        data.fecha_inicio,
        data.fecha_entrega_prevista,
        token
      )
      .run();
    const obraId = obraResult.meta.last_row_id;

    const fases = construirObraFases(data.tipo_obra, data.fecha_inicio, data.fecha_entrega_prevista);
    const insertFase = db.prepare(
      `INSERT INTO obra_fases (obra_id, catalogo_fase_id, aplica, motivo_no_aplica, peso, orden, fecha_inicio_prev, fecha_fin_prev, estado, pct_avance)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'pendiente', 0)`
    );
    await db.batch(
      fases.map(f =>
        insertFase.bind(obraId, f.catalogoFaseId, f.aplica ? 1 : 0, f.motivoNoAplica, f.peso, f.orden, f.fechaInicioPrev, f.fechaFinPrev)
      )
    );

    return jsonResponse(
      {
        ok: true,
        obra_id: obraId,
        token,
        url: `https://builders-sa.com/obra/${token}`,
        url_pages_dev: `https://builders-sa.pages.dev/obra/${token}`,
      },
      201
    );
  } catch (err) {
    if (String(err.message || '').includes('UNIQUE')) {
      return jsonResponse({ ok: false, error: 'referencia_duplicada' }, 409);
    }
    return jsonResponse({ ok: false, error: 'db_error', detail: String(err.message || err) }, 500);
  }
}

export async function onRequestGet({ request, env }) {
  if (!checkAdminAuth(request, env)) {
    return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }
  const { results } = await env.DB
    .prepare(
      `SELECT o.id, o.referencia, o.titulo, o.tipo_obra, o.estado, o.fecha_inicio, o.fecha_entrega_prevista, o.token_portal, c.nombre AS cliente_nombre
       FROM obras o JOIN clientes c ON c.id = o.cliente_id
       ORDER BY o.creado_en DESC`
    )
    .all();
  return jsonResponse({ ok: true, obras: results || [] }, 200);
}
