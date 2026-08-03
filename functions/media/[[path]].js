import { checkAdminAuth } from '../lib/admin-auth.js';

// Sirve fotos de obra desde R2 usando el propio r2_key como ruta (ya contiene un UUID,
// no es adivinable). El admin (con Bearer token) ve cualquier foto de la obra, incluidas
// las aún no decididas o excluidas; el acceso público (portal del cliente, sin token) solo
// puede ver fotos ya marcadas incluir_en_informe=1 — comprobado siempre en servidor,
// nunca solo confiando en qué fotos lista el HTML.
export async function onRequestGet({ request, env, params }) {
  const path = Array.isArray(params.path) ? params.path.join('/') : params.path;
  if (!path || !path.startsWith('obras/')) {
    return new Response('Not found', { status: 404 });
  }
  if (!env.DB || !env.PHOTOS) {
    return new Response('Not found', { status: 404 });
  }

  if (!checkAdminAuth(request, env)) {
    const foto = await env.DB
      .prepare(
        `SELECT f.id FROM fotos f JOIN foto_analisis fa ON fa.foto_id = f.id
         WHERE f.r2_key = ? AND fa.incluir_en_informe = 1`
      )
      .bind(path)
      .first();
    if (!foto) return new Response('Not found', { status: 404 });
  }

  const obj = await env.PHOTOS.get(path);
  if (!obj) return new Response('Not found', { status: 404 });

  return new Response(obj.body, {
    headers: {
      'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}
