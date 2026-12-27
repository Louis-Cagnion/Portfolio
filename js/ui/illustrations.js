/*
Section « Illustrations » d'une fiche projet : un grand hublot avec sa légende et, au-delà
d'un média, des vignettes qui choisissent le sien. Le hublot agrandit la suite entière
(ui/lightbox.js). Styles : css/illustrations.css et css/porthole.css.
*/
import { el, svg } from '../core/dom.js';
import { format } from '../core/i18n.js';
import { openLightbox } from './lightbox.js';
import { mediaImage, zoomMark } from './media-preview.js';

const PLAY_PATH = 'M3 1.5v9l7.5-4.5z';

/** Légende d'un média ; à défaut de `label`, sa description. */
const labelOf = (item) => item.label ?? item.alt;

/**
 * @brief Triangle qui distingue une vidéo d'une image.
 *
 * @returns {HTMLSpanElement} span.play, muet pour les lecteurs d'écran
 */
function playMark() {
  const icon = svg(
    'svg',
    { viewBox: '0 0 12 12', width: 12, height: 12 },
    svg('path', { d: PLAY_PATH }),
  );
  return el('span', { class: 'play', 'aria-hidden': 'true' }, icon);
}

/**
 * @brief Contenu d'un bouton de média : son image et, pour une vidéo, le triangle.
 *
 * @param {object} item média
 * @param {object} texts textes `ui.viewer`
 * @param {string} alt texte de remplacement de l'image
 * @param {string} [id] identifiant de l'image, ou de son message d'absence
 *
 * @returns {Node[]} nœuds à poser dans le bouton
 */
function preview(item, texts, alt, id) {
  return [
    mediaImage(item, texts, { alt, id }),
    item.type === 'video' ? playMark() : null,
  ].filter(Boolean);
}

/**
 * @brief Construit la section d'une fiche qui a des médias.
 *
 * @param {Window} win fenêtre qui affiche la fiche
 * @param {object} view fiche : title, media (au moins un), illustrations, viewer
 * @param {number} start rang du média montré
 * @param {(index: number) => void} onChoose appelé à chaque média montré
 *
 * @returns {HTMLElement} section.illus
 */
function build(win, { title, media, illustrations, viewer }, start, onChoose) {
  let current = start;
  const shot = el(
    'button',
    { type: 'button', class: 'shot', 'aria-describedby': 'sIllusShot' },
  );
  const legend = el('p', { class: 'legend', 'aria-live': 'polite' });
  const thumbs = media.length > 1
    ? media.map((item) => el(
      'button',
      {
        type: 'button',
        class: 'thumb',
        'aria-label': format(illustrations.show, { title: labelOf(item) }),
      },
      ...preview(item, viewer, ''),
    ))
    : [];

  const choose = (index) => {
    current = index;
    onChoose(index);
    const item = media[index];
    const label = labelOf(item);
    shot.replaceChildren(
      ...preview(item, viewer, item.alt, 'sIllusShot'),
      ...(item.type === 'video' ? [] : [zoomMark()]),
    );
    shot.setAttribute('aria-label', format(illustrations.zoom, { title: label }));
    legend.textContent = label;
    thumbs.forEach((each, k) => each.setAttribute('aria-pressed', String(k === index)));
  };

  shot.addEventListener('click', () => {
    shot.focus(); // Safari ne donne pas le focus au clic : il doit revenir ici
    openLightbox(win, media, current, title, viewer);
  });
  thumbs.forEach((each, index) => each.addEventListener('click', () => choose(index)));
  choose(start);

  return el(
    'section',
    { class: 'illus', 'aria-labelledby': 'sIllusTitle' },
    el('h4', { id: 'sIllusTitle' }, illustrations.title),
    el('div', { class: 'porthole' }, el('div', { class: 'glass' }, shot)),
    legend,
    thumbs.length
      ? el(
        'div',
        { class: 'thumbs', role: 'group', 'aria-label': illustrations.choose },
        ...thumbs,
      )
      : null,
  );
}

/**
 * @brief Gère la section d'une fiche : présente seulement si le projet a des médias.
 *
 * @param {Element} next nœud de la fiche devant lequel la section se place
 *
 * @returns {{ show: Function, update: Function }} show(view) montre le premier média,
 *   update(view) réécrit les textes et garde le média choisi du même projet
 */
export function createIllustrations(next) {
  let section = null;
  let shown = { id: null, index: 0 };

  const render = (view, index) => {
    section?.remove();
    section = null;
    shown = { id: view.id, index };
    if (!view.media?.length) return;
    section = build(
      next.ownerDocument.defaultView,
      view,
      index < view.media.length ? index : 0,
      (chosen) => {
        shown.index = chosen;
      },
    );
    next.before(section);
  };

  return {
    show: (view) => render(view, 0),
    update: (view) => render(view, view.id === shown.id ? shown.index : 0),
  };
}
