import { getObraByToken, getObraFases, getPartidas, getInformes, getFotosPublicadas, getDocumentos, getMensajes } from '../lib/portal.js';
import { renderPortalPage, renderNotFound } from '../lib/portal-render.js';

export async function onRequestGet({ params, env }) {
  const token = params.token;

  if (!env.DB) {
    return new Response('Portal no configurado.', { status: 503 });
  }

  const obra = await getObraByToken(env.DB, token);
  if (!obra) {
    return new Response(renderNotFound('es'), {
      status: 404,
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  }

  const [fases, partidas, informes, fotos, documentos, mensajes] = await Promise.all([
    getObraFases(env.DB, obra.id),
    getPartidas(env.DB, obra.id),
    getInformes(env.DB, obra.id),
    getFotosPublicadas(env.DB, obra.id),
    getDocumentos(env.DB, obra.id),
    getMensajes(env.DB, obra.id),
  ]);

  const html = renderPortalPage({ obra, fases, partidas, informes, fotos, documentos, mensajes });
  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
