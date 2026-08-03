import { checkAdminAuth, jsonResponse } from '../../../../lib/admin-auth.js';
import { getObraFases, getPartidas } from '../../../../lib/portal.js';

const OBRA_ESTADOS = ['planificacion', 'en_curso', 'pausada', 'finalizada'];

export async function onRequestGet({ request, env, params }) {
  if (!checkAdminAuth(request, env)) {
    return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }
  const obraId = Number(params.id);
  if (!Number.isInteger(obraId)) {
    return jsonResponse({ ok: false, error: 'invalid_id' }, 400);
  }

  const obra = await env.DB
    .prepare(
      `SELECT o.*, c.nombre AS cliente_nombre, c.idioma AS cliente_idioma
       FROM obras o JOIN clientes c ON c.id = o.cliente_id
       WHERE o.id = ?`
    )
    .bind(obraId)
    .first();
  if (!obra) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }

  const [fases, partidas] = await Promise.all([getObraFases(env.DB, obraId), getPartidas(env.DB, obraId)]);

  return jsonResponse({ ok: true, obra, fases, partidas }, 200);
}

export async function onRequestPatch({ request, env, params }) {
  if (!checkAdminAuth(request, env)) {
    return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  }
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }
  const obraId = Number(params.id);
  if (!Number.isInteger(obraId)) {
    return jsonResponse({ ok: false, error: 'invalid_id' }, 400);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }
  if (data.estado !== undefined && !OBRA_ESTADOS.includes(data.estado)) {
    return jsonResponse({ ok: false, error: 'invalid_estado', valid: OBRA_ESTADOS }, 400);
  }

  const result = await env.DB
    .prepare(
      `UPDATE obras SET
         estado = COALESCE(?, estado),
         fecha_entrega_prevista = COALESCE(?, fecha_entrega_prevista)
       WHERE id = ?`
    )
    .bind(data.estado ?? null, data.fecha_entrega_prevista ?? null, obraId)
    .run();

  if (result.meta.changes === 0) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }
  return jsonResponse({ ok: true }, 200);
}
