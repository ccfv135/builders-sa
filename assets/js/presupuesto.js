(function () {
  'use strict';

  var TOKEN_KEY = 'builders_sa_admin_token';

  // Catálogo de conceptos — exactamente las horquillas ya publicadas en la
  // web (guías y páginas de servicio). No se inventa ninguna cifra aquí:
  // si un servicio no tiene precio publicado (ej. locales comerciales),
  // el concepto queda marcado como "a_medida" en lugar de estimar un número.
  var CONCEPTOS = [
    { id: 'reforma_media', grupo: 'Reforma integral', label_es: 'Reforma integral (calidad media)', label_en: 'Full renovation (mid-range)', modo: 'm2', min: 450, max: 700, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'reforma_alta', grupo: 'Reforma integral', label_es: 'Reforma integral (calidad alta)', label_en: 'Full renovation (high-end)', modo: 'm2', min: 700, max: 1200, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'cocina_media', grupo: 'Cocinas y baños', label_es: 'Cocina (calidad media)', label_en: 'Kitchen (mid-range)', modo: 'flat', min: 6500, max: 12000, unidad_es: 'cocina', unidad_en: 'kitchen' },
    { id: 'cocina_alta', grupo: 'Cocinas y baños', label_es: 'Cocina (calidad alta)', label_en: 'Kitchen (high-end)', modo: 'flat', min: 12000, max: 22000, unidad_es: 'cocina', unidad_en: 'kitchen' },
    { id: 'bano_media', grupo: 'Cocinas y baños', label_es: 'Baño completo (calidad media)', label_en: 'Complete bathroom (mid-range)', modo: 'flat', min: 3500, max: 8000, unidad_es: 'baño', unidad_en: 'bathroom' },
    { id: 'bano_alta', grupo: 'Cocinas y baños', label_es: 'Baño completo (calidad alta)', label_en: 'Complete bathroom (high-end)', modo: 'flat', min: 8000, max: 15000, unidad_es: 'baño', unidad_en: 'bathroom' },
    { id: 'cerramiento', grupo: 'Obra nueva y ampliaciones', label_es: 'Cerramiento de porche / solárium', label_en: 'Porch / solarium enclosure', modo: 'm2', min: 500, max: 900, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'ampliacion', grupo: 'Obra nueva y ampliaciones', label_es: 'Ampliación con cimentación nueva', label_en: 'Extension with new foundations', modo: 'm2', min: 900, max: 1400, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'obra_nueva', grupo: 'Obra nueva y ampliaciones', label_es: 'Obra nueva, unifamiliar', label_en: 'New build, detached home', modo: 'm2', min: 1100, max: 1600, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'piscina_nueva', grupo: 'Piscinas', label_es: 'Piscina de obra nueva (≈8×4 m)', label_en: 'New in-ground pool (≈8×4 m)', modo: 'flat', min: 25000, max: 45000, unidad_es: 'piscina', unidad_en: 'pool' },
    { id: 'piscina_rehab', grupo: 'Piscinas', label_es: 'Rehabilitación de piscina existente', label_en: 'Renovation of an existing pool', modo: 'flat', min: 4000, max: 12000, unidad_es: 'piscina', unidad_en: 'pool' },
    { id: 'impermeabilizacion_solarium', grupo: 'Exteriores', label_es: 'Impermeabilización de solárium / cubierta', label_en: 'Solarium / roof waterproofing', modo: 'm2', min: 40, max: 80, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'pergola', grupo: 'Exteriores', label_es: 'Pérgola', label_en: 'Pergola', modo: 'flat', min: 400, max: 800, unidad_es: 'pérgola', unidad_en: 'pergola' },
    { id: 'fachada_pintura', grupo: 'Comunidades y fachadas', label_es: 'Fachada: pintura y saneo', label_en: 'Façade: painting and repair', modo: 'm2', min: 80, max: 200, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'impermeabilizacion_cubierta_comunitaria', grupo: 'Comunidades y fachadas', label_es: 'Impermeabilización de cubierta comunitaria', label_en: 'Communal roof waterproofing', modo: 'm2', min: 40, max: 90, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'ite', grupo: 'Comunidades y fachadas', label_es: 'ITE + informe técnico (desde)', label_en: 'ITE inspection + technical report (from)', modo: 'desde', min: 600, max: null, unidad_es: 'ud', unidad_en: 'unit' },
    { id: 'mantenimiento', grupo: 'Mantenimiento', label_es: 'Mantenimiento continuo (desde, al mes)', label_en: 'Ongoing maintenance (from, per month)', modo: 'desde_mensual', min: 40, max: null, unidad_es: 'mes', unidad_en: 'month' },
    { id: 'locales', grupo: 'Locales comerciales', label_es: 'Reforma de local comercial (a medida)', label_en: 'Commercial premises renovation (bespoke)', modo: 'a_medida', min: null, max: null, unidad_es: 'ud', unidad_en: 'unit' }
  ];

  var TXT = {
    es: {
      title: 'Presupuesto orientativo', ref: 'Referencia', date: 'Fecha', client: 'Cliente', property: 'Vivienda / obra',
      thConcepto: 'Partida', thCantidad: 'Cantidad', thHorquilla: 'Horquilla orientativa', total: 'Total orientativo',
      openNote: 'Además de las partidas anteriores, incluye partidas "desde" sin techo cerrado — ver detalle en la tabla.',
      monthlyNote: 'Más mantenimiento recurrente desde {m} €/mes.',
      customNote: 'Además de las partidas anteriores, incluye partida(s) a medida sin horquilla publicada — se presupuestan tras la visita técnica.',
      notes: 'Notas', disclaimer: 'Precios orientativos 2026, no vinculantes. El precio real sale de la visita técnica gratuita y depende de calidades, acceso a la vivienda y estado de partida.',
      validity: 'Presupuesto orientativo, válido 30 días desde la fecha de emisión. Sujeto a confirmación en la visita técnica gratuita.',
      desdeCantidad: 'desde', aMedida: 'A medida (visita técnica)', mesUnidad: '€/mes', sinCliente: 'Cliente sin nombre'
    },
    en: {
      title: 'Estimated Quote', ref: 'Reference', date: 'Date', client: 'Client', property: 'Property',
      thConcepto: 'Item', thCantidad: 'Quantity', thHorquilla: 'Estimated range', total: 'Estimated total',
      openNote: 'In addition to the items above, this includes open-ended "from" item(s) — see detail in the table.',
      monthlyNote: 'Plus ongoing maintenance from €{m}/month.',
      customNote: 'In addition to the items above, this includes bespoke item(s) with no published range — quoted after the technical visit.',
      notes: 'Notes', disclaimer: 'Estimated 2026 prices, not binding. The final price comes from the free technical site visit and depends on quality specification, access to the property and starting condition.',
      validity: 'Estimated quote, valid for 30 days from the issue date. Subject to confirmation at the free technical visit.',
      desdeCantidad: 'from', aMedida: 'Bespoke (technical visit)', mesUnidad: '€/month', sinCliente: 'Unnamed client'
    }
  };

  var conceptosPorId = {};
  CONCEPTOS.forEach(function (c) { conceptosPorId[c.id] = c; });

  var loginGate = document.getElementById('login-gate');
  var loginForm = document.getElementById('login-form');
  var adminPanel = document.getElementById('admin-panel');
  var lineasList = document.getElementById('lineas-list');
  var addLineaBtn = document.getElementById('add-linea');
  var generarBtn = document.getElementById('generar-btn');
  var lineasVacioAviso = document.getElementById('lineas-vacio-aviso');
  var docWrap = document.getElementById('doc-wrap');
  var docEl = document.getElementById('presupuesto-doc');
  var copiarBtn = document.getElementById('copiar-btn');
  var imprimirBtn = document.getElementById('imprimir-btn');
  var nuevoBtn = document.getElementById('nuevo-btn');
  var copiadoAviso = document.getElementById('copiado-aviso');

  var lineas = [];
  var lineaSeq = 0;

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function showPanel() {
    loginGate.hidden = true;
    adminPanel.hidden = false;
  }

  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var token = document.getElementById('admin-token').value.trim();
    if (!token) return;
    sessionStorage.setItem(TOKEN_KEY, token);
    showPanel();
  });

  if (getToken()) showPanel();

  // ---------- Líneas del presupuesto ----------

  function gruposHtml() {
    var grupos = {};
    var orden = [];
    CONCEPTOS.forEach(function (c) {
      if (!grupos[c.grupo]) { grupos[c.grupo] = []; orden.push(c.grupo); }
      grupos[c.grupo].push(c);
    });
    return orden.map(function (g) {
      var opts = grupos[g].map(function (c) { return '<option value="' + c.id + '">' + c.label_es + '</option>'; }).join('');
      return '<optgroup label="' + g + '">' + opts + '</optgroup>';
    }).join('');
  }

  function addLinea() {
    lineaSeq++;
    var linea = { key: lineaSeq, conceptoId: CONCEPTOS[0].id, cantidad: 1 };
    lineas.push(linea);
    renderLineas();
  }

  function removeLinea(key) {
    lineas = lineas.filter(function (l) { return l.key !== key; });
    renderLineas();
  }

  function horquillaTexto(linea) {
    var c = conceptosPorId[linea.conceptoId];
    var qty = Number(linea.cantidad) || 0;
    if (c.modo === 'a_medida') return TXT.es.aMedida;
    if (c.modo === 'desde_mensual') return TXT.es.desdeCantidad + ' ' + formatEUR(c.min * qty, 'es') + ' ' + TXT.es.mesUnidad;
    if (c.modo === 'desde') return TXT.es.desdeCantidad + ' ' + formatEUR(c.min * qty, 'es') + ' €';
    return formatEUR(c.min * qty, 'es') + '–' + formatEUR(c.max * qty, 'es') + ' €';
  }

  function renderLineas() {
    lineasList.innerHTML = lineas.map(function (linea) {
      var c = conceptosPorId[linea.conceptoId];
      var qtyStep = c.modo === 'm2' ? '0.5' : '1';
      var qtyHtml = c.modo === 'a_medida'
        ? '<div class="linea-qty-wrap"><span>—</span></div>'
        : '<div class="linea-qty-wrap"><input type="number" class="linea-qty" data-key="' + linea.key + '" min="0.5" step="' + qtyStep + '" value="' + linea.cantidad + '"><span>' + c.unidad_es + '</span></div>';
      return (
        '<div class="linea-row" data-key="' + linea.key + '">' +
        '<select class="linea-concepto" data-key="' + linea.key + '">' + gruposHtml() + '</select>' +
        qtyHtml +
        '<div class="linea-horquilla">' + horquillaTexto(linea) + '</div>' +
        '<button type="button" class="linea-remove" data-key="' + linea.key + '" aria-label="Eliminar partida">✕</button>' +
        '</div>'
      );
    }).join('');

    // Fijar el <select> a su valor real (los <option> no llevan "selected" en el HTML generado).
    lineas.forEach(function (linea) {
      var sel = lineasList.querySelector('.linea-concepto[data-key="' + linea.key + '"]');
      if (sel) sel.value = linea.conceptoId;
    });

    lineasList.querySelectorAll('.linea-concepto').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var key = Number(sel.getAttribute('data-key'));
        var linea = lineas.find(function (l) { return l.key === key; });
        linea.conceptoId = sel.value;
        renderLineas();
      });
    });
    lineasList.querySelectorAll('.linea-qty').forEach(function (input) {
      input.addEventListener('input', function () {
        var key = Number(input.getAttribute('data-key'));
        var linea = lineas.find(function (l) { return l.key === key; });
        linea.cantidad = input.value;
        var row = input.closest('.linea-row');
        row.querySelector('.linea-horquilla').textContent = horquillaTexto(linea);
        renderTotalLive();
      });
    });
    lineasList.querySelectorAll('.linea-remove').forEach(function (btn) {
      btn.addEventListener('click', function () {
        removeLinea(Number(btn.getAttribute('data-key')));
      });
    });

    renderTotalLive();
  }

  function calcularTotales() {
    var totalMin = 0, totalMax = 0, tieneAbierto = false, tieneMensual = 0, tieneAMedida = false;
    lineas.forEach(function (linea) {
      var c = conceptosPorId[linea.conceptoId];
      var qty = Number(linea.cantidad) || 0;
      if (c.modo === 'm2' || c.modo === 'flat') {
        totalMin += c.min * qty;
        totalMax += c.max * qty;
      } else if (c.modo === 'desde') {
        totalMin += c.min * qty;
        tieneAbierto = true;
      } else if (c.modo === 'desde_mensual') {
        tieneMensual += c.min * qty;
      } else if (c.modo === 'a_medida') {
        tieneAMedida = true;
      }
    });
    return { totalMin: totalMin, totalMax: totalMax, tieneAbierto: tieneAbierto, tieneMensual: tieneMensual, tieneAMedida: tieneAMedida };
  }

  function renderTotalLive() {
    var existing = document.getElementById('total-live');
    if (existing) existing.remove();
    if (!lineas.length) return;
    var t = calcularTotales();
    var div = document.createElement('div');
    div.id = 'total-live';
    div.className = 'presupuesto-total-live';
    var partes = ['<strong>Total orientativo: ' + formatEUR(t.totalMin, 'es') + '–' + formatEUR(t.totalMax, 'es') + ' €</strong>'];
    if (t.tieneAbierto) partes.push('+ partida(s) "desde" sin techo cerrado');
    if (t.tieneMensual) partes.push('+ mantenimiento desde ' + formatEUR(t.tieneMensual, 'es') + ' €/mes');
    if (t.tieneAMedida) partes.push('+ partida(s) a medida (sin horquilla)');
    div.innerHTML = partes.join(' · ');
    lineasList.insertAdjacentElement('afterend', div);
  }

  addLineaBtn.addEventListener('click', addLinea);
  addLinea(); // arranca con una línea vacía lista para editar

  // ---------- Formato ----------

  function formatEUR(value, lang) {
    var n = Math.round(value);
    if (lang === 'en') return n.toLocaleString('en-GB');
    return n.toLocaleString('es-ES');
  }

  function generarReferencia() {
    var d = new Date();
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return 'PRES-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + pad(d.getHours()) + pad(d.getMinutes());
  }

  function fechaFormateada(lang) {
    var d = new Date();
    return lang === 'en' ? d.toLocaleDateString('en-GB', { day: '2-digit', month: 'long', year: 'numeric' })
                          : d.toLocaleDateString('es-ES', { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  // ---------- Generación del documento ----------

  function buildFilas(lang) {
    return lineas.map(function (linea) {
      var c = conceptosPorId[linea.conceptoId];
      var qty = Number(linea.cantidad) || 0;
      var label = lang === 'en' ? c.label_en : c.label_es;
      var unidad = lang === 'en' ? c.unidad_en : c.unidad_es;
      var cantidadTxt = c.modo === 'a_medida' ? '—' : qty + ' ' + unidad;
      var horquillaTxt;
      if (c.modo === 'a_medida') horquillaTxt = TXT[lang].aMedida;
      else if (c.modo === 'desde_mensual') horquillaTxt = TXT[lang].desdeCantidad + ' ' + formatEUR(c.min * qty, lang) + ' ' + TXT[lang].mesUnidad;
      else if (c.modo === 'desde') horquillaTxt = TXT[lang].desdeCantidad + ' ' + formatEUR(c.min * qty, lang) + ' €';
      else horquillaTxt = formatEUR(c.min * qty, lang) + '–' + formatEUR(c.max * qty, lang) + ' €';
      return { label: label, cantidadTxt: cantidadTxt, horquillaTxt: horquillaTxt };
    });
  }

  function generarDoc() {
    if (!lineas.length) {
      lineasVacioAviso.hidden = false;
      return;
    }
    lineasVacioAviso.hidden = true;

    var lang = document.getElementById('pres_idioma').value === 'en' ? 'en' : 'es';
    var t = TXT[lang];
    var cliente = document.getElementById('pres_cliente').value.trim() || t.sinCliente;
    var obra = document.getElementById('pres_obra').value.trim();
    var notas = document.getElementById('pres_notas').value.trim();
    var ref = generarReferencia();
    var fecha = fechaFormateada(lang);
    var filas = buildFilas(lang);
    var totales = calcularTotales();

    var filasHtml = filas.map(function (f) {
      return '<tr><td>' + escapeHtml(f.label) + '</td><td>' + escapeHtml(f.cantidadTxt) + '</td><td>' + escapeHtml(f.horquillaTxt) + '</td></tr>';
    }).join('');

    var totalTxt = formatEUR(totales.totalMin, lang) + '–' + formatEUR(totales.totalMax, lang) + ' €';
    var notasExtra = [];
    if (totales.tieneAbierto) notasExtra.push(t.openNote);
    if (totales.tieneMensual) notasExtra.push(t.monthlyNote.replace('{m}', formatEUR(totales.tieneMensual, lang)));
    if (totales.tieneAMedida) notasExtra.push(t.customNote);

    var html =
      '<div class="pdoc-header">' +
        '<div class="pdoc-brand">' +
          '<img src="/assets/img/logo.webp" alt="S&amp;A The Builders">' +
          '<div><div class="pdoc-brand-name">S&amp;A The Builders</div>' +
          '<div class="pdoc-brand-nap">Calle Rafael Molina Lagartijo, 652 · 03184 Torrevieja (Alicante)<br>+34 604 42 82 93 · info@builders-sa.com</div></div>' +
        '</div>' +
        '<div class="pdoc-meta"><h2>' + t.title + '</h2>' +
          '<div>' + t.ref + ': ' + ref + '</div>' +
          '<div>' + t.date + ': ' + fecha + '</div>' +
        '</div>' +
      '</div>' +
      '<dl class="pdoc-client">' +
        '<div><dt>' + t.client + '</dt><dd>' + escapeHtml(cliente) + '</dd></div>' +
        (obra ? '<div><dt>' + t.property + '</dt><dd>' + escapeHtml(obra) + '</dd></div>' : '') +
      '</dl>' +
      '<table class="pdoc-table"><thead><tr><th>' + t.thConcepto + '</th><th>' + t.thCantidad + '</th><th>' + t.thHorquilla + '</th></tr></thead>' +
      '<tbody>' + filasHtml + '</tbody>' +
      '<tfoot><tr><td colspan="2">' + t.total + '</td><td>' + totalTxt + '</td></tr></tfoot></table>' +
      (notasExtra.length ? '<p class="pdoc-total-note">' + notasExtra.map(escapeHtml).join('<br>') + '</p>' : '') +
      (notas ? '<dl class="pdoc-notes"><dt>' + t.notes + '</dt><dd>' + escapeHtml(notas).replace(/\n/g, '<br>') + '</dd></dl>' : '') +
      '<p class="pdoc-disclaimer">' + t.disclaimer + '</p>' +
      '<p class="pdoc-validity">' + t.validity + '</p>' +
      '<div class="pdoc-footer"><span>S&amp;A The Builders · NIF a confirmar</span><a href="https://builders-sa.com">builders-sa.com</a></div>';

    docEl.innerHTML = html;
    docEl.dataset.lang = lang;
    docWrap.hidden = false;
    docWrap.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function buildTextoPlano() {
    var lang = docEl.dataset.lang === 'en' ? 'en' : 'es';
    var t = TXT[lang];
    var lines = [];
    lines.push('S&A THE BUILDERS — ' + t.title.toUpperCase());
    lines.push(docEl.querySelector('.pdoc-meta div:nth-child(2)').textContent);
    lines.push(docEl.querySelector('.pdoc-meta div:nth-child(3)').textContent);
    lines.push('');
    docEl.querySelectorAll('.pdoc-client > div').forEach(function (div) {
      lines.push(div.querySelector('dt').textContent + ': ' + div.querySelector('dd').textContent);
    });
    lines.push('');
    docEl.querySelectorAll('.pdoc-table tbody tr').forEach(function (tr) {
      var tds = tr.querySelectorAll('td');
      lines.push('- ' + tds[0].textContent + ' (' + tds[1].textContent + '): ' + tds[2].textContent);
    });
    lines.push('');
    lines.push(t.total + ': ' + docEl.querySelector('.pdoc-table tfoot td:last-child').textContent);
    var totalNote = docEl.querySelector('.pdoc-total-note');
    if (totalNote) lines.push(totalNote.textContent);
    var notesEl = docEl.querySelector('.pdoc-notes');
    if (notesEl) { lines.push(''); lines.push(notesEl.querySelector('dt').textContent + ': ' + notesEl.querySelector('dd').textContent); }
    lines.push('');
    lines.push(docEl.querySelector('.pdoc-disclaimer').textContent);
    lines.push(docEl.querySelector('.pdoc-validity').textContent);
    lines.push('');
    lines.push('S&A The Builders · +34 604 42 82 93 · info@builders-sa.com · builders-sa.com');
    return lines.join('\n');
  }

  generarBtn.addEventListener('click', generarDoc);

  copiarBtn.addEventListener('click', function () {
    var texto = buildTextoPlano();
    var done = function () {
      copiadoAviso.hidden = false;
      setTimeout(function () { copiadoAviso.hidden = true; }, 2200);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(done).catch(function () { fallbackCopy(texto, done); });
    } else {
      fallbackCopy(texto, done);
    }
  });

  function fallbackCopy(texto, done) {
    var ta = document.createElement('textarea');
    ta.value = texto;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { /* no-op */ }
    document.body.removeChild(ta);
  }

  imprimirBtn.addEventListener('click', function () { window.print(); });

  nuevoBtn.addEventListener('click', function () {
    lineas = [];
    addLinea();
    document.getElementById('pres_cliente').value = '';
    document.getElementById('pres_obra').value = '';
    document.getElementById('pres_notas').value = '';
    docWrap.hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
