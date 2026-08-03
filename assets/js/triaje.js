(function () {
  'use strict';

  var form = document.getElementById('triajeForm');
  if (!form) return;

  var procesando = document.getElementById('triajeProcesando');
  var procesandoTexto = document.getElementById('triajeProcesandoTexto');
  var resultado = document.getElementById('triajeResultado');
  var sinFiable = document.getElementById('triajeSinFiable');
  var errorBox = document.getElementById('triajeError');
  var fotosInput = document.getElementById('triaje_fotos');
  var previews = document.getElementById('triajePreviews');
  var dropzoneTexto = document.getElementById('triajeDropzoneTexto');

  var estado = { sesion: null };
  var archivosSeleccionados = [];

  var FAMILIA_LABEL = {
    humedades: 'Humedades',
    fisuras_y_grietas: 'Fisuras y grietas',
    fachada: 'Fachada',
    cubierta_y_terraza: 'Cubierta y terraza',
    piscina: 'Piscina',
    carpinteria: 'Carpintería',
  };
  var SEVERIDAD_LABEL = { leve: 'Leve', moderada: 'Moderada', grave: 'Grave', requiere_inspeccion_urgente: 'Requiere inspección urgente' };
  var URGENCIA_LABEL = { puede_esperar: 'Puede esperar', actuar_esta_temporada: 'Actuar esta temporada', actuar_ya: 'Actuar cuanto antes' };

  function etiqueta(valor) {
    return String(valor).replace(/_/g, ' ').replace(/^\w/, function (c) { return c.toUpperCase(); });
  }

  fotosInput.addEventListener('change', function () {
    var nuevos = Array.prototype.slice.call(fotosInput.files);
    archivosSeleccionados = archivosSeleccionados.concat(nuevos).slice(0, 2);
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

  var MENSAJES_PROCESANDO = ['Analizando tu foto…', 'Comparando con la taxonomía de patologías…', 'Casi listo…'];

  var MENSAJES_ERROR = {
    turnstile_failed: 'No hemos podido verificar que eres una persona. Recarga la página e inténtalo de nuevo.',
    rate_limited: 'Has alcanzado el número de orientaciones disponibles por hoy. Escríbenos por WhatsApp y te ayudamos directamente.',
    no_files: 'Sube al menos una foto para continuar.',
    too_many_files: 'Como máximo 2 fotos.',
    no_valid_photos: 'No hemos podido procesar la foto. Prueba con otra.',
    not_configured: 'El triaje no está disponible ahora mismo. Escríbenos por WhatsApp.',
  };

  function mostrarError(mensaje) {
    errorBox.textContent = mensaje;
    errorBox.hidden = false;
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    if (archivosSeleccionados.length === 0) {
      mostrarError('Sube al menos una foto para continuar.');
      return;
    }
    var turnstileInput = form.querySelector('[name="cf-turnstile-response"]');
    var turnstileToken = turnstileInput ? turnstileInput.value : '';

    var fd = new FormData();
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
      var res = await fetch('/api/triaje', { method: 'POST', body: fd });
      var data = await res.json();
      clearInterval(interval);
      procesando.hidden = true;

      if (!data.ok) {
        form.hidden = false;
        mostrarError(MENSAJES_ERROR[data.error] || 'No hemos podido procesar la foto. Inténtalo de nuevo.');
        return;
      }

      estado.sesion = data.sesion;

      if (!data.orientacion_fiable) {
        renderSinFiable(data);
        sinFiable.hidden = false;
      } else {
        renderResultado(data);
        resultado.hidden = false;
      }
    } catch (e) {
      clearInterval(interval);
      procesando.hidden = true;
      form.hidden = false;
      mostrarError('Error de red. Comprueba tu conexión e inténtalo de nuevo.');
    }
  });

  function renderSinFiable(data) {
    var lista = document.getElementById('triajeSugerenciasFotos');
    lista.innerHTML = '';
    var sugerencias = data.que_fotografiar_ademas && data.que_fotografiar_ademas.length
      ? data.que_fotografiar_ademas
      : ['Una foto con más luz y bien enfocada', 'Una foto más alejada mostrando el contexto completo'];
    sugerencias.forEach(function (texto) {
      var li = document.createElement('li');
      li.textContent = texto;
      lista.appendChild(li);
    });
  }

  function renderResultado(data) {
    var badge = document.getElementById('triajeSeveridadBadge');
    badge.textContent = SEVERIDAD_LABEL[data.severidad] || etiqueta(data.severidad);
    badge.className = 'triaje-badge-severidad ' + (data.severidad || '');

    document.getElementById('triajeClase').textContent =
      (FAMILIA_LABEL[data.familia] || etiqueta(data.familia)) + (data.clase_probable ? ' · ' + etiqueta(data.clase_probable) : '');
    document.getElementById('triajeExplicacion').textContent = data.explicacion_cliente || '';
    document.getElementById('triajeUrgencia').textContent = URGENCIA_LABEL[data.urgencia] || etiqueta(data.urgencia);
    document.getElementById('triajeRiesgo').textContent = data.riesgo_de_agravamiento || '—';

    document.getElementById('triajeAvisoInspeccion').hidden = !data.requiere_inspeccion_especializada;
  }

  document.getElementById('triajeLeadBtn').addEventListener('click', async function () {
    var email = document.getElementById('triaje_lead_email').value.trim();
    var leadError = document.getElementById('triajeLeadError');
    leadError.hidden = true;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      leadError.textContent = 'Introduce un email válido.';
      leadError.hidden = false;
      return;
    }
    var btn = this;
    btn.disabled = true;
    try {
      var res = await fetch('/api/triaje-lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sesion: estado.sesion,
          email: email,
          nombre: document.getElementById('triaje_lead_nombre').value.trim(),
          telefono: document.getElementById('triaje_lead_telefono').value.trim(),
        }),
      });
      var data = await res.json();
      if (data.ok) {
        document.getElementById('triajeLeadForm').hidden = true;
        document.getElementById('triajeLeadOk').hidden = false;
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
