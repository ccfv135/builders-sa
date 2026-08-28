(function () {
  'use strict';

  var TOKEN_KEY = 'builders_sa_admin_token';

  // Catálogo de conceptos rápidos — exactamente las horquillas ya publicadas
  // en la web (guías y páginas de servicio). No se inventa ninguna cifra
  // aquí: si un servicio no tiene precio publicado (ej. locales
  // comerciales), el concepto queda marcado como "a_medida".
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
    { id: 'pergola', grupo: 'Exteriores', label_es: 'Pérgola bioclimática', label_en: 'Bioclimatic pergola', modo: 'm2', min: 400, max: 800, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'fachada_pintura', grupo: 'Comunidades y fachadas', label_es: 'Fachada: pintura y saneo', label_en: 'Façade: painting and repair', modo: 'm2', min: 80, max: 200, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'impermeabilizacion_cubierta_comunitaria', grupo: 'Comunidades y fachadas', label_es: 'Impermeabilización de cubierta comunitaria', label_en: 'Communal roof waterproofing', modo: 'm2', min: 40, max: 90, unidad_es: 'm²', unidad_en: 'm²' },
    { id: 'ite', grupo: 'Comunidades y fachadas', label_es: 'ITE + informe técnico (desde)', label_en: 'ITE inspection + technical report (from)', modo: 'desde', min: 600, max: null, unidad_es: 'ud', unidad_en: 'unit' },
    { id: 'mantenimiento', grupo: 'Mantenimiento', label_es: 'Mantenimiento continuo (desde, al mes)', label_en: 'Ongoing maintenance (from, per month)', modo: 'desde_mensual', min: 40, max: null, unidad_es: 'mes', unidad_en: 'month' },
    { id: 'locales', grupo: 'Locales comerciales', label_es: 'Reforma de local comercial (a medida)', label_en: 'Commercial premises renovation (bespoke)', modo: 'a_medida', min: null, max: null, unidad_es: 'ud', unidad_en: 'unit' }
  ];

  // Fases de obra — las mismas 9 que usa el seguimiento de obra (catalogo_fases),
  // para que el vocabulario del presupuesto y el del portal de obra coincidan.
  var FASES = [
    { id: 'demolicion', label_es: 'Demolición y retirada', label_en: 'Demolition & clearance' },
    { id: 'estructura', label_es: 'Estructura y albañilería', label_en: 'Structural works & masonry' },
    { id: 'instalaciones', label_es: 'Instalaciones (electricidad y fontanería)', label_en: 'Plumbing & electrical works' },
    { id: 'impermeabilizacion', label_es: 'Impermeabilización y aislamiento', label_en: 'Waterproofing & insulation' },
    { id: 'alicatado', label_es: 'Alicatado y pavimento', label_en: 'Tiling & flooring' },
    { id: 'carpinteria', label_es: 'Carpintería', label_en: 'Carpentry' },
    { id: 'mobiliario', label_es: 'Mobiliario y sanitarios', label_en: 'Fixtures & fittings' },
    { id: 'pintura', label_es: 'Pintura y acabados', label_en: 'Painting & finishes' },
    { id: 'limpieza', label_es: 'Limpieza y repaso', label_en: 'Final clean-up' }
  ];

  // Traducción de los grupos del desplegable de conceptos (optgroup).
  var GRUPOS_EN = {
    'Reforma integral': 'Full renovation',
    'Cocinas y baños': 'Kitchens & bathrooms',
    'Obra nueva y ampliaciones': 'New builds & extensions',
    'Piscinas': 'Pools',
    'Exteriores': 'Outdoor areas',
    'Comunidades y fachadas': 'Communities & façades',
    'Mantenimiento': 'Maintenance',
    'Locales comerciales': 'Commercial premises'
  };

  // Textos de la fila detallada (etiquetas y placeholder), bilingües.
  var DETALLE_UI = {
    es: { fase: 'Fase', descripcion: 'Descripción', descPlaceholder: 'Ej. Plato de ducha de resina antideslizante + instalación', desglosar: 'Desglosar mano de obra / materiales', manoObra: 'Mano de obra (€)', materiales: 'Materiales (€)', importe: 'Importe (€)', partidaNum: 'Partida {n} de esta fase', addAqui: 'Añadir otra partida en esta fase' },
    en: { fase: 'Phase', descripcion: 'Description', descPlaceholder: 'E.g. Anti-slip resin shower tray + installation', desglosar: 'Split labour / materials', manoObra: 'Labour (€)', materiales: 'Materials (€)', importe: 'Amount (€)', partidaNum: 'Item {n} in this phase', addAqui: 'Add another item to this phase' }
  };

  var PAGO_PRESETS = {
    '50/50': { es: '50% al inicio de obra / 50% a la entrega.', en: '50% upfront / 50% on completion.' },
    '30/40/30': { es: '30% al inicio / 40% a mitad de obra / 30% a la entrega.', en: '30% upfront / 40% at the halfway point / 30% on completion.' },
    '40/30/30': { es: '40% al inicio / 30% a mitad de obra / 30% a la entrega.', en: '40% upfront / 30% at the halfway point / 30% on completion.' },
    'convenir': { es: 'A convenir con el cliente antes del inicio de la obra.', en: 'To be agreed with the client before the works begin.' }
  };

  var TXT = {
    es: {
      title: 'Presupuesto orientativo', ref: 'Referencia', date: 'Fecha', client: 'Cliente', property: 'Vivienda / obra',
      zona: 'Zona / ubicación', duracion: 'Duración estimada',
      seccionRapida: 'Estimación rápida por categoría', seccionDetalle: 'Desglose detallado por partidas',
      thConcepto: 'Partida', thCantidad: 'Cantidad', thHorquilla: 'Horquilla orientativa', thImporte: 'Importe',
      total: 'Total orientativo', totalDetalle: 'Total partidas detalladas', subtotalFase: 'Subtotal',
      baseImponible: 'Base imponible', ivaLabel: 'IVA', totalConIva: 'Total (IVA incluido)',
      openNote: 'Además de las partidas anteriores, incluye partidas "desde" sin techo cerrado — ver detalle en la tabla.',
      monthlyNote: 'Más mantenimiento recurrente desde {m} €/mes.',
      customNote: 'Además de las partidas anteriores, incluye partida(s) a medida sin horquilla publicada — se presupuestan tras la visita técnica.',
      manoObra: 'mano de obra', materiales: 'materiales',
      condiciones: 'Condiciones', condDuracion: 'Duración estimada', condPago: 'Condiciones de pago', condGarantia: 'Garantía',
      garantiaTexto: 'Garantía por escrito sobre la ejecución, además de la que corresponda por ley según cada elemento instalado.',
      ivaNota10: 'IVA reducido del 10% (vivienda de más de dos años, destinatario particular o comunidad, materiales aportados ≤40% de la base imponible).',
      ivaNota21: 'IVA general del 21%.',
      notes: 'Notas', disclaimer: 'Precios orientativos 2026, no vinculantes. El precio real sale de la visita técnica gratuita y depende de calidades, acceso a la vivienda y estado de partida.',
      validity: 'Presupuesto orientativo, válido 30 días desde la fecha de emisión. Sujeto a confirmación en la visita técnica gratuita.',
      desdeCantidad: 'desde', aMedida: 'A medida (visita técnica)', mesUnidad: '€/mes', sinCliente: 'Cliente sin nombre'
    },
    en: {
      title: 'Estimated Quote', ref: 'Reference', date: 'Date', client: 'Client', property: 'Property',
      zona: 'Area / location', duracion: 'Estimated duration',
      seccionRapida: 'Quick estimate by category', seccionDetalle: 'Detailed breakdown by item',
      thConcepto: 'Item', thCantidad: 'Quantity', thHorquilla: 'Estimated range', thImporte: 'Amount',
      total: 'Estimated total', totalDetalle: 'Detailed items total', subtotalFase: 'Subtotal',
      baseImponible: 'Taxable base', ivaLabel: 'VAT', totalConIva: 'Total (VAT included)',
      openNote: 'In addition to the items above, this includes open-ended "from" item(s) — see detail in the table.',
      monthlyNote: 'Plus ongoing maintenance from €{m}/month.',
      customNote: 'In addition to the items above, this includes bespoke item(s) with no published range — quoted after the technical visit.',
      manoObra: 'labour', materiales: 'materials',
      condiciones: 'Terms', condDuracion: 'Estimated duration', condPago: 'Payment terms', condGarantia: 'Warranty',
      garantiaTexto: 'Written guarantee on the execution, in addition to whatever applies by law for each installed element.',
      ivaNota10: 'Reduced 10% VAT (property over two years old, recipient a private individual or community, contributed materials ≤40% of the taxable base).',
      ivaNota21: 'Standard 21% VAT.',
      notes: 'Notes', disclaimer: 'Estimated 2026 prices, not binding. The final price comes from the free technical site visit and depends on quality specification, access to the property and starting condition.',
      validity: 'Estimated quote, valid for 30 days from the issue date. Subject to confirmation at the free technical visit.',
      desdeCantidad: 'from', aMedida: 'Bespoke (technical visit)', mesUnidad: '€/month', sinCliente: 'Unnamed client'
    }
  };

  var conceptosPorId = {};
  CONCEPTOS.forEach(function (c) { conceptosPorId[c.id] = c; });
  var fasesPorId = {};
  FASES.forEach(function (f) { fasesPorId[f.id] = f; });

  var loginGate = document.getElementById('login-gate');
  var loginForm = document.getElementById('login-form');
  var adminPanel = document.getElementById('admin-panel');
  var lineasList = document.getElementById('lineas-list');
  var addLineaBtn = document.getElementById('add-linea');
  var detalleList = document.getElementById('detalle-list');
  var addDetalleBtn = document.getElementById('add-detalle');
  var presIdioma = document.getElementById('pres_idioma');
  var pagoPreset = document.getElementById('pres_pago_preset');
  var pagoTexto = document.getElementById('pres_pago_texto');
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
  var detalles = [];
  var detalleSeq = 0;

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

  function currentLang() {
    return presIdioma.value === 'en' ? 'en' : 'es';
  }

  // Cuando cambia el idioma del presupuesto, los desplegables (conceptos y
  // fases) y las etiquetas de las líneas se redibujan en ese idioma.
  presIdioma.addEventListener('change', function () {
    renderLineas();
    renderDetalles();
  });

  // ---------- Condiciones de pago (plantilla rápida) ----------
  pagoPreset.addEventListener('change', function () {
    var key = pagoPreset.value;
    if (key === 'custom' || key === '') { pagoTexto.focus(); return; }
    pagoTexto.value = PAGO_PRESETS[key][currentLang()];
  });

  // ---------- Sección 1: líneas rápidas por horquilla (editable) ----------

  function gruposHtml(lang) {
    var grupos = {};
    var orden = [];
    CONCEPTOS.forEach(function (c) {
      if (!grupos[c.grupo]) { grupos[c.grupo] = []; orden.push(c.grupo); }
      grupos[c.grupo].push(c);
    });
    return orden.map(function (g) {
      var grupoLabel = lang === 'en' ? (GRUPOS_EN[g] || g) : g;
      var opts = grupos[g].map(function (c) {
        var label = lang === 'en' ? c.label_en : c.label_es;
        return '<option value="' + c.id + '">' + label + '</option>';
      }).join('');
      return '<optgroup label="' + escapeAttr(grupoLabel) + '">' + opts + '</optgroup>';
    }).join('');
  }

  // Calcula la horquilla por defecto (precio publicado × cantidad) para una
  // línea. Se aplica al añadir la línea o al cambiar de concepto/cantidad;
  // a partir de ahí el importe queda libre para editarlo a mano.
  function aplicarValoresPorDefecto(linea) {
    var c = conceptosPorId[linea.conceptoId];
    var qty = Number(linea.cantidad) || 0;
    if (c.modo === 'm2' || c.modo === 'flat') {
      linea.horquillaMin = Math.round(c.min * qty);
      linea.horquillaMax = Math.round(c.max * qty);
    } else if (c.modo === 'desde' || c.modo === 'desde_mensual') {
      linea.horquillaDesde = Math.round(c.min * qty);
    }
  }

  function addLinea() {
    lineaSeq++;
    var linea = { key: lineaSeq, conceptoId: CONCEPTOS[0].id, cantidad: 1 };
    aplicarValoresPorDefecto(linea);
    lineas.push(linea);
    renderLineas();
  }

  function removeLinea(key) {
    lineas = lineas.filter(function (l) { return l.key !== key; });
    renderLineas();
  }

  function getLinea(el) {
    var key = Number(el.getAttribute('data-key'));
    return lineas.find(function (l) { return l.key === key; });
  }

  function horquillaInputsHtml(linea, lang) {
    var c = conceptosPorId[linea.conceptoId];
    if (c.modo === 'a_medida') {
      return '<div class="linea-horquilla-static">' + TXT[lang].aMedida + '</div>';
    }
    if (c.modo === 'desde' || c.modo === 'desde_mensual') {
      var sufijo = c.modo === 'desde_mensual' ? TXT[lang].mesUnidad : '€';
      return '<div class="linea-horquilla-inputs"><span>' + TXT[lang].desdeCantidad + '</span>' +
        '<input type="number" class="linea-horquilla-desde" data-key="' + linea.key + '" min="0" step="10" value="' + linea.horquillaDesde + '">' +
        '<span>' + sufijo + '</span></div>';
    }
    return '<div class="linea-horquilla-inputs">' +
      '<input type="number" class="linea-horquilla-min" data-key="' + linea.key + '" min="0" step="10" value="' + linea.horquillaMin + '">' +
      '<span>–</span>' +
      '<input type="number" class="linea-horquilla-max" data-key="' + linea.key + '" min="0" step="10" value="' + linea.horquillaMax + '">' +
      '<span>€</span></div>';
  }

  function actualizarHorquillaInputsRow(row, linea) {
    var c = conceptosPorId[linea.conceptoId];
    if (c.modo === 'm2' || c.modo === 'flat') {
      var minEl = row.querySelector('.linea-horquilla-min');
      var maxEl = row.querySelector('.linea-horquilla-max');
      if (minEl) minEl.value = linea.horquillaMin;
      if (maxEl) maxEl.value = linea.horquillaMax;
    } else if (c.modo === 'desde' || c.modo === 'desde_mensual') {
      var desdeEl = row.querySelector('.linea-horquilla-desde');
      if (desdeEl) desdeEl.value = linea.horquillaDesde;
    }
  }

  function renderLineas() {
    var lang = currentLang();
    lineasList.innerHTML = lineas.map(function (linea) {
      var c = conceptosPorId[linea.conceptoId];
      var qtyStep = c.modo === 'm2' ? '0.5' : '1';
      var unidad = lang === 'en' ? c.unidad_en : c.unidad_es;
      var qtyHtml = c.modo === 'a_medida'
        ? '<div class="linea-qty-wrap"><span>—</span></div>'
        : '<div class="linea-qty-wrap"><input type="number" class="linea-qty" data-key="' + linea.key + '" min="0.5" step="' + qtyStep + '" value="' + linea.cantidad + '"><span>' + unidad + '</span></div>';
      return (
        '<div class="linea-row" data-key="' + linea.key + '">' +
        '<select class="linea-concepto" data-key="' + linea.key + '">' + gruposHtml(lang) + '</select>' +
        qtyHtml +
        horquillaInputsHtml(linea, lang) +
        '<button type="button" class="linea-remove" data-key="' + linea.key + '" aria-label="Eliminar partida">✕</button>' +
        '</div>'
      );
    }).join('');

    lineas.forEach(function (linea) {
      var sel = lineasList.querySelector('.linea-concepto[data-key="' + linea.key + '"]');
      if (sel) sel.value = linea.conceptoId;
    });

    lineasList.querySelectorAll('.linea-concepto').forEach(function (sel) {
      sel.addEventListener('change', function () {
        var linea = getLinea(sel);
        linea.conceptoId = sel.value;
        aplicarValoresPorDefecto(linea);
        renderLineas();
      });
    });
    lineasList.querySelectorAll('.linea-qty').forEach(function (input) {
      input.addEventListener('input', function () {
        var linea = getLinea(input);
        linea.cantidad = input.value;
        aplicarValoresPorDefecto(linea);
        actualizarHorquillaInputsRow(input.closest('.linea-row'), linea);
        renderTotalLive();
      });
    });
    lineasList.querySelectorAll('.linea-horquilla-min').forEach(function (input) {
      input.addEventListener('input', function () { getLinea(input).horquillaMin = input.value; renderTotalLive(); });
    });
    lineasList.querySelectorAll('.linea-horquilla-max').forEach(function (input) {
      input.addEventListener('input', function () { getLinea(input).horquillaMax = input.value; renderTotalLive(); });
    });
    lineasList.querySelectorAll('.linea-horquilla-desde').forEach(function (input) {
      input.addEventListener('input', function () { getLinea(input).horquillaDesde = input.value; renderTotalLive(); });
    });
    lineasList.querySelectorAll('.linea-remove').forEach(function (btn) {
      btn.addEventListener('click', function () { removeLinea(Number(btn.getAttribute('data-key'))); });
    });

    renderTotalLive();
  }

  function calcularTotalesRapidos() {
    var totalMin = 0, totalMax = 0, tieneAbierto = false, tieneMensual = 0, tieneAMedida = false;
    lineas.forEach(function (linea) {
      var c = conceptosPorId[linea.conceptoId];
      if (c.modo === 'm2' || c.modo === 'flat') {
        totalMin += Number(linea.horquillaMin) || 0;
        totalMax += Number(linea.horquillaMax) || 0;
      } else if (c.modo === 'desde') { totalMin += Number(linea.horquillaDesde) || 0; tieneAbierto = true; }
      else if (c.modo === 'desde_mensual') { tieneMensual += Number(linea.horquillaDesde) || 0; }
      else if (c.modo === 'a_medida') { tieneAMedida = true; }
    });
    return { totalMin: totalMin, totalMax: totalMax, tieneAbierto: tieneAbierto, tieneMensual: tieneMensual, tieneAMedida: tieneAMedida };
  }

  function renderTotalLive() {
    var existing = document.getElementById('total-live');
    if (existing) existing.remove();
    if (!lineas.length) return;
    var t = calcularTotalesRapidos();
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

  // ---------- Sección 2: desglose detallado por partidas (fases) ----------

  function fasesOptionsHtml(seleccionada, lang) {
    return FASES.map(function (f) {
      var label = lang === 'en' ? f.label_en : f.label_es;
      return '<option value="' + f.id + '"' + (f.id === seleccionada ? ' selected' : '') + '>' + label + '</option>';
    }).join('');
  }

  // Cada partida nueva arranca en la primera fase que todavía no tenga
  // ninguna línea, en vez de caer siempre en "Demolición y retirada" — así
  // al ir añadiendo partidas fase a fase nunca aparece la misma fase (ni
  // sus datos) que la anterior por defecto.
  function siguienteFaseLibre() {
    var usadas = {};
    detalles.forEach(function (d) { usadas[d.faseId] = true; });
    var libre = FASES.find(function (f) { return !usadas[f.id]; });
    return libre ? libre.id : FASES[0].id;
  }

  function addDetalle(faseId) {
    detalleSeq++;
    detalles.push({ key: detalleSeq, faseId: faseId || siguienteFaseLibre(), descripcion: '', desglosar: false, manoObra: '', materiales: '', importe: '' });
    renderDetalles();
    var nuevaFila = detalleList.querySelector('.detalle-desc[data-key="' + detalleSeq + '"]');
    if (nuevaFila) nuevaFila.focus();
  }

  function removeDetalle(key) {
    detalles = detalles.filter(function (d) { return d.key !== key; });
    renderDetalles();
  }

  function importeDetalle(d) {
    if (d.desglosar) return (Number(d.manoObra) || 0) + (Number(d.materiales) || 0);
    return Number(d.importe) || 0;
  }

  function renderDetalleRowHtml(d, numeroEnFase, lang, u) {
    var montosHtml = d.desglosar
      ? '<div><label>' + u.manoObra + '</label><input type="number" class="detalle-mano" data-key="' + d.key + '" min="0" step="10" value="' + d.manoObra + '"></div>' +
        '<div><label>' + u.materiales + '</label><input type="number" class="detalle-materiales" data-key="' + d.key + '" min="0" step="10" value="' + d.materiales + '"></div>'
      : '<div><label>' + u.importe + '</label><input type="number" class="detalle-importe" data-key="' + d.key + '" min="0" step="10" value="' + d.importe + '"></div><div></div>';
    return (
      '<div class="detalle-row" data-key="' + d.key + '">' +
        '<div class="detalle-row-top">' +
          '<span class="detalle-row-badge" title="' + u.partidaNum.replace('{n}', numeroEnFase) + '">' + numeroEnFase + '</span>' +
          '<div><label>' + u.fase + '</label><select class="detalle-fase" data-key="' + d.key + '">' + fasesOptionsHtml(d.faseId, lang) + '</select></div>' +
          '<div><label>' + u.descripcion + '</label><input type="text" class="detalle-desc" data-key="' + d.key + '" placeholder="' + escapeAttr(u.descPlaceholder) + '" value="' + escapeAttr(d.descripcion) + '"></div>' +
          '<button type="button" class="detalle-remove" data-key="' + d.key + '" aria-label="Eliminar partida">✕</button>' +
        '</div>' +
        '<div class="detalle-row-bottom">' +
          '<label class="detalle-desglosar"><input type="checkbox" class="detalle-desglosar-check" data-key="' + d.key + '"' + (d.desglosar ? ' checked' : '') + '> ' + u.desglosar + '</label>' +
          montosHtml +
          '<div class="detalle-row-total">' + formatEUR(importeDetalle(d), lang) + ' €</div>' +
        '</div>' +
      '</div>'
    );
  }

  // Agrupa las partidas por fase, en el orden de FASES, para que el propio
  // formulario se vea igual que el documento final: cada fase con línea(s)
  // aparece bajo su propio título, así nunca se confunde una partida con
  // la de otra fase — y al cambiar la fase de una partida esta "salta"
  // visualmente al grupo correcto.
  function renderDetalles() {
    var lang = currentLang();
    var u = DETALLE_UI[lang];
    var porFase = {};
    detalles.forEach(function (d) {
      if (!porFase[d.faseId]) porFase[d.faseId] = [];
      porFase[d.faseId].push(d);
    });

    detalleList.innerHTML = FASES.filter(function (f) { return porFase[f.id] && porFase[f.id].length; }).map(function (f) {
      var faseLabel = lang === 'en' ? f.label_en : f.label_es;
      var filas = porFase[f.id].map(function (d, idx) { return renderDetalleRowHtml(d, idx + 1, lang, u); }).join('');
      return (
        '<div class="detalle-fase-group">' +
          '<div class="detalle-fase-group-head">' +
            '<h4>' + escapeHtml(faseLabel) + '</h4>' +
            '<button type="button" class="detalle-fase-add" data-fase="' + f.id + '">+ ' + u.addAqui + '</button>' +
          '</div>' +
          filas +
        '</div>'
      );
    }).join('');

    detalleList.querySelectorAll('.detalle-fase').forEach(function (sel) {
      sel.addEventListener('change', function () {
        getDetalle(sel).faseId = sel.value;
        renderDetalles(); // la fila salta al grupo de su nueva fase
      });
    });
    detalleList.querySelectorAll('.detalle-desc').forEach(function (input) {
      input.addEventListener('input', function () { getDetalle(input).descripcion = input.value; });
    });
    detalleList.querySelectorAll('.detalle-desglosar-check').forEach(function (chk) {
      chk.addEventListener('change', function () {
        getDetalle(chk).desglosar = chk.checked;
        renderDetalles();
      });
    });
    detalleList.querySelectorAll('.detalle-mano').forEach(function (input) {
      input.addEventListener('input', function () { getDetalle(input).manoObra = input.value; refreshDetalleRowTotal(input); });
    });
    detalleList.querySelectorAll('.detalle-materiales').forEach(function (input) {
      input.addEventListener('input', function () { getDetalle(input).materiales = input.value; refreshDetalleRowTotal(input); });
    });
    detalleList.querySelectorAll('.detalle-importe').forEach(function (input) {
      input.addEventListener('input', function () { getDetalle(input).importe = input.value; refreshDetalleRowTotal(input); });
    });
    detalleList.querySelectorAll('.detalle-remove').forEach(function (btn) {
      btn.addEventListener('click', function () { removeDetalle(Number(btn.getAttribute('data-key'))); });
    });
    detalleList.querySelectorAll('.detalle-fase-add').forEach(function (btn) {
      btn.addEventListener('click', function () { addDetalle(btn.getAttribute('data-fase')); });
    });

    renderDetalleTotalLive();
  }

  function getDetalle(el) {
    var key = Number(el.getAttribute('data-key'));
    return detalles.find(function (d) { return d.key === key; });
  }

  function refreshDetalleRowTotal(input) {
    var d = getDetalle(input);
    var row = input.closest('.detalle-row');
    row.querySelector('.detalle-row-total').textContent = formatEUR(importeDetalle(d), currentLang()) + ' €';
    renderDetalleTotalLive();
  }

  function renderDetalleTotalLive() {
    var existing = document.getElementById('detalle-total-live');
    if (existing) existing.remove();
    if (!detalles.length) return;
    var total = detalles.reduce(function (sum, d) { return sum + importeDetalle(d); }, 0);
    var div = document.createElement('div');
    div.id = 'detalle-total-live';
    div.className = 'presupuesto-total-live';
    div.innerHTML = '<strong>Total detallado: ' + formatEUR(total, 'es') + ' €</strong>';
    detalleList.insertAdjacentElement('afterend', div);
  }

  addDetalleBtn.addEventListener('click', function () { addDetalle(); });

  // arranque: una línea rápida y una detallada listas para editar
  addLinea();
  addDetalle();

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
  function escapeAttr(value) { return escapeHtml(value).replace(/"/g, '&quot;'); }

  // ---------- Generación del documento ----------

  function buildFilasRapidas(lang) {
    return lineas.map(function (linea) {
      var c = conceptosPorId[linea.conceptoId];
      var qty = Number(linea.cantidad) || 0;
      var label = lang === 'en' ? c.label_en : c.label_es;
      var unidad = lang === 'en' ? c.unidad_en : c.unidad_es;
      var cantidadTxt = c.modo === 'a_medida' ? '—' : qty + ' ' + unidad;
      var horquillaTxt;
      if (c.modo === 'a_medida') horquillaTxt = TXT[lang].aMedida;
      else if (c.modo === 'desde_mensual') horquillaTxt = TXT[lang].desdeCantidad + ' ' + formatEUR(linea.horquillaDesde, lang) + ' ' + TXT[lang].mesUnidad;
      else if (c.modo === 'desde') horquillaTxt = TXT[lang].desdeCantidad + ' ' + formatEUR(linea.horquillaDesde, lang) + ' €';
      else horquillaTxt = formatEUR(linea.horquillaMin, lang) + '–' + formatEUR(linea.horquillaMax, lang) + ' €';
      return { label: label, cantidadTxt: cantidadTxt, horquillaTxt: horquillaTxt };
    });
  }

  function detallesPorFase() {
    var porFase = {};
    detalles.forEach(function (d) {
      if (!d.descripcion.trim() && !importeDetalle(d)) return; // ignora filas vacías
      if (!porFase[d.faseId]) porFase[d.faseId] = [];
      porFase[d.faseId].push(d);
    });
    return FASES.filter(function (f) { return porFase[f.id] && porFase[f.id].length; })
      .map(function (f) { return { fase: f, items: porFase[f.id] }; });
  }

  function generarDoc() {
    var grupos = detallesPorFase();
    if (!lineas.length && !grupos.length) {
      lineasVacioAviso.hidden = false;
      return;
    }
    lineasVacioAviso.hidden = true;

    var lang = document.getElementById('pres_idioma').value === 'en' ? 'en' : 'es';
    var t = TXT[lang];
    var cliente = document.getElementById('pres_cliente').value.trim() || t.sinCliente;
    var obra = document.getElementById('pres_obra').value.trim();
    var zona = document.getElementById('pres_zona').value.trim();
    var duracion = document.getElementById('pres_duracion').value.trim();
    var notas = document.getElementById('pres_notas').value.trim();
    var ivaOpcion = document.getElementById('pres_iva').value;
    var incluirGarantia = document.getElementById('pres_garantia').checked;
    var condicionesPago = pagoTexto.value.trim();
    var ref = generarReferencia();
    var fecha = fechaFormateada(lang);

    // --- Sección 1: resumen rápido ---
    var rapidaHtml = '';
    if (lineas.length) {
      var filasRapidas = buildFilasRapidas(lang);
      var filasRapidasHtml = filasRapidas.map(function (f) {
        return '<tr><td>' + escapeHtml(f.label) + '</td><td>' + escapeHtml(f.cantidadTxt) + '</td><td>' + escapeHtml(f.horquillaTxt) + '</td></tr>';
      }).join('');
      var tR = calcularTotalesRapidos();
      var totalRapidoTxt = formatEUR(tR.totalMin, lang) + '–' + formatEUR(tR.totalMax, lang) + ' €';
      var notasExtra = [];
      if (tR.tieneAbierto) notasExtra.push(t.openNote);
      if (tR.tieneMensual) notasExtra.push(t.monthlyNote.replace('{m}', formatEUR(tR.tieneMensual, lang)));
      if (tR.tieneAMedida) notasExtra.push(t.customNote);
      rapidaHtml =
        '<h3 class="pdoc-fase-heading">' + t.seccionRapida + '</h3>' +
        '<table class="pdoc-table"><thead><tr><th>' + t.thConcepto + '</th><th>' + t.thCantidad + '</th><th>' + t.thHorquilla + '</th></tr></thead>' +
        '<tbody>' + filasRapidasHtml + '</tbody>' +
        '<tfoot><tr><td colspan="2">' + t.total + '</td><td>' + totalRapidoTxt + '</td></tr></tfoot></table>' +
        (notasExtra.length ? '<p class="pdoc-total-note">' + notasExtra.map(escapeHtml).join('<br>') + '</p>' : '');
    }

    // --- Sección 2: desglose detallado por fases ---
    var detalleHtml = '';
    var totalDetalle = 0;
    if (grupos.length) {
      var faseBloques = grupos.map(function (g, idx) {
        var filas = g.items.map(function (d) {
          var importe = importeDetalle(d);
          totalDetalle += importe;
          var desc = escapeHtml(d.descripcion || '—');
          if (d.desglosar) {
            desc += '<span class="pdoc-detalle-desc-sub">' + formatEUR(Number(d.manoObra) || 0, lang) + ' € ' + t.manoObra + ' + ' + formatEUR(Number(d.materiales) || 0, lang) + ' € ' + t.materiales + '</span>';
          }
          return '<tr><td>' + desc + '</td><td>' + formatEUR(importe, lang) + ' €</td></tr>';
        }).join('');
        var subtotalFase = g.items.reduce(function (s, d) { return s + importeDetalle(d); }, 0);
        var faseLabel = lang === 'en' ? g.fase.label_en : g.fase.label_es;
        return (
          '<h4 class="pdoc-fase-heading">' + (idx + 1) + '. ' + escapeHtml(faseLabel) + '</h4>' +
          '<table class="pdoc-table pdoc-table-detalle"><tbody>' + filas + '</tbody>' +
          '<tfoot><tr class="pdoc-fase-subtotal"><td>' + t.subtotalFase + '</td><td>' + formatEUR(subtotalFase, lang) + ' €</td></tr></tfoot></table>'
        );
      }).join('');

      var ivaBloque = '';
      if (ivaOpcion === '10' || ivaOpcion === '21') {
        var pct = Number(ivaOpcion);
        var ivaImporte = totalDetalle * (pct / 100);
        var totalConIva = totalDetalle + ivaImporte;
        ivaBloque =
          '<table class="pdoc-table"><tbody>' +
          '<tr class="pdoc-iva-row"><td>' + t.baseImponible + '</td><td>' + formatEUR(totalDetalle, lang) + ' €</td></tr>' +
          '<tr class="pdoc-iva-row"><td>' + t.ivaLabel + ' (' + pct + '%)</td><td>' + formatEUR(ivaImporte, lang) + ' €</td></tr>' +
          '</tbody><tfoot><tr><td>' + t.totalConIva + '</td><td>' + formatEUR(totalConIva, lang) + ' €</td></tr></tfoot></table>';
      } else {
        ivaBloque = '<table class="pdoc-table"><tbody></tbody><tfoot><tr><td>' + t.totalDetalle + '</td><td>' + formatEUR(totalDetalle, lang) + ' €</td></tr></tfoot></table>';
      }

      detalleHtml = '<h3 class="pdoc-fase-heading" style="margin-top:2rem;border-bottom:2px solid var(--ink);padding-bottom:0.5rem;">' + t.seccionDetalle + '</h3>' + faseBloques + ivaBloque;
    }

    // --- Condiciones ---
    var condFilas = [];
    if (duracion) condFilas.push('<dt>' + t.condDuracion + '</dt><dd>' + escapeHtml(duracion) + '</dd>');
    if (condicionesPago) condFilas.push('<dt>' + t.condPago + '</dt><dd>' + escapeHtml(condicionesPago) + '</dd>');
    if (ivaOpcion === '10') condFilas.push('<dt>' + t.ivaLabel + '</dt><dd>' + t.ivaNota10 + '</dd>');
    else if (ivaOpcion === '21') condFilas.push('<dt>' + t.ivaLabel + '</dt><dd>' + t.ivaNota21 + '</dd>');
    if (incluirGarantia) condFilas.push('<dt>' + t.condGarantia + '</dt><dd>' + t.garantiaTexto + '</dd>');
    var condicionesHtml = condFilas.length ? '<dl class="pdoc-condiciones">' + condFilas.join('') + '</dl>' : '';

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
        (zona ? '<div><dt>' + t.zona + '</dt><dd>' + escapeHtml(zona) + '</dd></div>' : '') +
      '</dl>' +
      rapidaHtml + detalleHtml +
      condicionesHtml +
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
    var metaDivs = docEl.querySelectorAll('.pdoc-meta div');
    metaDivs.forEach(function (div) { lines.push(div.textContent); });
    lines.push('');
    docEl.querySelectorAll('.pdoc-client > div').forEach(function (div) {
      lines.push(div.querySelector('dt').textContent + ': ' + div.querySelector('dd').textContent);
    });

    docEl.querySelectorAll('.pdoc-fase-heading, .pdoc-table').forEach(function (el) {
      if (el.classList.contains('pdoc-fase-heading')) {
        lines.push('');
        lines.push('— ' + el.textContent.toUpperCase() + ' —');
        return;
      }
      el.querySelectorAll('tbody tr').forEach(function (tr) {
        var tds = tr.querySelectorAll('td');
        if (tds.length === 3) lines.push('- ' + tds[0].textContent + ' (' + tds[1].textContent + '): ' + tds[2].textContent);
        else if (tds.length === 2) lines.push('- ' + tds[0].textContent.replace(/\s+/g, ' ') + ': ' + tds[1].textContent);
      });
      var foot = el.querySelector('tfoot tr');
      if (foot) {
        var ftds = foot.querySelectorAll('td');
        if (ftds.length === 2) lines.push('  ' + ftds[0].textContent + ': ' + ftds[1].textContent);
      }
    });

    var condEl = docEl.querySelector('.pdoc-condiciones');
    if (condEl) {
      lines.push('');
      lines.push('— ' + t.condiciones.toUpperCase() + ' —');
      condEl.querySelectorAll('dt').forEach(function (dt, i) {
        lines.push(dt.textContent + ': ' + condEl.querySelectorAll('dd')[i].textContent);
      });
    }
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
    lineas = []; addLinea();
    detalles = []; addDetalle();
    document.getElementById('pres_cliente').value = '';
    document.getElementById('pres_obra').value = '';
    document.getElementById('pres_zona').value = '';
    document.getElementById('pres_duracion').value = '';
    document.getElementById('pres_notas').value = '';
    document.getElementById('pres_iva').value = 'none';
    document.getElementById('pres_garantia').checked = true;
    pagoPreset.value = '';
    pagoTexto.value = '';
    docWrap.hidden = true;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
