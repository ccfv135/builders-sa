// Idioma del cliente. Se carga de forma síncrona y lo antes posible en <head>
// para decidir antes de pintar nada.
//
// - Primera visita a la raíz ("/"): NUNCA se redirige automáticamente. Si el
//   idioma del dispositivo coincide con uno soportado distinto del español,
//   se muestra un banner descartable sugiriendo cambiar de idioma.
// - Primera visita directa a una página concreta (enlace, marcador,
//   buscador): se respeta sin más, y se recuerda esa elección.
// - Visitas siguientes: si el idioma guardado no coincide con el de la
//   página actual, se lleva al cliente a la versión equivalente en su
//   idioma (esto sí es una redirección, pero solo ocurre una vez que el
//   cliente ya ha elegido idioma explícitamente, en esta visita o en una
//   anterior).
(function () {
  var SUPPORTED = ['es', 'en', 'de', 'nl', 'sv', 'fr', 'ru'];
  var COOKIE_NAME = 'builders_lang';
  var pageLang = document.documentElement.lang || 'es';
  var path = window.location.pathname;

  var BANNER_TEXT = {
    en: { msg: 'It looks like you might prefer English.', btn: 'View in English', close: 'Close' },
    de: { msg: 'Möchten Sie diese Seite lieber auf Deutsch ansehen?', btn: 'Auf Deutsch ansehen', close: 'Schließen' },
    nl: { msg: 'Wilt u deze website liever in het Nederlands bekijken?', btn: 'Bekijk in het Nederlands', close: 'Sluiten' },
    sv: { msg: 'Vill du hellre se den här webbplatsen på svenska?', btn: 'Visa på svenska', close: 'Stäng' },
    fr: { msg: 'Préférez-vous consulter ce site en français ?', btn: 'Voir en français', close: 'Fermer' },
    ru: { msg: 'Хотите просматривать этот сайт на русском языке?', btn: 'Смотреть на русском', close: 'Закрыть' }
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
    var m = path.match(/^\/(en|de|nl|sv|fr|ru)(\/.*|$)/);
    var suffix = m ? m[2] : path;
    return suffix && suffix.charAt(0) === '/' ? suffix : '/' + (suffix || '');
  }
  function urlForLang(lang) {
    var suffix = canonicalPath();
    return lang === 'es' ? suffix : '/' + lang + suffix;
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
        setCookie(COOKIE_NAME, 'es');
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

  if (!stored) {
    if (pageLang === 'es' && path === '/') {
      var browserLang = ((navigator.language || navigator.userLanguage || 'en').split('-')[0] || 'en').toLowerCase();
      if (SUPPORTED.indexOf(browserLang) !== -1 && browserLang !== 'es') {
        showSuggestionBanner(browserLang);
      }
      // No se guarda cookie todavía: se decide al interactuar con el banner
      // (o, si no hay banner que mostrar, se asume español por ser la home).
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
