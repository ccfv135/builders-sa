import { detectMime, stripMetadata } from '../lib/media.js';
import { analizarEstancia } from '../lib/vision.js';
import { getCatalogoPrecios, calcularEstimacion } from '../lib/estimador-precios.js';

const MAX_BYTES = 12 * 1024 * 1024;
const MAX_FOTOS = 6;
const EXT_BY_MIME = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const TIPOS_VALIDOS = ['integral', 'obra_nueva', 'cocina', 'bano', 'exterior', 'piscina'];
const CALIDADES_VALIDAS = ['basica', 'media', 'premium'];
const LIMITE_DIARIO_IP = 5;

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
  const key = `estimador_rl:${ip}`;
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

  const tipoObra = (formData.get('tipo_obra') || '').toString().trim();
  const m2 = Number(formData.get('m2'));
  const cp = (formData.get('cp') || '').toString().trim().slice(0, 10);
  const calidad = (formData.get('calidad') || '').toString().trim();

  if (!TIPOS_VALIDOS.includes(tipoObra)) {
    return jsonResponse({ ok: false, error: 'invalid_tipo_obra', valid: TIPOS_VALIDOS }, 400);
  }
  if (!Number.isFinite(m2) || m2 <= 0 || m2 > 2000) {
    return jsonResponse({ ok: false, error: 'invalid_m2' }, 400);
  }
  if (!CALIDADES_VALIDAS.includes(calidad)) {
    return jsonResponse({ ok: false, error: 'invalid_calidad', valid: CALIDADES_VALIDAS }, 400);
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
  const analisisFotos = [];
  const avisos = new Set();

  // Preparar (validar, limpiar EXIF, subir a R2) es rápido y va secuencial.
  // El análisis por IA es lo lento (Groq) y va en paralelo para no acumular
  // latencia foto a foto y arriesgar un 524 en el proxy de Cloudflare.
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
    const r2Key = `estimaciones/${sesion}/${crypto.randomUUID()}.${ext}`;
    await env.PHOTOS.put(r2Key, cleaned, { httpMetadata: { contentType: mime } });
    fotosGuardadas.push(r2Key);
    listasParaAnalizar.push({ cleaned, mime });
  }

  const resultados = await Promise.all(
    listasParaAnalizar.map(({ cleaned, mime }) => analizarEstancia(env, cleaned, mime))
  );
  for (const resultado of resultados) {
    if (resultado.ok) {
      analisisFotos.push(resultado.analisis);
      for (const a of resultado.analisis.avisos || []) avisos.add(a);
    }
  }

  if (analisisFotos.length === 0) {
    return jsonResponse({ ok: false, error: 'no_valid_photos' }, 400);
  }

  const catalogoPrecios = await getCatalogoPrecios(env.DB);
  const estimacion = calcularEstimacion({ catalogoPrecios, tipoObra, m2, calidad, analisisFotos });
  if (!estimacion) {
    return jsonResponse({ ok: false, error: 'tipo_obra_sin_precio' }, 500);
  }

  const confianzaMedia =
    analisisFotos.reduce((sum, a) => sum + (a.confianza || 0), 0) / analisisFotos.length;
  if (confianzaMedia < 0.5) avisos.add('confianza_baja');

  const resultadoJson = { ...estimacion, avisos: [...avisos], confianza_media: confianzaMedia };

  await env.DB.prepare(
    `INSERT INTO estimaciones (sesion, tipo_obra, m2_declarados, calidad, fotos_json, resultado_json, rango_min, rango_max, email)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, NULL)`
  )
    .bind(sesion, tipoObra, m2, calidad, JSON.stringify(fotosGuardadas), JSON.stringify(resultadoJson), estimacion.rango_min, estimacion.rango_max)
    .run();

  return jsonResponse(
    {
      ok: true,
      sesion,
      rango_min: estimacion.rango_min,
      rango_max: estimacion.rango_max,
      plazo_semanas_min: estimacion.plazo_semanas_min,
      plazo_semanas_max: estimacion.plazo_semanas_max,
      alcance_detectado: estimacion.alcance_detectado,
      avisos: [...avisos],
      cp,
    },
    201
  );
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}
