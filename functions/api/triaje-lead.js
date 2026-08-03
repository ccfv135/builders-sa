function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const FAMILIA_LABEL = {
  humedades: 'Humedades',
  fisuras_y_grietas: 'Fisuras y grietas',
  fachada: 'Fachada',
  cubierta_y_terraza: 'Cubierta y terraza',
  piscina: 'Piscina',
  carpinteria: 'Carpintería',
};

export async function onRequestPost({ request, env }) {
  if (!env.DB) {
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }

  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }

  const sesion = (data.sesion || '').toString().trim();
  const email = (data.email || '').toString().trim();
  const nombre = (data.nombre || '').toString().trim().slice(0, 200);
  const telefono = (data.telefono || '').toString().trim().slice(0, 40);

  if (!sesion) {
    return jsonResponse({ ok: false, error: 'missing_sesion' }, 400);
  }
  if (!EMAIL_RE.test(email)) {
    return jsonResponse({ ok: false, error: 'invalid_email' }, 400);
  }

  const patologia = await env.DB.prepare('SELECT * FROM patologias WHERE sesion = ?').bind(sesion).first();
  if (!patologia) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }

  await env.DB
    .prepare('UPDATE patologias SET email = ?, convertido_en_lead = 1 WHERE sesion = ?')
    .bind(email, sesion)
    .run();

  if (env.RESEND_API_KEY && env.CONTACT_TO_EMAIL) {
    const resultado = JSON.parse(patologia.resultado_json || '{}');
    const familiaLabel = FAMILIA_LABEL[patologia.tipo_detectado] || patologia.tipo_detectado || '(sin orientación fiable)';
    const urgente = resultado.requiere_inspeccion_especializada ? ' — REQUIERE INSPECCIÓN ESPECIALIZADA' : '';

    const resumen = `
Nuevo lead del Triaje de Patologías — S&A The Builders${urgente}

Nombre: ${nombre || '(no indicado)'}
Email: ${email}
Teléfono: ${telefono || '(no indicado)'}
Familia detectada: ${familiaLabel}
Clase probable: ${resultado.clase_probable || '(sin orientación fiable, confianza baja)'}
Severidad: ${patologia.severidad || '—'}
Urgencia: ${patologia.urgencia || '—'}
Requiere técnico titulado: ${resultado.requiere_tecnico_titulado ? 'Sí' : 'No'}

Sesión: ${sesion}
`.trim();

    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.CONTACT_FROM_EMAIL || 'formulario@builders-sa.com',
          to: env.CONTACT_TO_EMAIL,
          reply_to: email,
          subject: `Nuevo lead — Triaje de Patologías (${familiaLabel})${urgente}`,
          text: resumen,
        }),
      });
    } catch {
      // No bloquear la respuesta si el aviso interno falla.
    }

    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.CONTACT_FROM_EMAIL || 'formulario@builders-sa.com',
          to: email,
          subject: 'Tu orientación de triaje — S&A The Builders',
          text: `Hola${nombre ? ' ' + nombre : ''},

Gracias por usar el triaje de patologías de S&A The Builders. Recuerda: esto es una orientación a partir de una foto, no un diagnóstico. Para confirmarlo hace falta ver la obra en persona.

${resultado.explicacion_cliente || ''}

Reserva tu visita técnica gratuita: https://cal.com/christian-fajardo-hpgodv
O escríbenos por WhatsApp: https://wa.me/34604428293

Un saludo,
S&A The Builders`,
        }),
      });
    } catch {
      // Igual: no bloquear si falla el email al lead.
    }
  }

  return jsonResponse({ ok: true }, 200);
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}
