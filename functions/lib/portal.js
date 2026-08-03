// Capa de datos del Portal de Obra (App 09). Sin dependencias externas: SQL directo sobre D1.

export async function getObraByToken(db, token) {
  if (!token || token.length < 16) return null;
  const obra = await db
    .prepare(
      `SELECT o.*, c.nombre AS cliente_nombre, c.idioma AS cliente_idioma
       FROM obras o JOIN clientes c ON c.id = o.cliente_id
       WHERE o.token_portal = ?`
    )
    .bind(token)
    .first();
  return obra || null;
}

export async function getObraFases(db, obraId) {
  const { results } = await db
    .prepare(
      `SELECT of.*, cf.slug, cf.nombre_es
       FROM obra_fases of JOIN catalogo_fases cf ON cf.id = of.catalogo_fase_id
       WHERE of.obra_id = ?
       ORDER BY of.orden ASC`
    )
    .bind(obraId)
    .all();
  return results || [];
}

export async function getPartidas(db, obraId) {
  const { results } = await db
    .prepare(`SELECT * FROM partidas WHERE obra_id = ? ORDER BY orden ASC`)
    .bind(obraId)
    .all();
  return results || [];
}

export async function getInformes(db, obraId) {
  const { results } = await db
    .prepare(
      `SELECT * FROM informes WHERE obra_id = ? AND estado = 'publicado' ORDER BY semana DESC`
    )
    .bind(obraId)
    .all();
  return results || [];
}

export async function getFotosPublicadas(db, obraId) {
  const { results } = await db
    .prepare(
      `SELECT f.id, f.r2_key, f.semana, fa.fase_detectada, fa.estancia, fa.descripcion_breve
       FROM fotos f JOIN foto_analisis fa ON fa.foto_id = f.id
       WHERE f.obra_id = ? AND fa.incluir_en_informe = 1
       ORDER BY f.subida_en DESC`
    )
    .bind(obraId)
    .all();
  return results || [];
}

export async function getDocumentos(db, obraId) {
  const { results } = await db
    .prepare(`SELECT * FROM documentos WHERE obra_id = ? ORDER BY subido_en DESC`)
    .bind(obraId)
    .all();
  return results || [];
}

export async function getMensajes(db, obraId) {
  const { results } = await db
    .prepare(`SELECT * FROM mensajes WHERE obra_id = ? ORDER BY creado_en ASC`)
    .bind(obraId)
    .all();
  return results || [];
}

/**
 * pct_avance global: solo sobre fases con aplica=1, ponderado por peso.
 * Una fase descartada no cuenta ni como pendiente ni como completada (§2.2.3).
 */
export function calcularAvanceGlobal(fases) {
  const activas = fases.filter(f => f.aplica);
  const pesoTotal = activas.reduce((sum, f) => sum + (f.peso || 0), 0);
  if (pesoTotal <= 0) return 0;
  const avancePonderado = activas.reduce((sum, f) => sum + (f.peso || 0) * (f.pct_avance || 0), 0);
  return Math.round(avancePonderado / pesoTotal);
}

export function faseActual(fases) {
  const activas = fases.filter(f => f.aplica).sort((a, b) => a.orden - b.orden);
  return activas.find(f => f.estado === 'en_curso') || activas.find(f => f.estado === 'pendiente') || null;
}

export function diasRestantes(fechaEntregaPrevista) {
  if (!fechaEntregaPrevista) return null;
  const hoy = new Date();
  const entrega = new Date(fechaEntregaPrevista + 'T00:00:00');
  const ms = entrega.getTime() - new Date(hoy.toISOString().slice(0, 10) + 'T00:00:00').getTime();
  return Math.round(ms / 86400000);
}

/**
 * Semáforo de desviación: compara fases activas cuya fecha_fin_prev ya pasó
 * y que no están completadas.
 */
export function semaforoDesviacion(fases) {
  const hoy = new Date().toISOString().slice(0, 10);
  const desviadas = fases.filter(
    f => f.aplica && f.estado !== 'completado' && f.fecha_fin_prev && f.fecha_fin_prev < hoy
  );
  if (desviadas.length === 0) return { nivel: 'ok', fases: [] };
  return { nivel: 'alerta', fases: desviadas };
}

export function formatoFecha(iso, idioma) {
  if (!iso) return '—';
  const locale = { es: 'es-ES', en: 'en-GB', de: 'de-DE', nl: 'nl-NL', sv: 'sv-SE', fr: 'fr-FR', ru: 'ru-RU' }[idioma] || 'es-ES';
  return new Date(iso + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatoImporte(valor) {
  if (valor === null || valor === undefined) return null;
  return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(valor);
}
