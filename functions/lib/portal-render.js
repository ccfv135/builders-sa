import { calcularAvanceGlobal, faseActual, diasRestantes, semaforoDesviacion, formatoFecha, formatoImporte } from './portal.js';
import { getStrings } from './portal-i18n.js';

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function renderResumen(obra, fases, t) {
  const avance = calcularAvanceGlobal(fases);
  const actual = faseActual(fases);
  const dias = diasRestantes(obra.fecha_entrega_prevista);
  const semaforo = semaforoDesviacion(fases);

  let diasTexto = '—';
  if (dias !== null) {
    if (dias > 0) diasTexto = `${dias} ${t.resumen.diasRestantes}`;
    else if (dias === 0) diasTexto = t.resumen.entregaHoy;
    else diasTexto = `${Math.abs(dias)} ${t.resumen.diasVencidos}`;
  }

  return `
  <section class="portal-section" id="resumen">
    <div class="container">
      <span class="portal-kicker">${escapeHtml(t.resumen.kicker)}</span>
      <h2>${escapeHtml(obra.titulo)}</h2>
      <div class="portal-stats">
        <div class="portal-stat">
          <div class="valor">${avance}%</div>
          <div class="etiqueta">${escapeHtml(t.resumen.avanceGlobal)}</div>
          <div class="progreso-barra"><span style="width:${avance}%"></span></div>
        </div>
        <div class="portal-stat">
          <div class="valor" style="font-size:1.15rem">${actual ? escapeHtml(actual.nombre_es) : escapeHtml(t.resumen.sinFaseActual)}</div>
          <div class="etiqueta">${escapeHtml(t.resumen.faseActual)}</div>
        </div>
        <div class="portal-stat">
          <div class="valor" style="font-size:1.15rem">${escapeHtml(formatoFecha(obra.fecha_entrega_prevista, obra.cliente_idioma))}</div>
          <div class="etiqueta">${escapeHtml(t.resumen.proximoHito)}</div>
        </div>
        <div class="portal-stat">
          <div class="valor" style="font-size:1.15rem">${escapeHtml(diasTexto)}</div>
        </div>
      </div>
      <div class="portal-alerta ${semaforo.nivel === 'alerta' ? 'alerta' : 'ok'}">
        ${semaforo.nivel === 'alerta' ? escapeHtml(t.resumen.alertaDesviacion) : escapeHtml(t.resumen.sinAlerta)}
      </div>
    </div>
  </section>`;
}

function renderCalendario(fases, idioma, t) {
  const activas = fases.filter(f => f.aplica).sort((a, b) => a.orden - b.orden);
  const hoy = new Date().toISOString().slice(0, 10);

  const filas = activas.map(f => {
    const desviado = f.estado !== 'completado' && f.fecha_fin_prev && f.fecha_fin_prev < hoy;
    const estadoLabel = { completado: t.calendario.completado, en_curso: t.calendario.enCurso, pendiente: t.calendario.pendiente }[f.estado] || f.estado;
    return `
      <div class="fase-row">
        <span class="fase-dot ${escapeHtml(f.estado)}"></span>
        <div>
          <div class="fase-nombre">${escapeHtml(f.nombre_es)}</div>
          <div class="fase-fechas">
            ${escapeHtml(t.calendario.previsto)}: ${escapeHtml(formatoFecha(f.fecha_inicio_prev, idioma))} – ${escapeHtml(formatoFecha(f.fecha_fin_prev, idioma))}
            ${f.fecha_inicio_real ? ` &nbsp;·&nbsp; ${escapeHtml(t.calendario.real)}: ${escapeHtml(formatoFecha(f.fecha_inicio_real, idioma))} – ${f.fecha_fin_real ? escapeHtml(formatoFecha(f.fecha_fin_real, idioma)) : '—'}` : ''}
            ${desviado ? `<br><span class="desviado">⚠ ${escapeHtml(t.calendario.desviado)}</span>` : ''}
          </div>
        </div>
        <span class="fase-estado-badge ${escapeHtml(f.estado)}">${escapeHtml(estadoLabel)}</span>
      </div>`;
  }).join('');

  return `
  <section class="portal-section" id="calendario">
    <div class="container">
      <span class="portal-kicker">${escapeHtml(t.calendario.kicker)}</span>
      <h2>${escapeHtml(t.calendario.titulo)}</h2>
      <div class="fases-timeline">${filas}</div>
    </div>
  </section>`;
}

function renderPartidas(partidas, t) {
  if (!partidas.length) {
    return `
    <section class="portal-section" id="partidas">
      <div class="container">
        <span class="portal-kicker">${escapeHtml(t.partidas.kicker)}</span>
        <h2>${escapeHtml(t.nav.partidas)}</h2>
        <div class="portal-vacio">—</div>
      </div>
    </section>`;
  }
  const filas = partidas.map(p => `
      <div class="partida-row">
        <div>${escapeHtml(p.nombre)}</div>
        <div class="avance-mini">${p.pct_avance}% · ${escapeHtml({ completado: 'Completado', en_curso: 'En curso', pendiente: 'Pendiente' }[p.estado] || p.estado)}</div>
        <div class="importe">${p.importe_presupuestado ? escapeHtml(formatoImporte(p.importe_presupuestado)) : '—'}</div>
      </div>`).join('');

  return `
  <section class="portal-section" id="partidas">
    <div class="container">
      <span class="portal-kicker">${escapeHtml(t.partidas.kicker)}</span>
      <h2>${escapeHtml(t.nav.partidas)}</h2>
      <div class="partidas-list">${filas}</div>
    </div>
  </section>`;
}

function renderInformeTexto(informe, idioma) {
  if (idioma !== 'es' && informe.texto_idioma_cliente) return informe.texto_idioma_cliente;
  return informe.texto_es || '';
}

function renderReportes(informes, fotos, idioma, t) {
  const bloques = informes.map(informe => {
    const fotosSemana = fotos.filter(f => f.semana === informe.semana);
    const galeria = fotosSemana.length
      ? `<div class="reporte-fotos-mini">${fotosSemana.map(f => `<img src="/media/${escapeHtml(f.r2_key)}" alt="${escapeHtml(f.descripcion_breve || '')}" loading="lazy">`).join('')}</div>`
      : '';
    return `
      <div class="reporte-item">
        <div class="reporte-item-header">
          <span class="reporte-semana">${escapeHtml(t.reportes.semana)} ${escapeHtml(informe.semana)}</span>
          ${informe.pct_avance_confirmado !== null && informe.pct_avance_confirmado !== undefined ? `<span class="reporte-avance">${informe.pct_avance_confirmado}% · ${escapeHtml(t.reportes.avance)}</span>` : ''}
        </div>
        <p class="reporte-texto">${escapeHtml(renderInformeTexto(informe, idioma)).replace(/\n/g, '<br>')}</p>
        ${galeria}
      </div>`;
  }).join('');

  return `
  <section class="portal-section" id="reportes">
    <div class="container">
      <span class="portal-kicker">${escapeHtml(t.reportes.kicker)}</span>
      <h2>${escapeHtml(t.nav.reportes)}</h2>
      <div class="reportes-list">${bloques}</div>
    </div>
  </section>`;
}

function renderFotos(fotos, t) {
  const grid = fotos.map(f => `
    <div class="foto-portal-item">
      <img src="/media/${escapeHtml(f.r2_key)}" alt="${escapeHtml(f.descripcion_breve || '')}" loading="lazy">
    </div>`).join('');

  return `
  <section class="portal-section" id="fotos">
    <div class="container">
      <span class="portal-kicker">${escapeHtml(t.fotos.kicker)}</span>
      <h2>${escapeHtml(t.nav.fotos)}</h2>
      <div class="fotos-portal-grid">${grid}</div>
    </div>
  </section>`;
}

function renderVacio(id, kicker, titulo, vacioTexto) {
  return `
  <section class="portal-section" id="${id}">
    <div class="container">
      <span class="portal-kicker">${escapeHtml(kicker)}</span>
      <h2>${escapeHtml(titulo)}</h2>
      <div class="portal-vacio">${escapeHtml(vacioTexto)}</div>
    </div>
  </section>`;
}

export function renderPortalPage({ obra, fases, partidas, informes, fotos, documentos, mensajes }) {
  const t = getStrings(obra.cliente_idioma);
  const title = `${obra.titulo} — S&A The Builders`;

  return `<!DOCTYPE html>
<html lang="${t.htmlLang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(title)}</title>
<link rel="icon" type="image/png" sizes="32x32" href="/assets/img/favicon-32.png">
<link rel="stylesheet" href="/assets/css/main.css?v=13">
<link rel="stylesheet" href="/assets/css/portal.css?v=2">
</head>
<body class="portal-body">

<header class="portal-header">
  <div class="container">
    <a class="portal-header-brand" href="/">
      <img src="/assets/img/logo.webp" alt="S&amp;A The Builders">
      <span>The Builders</span>
    </a>
    <div class="portal-header-obra">
      <div class="titulo">${escapeHtml(obra.titulo)}</div>
      <div class="cliente">${escapeHtml(obra.referencia)} · ${escapeHtml(obra.cliente_nombre)}</div>
    </div>
  </div>
</header>

<nav class="portal-nav">
  <div class="container">
    <a href="#resumen">${escapeHtml(t.nav.resumen)}</a>
    <a href="#calendario">${escapeHtml(t.nav.calendario)}</a>
    <a href="#partidas">${escapeHtml(t.nav.partidas)}</a>
    <a href="#reportes">${escapeHtml(t.nav.reportes)}</a>
    <a href="#fotos">${escapeHtml(t.nav.fotos)}</a>
    <a href="#documentos">${escapeHtml(t.nav.documentos)}</a>
    <a href="#mensajes">${escapeHtml(t.nav.mensajes)}</a>
  </div>
</nav>

<main>
  ${renderResumen(obra, fases, t)}
  ${renderCalendario(fases, obra.cliente_idioma, t)}
  ${renderPartidas(partidas, t)}
  ${informes.length ? renderReportes(informes, fotos, obra.cliente_idioma, t) : renderVacio('reportes', t.reportes.kicker, t.nav.reportes, t.reportes.vacio)}
  ${fotos.length ? renderFotos(fotos, t) : renderVacio('fotos', t.fotos.kicker, t.nav.fotos, t.fotos.vacio)}
  ${documentos.length ? '' : renderVacio('documentos', t.documentos.kicker, t.nav.documentos, t.documentos.vacio)}
  ${mensajes.length ? '' : renderVacio('mensajes', t.mensajes.kicker, t.nav.mensajes, t.mensajes.vacio)}
</main>

<footer class="portal-header" style="border-top:3px solid var(--copper); border-bottom:none; text-align:center;">
  <div class="container">
    <p style="color:rgba(255,255,255,0.7); font-size:0.9rem;">${escapeHtml(t.footer.contacto)}: <a href="https://wa.me/34604428293" style="color:var(--copper);">WhatsApp</a></p>
  </div>
</footer>

</body>
</html>`;
}

export function renderNotFound(idioma) {
  const t = getStrings(idioma);
  return `<!DOCTYPE html>
<html lang="${t.htmlLang}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${escapeHtml(t.notFound.titulo)}</title>
<link rel="stylesheet" href="/assets/css/main.css?v=13">
<link rel="stylesheet" href="/assets/css/portal.css?v=2">
</head>
<body class="portal-body">
  <div class="portal-notfound">
    <div>
      <h1>${escapeHtml(t.notFound.titulo)}</h1>
      <p>${escapeHtml(t.notFound.texto)}</p>
    </div>
  </div>
</body>
</html>`;
}
