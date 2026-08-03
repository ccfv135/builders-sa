// Redirección de idioma. Se carga de forma síncrona y lo antes posible en
// <head> para decidir antes de pintar nada. En la primera visita al raíz ("/")
// detecta el idioma del dispositivo (inglés si no está entre los soportados).
// A partir de ahí recuerda la elección del cliente en una cookie y, en
// cualquier página del sitio que incluya este script, lo lleva a la versión
// equivalente en su idioma si no coincide con la de la página actual.
(function () {
  var SUPPORTED = ['es', 'en', 'de', 'nl', 'sv', 'fr', 'ru'];
  var COOKIE_NAME = 'builders_lang';
  var pageLang = document.documentElement.lang || 'es';
  var path = window.location.pathname;

  function getCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function setCookie(name, value) {
    document.cookie = name + '=' + encodeURIComponent(value) + '; path=/; max-age=' + (60 * 60 * 24 * 365) + '; SameSite=Lax';
  }
  // Ruta sin el prefijo de idioma actual, para poder reconstruirla en otro idioma.
  function canonicalPath() {
    var m = path.match(/^\/(en|de|nl|sv|fr|ru)(\/.*|$)/);
    var suffix = m ? m[2] : path;
    return suffix && suffix.charAt(0) === '/' ? suffix : '/' + (suffix || '');
  }
  function urlForLang(lang) {
    var suffix = canonicalPath();
    return lang === 'es' ? suffix : '/' + lang + suffix;
  }

  var stored = getCookie(COOKIE_NAME);

  if (!stored) {
    if (pageLang === 'es' && path === '/') {
      var browserLang = ((navigator.language || navigator.userLanguage || 'en').split('-')[0] || 'en').toLowerCase();
      var target = SUPPORTED.indexOf(browserLang) !== -1 ? browserLang : 'en';
      setCookie(COOKIE_NAME, target);
      if (target !== 'es') {
        window.location.replace(urlForLang(target));
      }
    } else {
      // Visita directa a una página concreta (enlace/marcador/buscador): se respeta.
      setCookie(COOKIE_NAME, pageLang);
    }
    return;
  }

  if (stored !== pageLang) {
    window.location.replace(urlForLang(stored));
  }
})();
