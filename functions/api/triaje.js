import { detectMime, stripMetadata } from '../lib/media.js';
import { analizarPatologia } from '../lib/vision.js';
import { SERVICIO_POR_FAMILIA } from '../lib/prompts/triaje.v1.js';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_FOTOS = 2;
const EXT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const LIMITE_DIARIO_IP = 5;
const UMBRAL_CONFIANZA = 0.6;
const SEVERIDADES_QUE_REQUIEREN_INSPECCION = ['grave', 'requiere_inspeccion_urgente'];

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

async function verifyTurnstile(token, secret, ip) {
  if (!secret) return { ok: true, skipped: true };
  if (!token) return { ok: false };
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const data = await res.json();
  return { ok: !!data.success };
}

async function checkRateLimit(env, ip) {
  if (!env.PORTAL_TOKENS || !ip) return true;
  const key = `triaje_rl:${ip}`;
  const count = parseInt((await env.PORTAL_TOKENS.get(key)) || '0', 10);
  if (count >= LIMITE_DIARIO_IP) return false;
  await env.PORTAL_TOKENS.put(key, String(count + 1), { expirationTtl: 86400 });
  return true;
}

export async function onRequestPost({ request, env }) {
  if (!env.DB || !env.PHOTOS) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }
  if (!env.GROQ_API_KEY) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }

  const ip = request.headers.get('CF-Connecting-IP');
  const allowed = await checkRateLimit(env, ip);
  if (!allowed) {
    return jsonResponse({ ok: false, error: 'rate_limited' }, 429);
  }

  let formData;
  try {
    formData = await request.formData();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }

  const turnstile = await verifyTurnstile(formData.get('cf-turnstile-response'), env.TURNSTILE_SECRET_KEY, ip);
  if (!turnstile.ok) {
    return jsonResponse({ ok: false, error: 'turnstile_failed' }, 400);
  }

  const files = formData.getAll('fotos').filter(f => f && typeof f === 'object' && 'arrayBuffer' in f && f.size > 0);
  if (files.length === 0) {
    return jsonResponse({ ok: false, error: 'no_files' }, 400);
  }
  if (files.length > MAX_FOTOS) {
    return jsonResponse({ ok: false, error: 'too_many_files', max: MAX_FOTOS }, 400);
  }

  const sesion = crypto.randomUUID();
  const fotosGuardadas = [];
  const avisos = new Set();

  const listasParaAnalizar = [];
  for (const file of files) {
    if (file.size > MAX_BYTES) {
      avisos.add('foto_demasiado_grande');
      continue;
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mime = detectMime(bytes);
    if (!mime) {
      avisos.add('formato_no_soportado');
      continue;
    }
    let cleaned;
    try {
      cleaned = stripMetadata(bytes, mime);
    } catch {
      avisos.add('foto_corrupta');
      continue;
    }

    const ext = EXT_BY_MIME[mime];
    const r2Key = `patologias/${sesion}/${crypto.randomUUID()}.${ext}`;
    await env.PHOTOS.put(r2Key, cleaned, { httpMetadata: { contentType: mime } });
    fotosGuardadas.push(r2Key);
    listasParaAnalizar.push({ cleaned, mime });
  }

  if (listasParaAnalizar.length === 0) {
    return jsonResponse({ ok: false, error: 'no_valid_photos' }, 400);
  }

  const resultadosAnalisis = (
    await Promise.all(listasParaAnalizar.map(({ cleaned, mime }) => analizarPatologia(env, cleaned, mime)))
  )
    .filter(r => r.ok)
    .map(r => r.analisis);

  if (resultadosAnalisis.length === 0) {
    return jsonResponse({ ok: false, error: 'no_valid_photos' }, 400);
  }

  // Con más de una foto de la misma incidencia, nos quedamos con la lectura de mayor confianza.
  const analisis = resultadosAnalisis.reduce((mejor, actual) =>
    (actual.confianza || 0) > (mejor.confianza || 0) ? actual : mejor
  );

  const orientacionFiable = analisis.confianza >= UMBRAL_CONFIANZA && Boolean(analisis.familia);
  const requiereInspeccionEspecializada =
    orientacionFiable &&
    (SEVERIDADES_QUE_REQUIEREN_INSPECCION.includes(analisis.severidad) || analisis.requiere_tecnico_titulado);

  const servicioRecomendado = orientacionFiable ? SERVICIO_POR_FAMILIA[analisis.familia] || null : null;

  const resultadoJson = {
    ...analisis,
    orientacion_fiable: orientacionFiable,
    requiere_inspeccion_especializada: requiereInspeccionEspecializada,
    servicio_recomendado: servicioRecomendado,
  };

  await env.DB.prepare(
    `INSERT INTO patologias (sesion, foto_r2_key, tipo_detectado, severidad, urgencia, servicio_recomendado, confianza, resultado_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      sesion,
      fotosGuardadas[0] || null,
      orientacionFiable ? analisis.familia : null,
      orientacionFiable ? analisis.severidad : null,
      orientacionFiable ? analisis.urgencia : null,
      servicioRecomendado,
      analisis.confianza,
      JSON.stringify(resultadoJson)
    )
    .run();

  return jsonResponse(
    {
      ok: true,
      sesion,
      orientacion_fiable: orientacionFiable,
      familia: orientacionFiable ? analisis.familia : null,
      clase_probable: orientacionFiable ? analisis.clase_probable : null,
      severidad: orientacionFiable ? analisis.severidad : null,
      urgencia: orientacionFiable ? analisis.urgencia : null,
      riesgo_de_agravamiento: orientacionFiable ? analisis.riesgo_de_agravamiento : null,
      explicacion_cliente: orientacionFiable ? analisis.explicacion_cliente : null,
      que_fotografiar_ademas: analisis.que_fotografiar_ademas || [],
      requiere_inspeccion_especializada: requiereInspeccionEspecializada,
      servicio_recomendado: servicioRecomendado,
      avisos: [...avisos],
    },
    201
  );
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}
