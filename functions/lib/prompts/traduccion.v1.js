export const PROMPT_VERSION = 'traduccion.v1';

const IDIOMA_NOMBRE = {
  en: 'inglés',
  de: 'alemán',
  nl: 'neerlandés',
  sv: 'sueco',
  fr: 'francés',
  ru: 'ruso',
};

export function traduccionPrompt(idiomaDestino) {
  const nombre = IDIOMA_NOMBRE[idiomaDestino] || idiomaDestino;
  return `Traduce el siguiente informe de obra al ${nombre}. Mantén el mismo tono cercano y profesional, sin traducir literalmente palabra por palabra si suena forzado — prioriza que se lea natural para un hablante nativo de ese idioma. No añadas ni quites información. Responde solo con el texto traducido, sin comillas ni comentarios.`;
}
