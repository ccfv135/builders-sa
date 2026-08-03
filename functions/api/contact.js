const REQUIRED_FIELDS = ['nombre', 'telefono', 'cp', 'tipo_obra'];

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function verifyTurnstile(token, secret, ip) {
  if (!secret) return { ok: true, skipped: true };
  if (!token) return { ok: false };
  const form = new FormData();
  form.append('secret', secret);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
  const data = await res.json();
  return { ok: !!data.success };
}

export async function onRequestPost({ request, env }) {
  let data;
  try {
    const form = await request.formData();
    data = Object.fromEntries(form.entries());
  } catch {
    return jsonResponse({ ok: false, error: 'invalid_body' }, 400);
  }

  // Honeypot: if filled, silently report success without sending anything.
  if (data.empresa_web) {
    return jsonResponse({ ok: true }, 200);
  }

  for (const field of REQUIRED_FIELDS) {
    if (!data[field] || !String(data[field]).trim()) {
      return jsonResponse({ ok: false, error: 'missing_field', field }, 400);
    }
  }

  const ip = request.headers.get('CF-Connecting-IP');
  const turnstile = await verifyTurnstile(data['cf-turnstile-response'], env.TURNSTILE_SECRET_KEY, ip);
  if (!turnstile.ok) {
    return jsonResponse({ ok: false, error: 'turnstile_failed' }, 400);
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    // Not configured yet — fail loudly instead of pretending the lead was captured.
    return jsonResponse({ ok: false, error: 'not_configured' }, 503);
  }

  const summary = `
Nueva solicitud de presupuesto — S&A The Builders

Nombre: ${data.nombre}
Teléfono: ${data.telefono}
Email: ${data.email || '(no indicado)'}
Código postal: ${data.cp}
Tipo de obra: ${data.tipo_obra}
Presupuesto orientativo: ${data.presupuesto || '(no indicado)'}
Mensaje: ${data.mensaje || '(sin mensaje)'}
IP: ${ip || '(desconocida)'}
`.trim();

  const emailRes = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: env.CONTACT_FROM_EMAIL || 'formulario@builders-sa.com',
      to: env.CONTACT_TO_EMAIL,
      reply_to: data.email || undefined,
      subject: `Nueva solicitud — ${data.tipo_obra} (${data.cp})`,
      text: summary,
    }),
  });

  if (!emailRes.ok) {
    return jsonResponse({ ok: false, error: 'send_failed' }, 502);
  }

  return jsonResponse({ ok: true }, 200);
}

export async function onRequestGet() {
  return jsonResponse({ ok: false, error: 'method_not_allowed' }, 405);
}
