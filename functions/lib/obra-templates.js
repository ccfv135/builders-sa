// Plantillas de fases activas por tipo de obra (§2.2.2 de la especificación).
// Índices = catalogo_fases.id (1..9, en el mismo orden que el catálogo fijo).
export const PLANTILLAS_TIPO_OBRA = {
  integral: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  cocina: [1, 3, 5, 7, 8, 9],
  bano: [1, 3, 4, 5, 7, 8, 9],
  obra_nueva: [1, 2, 3, 4, 5, 6, 7, 8, 9],
  piscina: [1, 2, 3, 4, 5, 9],
  terraza: [1, 4, 5, 9],
  fachada: [2, 4, 8, 9],
  mantenimiento: [], // Selección libre: sin fases activas por defecto.
};

export const TIPOS_OBRA = Object.keys(PLANTILLAS_TIPO_OBRA);

function sumarDias(fechaIso, dias) {
  const d = new Date(fechaIso + 'T00:00:00');
  d.setDate(d.getDate() + Math.round(dias));
  return d.toISOString().slice(0, 10);
}

/**
 * Reparte las 9 fases del catálogo entre activas/no activas según la plantilla,
 * con peso uniforme entre las activas y fechas previstas repartidas
 * proporcionalmente entre fecha_inicio y fecha_entrega_prevista.
 */
export function construirObraFases(tipoObra, fechaInicio, fechaEntregaPrevista) {
  const activasIds = PLANTILLAS_TIPO_OBRA[tipoObra] ?? [];
  const totalDias = Math.max(
    1,
    (new Date(fechaEntregaPrevista + 'T00:00:00') - new Date(fechaInicio + 'T00:00:00')) / 86400000
  );
  const pesoUniforme = activasIds.length ? +(100 / activasIds.length).toFixed(2) : 0;
  const diasPorFase = activasIds.length ? totalDias / activasIds.length : 0;

  const filas = [];
  for (let catalogoFaseId = 1; catalogoFaseId <= 9; catalogoFaseId++) {
    const orden = catalogoFaseId;
    const posicion = activasIds.indexOf(catalogoFaseId);
    const aplica = posicion !== -1;
    if (!aplica) {
      filas.push({ catalogoFaseId, aplica: false, motivoNoAplica: 'No aplica a este tipo de obra', peso: 0, orden, fechaInicioPrev: null, fechaFinPrev: null });
      continue;
    }
    const inicioPrev = sumarDias(fechaInicio, posicion * diasPorFase);
    const finPrev = sumarDias(fechaInicio, (posicion + 1) * diasPorFase);
    filas.push({ catalogoFaseId, aplica: true, motivoNoAplica: null, peso: pesoUniforme, orden, fechaInicioPrev: inicioPrev, fechaFinPrev: finPrev });
  }
  return filas;
}
