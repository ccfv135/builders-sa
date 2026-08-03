(function () {
  'use strict';

  var TOKEN_KEY = 'builders_sa_admin_token';

  var loginGate = document.getElementById('login-gate');
  var loginForm = document.getElementById('login-form');
  var loginError = document.getElementById('login-error');
  var adminPanel = document.getElementById('admin-panel');
  var obrasLista = document.getElementById('obras-lista');
  var obraForm = document.getElementById('obra-form');
  var obraResultado = document.getElementById('obra-resultado');

  function getToken() {
    return sessionStorage.getItem(TOKEN_KEY) || '';
  }

  function showPanel() {
    loginGate.hidden = true;
    adminPanel.hidden = false;
    cargarObras();
  }

  async function cargarObras() {
    obrasLista.textContent = 'Cargando…';
    try {
      var res = await fetch('/api/admin/obras', {
        headers: { Authorization: 'Bearer ' + getToken() },
      });
      if (res.status === 401) {
        sessionStorage.removeItem(TOKEN_KEY);
        loginGate.hidden = false;
        adminPanel.hidden = true;
        loginError.hidden = false;
        return;
      }
      var data = await res.json();
      if (!data.ok) {
        obrasLista.textContent = 'No se pudieron cargar las obras.';
        return;
      }
      if (!data.obras.length) {
        obrasLista.textContent = 'Todavía no hay obras dadas de alta.';
        return;
      }
      var rows = data.obras
        .map(function (o) {
          return (
            '<tr>' +
            '<td>' + escapeHtml(o.referencia) + '</td>' +
            '<td>' + escapeHtml(o.titulo) + '</td>' +
            '<td>' + escapeHtml(o.cliente_nombre) + '</td>' +
            '<td>' + escapeHtml(o.estado) + '</td>' +
            '<td><a href="/admin/obra/?id=' + o.id + '">Editar avance →</a></td>' +
            '<td><a href="/obra/' + escapeHtml(o.token_portal) + '" target="_blank" rel="noopener">Ver portal →</a></td>' +
            '</tr>'
          );
        })
        .join('');
      obrasLista.innerHTML =
        '<table class="admin-table"><thead><tr><th>Ref.</th><th>Título</th><th>Cliente</th><th>Estado</th><th></th><th></th></tr></thead><tbody>' +
        rows +
        '</tbody></table>';
    } catch (e) {
      obrasLista.textContent = 'Error de red al cargar las obras.';
    }
  }

  function escapeHtml(value) {
    var div = document.createElement('div');
    div.textContent = value == null ? '' : String(value);
    return div.innerHTML;
  }

  loginForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var token = document.getElementById('admin-token').value.trim();
    if (!token) return;
    sessionStorage.setItem(TOKEN_KEY, token);
    loginError.hidden = true;
    showPanel();
  });

  obraForm.addEventListener('submit', async function (event) {
    event.preventDefault();
    var formData = new FormData(obraForm);
    var payload = Object.fromEntries(formData.entries());

    var submitBtn = obraForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;

    try {
      var res = await fetch('/api/admin/obras', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + getToken(),
        },
        body: JSON.stringify(payload),
      });
      var data = await res.json();
      obraResultado.hidden = false;
      if (data.ok) {
        obraResultado.innerHTML =
          '<div class="admin-resultado-ok">' +
          '<strong>Obra creada.</strong> Enlace mágico del portal:<br>' +
          '<a href="' + escapeHtml(data.url_pages_dev) + '" target="_blank" rel="noopener">' + escapeHtml(data.url_pages_dev) + '</a>' +
          '</div>';
        obraForm.reset();
        cargarObras();
      } else {
        obraResultado.innerHTML = '<div class="admin-resultado-error">Error: ' + escapeHtml(data.error || 'desconocido') + '</div>';
      }
    } catch (e) {
      obraResultado.hidden = false;
      obraResultado.innerHTML = '<div class="admin-resultado-error">Error de red al crear la obra.</div>';
    } finally {
      submitBtn.disabled = false;
    }
  });

  if (getToken()) {
    showPanel();
  }
})();
