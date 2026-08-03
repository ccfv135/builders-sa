import { checkAdminAuth, jsonResponse } from '../../../../lib/admin-auth.js';

const FASE_ESTADOS = ['pendiente', 'en_curso', 'completado'];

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

  const faseId = Number(data.fase_id);
  if (!Number.isInteger(faseId)) {
    return jsonResponse({ ok: false, error: 'invalid_fase_id' }, 400);
  }
  if (data.estado !== undefined && !FASE_ESTADOS.includes(data.estado)) {
    return jsonResponse({ ok: false, error: 'invalid_estado', valid: FASE_ESTADOS }, 400);
  }
  let pctAvance = null;
  if (data.pct_avance !== undefined && data.pct_avance !== null && data.pct_avance !== '') {
    pctAvance = Number(data.pct_avance);
    if (!Number.isFinite(pctAvance) || pctAvance < 0 || pctAvance > 100) {
      return jsonResponse({ ok: false, error: 'invalid_pct_avance' }, 400);
    }
  }

  const result = await env.DB
    .prepare(
      `UPDATE obra_fases SET
         estado = COALESCE(?, estado),
         pct_avance = COALESCE(?, pct_avance),
         fecha_inicio_real = CASE WHEN ? THEN ? ELSE fecha_inicio_real END,
         fecha_fin_real = CASE WHEN ? THEN ? ELSE fecha_fin_real END
       WHERE id = ? AND obra_id = ?`
    )
    .bind(
      data.estado ?? null,
      pctAvance,
      data.fecha_inicio_real !== undefined ? 1 : 0,
      data.fecha_inicio_real || null,
      data.fecha_fin_real !== undefined ? 1 : 0,
      data.fecha_fin_real || null,
      faseId,
      obraId
    )
    .run();

  if (result.meta.changes === 0) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }
  return jsonResponse({ ok: true }, 200);
}
