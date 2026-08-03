import { checkAdminAuth, jsonResponse } from '../../../../lib/admin-auth.js';

const PARTIDA_ESTADOS = ['pendiente', 'en_curso', 'completado'];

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

  const partidaId = Number(data.partida_id);
  if (!Number.isInteger(partidaId)) {
    return jsonResponse({ ok: false, error: 'invalid_partida_id' }, 400);
  }
  if (data.estado !== undefined && !PARTIDA_ESTADOS.includes(data.estado)) {
    return jsonResponse({ ok: false, error: 'invalid_estado', valid: PARTIDA_ESTADOS }, 400);
  }
  let pctAvance = null;
  if (data.pct_avance !== undefined && data.pct_avance !== null && data.pct_avance !== '') {
    pctAvance = Number(data.pct_avance);
    if (!Number.isFinite(pctAvance) || pctAvance < 0 || pctAvance > 100) {
      return jsonResponse({ ok: false, error: 'invalid_pct_avance' }, 400);
    }
  }
  let importeReal = null;
  let importeRealSet = false;
  if (data.importe_real !== undefined) {
    importeRealSet = true;
    if (data.importe_real !== null && data.importe_real !== '') {
      importeReal = Number(data.importe_real);
      if (!Number.isFinite(importeReal)) {
        return jsonResponse({ ok: false, error: 'invalid_importe_real' }, 400);
      }
    }
  }

  const result = await env.DB
    .prepare(
      `UPDATE partidas SET
         estado = COALESCE(?, estado),
         pct_avance = COALESCE(?, pct_avance),
         importe_real = CASE WHEN ? THEN ? ELSE importe_real END
       WHERE id = ? AND obra_id = ?`
    )
    .bind(data.estado ?? null, pctAvance, importeRealSet ? 1 : 0, importeReal, partidaId, obraId)
    .run();

  if (result.meta.changes === 0) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }
  return jsonResponse({ ok: true }, 200);
}
