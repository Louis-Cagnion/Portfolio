/*
Aperçu fixe d'un média de projet, partagé par les panneaux « Projets phares »
(sections/featured.js) et la section « Illustrations » des fiches (ui/illustrations.js) :
l'image (celle d'attente pour une vidéo), toujours entière, et le repère d'agrandissement.
Styles : css/porthole.css.
*/
import { el, svg } from '../core/dom.js';

const ZOOM_PATH = 'M9.5 2H14v4.5M14 2 9.5 6.5M6.5 14H2V9.5M2 14l4.5-4.5';

/**
 * @brief Image d'un média, remplacée par son message si elle ne se charge pas.
 *
 * @param {{ type: string, src: string, poster?: string }} item média
 * @param {{ imageMissing: string, videoMissing: string }} texts textes `ui.viewer`
 * @param {Record<string, unknown>} attributes attributs de l'image (`alt` compris) ; son
 *   `id` passe au message, pour le bouton qui s'y réfère (aria-describedby)
 *
 * @returns {HTMLImageElement | null} img.whole ; null pour une vidéo sans image d'attente
 */
export function mediaImage({ type, src, poster }, texts, attributes) {
  const film = type === 'video';
  const source = film ? poster : src;
  if (!source) return null;
  const img = el('img', { ...attributes, class: 'whole', src: source });
  img.addEventListener('error', () => {
    const message = film ? texts.videoMissing : texts.imageMissing;
    img.replaceWith(el('span', { class: 'missing', id: attributes.id }, message));
  });
  return img;
}

/**
 * @brief Repère d'agrandissement, posé dans un coin du bouton d'un média.
 *
 * @param {number} [count] nombre de médias, écrit devant l'icône à partir de 2
 *
 * @returns {HTMLSpanElement} span.zoom-mark, muet pour les lecteurs d'écran
 */
export function zoomMark(count = 1) {
  const icon = svg(
    'svg',
    { viewBox: '0 0 16 16', width: 14, height: 14 },
    svg('path', { d: ZOOM_PATH }),
  );
  return el(
    'span',
    { class: 'zoom-mark', 'aria-hidden': 'true' },
    count > 1 ? String(count) : null,
    icon,
  );
}
