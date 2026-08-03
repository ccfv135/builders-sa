import { checkAdminAuth, jsonResponse } from '../../../../lib/admin-auth.js';
import { detectMime, stripMetadata } from '../../../../lib/media.js';

const MAX_BYTES = 12 * 1024 * 1024;
const EXT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

export async function onRequestPost({ request, env, params }) {
  if (!checkAdminAuth(request, env)) {
    return jsonResponse({ ok: false, error: 'unauthorized' }, 401);
  }
  if (!env.DB || !env.PHOTOS) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }
  const obraId = Number(params.id);
  if (!Number.isInteger(obraId)) {
    return jsonResponse({ ok: false, error: 'invalid_id' }, 400);
  }

  const obra = await env.DB.prepare('SELECT id FROM obras WHERE id = ?').bind(obraId).first();
  if (!obra) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }

  const semana = (formData.get('semana') || '').toString().trim();
  if (!semana) {
    return jsonResponse({ ok: false, error: 'missing_semana' }, 400);
  }

  const files = formData.getAll('fotos').filter(f => f && typeof f === 'object' && 'arrayBuffer' in f);
  if (files.length === 0) {
    return jsonResponse({ ok: false, error: 'no_files' }, 400);
  }

  const resultados = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      resultados.push({ nombre: file.name, ok: false, error: 'too_large' });
      continue;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = detectMime(bytes);
    if (!mime) {
      resultados.push({ nombre: file.name, ok: false, error: 'unsupported_type' });
      continue;
    }
    let cleaned;
    try {
      cleaned = stripMetadata(bytes, mime);
    } catch {
      resultados.push({ nombre: file.name, ok: false, error: 'corrupt_file' });
      continue;
    }

    const ext = EXT_BY_MIME[mime];
    const fotoId = 'foto_' + crypto.randomUUID();
    const r2Key = `obras/${obraId}/${fotoId}.${ext}`;
    await env.PHOTOS.put(r2Key, cleaned, { httpMetadata: { contentType: mime } });

    const insert = await env.DB
      .prepare(`INSERT INTO fotos (obra_id, r2_key, subida_por, semana) VALUES (?, ?, 'admin', ?)`)
      .bind(obraId, r2Key, semana)
      .run();

    resultados.push({ nombre: file.name, ok: true, foto_id: insert.meta.last_row_id, r2_key: r2Key });
  }

  return jsonResponse({ ok: true, resultados }, 201);
}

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

  const url = new URL(request.url);
  const semana = url.searchParams.get('semana');

  const query = semana
    ? env.DB.prepare(
        `SELECT f.*, fa.fase_detectada, fa.estancia, fa.estado_trabajo, fa.hay_personas,
                fa.apta_para_cliente, fa.incluir_en_informe, fa.confianza, fa.descripcion_breve
         FROM fotos f LEFT JOIN foto_analisis fa ON fa.foto_id = f.id
         WHERE f.obra_id = ? AND f.semana = ? ORDER BY f.subida_en ASC`
      ).bind(obraId, semana)
    : env.DB.prepare(
        `SELECT f.*, fa.fase_detectada, fa.estancia, fa.estado_trabajo, fa.hay_personas,
                fa.apta_para_cliente, fa.incluir_en_informe, fa.confianza, fa.descripcion_breve
         FROM fotos f LEFT JOIN foto_analisis fa ON fa.foto_id = f.id
         WHERE f.obra_id = ? ORDER BY f.subida_en ASC`
      ).bind(obraId);

  const { results } = await query.all();
  return jsonResponse({ ok: true, fotos: results || [] }, 200);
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
  const fotoId = Number(data.foto_id);
  if (!Number.isInteger(fotoId)) {
    return jsonResponse({ ok: false, error: 'invalid_foto_id' }, 400);
  }

  const result = await env.DB
    .prepare(
      `UPDATE foto_analisis SET incluir_en_informe = ?
       WHERE foto_id = ? AND foto_id IN (SELECT id FROM fotos WHERE obra_id = ?)`
    )
    .bind(data.incluir_en_informe ? 1 : 0, fotoId, obraId)
    .run();

  if (result.meta.changes === 0) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }
  return jsonResponse({ ok: true }, 200);
}
