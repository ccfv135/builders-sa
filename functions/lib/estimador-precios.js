// Motor de precios de App 01 (Estimador Visual). Ver spec §5.
// La banda nunca baja del ±20% (regla explícita: una horquilla estrecha
// finge una precisión que no existe y genera conflicto en la visita técnica).

const FACTOR_CALIDAD = { basica: 0.85, media: 1.0, premium: 1.7 };
const FACTOR_COMPLEJIDAD = { 1: 0.85, 2: 0.92, 3: 1.0, 4: 1.12, 5: 1.25 };
const BANDA = 0.2;
const REDONDEO = 50;

export async function getCatalogoPrecios(db) {
  const { results } = await db.prepare('SELECT * FROM catalogo_precios').all();
  const porTipo = {};
  for (const row of results || []) porTipo[row.tipo_obra] = row;
  return porTipo;
}

/**
 * analisisFotos: array de `analisis` devueltos por analizarEstancia() (una por foto).
 * Nunca lanza; si el tipo_obra no está en el catálogo devuelve null.
 */
export function calcularEstimacion({ catalogoPrecios, tipoObra, m2, calidad, analisisFotos }) {
  const cfg = catalogoPrecios[tipoObra];
  if (!cfg) return null;

  const m2Valido = Number.isFinite(m2) && m2 > 0 ? m2 : 1;
  const factorCalidad = FACTOR_CALIDAD[calidad] ?? 1.0;

  const complejidades = analisisFotos.map(a => a.complejidad).filter(c => typeof c === 'number');
  const complejidadMax = complejidades.length ? Math.max(...complejidades) : 3;
  const factorComplejidad = FACTOR_COMPLEJIDAD[Math.min(5, Math.max(1, Math.round(complejidadMax)))] ?? 1.0;

  const factoresEncarecedores = [...new Set(analisisFotos.flatMap(a => a.factores_encarecedores || []))];
  const factorEncarecedores = 1 + Math.min(factoresEncarecedores.length, 5) * 0.04;

  let base;
  if (cfg.modo === 'm2') {
    base = cfg.precio_base * m2Valido;
  } else {
    const sizeFactor = cfg.m2_referencia ? Math.min(Math.max(m2Valido / cfg.m2_referencia, 0.6), 1.8) : 1;
    base = cfg.precio_base * sizeFactor;
  }

  const medio = base * factorCalidad * factorComplejidad * factorEncarecedores;

  const elementosARetirar = [...new Set(analisisFotos.flatMap(a => a.elementos_a_retirar || []))];
  const instalacionesARenovar = [...new Set(analisisFotos.flatMap(a => a.instalaciones_visibles_a_renovar || []))];

  return {
    rango_min: Math.max(0, Math.round((medio * (1 - BANDA)) / REDONDEO) * REDONDEO),
    rango_max: Math.round((medio * (1 + BANDA)) / REDONDEO) * REDONDEO,
    plazo_semanas_min: cfg.plazo_semanas_min ?? null,
    plazo_semanas_max: cfg.plazo_semanas_max ?? null,
    alcance_detectado: {
      elementos_a_retirar: elementosARetirar,
      instalaciones_a_renovar: instalacionesARenovar,
      factores_encarecedores: factoresEncarecedores,
    },
  };
}
