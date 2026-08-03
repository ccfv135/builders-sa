function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const TIPO_OBRA_LABEL = {
  integral: 'Reforma integral',
  obra_nueva: 'Obra nueva / ampliación',
  cocina: 'Cocina',
  bano: 'Baño',
  exterior: 'Exteriores / terraza',
  piscina: 'Piscina',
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

  const estimacion = await env.DB.prepare('SELECT * FROM estimaciones WHERE sesion = ?').bind(sesion).first();
  if (!estimacion) {
    return jsonResponse({ ok: false, error: 'not_found' }, 404);
  }

  await env.DB
    .prepare('UPDATE estimaciones SET email = ?, convertido_en_lead = 1 WHERE sesion = ?')
    .bind(email, sesion)
    .run();

  if (env.RESEND_API_KEY && env.CONTACT_TO_EMAIL) {
    const resultado = JSON.parse(estimacion.resultado_json || '{}');
    const tipoLabel = TIPO_OBRA_LABEL[estimacion.tipo_obra] || estimacion.tipo_obra;
    const alcance = resultado.alcance_detectado || {};

    const resumen = `
Nuevo lead del Estimador Visual — S&A The Builders

Nombre: ${nombre || '(no indicado)'}
Email: ${email}
Teléfono: ${telefono || '(no indicado)'}
Tipo de obra: ${tipoLabel}
Metros cuadrados: ${estimacion.m2_declarados}
Calidad: ${estimacion.calidad}
Estimación orientativa: ${estimacion.rango_min}€ – ${estimacion.rango_max}€

Elementos a retirar detectados: ${(alcance.elementos_a_retirar || []).join(', ') || '(ninguno)'}
Instalaciones a renovar detectadas: ${(alcance.instalaciones_a_renovar || []).join(', ') || '(ninguna)'}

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
          subject: `Nuevo lead — Estimador Visual (${tipoLabel})`,
          text: resumen,
        }),
      });
    } catch {
      // No bloquear la respuesta al usuario si el email de aviso falla.
    }

    try {
      await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: env.CONTACT_FROM_EMAIL || 'formulario@builders-sa.com',
          to: email,
          subject: 'Tu estimación orientativa — S&A The Builders',
          text: `Hola${nombre ? ' ' + nombre : ''},

Gracias por usar el estimador visual de S&A The Builders. Esto es lo que hemos calculado a partir de tus fotos:

Tipo de obra: ${tipoLabel}
Estimación orientativa: ${estimacion.rango_min}€ – ${estimacion.rango_max}€

Esta cifra es orientativa, no un presupuesto cerrado: el precio real y definitivo sale de una visita técnica gratuita, sin compromiso.

Reserva tu visita técnica: https://cal.com/christian-fajardo-hpgodv
O escríbenos por WhatsApp: https://wa.me/34604428293

Un saludo,
S&A The Builders`,
        }),
      });
    } catch {
      // Igual: no bloquear si falla el email al lead, el aviso a Christian ya se intentó arriba.
    }
  }

  return jsonResponse({ ok: true }, 200);
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}
