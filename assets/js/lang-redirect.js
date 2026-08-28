// Idioma del cliente. Se carga de forma síncrona y lo antes posible en <head>.
//
// - Nunca se redirige automáticamente por detección de idioma. Si el idioma
//   preferido del navegador (navigator.languages) está soportado y no
//   coincide con el de la página actual, se muestra una barra discreta con
//   enlace a la versión equivalente de la página actual (no a la home) y
//   una X para descartarla. El descarte se recuerda 90 días (localStorage).
// - Solo se guarda una preferencia de idioma (cookie builders_lang, 1 año)
//   cuando el cliente elige explícitamente: pulsando el selector de idioma
//   o el botón de la barra de sugerencia.
// - Una vez guardada esa preferencia, si el cliente llega a una página en
//   otro idioma, se le lleva a la versión equivalente en su idioma elegido.
(function () {
  var SUPPORTED = ['es', 'en', 'de', 'nl', 'sv', 'fr', 'ru', 'uk'];
  var COOKIE_NAME = 'builders_lang';
  var DISMISS_KEY = 'builders_lang_suggest_dismissed';
  var DISMISS_DAYS = 90;
  var pageLang = document.documentElement.lang || 'es';
  var path = window.location.pathname;

  // Páginas cuyo slug cambia por idioma (no solo el prefijo), como la
  // landing "Reformar sin estar en España" / "Renovating from Abroad".
  // La lógica genérica de abajo asume que el slug es el mismo en todos los
  // idiomas; estas parejas necesitan su propio mapa explícito.
  var SLUG_OVERRIDES = [
    { es: '/reformar-sin-estar-en-espana/', en: '/renovating-from-abroad/', uk: '/remont-na-vidstani/' },
    { es: '/guias/', en: '/guides/' },
    { es: '/guias/cuanto-cuesta-una-reforma-en-torrevieja/', en: '/guides/renovation-costs-torrevieja/' },
    { es: '/guias/cuanto-cuesta-reformar-un-bano/', en: '/guides/bathroom-renovation-cost-torrevieja/' },
    { es: '/guias/ampliar-o-construir-en-torrevieja/', en: '/guides/building-and-extending-torrevieja/' },
    { es: '/guias/rehabilitacion-de-fachada-e-ite/', en: '/guides/facade-renovation-ite-costa-blanca/' },
    { es: '/reformas-en-torrevieja/', en: '/renovation-company-torrevieja/' },
    { es: '/guias/piscinas-en-torrevieja-construccion-y-reforma/', en: '/guides/pool-construction-renovation-torrevieja/' },
    { es: '/guias/renovar-instalaciones-electricas-y-fontaneria/', en: '/guides/renewing-electrics-and-plumbing-costa-blanca/' },
    { es: '/guias/reformar-vivienda-de-alquiler-entre-temporadas/', en: '/guides/renovating-rental-property-off-season/' },
    { es: '/guias/cuanto-cuesta-reformar-una-cocina/', en: '/guides/kitchen-renovation-cost-torrevieja/' },
    { es: '/guias/terrazas-y-solarium-en-torrevieja/', en: '/guides/terrace-and-solarium-torrevieja/' },
    { es: '/guias/licencias-y-tramites-para-reformar/', en: '/guides/building-permits-and-paperwork-torrevieja/' }
  ];
  function slugOverridePath(lang) {
    for (var i = 0; i < SLUG_OVERRIDES.length; i++) {
      var group = SLUG_OVERRIDES[i];
      for (var key in group) {
        var groupPath = key === 'es' ? group[key] : '/' + key + group[key];
        if (path === groupPath) {
          if (!group[lang]) return null;
          return lang === 'es' ? group[lang] : '/' + lang + group[lang];
        }
      }
    }
    return null;
  }

  var BANNER_TEXT = {
    es: { msg: 'Puede que prefieras ver esta web en español.', btn: 'Ver en español', close: 'Cerrar' },
    en: { msg: 'It looks like you might prefer English.', btn: 'View in English', close: 'Close' },
    de: { msg: 'Möchten Sie diese Seite lieber auf Deutsch ansehen?', btn: 'Auf Deutsch ansehen', close: 'Schließen' },
    nl: { msg: 'Wilt u deze website liever in het Nederlands bekijken?', btn: 'Bekijk in het Nederlands', close: 'Sluiten' },
    sv: { msg: 'Vill du hellre se den här webbplatsen på svenska?', btn: 'Visa på svenska', close: 'Stäng' },
    fr: { msg: 'Préférez-vous consulter ce site en français ?', btn: 'Voir en français', close: 'Fermer' },
    ru: { msg: 'Хотите просматривать этот сайт на русском языке?', btn: 'Смотреть на русском', close: 'Закрыть' },
    uk: { msg: 'Можливо, ви хочете переглянути цей сайт українською мовою?', btn: 'Переглянути українською', close: 'Закрити' }
  };

  function getCookie(name) {
    var m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
    return m ? decodeURIComponent(m[1]) : null;
  }
  function setCookie(name, value) {
    document.cookie = name + '=' + encodeURIComponent(value) + '; path=/; max-age=' + (60 * 60 * 24 * 365) + '; SameSite=Lax';
  }
  // Ruta sin el prefijo de idioma actual, para poder reconstruirla en otro idioma.
  function canonicalPath() {
    var m = path.match(/^\/(en|de|nl|sv|fr|ru|uk)(\/.*|$)/);
    var suffix = m ? m[2] : path;
    return suffix && suffix.charAt(0) === '/' ? suffix : '/' + (suffix || '');
  }
  function urlForLang(lang) {
    var override = slugOverridePath(lang);
    if (override) return override;
    var suffix = canonicalPath();
    return lang === 'es' ? suffix : '/' + lang + suffix;
  }
  function isDismissed() {
    try {
      var raw = window.localStorage.getItem(DISMISS_KEY);
      if (!raw) return false;
      var until = parseInt(raw, 10);
      return !isNaN(until) && Date.now() < until;
    } catch (e) {
      return false;
    }
  }
  function dismiss() {
    try {
      window.localStorage.setItem(DISMISS_KEY, String(Date.now() + DISMISS_DAYS * 24 * 60 * 60 * 1000));
    } catch (e) { /* localStorage no disponible: la barra podrá reaparecer, no es crítico */ }
  }
  function preferredSupportedLang() {
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || navigator.userLanguage || 'en'];
    for (var i = 0; i < langs.length; i++) {
      var code = (langs[i].split('-')[0] || '').toLowerCase();
      if (SUPPORTED.indexOf(code) !== -1) return code;
    }
    return null;
  }

  function showSuggestionBanner(target) {
    var t = BANNER_TEXT[target];
    if (!t) return;
    document.addEventListener('DOMContentLoaded', function () {
      var bar = document.createElement('div');
      bar.className = 'lang-suggest-banner';
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', t.btn);

      var msg = document.createElement('p');
      msg.textContent = t.msg;

      var actions = document.createElement('div');
      actions.className = 'lang-suggest-actions';

      var switchBtn = document.createElement('a');
      switchBtn.className = 'lang-suggest-switch';
      switchBtn.href = urlForLang(target);
      switchBtn.textContent = t.btn;
      switchBtn.addEventListener('click', function () {
        setCookie(COOKIE_NAME, target);
      });

      var closeBtn = document.createElement('button');
      closeBtn.type = 'button';
      closeBtn.className = 'lang-suggest-dismiss';
      closeBtn.setAttribute('aria-label', t.close);
      closeBtn.textContent = '×';
      closeBtn.addEventListener('click', function () {
        dismiss();
        bar.remove();
      });

      actions.appendChild(switchBtn);
      actions.appendChild(closeBtn);
      bar.appendChild(msg);
      bar.appendChild(actions);
      document.body.appendChild(bar);
    });
  }

  var stored = getCookie(COOKIE_NAME);

  // Preferencia ya elegida explícitamente: se respeta en todas las páginas.
  if (stored) {
    if (stored !== pageLang) {
      window.location.replace(urlForLang(stored));
    }
    return;
  }

  // Sin preferencia guardada: nunca redirigir. A lo sumo, sugerir.
  if (isDismissed()) return;
  var preferred = preferredSupportedLang();
  if (preferred && preferred !== pageLang) {
    showSuggestionBanner(preferred);
  }
})();
