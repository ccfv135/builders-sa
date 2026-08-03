(function () {
  'use strict';

  var TOKEN_KEY = 'builders_sa_admin_token';
  var ESTADOS = ['pendiente', 'en_curso', 'completado'];
  var ESTADO_LABELS = { pendiente: 'Pendiente', en_curso: 'En curso', completado: 'Completado' };

  var loginGate = document.getElementById('login-gate');
  var loginForm = document.getElementById('login-form');
  var loginError = document.getElementById('login-error');
  var adminPanel = document.getElementById('admin-panel');

  var obraId = new URLSearchParams(window.location.search).get('id');

  var cabecera = document.getElementById('obra-cabecera');
  var generalForm = document.getElementById('obra-general-form');
  var generalResultado = document.getElementById('general-resultado');
  var fasesLista = document.getElementById('fases-lista');
  var partidasLista = document.getElementById('partidas-lista');

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  function estadoOptions(actual) {
    return ESTADOS.map(function (v) {
      return '<option value="' + v + '"' + (actual === v ? ' selected' : '') + '>' + ESTADO_LABELS[v] + '</option>';
    }).join('');
  }

  function authFetch(url, options) {
    options = options || {};
    options.headers = Object.assign({}, options.headers, { Authorization: 'Bearer ' + getToken() });
    return fetch(url, options);
  }

  function handleUnauthorized(res) {
    if (res.status !== 401) return false;
    sessionStorage.removeItem(TOKEN_KEY);
    loginGate.hidden = false;
    adminPanel.hidden = true;
    loginError.hidden = false;
    return true;
  }

  function showPanel() {
    loginGate.hidden = true;
    adminPanel.hidden = false;
    cargarObra();
  }

  async function cargarObra() {
    if (!obraId) {
      cabecera.textContent = 'Falta el parámetro "id" en la URL.';
      fasesLista.textContent = '';
      partidasLista.textContent = '';
      return;
    }
    try {
      var res = await authFetch('/api/admin/obras/' + obraId);
      if (handleUnauthorized(res)) return;
      var data = await res.json();
      if (!data.ok) {
        cabecera.textContent = 'No se pudo cargar la obra (' + (data.error || 'error') + ').';
        fasesLista.textContent = '';
        partidasLista.textContent = '';
        return;
      }
      renderCabecera(data.obra);
      renderGeneral(data.obra);
      renderFases(data.fases);
      renderPartidas(data.partidas);
    } catch (e) {
      cabecera.textContent = 'Error de red al cargar la obra.';
    }
  }

  function renderCabecera(obra) {
    cabecera.innerHTML =
      '<div class="obra-cabecera-titulo">' + escapeHtml(obra.titulo) + '</div>' +
      '<div class="obra-cabecera-meta">' +
      escapeHtml(obra.referencia) + ' · ' + escapeHtml(obra.cliente_nombre) +
      ' · <a href="/obra/' + escapeHtml(obra.token_portal) + '" target="_blank" rel="noopener">Ver portal del cliente →</a>' +
      '</div>';
  }

  function renderGeneral(obra) {
    document.getElementById('general_estado').value = obra.estado;
    document.getElementById('general_fecha_entrega').value = obra.fecha_entrega_prevista || '';
  }

  function renderFases(fases) {
    var activas = fases.filter(function (f) { return f.aplica; });
    if (!activas.length) {
      fasesLista.textContent = 'Esta obra no tiene fases activas.';
      return;
    }
    fasesLista.innerHTML = activas.map(function (f) {
      return (
        '<div class="avance-row" data-fase-id="' + f.id + '">' +
        '<div class="avance-row-nombre">' + escapeHtml(f.nombre_es) + '</div>' +
        '<div class="avance-row-grid">' +
        '<div><label>Estado</label><select class="fase-estado">' + estadoOptions(f.estado) + '</select></div>' +
        '<div><label>Avance %</label><input type="number" class="fase-pct" min="0" max="100" value="' + f.pct_avance + '"></div>' +
        '<div><label>Inicio real</label><input type="date" class="fase-inicio-real" value="' + (f.fecha_inicio_real || '') + '"></div>' +
        '<div><label>Fin real</label><input type="date" class="fase-fin-real" value="' + (f.fecha_fin_real || '') + '"></div>' +
        '<div><button type="button" class="btn btn-primary fase-guardar">Guardar</button></div>' +
        '</div>' +
        '<div class="avance-row-msg"></div>' +
        '</div>'
      );
    }).join('');
  }

  function renderPartidas(partidas) {
    if (!partidas.length) {
      partidasLista.textContent = 'Esta obra no tiene partidas dadas de alta.';
      return;
    }
    partidasLista.innerHTML = partidas.map(function (p) {
      return (
        '<div class="avance-row" data-partida-id="' + p.id + '">' +
        '<div class="avance-row-nombre">' + escapeHtml(p.nombre) + '</div>' +
        '<div class="avance-row-grid">' +
        '<div><label>Estado</label><select class="partida-estado">' + estadoOptions(p.estado) + '</select></div>' +
        '<div><label>Avance %</label><input type="number" class="partida-pct" min="0" max="100" value="' + p.pct_avance + '"></div>' +
        '<div><label>Importe real (€)</label><input type="number" class="partida-importe" step="0.01" value="' + (p.importe_real ?? '') + '"></div>' +
        '<div><button type="button" class="btn btn-primary partida-guardar">Guardar</button></div>' +
        '</div>' +
        '<div class="avance-row-msg"></div>' +
        '</div>'
      );
    }).join('');
  }

  function mostrarMensaje(container, ok, texto) {
    container.textContent = texto;
    container.className = 'avance-row-msg ' + (ok ? 'avance-row-guardado' : 'avance-row-error');
  }

  generalForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    var payload = {
      estado: document.getElementById('general_estado').value,
      fecha_entrega_prevista: document.getElementById('general_fecha_entrega').value || null,
    };
    try {
      var res = await authFetch('/api/admin/obras/' + obraId, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (handleUnauthorized(res)) return;
      var data = await res.json();
      generalResultado.hidden = false;
      generalResultado.innerHTML = data.ok
        ? '<div class="admin-resultado-ok">Datos generales guardados.</div>'
        : '<div class="admin-resultado-error">Error: ' + escapeHtml(data.error || 'desconocido') + '</div>';
    } catch (e) {
      generalResultado.hidden = false;
      generalResultado.innerHTML = '<div class="admin-resultado-error">Error de red.</div>';
    }
  });

  fasesLista.addEventListener('click', async function (event) {
    var btn = event.target.closest('.fase-guardar');
    if (!btn) return;
    var row = btn.closest('.avance-row');
    var msg = row.querySelector('.avance-row-msg');
    var payload = {
      fase_id: Number(row.getAttribute('data-fase-id')),
      estado: row.querySelector('.fase-estado').value,
      pct_avance: row.querySelector('.fase-pct').value,
      fecha_inicio_real: row.querySelector('.fase-inicio-real').value || null,
      fecha_fin_real: row.querySelector('.fase-fin-real').value || null,
    };
    btn.disabled = true;
    try {
      var res = await authFetch('/api/admin/obras/' + obraId + '/fases', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (handleUnauthorized(res)) return;
      var data = await res.json();
      mostrarMensaje(msg, data.ok, data.ok ? 'Guardado.' : 'Error: ' + (data.error || 'desconocido'));
    } catch (e) {
      mostrarMensaje(msg, false, 'Error de red.');
    } finally {
      btn.disabled = false;
    }
  });

  partidasLista.addEventListener('click', async function (event) {
    var btn = event.target.closest('.partida-guardar');
    if (!btn) return;
    var row = btn.closest('.avance-row');
    var msg = row.querySelector('.avance-row-msg');
    var importeVal = row.querySelector('.partida-importe').value;
    var payload = {
      partida_id: Number(row.getAttribute('data-partida-id')),
      estado: row.querySelector('.partida-estado').value,
      pct_avance: row.querySelector('.partida-pct').value,
      importe_real: importeVal === '' ? null : importeVal,
    };
    btn.disabled = true;
    try {
      var res = await authFetch('/api/admin/obras/' + obraId + '/partidas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (handleUnauthorized(res)) return;
      var data = await res.json();
      mostrarMensaje(msg, data.ok, data.ok ? 'Guardado.' : 'Error: ' + (data.error || 'desconocido'));
    } catch (e) {
      mostrarMensaje(msg, false, 'Error de red.');
    } finally {
      btn.disabled = false;
    }
  });

  // --- Fotos e informes (App 10) ---

  var fotosUploadForm = document.getElementById('fotos-upload-form');
  var fotosUploadResultado = document.getElementById('fotos-upload-resultado');
  var fotosSemanaInput = document.getElementById('fotos_semana');
  var btnGenerarInforme = document.getElementById('btn-generar-informe');
  var informeProgreso = document.getElementById('informe-progreso');
  var informeRevision = document.getElementById('informe-revision');
  var informeAnomalias = document.getElementById('informe-anomalias');
  var informeAvance = document.getElementById('informe-avance');
  var informeTextoEs = document.getElementById('informe_texto_es');
  var informeTextoCliente = document.getElementById('informe_texto_cliente');
  var informeFotosGrid = document.getElementById('informe-fotos-grid');
  var btnGuardarBorrador = document.getElementById('btn-guardar-borrador');
  var btnPublicarInforme = document.getElementById('btn-publicar-informe');
  var informePublicarResultado = document.getElementById('informe-publicar-resultado');

  var currentInformeId = null;
  var currentSemana = null;

  function hoyComoSemanaISO() {
    var d = new Date();
    var target = new Date(d.valueOf());
    var dayNr = (d.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNr + 3);
    var firstThursday = target.valueOf();
    target.setMonth(0, 1);
    if (target.getDay() !== 4) {
      target.setMonth(0, 1 + ((4 - target.getDay()) + 7) % 7);
    }
    var week = 1 + Math.ceil((firstThursday - target) / 604800000);
    return d.getFullYear() + '-W' + (week < 10 ? '0' + week : week);
  }
  if (fotosSemanaInput) fotosSemanaInput.value = hoyComoSemanaISO();

  if (fotosUploadForm) {
    fotosUploadForm.addEventListener('submit', async function (event) {
      event.preventDefault();
      var semana = fotosSemanaInput.value.trim();
      var files = document.getElementById('fotos_input').files;
      if (!semana || !files.length) return;

      var formData = new FormData();
      formData.append('semana', semana);
      for (var i = 0; i < files.length; i++) formData.append('fotos', files[i]);

      var btn = fotosUploadForm.querySelector('button[type="submit"]');
      btn.disabled = true;
      fotosUploadResultado.innerHTML = 'Subiendo…';
      try {
        var res = await authFetch('/api/admin/obras/' + obraId + '/fotos', { method: 'POST', body: formData });
        if (handleUnauthorized(res)) return;
        var data = await res.json();
        if (!data.ok) {
          fotosUploadResultado.innerHTML = '<div class="admin-resultado-error">Error: ' + escapeHtml(data.error || 'desconocido') + '</div>';
        } else {
          var lineas = data.resultados.map(function (r) {
            return escapeHtml(r.nombre) + ': ' + (r.ok ? 'subida' : 'error (' + escapeHtml(r.error) + ')');
          });
          fotosUploadResultado.innerHTML = '<div class="admin-resultado-ok">' + lineas.join('<br>') + '</div>';
        }
      } catch (e) {
        fotosUploadResultado.innerHTML = '<div class="admin-resultado-error">Error de red.</div>';
      } finally {
        btn.disabled = false;
      }
    });
  }

  async function cargarImagenProtegida(imgEl, r2Key) {
    try {
      var res = await authFetch('/media/' + r2Key);
      if (!res.ok) return;
      var blob = await res.blob();
      imgEl.src = URL.createObjectURL(blob);
    } catch (e) {
      // si falla la carga de una miniatura, se deja el hueco vacío, no bloquea el resto
    }
  }

  function renderFotosGrid(fotos) {
    informeFotosGrid.innerHTML = fotos.map(function (f) {
      var incluida = !!f.incluir_en_informe;
      return (
        '<div class="foto-item' + (incluida ? '' : ' excluida') + '" data-foto-id="' + f.id + '">' +
        '<img data-r2key="' + escapeHtml(f.r2_key) + '" alt="">' +
        '<div class="foto-item-meta">' +
        (f.fase_detectada ? escapeHtml(f.fase_detectada) : 'sin analizar') +
        (f.hay_personas ? ' · con personas' : '') +
        '<label><input type="checkbox" class="foto-incluir" ' + (incluida ? 'checked' : '') + '> Incluir en informe</label>' +
        '</div></div>'
      );
    }).join('');
    var imgs = informeFotosGrid.querySelectorAll('img[data-r2key]');
    imgs.forEach(function (img) { cargarImagenProtegida(img, img.getAttribute('data-r2key')); });
  }

  informeFotosGrid.addEventListener('change', async function (event) {
    if (!event.target.classList.contains('foto-incluir')) return;
    var item = event.target.closest('.foto-item');
    var fotoId = Number(item.getAttribute('data-foto-id'));
    var incluir = event.target.checked;
    item.classList.toggle('excluida', !incluir);
    try {
      var res = await authFetch('/api/admin/obras/' + obraId + '/fotos', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ foto_id: fotoId, incluir_en_informe: incluir }),
      });
      handleUnauthorized(res);
    } catch (e) {
      // revertir visualmente si falla la red, no crítico para el resto del flujo
    }
  });

  function renderAnomalias(resumen) {
    if (!resumen.anomalias || !resumen.anomalias.length) {
      informeAnomalias.innerHTML = '';
      return;
    }
    informeAnomalias.innerHTML = '<div class="anomalia-aviso">⚠ Hay fotos clasificadas en fases que no estaban previstas para esta obra: ' +
      resumen.anomalias.map(escapeHtml).join(', ') +
      '. Puede ser una ampliación de alcance real — revísalo antes de publicar.</div>';
  }

  if (btnGenerarInforme) {
    btnGenerarInforme.addEventListener('click', async function () {
      var semana = fotosSemanaInput.value.trim();
      if (!semana) {
        informeProgreso.textContent = 'Indica primero la semana.';
        return;
      }
      btnGenerarInforme.disabled = true;
      informeProgreso.textContent = 'Analizando fotos y redactando el informe… puede tardar uno o dos minutos si hay muchas fotos.';
      try {
        var res = await authFetch('/api/admin/obras/' + obraId + '/informes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ semana: semana }),
        });
        if (handleUnauthorized(res)) return;
        var data = await res.json();
        if (!data.ok) {
          informeProgreso.innerHTML = '<div class="admin-resultado-error">Error: ' + escapeHtml(data.error || 'desconocido') + '</div>';
          return;
        }
        informeProgreso.textContent = '';
        currentInformeId = data.informe_id;
        currentSemana = semana;
        informeTextoEs.value = data.texto_es || '';
        informeTextoCliente.value = data.texto_idioma_cliente || '';
        informeAvance.textContent = 'Avance estimado: ' + data.resumen.avanceEstimado + '% · ' + data.resumen.totalFotos + ' fotos analizadas.';
        renderAnomalias(data.resumen);

        var fotosRes = await authFetch('/api/admin/obras/' + obraId + '/fotos?semana=' + encodeURIComponent(semana));
        var fotosData = await fotosRes.json();
        renderFotosGrid(fotosData.ok ? fotosData.fotos : []);

        informeRevision.hidden = false;
        informePublicarResultado.innerHTML = '';
      } catch (e) {
        informeProgreso.innerHTML = '<div class="admin-resultado-error">Error de red.</div>';
      } finally {
        btnGenerarInforme.disabled = false;
      }
    });
  }

  if (btnGuardarBorrador) {
    btnGuardarBorrador.addEventListener('click', async function () {
      if (!currentInformeId) return;
      btnGuardarBorrador.disabled = true;
      try {
        var res = await authFetch('/api/admin/obras/' + obraId + '/informes', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            informe_id: currentInformeId,
            texto_es: informeTextoEs.value,
            texto_idioma_cliente: informeTextoCliente.value,
          }),
        });
        if (handleUnauthorized(res)) return;
        var data = await res.json();
        informePublicarResultado.innerHTML = data.ok
          ? '<div class="admin-resultado-ok">Cambios guardados.</div>'
          : '<div class="admin-resultado-error">Error: ' + escapeHtml(data.error || 'desconocido') + '</div>';
      } catch (e) {
        informePublicarResultado.innerHTML = '<div class="admin-resultado-error">Error de red.</div>';
      } finally {
        btnGuardarBorrador.disabled = false;
      }
    });
  }

  if (btnPublicarInforme) {
    btnPublicarInforme.addEventListener('click', async function () {
      if (!currentInformeId) return;
      btnPublicarInforme.disabled = true;
      try {
        var res = await authFetch('/api/admin/obras/' + obraId + '/informes', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            informe_id: currentInformeId,
            texto_es: informeTextoEs.value,
            texto_idioma_cliente: informeTextoCliente.value,
            estado: 'publicado',
          }),
        });
        if (handleUnauthorized(res)) return;
        var data = await res.json();
        informePublicarResultado.innerHTML = data.ok
          ? '<div class="admin-resultado-ok">Informe publicado. Ya es visible en el portal del cliente.</div>'
          : '<div class="admin-resultado-error">Error: ' + escapeHtml(data.error || 'desconocido') + '</div>';
      } catch (e) {
        informePublicarResultado.innerHTML = '<div class="admin-resultado-error">Error de red.</div>';
      } finally {
        btnPublicarInforme.disabled = false;
      }
    });
  }

  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var token = document.getElementById('admin-token').value.trim();
    if (!token) return;
    sessionStorage.setItem(TOKEN_KEY, token);
    loginError.hidden = true;
    showPanel();
  });

  if (getToken()) {
    showPanel();
  }
})();
