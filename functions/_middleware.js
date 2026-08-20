// Middleware global de Pages Functions.
//
// Redirección www → apex con 301. La regla equivalente en _redirects es
// inválida para Cloudflare Pages (no admite URLs absolutas como origen),
// así que sin esto www.builders-sa.com sirve el sitio duplicado con 200,
// que es contenido duplicado de cara a Google (brief §9, §13: canónica
// única en el apex).
export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.builders-sa.com') {
    url.hostname = 'builders-sa.com';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
