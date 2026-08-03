// Textos del Portal de Obra por idioma. Fallback a 'es' si el idioma del cliente no está cubierto todavía.

const STRINGS = {
  es: {
    htmlLang: 'es',
    nav: { resumen: 'Resumen', calendario: 'Calendario', partidas: 'Partidas', reportes: 'Reportes', fotos: 'Fotos', documentos: 'Documentos', mensajes: 'Mensajes' },
    resumen: {
      kicker: 'Resumen de la obra',
      avanceGlobal: 'Avance global',
      faseActual: 'Fase actual',
      proximoHito: 'Próximo hito',
      diasRestantes: 'días para la entrega prevista',
      diasVencidos: 'días de retraso sobre la fecha prevista',
      entregaHoy: 'Entrega prevista es hoy',
      sinFaseActual: 'Todas las fases activas están completadas',
      alertaDesviacion: 'Hay fases con desviación de plazo. Lo vas a ver también en el calendario, sin edulcorar — así trabajamos.',
      sinAlerta: 'La obra va según el calendario firmado.',
    },
    calendario: {
      kicker: 'Calendario de fases',
      titulo: 'Solo se muestran las fases que aplican a tu obra',
      previsto: 'Previsto',
      real: 'Real',
      completado: 'Completado',
      enCurso: 'En curso',
      pendiente: 'Pendiente',
      desviado: 'Desviado sobre el plazo previsto',
    },
    partidas: {
      kicker: 'Partidas presupuestadas',
      nombre: 'Partida',
      estado: 'Estado',
      avance: 'Avance',
      importe: 'Importe',
    },
    reportes: {
      kicker: 'Reportes semanales',
      vacio: 'Todavía no hay informes publicados para esta obra. En cuanto se publique el primero, aparecerá aquí automáticamente.',
      verPdf: 'Ver PDF',
      semana: 'Semana',
      avance: 'Avance estimado esta semana',
    },
    fotos: {
      kicker: 'Galería de fotos',
      vacio: 'Todavía no se han subido fotos de esta obra.',
    },
    documentos: {
      kicker: 'Documentos',
      vacio: 'Todavía no hay documentos publicados. Aquí encontrarás el presupuesto firmado, licencias, certificados y garantía en cuanto estén disponibles.',
    },
    mensajes: {
      kicker: 'Mensajes',
      vacio: 'Todavía no hay mensajes. Escríbenos por WhatsApp o email y lo verás reflejado aquí.',
    },
    footer: {
      contacto: 'Si tienes cualquier duda sobre tu obra, escríbenos',
    },
    notFound: {
      titulo: 'Este enlace no es válido',
      texto: 'El enlace ha caducado o no existe. Si crees que es un error, contacta con nosotros y te lo renovamos al momento.',
    },
  },
  en: {
    htmlLang: 'en',
    nav: { resumen: 'Overview', calendario: 'Schedule', partidas: 'Work items', reportes: 'Reports', fotos: 'Photos', documentos: 'Documents', mensajes: 'Messages' },
    resumen: {
      kicker: 'Project overview',
      avanceGlobal: 'Overall progress',
      faseActual: 'Current stage',
      proximoHito: 'Next milestone',
      diasRestantes: 'days until the planned handover',
      diasVencidos: 'days behind the planned date',
      entregaHoy: 'Handover is scheduled for today',
      sinFaseActual: 'All active stages are complete',
      alertaDesviacion: "Some stages are behind schedule. You'll see it in the calendar too, unfiltered — that's how we work.",
      sinAlerta: 'The project is on track against the signed schedule.',
    },
    calendario: {
      kicker: 'Stage schedule',
      titulo: 'Only the stages that apply to your project are shown',
      previsto: 'Planned',
      real: 'Actual',
      completado: 'Completed',
      enCurso: 'In progress',
      pendiente: 'Pending',
      desviado: 'Behind the planned schedule',
    },
    partidas: {
      kicker: 'Budgeted work items',
      nombre: 'Item',
      estado: 'Status',
      avance: 'Progress',
      importe: 'Amount',
    },
    reportes: {
      kicker: 'Weekly reports',
      vacio: "No reports have been published for this project yet. As soon as the first one is ready, it'll show up here automatically.",
      verPdf: 'View PDF',
      semana: 'Week',
      avance: 'Estimated progress this week',
    },
    fotos: {
      kicker: 'Photo gallery',
      vacio: 'No photos have been uploaded for this project yet.',
    },
    documentos: {
      kicker: 'Documents',
      vacio: "No documents published yet. You'll find the signed quote, permits, certificates and warranty here once available.",
    },
    mensajes: {
      kicker: 'Messages',
      vacio: "No messages yet. Reach us on WhatsApp or email and you'll see it reflected here.",
    },
    footer: {
      contacto: 'Any questions about your project? Get in touch',
    },
    notFound: {
      titulo: "This link isn't valid",
      texto: "The link has expired or doesn't exist. If you think this is a mistake, contact us and we'll renew it right away.",
    },
  },
};

export function getStrings(idioma) {
  return STRINGS[idioma] || STRINGS.es;
}

export const SUPPORTED_LANGS = Object.keys(STRINGS);
