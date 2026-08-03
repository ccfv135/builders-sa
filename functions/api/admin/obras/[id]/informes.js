import { checkAdminAuth, jsonResponse } from '../../../../lib/admin-auth.js';
import { getObraFases, calcularAvanceGlobal } from '../../../../lib/portal.js';
import { analizarFoto, redactarInforme, traducirTexto } from '../../../../lib/vision.js';

async function cargarObraConCliente(db, obraId) {
  return db
    .prepare(
      `SELECT o.*, c.nombre AS cliente_nombre, c.idioma AS cliente_idioma
       FROM obras o JOIN clientes c ON c.id = o.cliente_id WHERE o.id = ?`
    )
    .bind(obraId)
    .first();
}

async function analizarFotosPendientes(env, obraId, semana) {
  const { results: pendientes } = await env.DB
    .prepare(
      `SELECT f.id, f.r2_key FROM fotos f
       LEFT JOIN foto_analisis fa ON fa.foto_id = f.id
       WHERE f.obra_id = ? AND f.semana = ? AND fa.id IS NULL`
    )
    .bind(obraId, semana)
    .all();

  for (const foto of pendientes || []) {
    const obj = await env.PHOTOS.get(foto.r2_key);
    if (!obj) continue;
    const bytes = await obj.arrayBuffer();
    const mime = obj.httpMetadata?.contentType || 'image/jpeg';
    const { analisis } = await analizarFoto(env, bytes, mime);
    const incluir = analisis.apta_para_cliente && !analisis.hay_personas ? 1 : 0;
    await env.DB
      .prepare(
        `INSERT INTO foto_analisis
           (foto_id, fase_detectada, partida_detectada, estancia, calidad_score, incidencias_json,
            confianza, modelo, hay_personas, apta_para_cliente, estado_trabajo, descripcion_breve,
            incluir_en_informe, raw_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        foto.id,
        analisis.fase,
        (analisis.partidas_visibles || []).join(', ') || null,
        analisis.estancia,
        analisis.calidad_score,
        JSON.stringify(analisis.incidencias_seguridad || []),
        analisis.confianza,
        'qwen/qwen3.6-27b',
        analisis.hay_personas ? 1 : 0,
        analisis.apta_para_cliente ? 1 : 0,
        analisis.estado_trabajo,
        analisis.descripcion_breve,
        incluir,
        analisis.raw_json
      )
      .run();
  }
}

async function agregarAnalisis(env, obraId, semana) {
  const { results: analisis } = await env.DB
    .prepare(
      `SELECT fa.*, f.id AS foto_id_real FROM foto_analisis fa
       JOIN fotos f ON f.id = fa.foto_id
       WHERE f.obra_id = ? AND f.semana = ?`
    )
    .bind(obraId, semana)
    .all();

  const fases = await getObraFases(env.DB, obraId);
  const slugsActivos = new Set(fases.filter(f => f.aplica).map(f => f.slug));

  const conteoPorFase = {};
  const incidencias = new Set();
  const anomalias = new Set();

  for (const a of analisis || []) {
    if (a.fase_detectada) {
      conteoPorFase[a.fase_detectada] = (conteoPorFase[a.fase_detectada] || 0) + 1;
      if (!slugsActivos.has(a.fase_detectada)) anomalias.add(a.fase_detectada);
    }
    try {
      const inc = JSON.parse(a.incidencias_json || '[]');
      inc.filter(i => i && i !== 'ninguna').forEach(i => incidencias.add(i));
    } catch {
      // ignorar incidencias mal formadas de una fila puntual
    }
  }

  return {
    totalFotos: (analisis || []).length,
    fasesConActividad: Object.entries(conteoPorFase).map(([fase, n]) => ({ fase, fotos: n })),
    incidencias: [...incidencias],
    anomalias: [...anomalias],
    avanceEstimado: calcularAvanceGlobal(fases),
  };
}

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

  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }
  const semana = (data.semana || '').toString().trim();
  if (!semana) {
    return jsonResponse({ ok: false, error: 'missing_semana' }, 400);
  }

  const obra = await cargarObraConCliente(env.DB, obraId);
  if (!obra) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }

  const existente = await env.DB
    .prepare('SELECT id, estado, generado_en FROM informes WHERE obra_id = ? AND semana = ?')
    .bind(obraId, semana)
    .first();
  if (existente && existente.estado === 'publicado') {
    return jsonResponse({ ok: false, error: 'ya_publicado' }, 409);
  }

  if (!env.GROQ_API_KEY) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }

  try {
    await analizarFotosPendientes(env, obraId, semana);
    const resumen = await agregarAnalisis(env, obraId, semana);

    if (resumen.totalFotos === 0) {
      return jsonResponse({ ok: false, error: 'sin_fotos' }, 400);
    }

    const redaccion = await redactarInforme(env, {
      obra: { titulo: obra.titulo, tipo_obra: obra.tipo_obra, referencia: obra.referencia },
      semana,
      fases_con_actividad: resumen.fasesConActividad,
      incidencias: resumen.incidencias,
      anomalias_de_alcance: resumen.anomalias,
      avance_estimado_pct: resumen.avanceEstimado,
    });
    if (!redaccion.ok) {
      return jsonResponse({ ok: false, error: 'redaccion_fallida', detail: redaccion.error }, 200);
    }

    const traduccion = await traducirTexto(env, redaccion.texto, obra.cliente_idioma);
    const textoIdiomaCliente = traduccion.ok ? traduccion.texto : null;

    let informeId;
    if (existente) {
      informeId = existente.id;
      await env.DB
        .prepare(
          `UPDATE informes SET pct_avance_estimado = ?, texto_es = ?, texto_idioma_cliente = ?, estado = 'borrador', generado_en = datetime('now')
           WHERE id = ?`
        )
        .bind(resumen.avanceEstimado, redaccion.texto, textoIdiomaCliente, informeId)
        .run();
    } else {
      const insert = await env.DB
        .prepare(
          `INSERT INTO informes (obra_id, semana, pct_avance_estimado, texto_es, texto_idioma_cliente, estado)
           VALUES (?, ?, ?, ?, ?, 'borrador')`
        )
        .bind(obraId, semana, resumen.avanceEstimado, redaccion.texto, textoIdiomaCliente)
        .run();
      informeId = insert.meta.last_row_id;
    }

    return jsonResponse(
      {
        ok: true,
        informe_id: informeId,
        texto_es: redaccion.texto,
        texto_idioma_cliente: textoIdiomaCliente,
        resumen,
      },
      200
    );
  } catch (err) {
    return jsonResponse({ ok: false, error: 'error_generando_informe', detail: String(err && err.message || err) }, 200);
  }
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

  if (semana) {
    const informe = await env.DB
      .prepare('SELECT * FROM informes WHERE obra_id = ? AND semana = ?')
      .bind(obraId, semana)
      .first();
    if (!informe) return jsonResponse({ ok: false, error: 'not_found' }, 404);

    const { results: fotos } = await env.DB
      .prepare(
        `SELECT f.id, f.r2_key, fa.fase_detectada, fa.estancia, fa.hay_personas, fa.apta_para_cliente,
                fa.incluir_en_informe, fa.descripcion_breve, fa.confianza
         FROM fotos f LEFT JOIN foto_analisis fa ON fa.foto_id = f.id
         WHERE f.obra_id = ? AND f.semana = ?`
      )
      .bind(obraId, semana)
      .all();

    const resumen = await agregarAnalisis(env, obraId, semana);
    return jsonResponse({ ok: true, informe, fotos: fotos || [], resumen }, 200);
  }

  const { results } = await env.DB
    .prepare('SELECT * FROM informes WHERE obra_id = ? ORDER BY semana DESC')
    .bind(obraId)
    .all();
  return jsonResponse({ ok: true, informes: results || [] }, 200);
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
  const informeId = Number(data.informe_id);
  if (!Number.isInteger(informeId)) {
    return jsonResponse({ ok: false, error: 'invalid_informe_id' }, 400);
  }

  if (data.estado !== undefined && data.estado !== 'publicado' && data.estado !== 'borrador') {
    return jsonResponse({ ok: false, error: 'invalid_estado' }, 400);
  }

  if (data.estado === 'publicado') {
    const informe = await env.DB
      .prepare('SELECT * FROM informes WHERE id = ? AND obra_id = ?')
      .bind(informeId, obraId)
      .first();
    if (!informe) return jsonResponse({ ok: false, error: 'not_found' }, 404);

    const generadoEn = new Date(informe.generado_en.replace(' ', 'T') + 'Z').getTime();
    const minutosRevision = Math.max(0, Math.round(((Date.now() - generadoEn) / 60000) * 10) / 10);

    await env.DB
      .prepare(
        `UPDATE informes SET
           texto_es = COALESCE(?, texto_es),
           texto_idioma_cliente = COALESCE(?, texto_idioma_cliente),
           estado = 'publicado',
           pct_avance_confirmado = ?,
           revisado_por = 'admin',
           revisado_en = datetime('now'),
           minutos_revision = ?
         WHERE id = ?`
      )
      .bind(data.texto_es ?? null, data.texto_idioma_cliente ?? null, informe.pct_avance_estimado, minutosRevision, informeId)
      .run();

    return jsonResponse({ ok: true, minutos_revision: minutosRevision }, 200);
  }

  const result = await env.DB
    .prepare(
      `UPDATE informes SET
         texto_es = COALESCE(?, texto_es),
         texto_idioma_cliente = COALESCE(?, texto_idioma_cliente)
       WHERE id = ? AND obra_id = ?`
    )
    .bind(data.texto_es ?? null, data.texto_idioma_cliente ?? null, informeId, obraId)
    .run();

  if (result.meta.changes === 0) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }
  return jsonResponse({ ok: true }, 200);
}
