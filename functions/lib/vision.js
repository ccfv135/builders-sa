// Capa de IA compartida para App 10 (Reporte Automático). Mismo patrón de fetch/auth que functions/api/chat.js.
import { FOTO_ANALISIS_PROMPT, PROMPT_VERSION as ANALISIS_PROMPT_VERSION } from './prompts/foto-analisis.v1.js';
import { INFORME_REDACCION_PROMPT, PROMPT_VERSION as REDACCION_PROMPT_VERSION } from './prompts/informe-redaccion.v1.js';
import { traduccionPrompt, PROMPT_VERSION as TRADUCCION_PROMPT_VERSION } from './prompts/traduccion.v1.js';
import { ESTIMADOR_PROMPT, PROMPT_VERSION as ESTIMADOR_PROMPT_VERSION } from './prompts/estimador.v1.js';
import { TRIAJE_PROMPT, PROMPT_VERSION as TRIAJE_PROMPT_VERSION } from './prompts/triaje.v1.js';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const VISION_MODEL = 'qwen/qwen3.6-27b';
const TEXT_MODEL = 'llama-3.3-70b-versatile';

// $ por 1M tokens (input/output), a 2026-07-27. Solo para trazabilidad del caso de éxito (§8 de la spec) — no es facturación real.
const COSTE_POR_MILLON = {
  'qwen/qwen3.6-27b': { input: 0.6, output: 3.0 },
  'llama-3.3-70b-versatile': { input: 0.59, output: 0.79 },
};

function bytesToBase64(bytes) {
  const CHUNK_SIZE = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += CHUNK_SIZE) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + CHUNK_SIZE));
  }
  return btoa(binary);
}

function estimarCoste(modelo, tokensIn, tokensOut) {
  const tabla = COSTE_POR_MILLON[modelo];
  if (!tabla || !tokensIn) return null;
  return (tokensIn / 1_000_000) * tabla.input + ((tokensOut || 0) / 1_000_000) * tabla.output;
}

async function logInferencia(env, { app, modelo, tokensIn, tokensOut, latenciaMs, validoSchema }) {
  if (!env.DB) return;
  try {
    await env.DB.prepare(
      `INSERT INTO inferencias (app, modelo, tokens_in, tokens_out, coste_estimado, latencia_ms, valido_schema)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(app, modelo, tokensIn || null, tokensOut || null, estimarCoste(modelo, tokensIn, tokensOut), latenciaMs, validoSchema ? 1 : 0)
      .run();
  } catch {
    // La trazabilidad no debe tumbar el flujo principal si falla la escritura.
  }
}

async function llamarGroq(env, { model, messages, maxTokens, temperature, jsonMode }, reintentos429 = 3) {
  const inicio = Date.now();
  const body = { model, max_tokens: maxTokens, temperature, messages };
  if (jsonMode) body.response_format = { type: 'json_object' };

  const res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.GROQ_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const latenciaMs = Date.now() - inicio;

  if (res.status === 429 && reintentos429 > 0) {
    let detail = '';
    try { detail = await res.text(); } catch { /* ignore */ }
    const m = detail.match(/try again in ([\d.]+)s/i);
    const esperaMs = Math.min(m ? Math.ceil(parseFloat(m[1]) * 1000) + 500 : 5000, 20000);
    await new Promise(resolve => setTimeout(resolve, esperaMs));
    return llamarGroq(env, { model, messages, maxTokens, temperature, jsonMode }, reintentos429 - 1);
  }

  if (!res.ok) {
    let detail = '';
    try { detail = (await res.text()).slice(0, 500); } catch { /* ignore */ }
    return { ok: false, error: 'upstream_error', status: res.status, detail, latenciaMs };
  }
  const data = await res.json();
  const texto = data.choices?.[0]?.message?.content || '';
  return {
    ok: true,
    texto,
    tokensIn: data.usage?.prompt_tokens || null,
    tokensOut: data.usage?.completion_tokens || null,
    latenciaMs,
  };
}

const CLAVES_ESPERADAS_ANALISIS = [
  'estancia', 'fase', 'estado_trabajo', 'calidad_foto', 'apta_para_cliente',
  'incidencias_seguridad', 'hay_personas', 'descripcion_breve', 'confianza',
];

function validarAnalisis(json) {
  if (!json || typeof json !== 'object') return false;
  return CLAVES_ESPERADAS_ANALISIS.every(k => k in json);
}

/**
 * Analiza una foto con el modelo de visión de Groq. Nunca lanza: si tras el
 * reintento el JSON no valida, devuelve confianza 0 para que el resto del
 * lote siga procesándose sin bloquearse por una foto mala.
 */
export async function analizarFoto(env, imageBytes, mime) {
  if (!env.GROQ_API_KEY) {
    return { ok: false, error: 'not_configured' };
  }
  const base64 = bytesToBase64(new Uint8Array(imageBytes));
  const imageUrl = `data:${mime};base64,${base64}`;

  const userContent = [
    { type: 'text', text: FOTO_ANALISIS_PROMPT },
    { type: 'image_url', image_url: { url: imageUrl } },
  ];

  let intento = await llamarGroq(env, {
    model: VISION_MODEL,
    messages: [{ role: 'user', content: userContent }],
    maxTokens: 3000,
    temperature: 0.2,
    jsonMode: true,
  });

  let parsed = null;
  let validoSchema = false;
  if (intento.ok) {
    try {
      parsed = JSON.parse(intento.texto);
      validoSchema = validarAnalisis(parsed);
    } catch {
      validoSchema = false;
    }
  }

  if (!validoSchema) {
    // Un reintento con instrucción correctiva antes de rendirse.
    intento = await llamarGroq(env, {
      model: VISION_MODEL,
      messages: [
        { role: 'user', content: userContent },
        {
          role: 'assistant',
          content: intento.ok ? intento.texto : '{}',
        },
        {
          role: 'user',
          content: `Tu respuesta anterior no era un JSON válido con exactamente estas claves: ${CLAVES_ESPERADAS_ANALISIS.join(', ')}. Responde de nuevo solo con el JSON correcto.`,
        },
      ],
      maxTokens: 3000,
      temperature: 0.1,
      jsonMode: true,
    });
    if (intento.ok) {
      try {
        parsed = JSON.parse(intento.texto);
        validoSchema = validarAnalisis(parsed);
      } catch {
        validoSchema = false;
      }
    }
  }

  await logInferencia(env, {
    app: 'reporte_obra_analisis',
    modelo: VISION_MODEL,
    tokensIn: intento.tokensIn,
    tokensOut: intento.tokensOut,
    latenciaMs: intento.latenciaMs,
    validoSchema,
  });

  if (!validoSchema) {
    return {
      ok: true,
      analisis: {
        estancia: null,
        fase: null,
        fase_alternativa: null,
        partidas_visibles: [],
        estado_trabajo: null,
        calidad_score: null,
        apta_para_cliente: false,
        incidencias_seguridad: [],
        hay_personas: true, // ante la duda de un fallo de análisis, se excluye por precaución
        descripcion_breve: null,
        confianza: 0,
        raw_json: intento.ok ? intento.texto : `ERROR upstream status=${intento.status} detail=${intento.detail}`,
      },
      promptVersion: ANALISIS_PROMPT_VERSION,
    };
  }

  return {
    ok: true,
    analisis: {
      estancia: parsed.estancia ?? null,
      fase: parsed.fase ?? null,
      fase_alternativa: parsed.fase_alternativa ?? null,
      partidas_visibles: Array.isArray(parsed.partidas_visibles) ? parsed.partidas_visibles : [],
      estado_trabajo: parsed.estado_trabajo ?? null,
      calidad_score: typeof parsed.calidad_foto === 'number' ? parsed.calidad_foto : null,
      apta_para_cliente: Boolean(parsed.apta_para_cliente),
      incidencias_seguridad: Array.isArray(parsed.incidencias_seguridad) ? parsed.incidencias_seguridad : [],
      hay_personas: Boolean(parsed.hay_personas),
      descripcion_breve: parsed.descripcion_breve ?? null,
      confianza: typeof parsed.confianza === 'number' ? parsed.confianza : 0,
      raw_json: intento.texto,
    },
    promptVersion: ANALISIS_PROMPT_VERSION,
  };
}

/** Redacta el borrador del informe semanal en español a partir del resumen agregado. */
export async function redactarInforme(env, resumenJson) {
  if (!env.GROQ_API_KEY) return { ok: false, error: 'not_configured' };

  const resultado = await llamarGroq(env, {
    model: TEXT_MODEL,
    messages: [
      { role: 'system', content: INFORME_REDACCION_PROMPT },
      { role: 'user', content: JSON.stringify(resumenJson) },
    ],
    maxTokens: 700,
    temperature: 0.5,
  });

  await logInferencia(env, {
    app: 'reporte_obra_redaccion',
    modelo: TEXT_MODEL,
    tokensIn: resultado.tokensIn,
    tokensOut: resultado.tokensOut,
    latenciaMs: resultado.latenciaMs,
    validoSchema: resultado.ok,
  });

  if (!resultado.ok) return { ok: false, error: resultado.error };
  return { ok: true, texto: resultado.texto.trim(), promptVersion: REDACCION_PROMPT_VERSION };
}

/** Traduce el texto ya redactado al idioma del cliente. No llama a Groq si el idioma ya es español. */
export async function traducirTexto(env, texto, idiomaDestino) {
  if (!idiomaDestino || idiomaDestino === 'es') return { ok: true, texto };
  if (!env.GROQ_API_KEY) return { ok: false, error: 'not_configured' };

  const resultado = await llamarGroq(env, {
    model: TEXT_MODEL,
    messages: [
      { role: 'system', content: traduccionPrompt(idiomaDestino) },
      { role: 'user', content: texto },
    ],
    maxTokens: 700,
    temperature: 0.3,
  });

  await logInferencia(env, {
    app: 'reporte_obra_traduccion',
    modelo: TEXT_MODEL,
    tokensIn: resultado.tokensIn,
    tokensOut: resultado.tokensOut,
    latenciaMs: resultado.latenciaMs,
    validoSchema: resultado.ok,
  });

  if (!resultado.ok) return { ok: false, error: resultado.error };
  return { ok: true, texto: resultado.texto.trim(), promptVersion: TRADUCCION_PROMPT_VERSION };
}

const CLAVES_ESPERADAS_ESTIMADOR = [
  'tipo_estancia', 'estado_general', 'elementos_a_retirar', 'instalaciones_visibles_a_renovar',
  'superficie_alicatada_estimada', 'carpinteria', 'complejidad', 'factores_encarecedores',
  'confianza', 'avisos',
];

function validarEstimador(json) {
  if (!json || typeof json !== 'object') return false;
  return CLAVES_ESPERADAS_ESTIMADOR.every(k => k in json);
}

/**
 * Analiza una foto de estancia para App 01 (Estimador Visual). Mismo patrón de
 * reintento/degradación que analizarFoto: nunca lanza, devuelve confianza 0 si
 * el JSON no valida tras el reintento, para que el resto del lote siga.
 */
export async function analizarEstancia(env, imageBytes, mime) {
  if (!env.GROQ_API_KEY) {
    return { ok: false, error: 'not_configured' };
  }
  const base64 = bytesToBase64(new Uint8Array(imageBytes));
  const imageUrl = `data:${mime};base64,${base64}`;

  const userContent = [
    { type: 'text', text: ESTIMADOR_PROMPT },
    { type: 'image_url', image_url: { url: imageUrl } },
  ];

  let intento = await llamarGroq(env, {
    model: VISION_MODEL,
    messages: [{ role: 'user', content: userContent }],
    maxTokens: 3000,
    temperature: 0.2,
    jsonMode: true,
  });

  let parsed = null;
  let validoSchema = false;
  if (intento.ok) {
    try {
      parsed = JSON.parse(intento.texto);
      validoSchema = validarEstimador(parsed);
    } catch {
      validoSchema = false;
    }
  }

  if (!validoSchema) {
    intento = await llamarGroq(env, {
      model: VISION_MODEL,
      messages: [
        { role: 'user', content: userContent },
        { role: 'assistant', content: intento.ok ? intento.texto : '{}' },
        {
          role: 'user',
          content: `Tu respuesta anterior no era un JSON válido con exactamente estas claves: ${CLAVES_ESPERADAS_ESTIMADOR.join(', ')}. Responde de nuevo solo con el JSON correcto.`,
        },
      ],
      maxTokens: 3000,
      temperature: 0.1,
      jsonMode: true,
    });
    if (intento.ok) {
      try {
        parsed = JSON.parse(intento.texto);
        validoSchema = validarEstimador(parsed);
      } catch {
        validoSchema = false;
      }
    }
  }

  await logInferencia(env, {
    app: 'estimador_visual',
    modelo: VISION_MODEL,
    tokensIn: intento.tokensIn,
    tokensOut: intento.tokensOut,
    latenciaMs: intento.latenciaMs,
    validoSchema,
  });

  if (!validoSchema) {
    return {
      ok: true,
      analisis: {
        tipo_estancia: null,
        estado_general: null,
        elementos_a_retirar: [],
        instalaciones_visibles_a_renovar: [],
        superficie_alicatada_estimada: null,
        carpinteria: null,
        complejidad: 3,
        factores_encarecedores: [],
        confianza: 0,
        avisos: ['analisis_fallido'],
      },
      promptVersion: ESTIMADOR_PROMPT_VERSION,
    };
  }

  return {
    ok: true,
    analisis: {
      tipo_estancia: parsed.tipo_estancia ?? null,
      estado_general: parsed.estado_general ?? null,
      elementos_a_retirar: Array.isArray(parsed.elementos_a_retirar) ? parsed.elementos_a_retirar : [],
      instalaciones_visibles_a_renovar: Array.isArray(parsed.instalaciones_visibles_a_renovar) ? parsed.instalaciones_visibles_a_renovar : [],
      superficie_alicatada_estimada: parsed.superficie_alicatada_estimada ?? null,
      carpinteria: parsed.carpinteria ?? null,
      complejidad: typeof parsed.complejidad === 'number' ? parsed.complejidad : 3,
      factores_encarecedores: Array.isArray(parsed.factores_encarecedores) ? parsed.factores_encarecedores : [],
      confianza: typeof parsed.confianza === 'number' ? parsed.confianza : 0,
      avisos: Array.isArray(parsed.avisos) ? parsed.avisos : [],
    },
    promptVersion: ESTIMADOR_PROMPT_VERSION,
  };
}

const CLAVES_ESPERADAS_TRIAJE = [
  'familia', 'clase_probable', 'clases_alternativas', 'confianza', 'severidad', 'urgencia',
  'riesgo_de_agravamiento', 'requiere_tecnico_titulado', 'explicacion_cliente', 'que_fotografiar_ademas',
];

function validarTriaje(json) {
  if (!json || typeof json !== 'object') return false;
  return CLAVES_ESPERADAS_TRIAJE.every(k => k in json);
}

/**
 * Analiza una foto de patología para App 03 (Triaje). Nunca lanza: si el JSON
 * no valida tras el reintento, devuelve confianza 0 (el llamador debe tratar
 * eso como "no se puede orientar con fiabilidad", nunca como un diagnóstico).
 */
export async function analizarPatologia(env, imageBytes, mime) {
  if (!env.GROQ_API_KEY) {
    return { ok: false, error: 'not_configured' };
  }
  const base64 = bytesToBase64(new Uint8Array(imageBytes));
  const imageUrl = `data:${mime};base64,${base64}`;

  const userContent = [
    { type: 'text', text: TRIAJE_PROMPT },
    { type: 'image_url', image_url: { url: imageUrl } },
  ];

  let intento = await llamarGroq(env, {
    model: VISION_MODEL,
    messages: [{ role: 'user', content: userContent }],
    maxTokens: 3000,
    temperature: 0.15,
    jsonMode: true,
  });

  let parsed = null;
  let validoSchema = false;
  if (intento.ok) {
    try {
      parsed = JSON.parse(intento.texto);
      validoSchema = validarTriaje(parsed);
    } catch {
      validoSchema = false;
    }
  }

  if (!validoSchema) {
    intento = await llamarGroq(env, {
      model: VISION_MODEL,
      messages: [
        { role: 'user', content: userContent },
        { role: 'assistant', content: intento.ok ? intento.texto : '{}' },
        {
          role: 'user',
          content: `Tu respuesta anterior no era un JSON válido con exactamente estas claves: ${CLAVES_ESPERADAS_TRIAJE.join(', ')}. Responde de nuevo solo con el JSON correcto.`,
        },
      ],
      maxTokens: 3000,
      temperature: 0.1,
      jsonMode: true,
    });
    if (intento.ok) {
      try {
        parsed = JSON.parse(intento.texto);
        validoSchema = validarTriaje(parsed);
      } catch {
        validoSchema = false;
      }
    }
  }

  await logInferencia(env, {
    app: 'triaje_patologias',
    modelo: VISION_MODEL,
    tokensIn: intento.tokensIn,
    tokensOut: intento.tokensOut,
    latenciaMs: intento.latenciaMs,
    validoSchema,
  });

  if (!validoSchema) {
    return {
      ok: true,
      analisis: {
        familia: null,
        clase_probable: null,
        clases_alternativas: [],
        confianza: 0,
        severidad: null,
        urgencia: null,
        riesgo_de_agravamiento: null,
        requiere_tecnico_titulado: true,
        explicacion_cliente: null,
        que_fotografiar_ademas: [],
      },
      promptVersion: TRIAJE_PROMPT_VERSION,
    };
  }

  return {
    ok: true,
    analisis: {
      familia: parsed.familia ?? null,
      clase_probable: parsed.clase_probable ?? null,
      clases_alternativas: Array.isArray(parsed.clases_alternativas) ? parsed.clases_alternativas : [],
      confianza: typeof parsed.confianza === 'number' ? parsed.confianza : 0,
      severidad: parsed.severidad ?? null,
      urgencia: parsed.urgencia ?? null,
      riesgo_de_agravamiento: parsed.riesgo_de_agravamiento ?? null,
      requiere_tecnico_titulado: Boolean(parsed.requiere_tecnico_titulado),
      explicacion_cliente: parsed.explicacion_cliente ?? null,
      que_fotografiar_ademas: Array.isArray(parsed.que_fotografiar_ademas) ? parsed.que_fotografiar_ademas : [],
    },
    promptVersion: TRIAJE_PROMPT_VERSION,
  };
}
