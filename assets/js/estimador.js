(function () {
  'use strict';

  var form = document.getElementById('estimadorForm');
  if (!form) return;

  var progreso = document.getElementById('estimadorProgreso');
  var pasos = Array.prototype.slice.call(form.querySelectorAll('.estimador-paso'));
  var progresoPasos = Array.prototype.slice.call(progreso.querySelectorAll('.estimador-progreso-paso'));
  var procesando = document.getElementById('estimadorProcesando');
  var procesandoTexto = document.getElementById('estimadorProcesandoTexto');
  var resultado = document.getElementById('estimadorResultado');
  var errorBox = document.getElementById('estimadorError');
  var fotosInput = document.getElementById('est_fotos');
  var previews = document.getElementById('estimadorPreviews');
  var dropzoneTexto = document.getElementById('estimadorDropzoneTexto');

  var estado = { tipo_obra: null, calidad: null, sesion: null };
  var archivosSeleccionados = [];

  function irAPaso(n) {
    pasos.forEach(function (p) {
      p.classList.toggle('is-active', Number(p.getAttribute('data-paso')) === n);
    });
    progresoPasos.forEach(function (p) {
      var num = Number(p.getAttribute('data-paso'));
      p.classList.toggle('is-active', num === n);
      p.classList.toggle('is-done', num < n);
    });
    errorBox.hidden = true;
  }

  function pasoActual() {
    var activo = pasos.find(function (p) { return p.classList.contains('is-active'); });
    return activo ? Number(activo.getAttribute('data-paso')) : 1;
  }

  // ---- Paso 1 y 3: selección de opciones con auto-avance ----
  form.querySelectorAll('[data-campo]').forEach(function (grupo) {
    var campo = grupo.getAttribute('data-campo');
    grupo.querySelectorAll('.estimador-opcion').forEach(function (btn) {
      btn.addEventListener('click', function () {
        grupo.querySelectorAll('.estimador-opcion').forEach(function (b) { b.classList.remove('is-selected'); });
        btn.classList.add('is-selected');
        estado[campo] = btn.getAttribute('data-valor');
        irAPaso(pasoActual() + 1);
      });
    });
  });

  // ---- Navegación atrás/siguiente ----
  form.querySelectorAll('.estimador-atras').forEach(function (btn) {
    btn.addEventListener('click', function () { irAPaso(Math.max(1, pasoActual() - 1)); });
  });
  form.querySelectorAll('.estimador-siguiente').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var actual = pasoActual();
      if (actual === 2) {
        var m2 = document.getElementById('est_m2');
        var cp = document.getElementById('est_cp');
        if (!m2.value || Number(m2.value) <= 0) { m2.focus(); return; }
        if (!cp.value || !/^\d{5}$/.test(cp.value)) { cp.focus(); return; }
      }
      irAPaso(actual + 1);
    });
  });

  // ---- Paso 4: fotos ----
  fotosInput.addEventListener('change', function () {
    var nuevos = Array.prototype.slice.call(fotosInput.files);
    archivosSeleccionados = archivosSeleccionados.concat(nuevos).slice(0, 6);
    renderPreviews();
  });

  function renderPreviews() {
    previews.innerHTML = '';
    dropzoneTexto.textContent = archivosSeleccionados.length
      ? archivosSeleccionados.length + ' foto(s) seleccionadas — toca para añadir más'
      : 'Toca para elegir fotos, o arrástralas aquí';
    archivosSeleccionados.forEach(function (file, i) {
      var url = URL.createObjectURL(file);
      var div = document.createElement('div');
      div.className = 'estimador-preview';
      div.innerHTML = '<img src="' + url + '" alt=""><button type="button" aria-label="Quitar">✕</button>';
      div.querySelector('button').addEventListener('click', function () {
        archivosSeleccionados.splice(i, 1);
        renderPreviews();
      });
      previews.appendChild(div);
    });
  }

  var MENSAJES_PROCESANDO = [
    'Analizando tus fotos…',
    'Detectando el alcance de la reforma…',
    'Calculando tu horquilla de precio…',
    'Casi listo…',
  ];

  function mostrarError(mensaje) {
    errorBox.textContent = mensaje;
    errorBox.hidden = false;
  }

  var MENSAJES_ERROR = {
    turnstile_failed: 'No hemos podido verificar que eres una persona. Recarga la página e inténtalo de nuevo.',
    rate_limited: 'Has alcanzado el número de estimaciones disponibles por hoy. Escríbenos por WhatsApp y te ayudamos directamente.',
    invalid_m2: 'Revisa los metros cuadrados indicados.',
    no_files: 'Sube al menos una foto para continuar.',
    too_many_files: 'Como máximo 6 fotos.',
    no_valid_photos: 'No hemos podido procesar ninguna de las fotos. Prueba con otras.',
    not_configured: 'El estimador no está disponible ahora mismo. Escríbenos por WhatsApp.',
  };

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (archivosSeleccionados.length === 0) {
      mostrarError('Sube al menos una foto para continuar.');
      return;
    }
    var turnstileInput = form.querySelector('[name="cf-turnstile-response"]');
    var turnstileToken = turnstileInput ? turnstileInput.value : '';

    var fd = new FormData();
    fd.append('tipo_obra', estado.tipo_obra || '');
    fd.append('m2', document.getElementById('est_m2').value);
    fd.append('cp', document.getElementById('est_cp').value);
    fd.append('calidad', estado.calidad || '');
    fd.append('cf-turnstile-response', turnstileToken);
    archivosSeleccionados.forEach(function (file) { fd.append('fotos', file); });

    form.hidden = true;
    procesando.hidden = false;
    var msgIndex = 0;
    procesandoTexto.textContent = MENSAJES_PROCESANDO[0];
    var interval = setInterval(function () {
      msgIndex = Math.min(msgIndex + 1, MENSAJES_PROCESANDO.length - 1);
      procesandoTexto.textContent = MENSAJES_PROCESANDO[msgIndex];
    }, 6000);

    try {
      var res = await fetch('/api/estimador', { method: 'POST', body: fd });
      var data = await res.json();
      clearInterval(interval);
      procesando.hidden = true;

      if (!data.ok) {
        form.hidden = false;
        mostrarError(MENSAJES_ERROR[data.error] || 'No hemos podido calcular la estimación. Inténtalo de nuevo.');
        return;
      }

      estado.sesion = data.sesion;
      renderResultado(data);
      resultado.hidden = false;
    } catch (e) {
      clearInterval(interval);
      procesando.hidden = true;
      form.hidden = false;
      mostrarError('Error de red. Comprueba tu conexión e inténtalo de nuevo.');
    }
  });

  function etiqueta(valor) {
    return String(valor).replace(/_/g, ' ').replace(/^\w/, function (c) { return c.toUpperCase(); });
  }

  function renderResultado(data) {
    document.getElementById('estimadorRango').textContent =
      data.rango_min.toLocaleString('es-ES') + ' € – ' + data.rango_max.toLocaleString('es-ES') + ' €';

    var plazoEl = document.getElementById('estimadorPlazo');
    plazoEl.textContent = data.plazo_semanas_min
      ? data.plazo_semanas_min + '–' + data.plazo_semanas_max + ' semanas aprox.'
      : 'Se confirma en la visita técnica.';

    var alcanceEl = document.getElementById('estimadorAlcance');
    alcanceEl.innerHTML = '';
    var items = []
      .concat((data.alcance_detectado.elementos_a_retirar || []).map(function (e) { return 'Retirar: ' + etiqueta(e); }))
      .concat((data.alcance_detectado.instalaciones_a_renovar || []).map(function (e) { return 'Renovar instalación: ' + etiqueta(e); }));
    if (!items.length) items = ['Reforma de acabados, sin cambios estructurales detectados.'];
    items.forEach(function (texto) {
      var li = document.createElement('li');
      li.textContent = texto;
      alcanceEl.appendChild(li);
    });
  }

  document.getElementById('estimadorLeadBtn').addEventListener('click', async function () {
    var email = document.getElementById('est_lead_email').value.trim();
    var leadError = document.getElementById('estimadorLeadError');
    leadError.hidden = true;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      leadError.textContent = 'Introduce un email válido.';
      leadError.hidden = false;
      return;
    }
    var btn = this;
    btn.disabled = true;
    try {
      var res = await fetch('/api/estimador-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sesion: estado.sesion,
          email: email,
          nombre: document.getElementById('est_lead_nombre').value.trim(),
          telefono: document.getElementById('est_lead_telefono').value.trim(),
        }),
      });
      var data = await res.json();
      if (data.ok) {
        document.getElementById('estimadorLeadForm').hidden = true;
        document.getElementById('estimadorLeadOk').hidden = false;
      } else {
        leadError.textContent = 'No hemos podido enviarlo. Inténtalo de nuevo o escríbenos por WhatsApp.';
        leadError.hidden = false;
      }
    } catch (e) {
      leadError.textContent = 'Error de red. Inténtalo de nuevo.';
      leadError.hidden = false;
    } finally {
      btn.disabled = false;
    }
  });
})();
