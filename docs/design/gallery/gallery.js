/*
Maquettes de la section « Illustrations » d'une fiche : trois formes (grille, grand hublot et
vignettes, pile) posées avant #sBody dans la fiche du vrai site (chargé par index.html).
*/
import { el, svg } from '../../../js/core/dom.js';
import { addSheet, openLightbox } from './lightbox.js';

const PROJECT = 'Devpedia, une encyclopédie du développement';
const TITLE = 'Illustrations';
const SHOTS = '../featured/';

const image = (file, label, alt) => ({ type: 'image', file: SHOTS + file, label, alt });
const video = (name, label, alt) => ({
  type: 'video',
  file: `${name}.mp4`,
  poster: `${name}.webp`,
  duration: '0:06',
  label,
  alt,
});

const HOME = image(
  'devpedia.webp',
  'Accueil du site',
  'Accueil de Devpédia : les douze catégories à gauche, la présentation du site et un '
    + 'tableau « Par où commencer ? »',
);
const CHAPTER = image(
  'devpedia-chapter.webp',
  'Un chapitre et son sommaire',
  'Chapitre « Qu\'est-ce qu\'un ordinateur exécute ? » : arborescence des chapitres à '
    + 'gauche, texte et exemple au centre, sommaire de la page à droite',
);
const GRAPH = image(
  'devpedia-graph.webp',
  'Le graphe des connaissances',
  'Graphe des connaissances : la liste des chapitres par catégorie et leurs points reliés',
);
const TOUR = video(
  'example-devpedia',
  'Trois pages du site (vidéo d\'exemple)',
  'Vidéo d\'exemple sans son qui fait défiler trois captures de Devpedia',
);
const MAP = image(
  'wiki.webp',
  'Carte du Wiki Heartopia (exemple)',
  'Carte interactive du Wiki Heartopia : filtres à gauche, île avec ses lieux',
);
const WIKI_TOUR = video(
  'example-wiki',
  'Trois pages du Wiki (vidéo d\'exemple)',
  'Vidéo d\'exemple sans son qui fait défiler trois captures du Wiki Heartopia',
);
const FAUNA = image(
  'wiki-fauna.webp',
  'Faune obtenue sur le Wiki (exemple)',
  'Onglet « Faune obtenue » : les poissons rangés par niveau, avec une case à cocher',
);
const RECIPES = image(
  'wiki-recipes.webp',
  'Recettes du Wiki (exemple)',
  'Onglet « Recettes » : champ de recherche, liste des recettes et onglets de classement',
);

const MEDIA = {
  1: [HOME],
  3: [HOME, TOUR, CHAPTER],
  8: [HOME, TOUR, CHAPTER, GRAPH, MAP, WIKI_TOUR, FAUNA, RECIPES],
};

const PLAY = 'M5 3.5v9l7.5-4.5z';

const url = (file) => new URL(file, import.meta.url).href;
const plural = (count, word) => `${count} ${word}${count > 1 ? 's' : ''}`;
const isVideo = (item) => item.type === 'video';

/**
 * @brief Repère d'une vidéo posé sur son image d'attente : triangle et durée.
 *
 * @param {object} item média vidéo
 *
 * @returns {HTMLSpanElement} span.play
 */
function playMark(item) {
  const icon = svg(
    'svg',
    { viewBox: '0 0 16 16', width: 12, height: 12 },
    svg('path', { d: PLAY }),
  );
  return el('span', { class: 'play', 'aria-hidden': 'true' }, icon, item.duration);
}

/**
 * @brief Aperçu d'un média : image ou image d'attente, et repère de vidéo.
 *
 * L'image introuvable laisse un texte à sa place.
 *
 * @param {object} item média
 *
 * @returns {Node[]} img, puis span.play pour une vidéo
 */
function preview(item) {
  const picture = el('img', {
    src: url(item.poster ?? item.file),
    alt: '',
    width: 1920,
    height: 1200,
    loading: 'lazy',
  });
  picture.addEventListener('error', () => {
    const kind = isVideo(item) ? 'Vidéo' : 'Image';
    picture.replaceWith(el('span', { class: 'gone-media' }, `${kind} indisponible`));
  });
  return isVideo(item) ? [picture, playMark(item)] : [picture];
}

/**
 * @brief Ouvre l'agrandissement depuis un bouton, qui reprendra le focus à la fermeture.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {HTMLButtonElement} button bouton pressé
 * @param {object[]} items suite de médias
 * @param {number} index rang du média montré
 */
function zoom(site, button, items, index) {
  button.focus(); // Safari ne donne pas le focus au clic
  const resolved = items.map((item) => ({
    ...item,
    src: url(item.file),
    poster: item.poster && url(item.poster),
  }));
  openLightbox(site, resolved, index, 'Devpedia');
}

const actionName = (item) => (
  `Agrandir ${isVideo(item) ? 'la vidéo' : 'l\'image'} : ${item.label}`
);

/**
 * @brief Hublot cliquable d'un média.
 *
 * @param {object} item média
 * @param {(button: HTMLButtonElement) => void} onClick action
 *
 * @returns {HTMLDivElement} div.porthole > div.glass > button.shot
 */
function porthole(item, onClick) {
  const button = el(
    'button',
    { type: 'button', class: 'shot', 'aria-label': actionName(item) },
    ...preview(item),
  );
  button.addEventListener('click', () => onClick(button));
  return el('div', { class: 'porthole' }, el('div', { class: 'glass' }, button));
}

/**
 * @brief Forme A : tous les médias en hublots sur deux colonnes, légendés.
 *
 * Nombre impair : le premier prend les deux colonnes.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {object[]} items suite de médias
 *
 * @returns {HTMLElement} ul.illus-grid
 */
function grid(site, items) {
  const cells = items.map((item, index) => el(
    'li',
    { class: index === 0 && items.length % 2 ? 'wide' : null },
    porthole(item, (button) => zoom(site, button, items, index)),
    el('p', { class: 'legend' }, item.label),
  ));
  return el('ul', { class: 'illus-grid' }, ...cells);
}

/**
 * @brief Forme B : un grand hublot, et des vignettes qui choisissent son média.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {object[]} items suite de médias
 *
 * @returns {HTMLElement} div.illus-stage
 */
function stage(site, items) {
  let current = 0;
  const big = porthole(items[0], (button) => zoom(site, button, items, current));
  const main = big.querySelector('button');
  const legend = el('p', { class: 'legend', 'aria-live': 'polite' }, items[0].label);
  if (items.length === 1) return el('div', { class: 'illus-stage' }, big, legend);

  const thumbs = items.map((item, index) => {
    const thumb = el(
      'button',
      {
        type: 'button',
        class: 'thumb',
        'aria-pressed': String(index === 0),
        'aria-label': `Montrer : ${item.label}`,
      },
      ...preview(item),
    );
    thumb.addEventListener('click', () => {
      current = index;
      thumbs.forEach((other, k) => other.setAttribute('aria-pressed', String(k === index)));
      main.replaceChildren(...preview(item));
      main.setAttribute('aria-label', actionName(item));
      legend.textContent = item.label;
    });
    return thumb;
  });
  const strip = el(
    'div',
    { class: 'thumbs', role: 'group', 'aria-label': 'Choisir un média' },
    ...thumbs,
  );
  return el('div', { class: 'illus-stage' }, big, legend, strip);
}

/**
 * @brief Forme C : une pile de hublots, à côté du compte des médias.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {object[]} items suite de médias
 *
 * @returns {HTMLButtonElement} button.illus-pile
 */
function pile(site, items) {
  const videos = items.filter(isVideo).length;
  const kinds = [
    items.length > videos && plural(items.length - videos, 'image'),
    videos && plural(videos, 'vidéo'),
  ].filter(Boolean).join(' et ');
  const layers = Math.min(items.length, 3) - 1;
  const frame = el(
    'span',
    { class: 'porthole' },
    el('span', { class: 'glass' }, ...preview(items[0])),
  );
  const button = el(
    'button',
    { type: 'button', class: 'illus-pile' },
    el('span', { class: 'stack', 'data-layers': layers }, frame),
    el(
      'span',
      { class: 'pile-text' },
      el('span', { class: 'pile-count' }, kinds),
      el('span', { class: 'pile-cue' }, items.length > 1 ? 'Tout voir' : 'Agrandir'),
    ),
  );
  button.addEventListener('click', () => zoom(site, button, items, 0));
  return button;
}

const FORMS = { a: grid, b: stage, c: pile };

/**
 * @brief Ajoute la section à la fiche du site ; elle ne se montre que pour Devpedia.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {'a' | 'b' | 'c'} variant forme de la section
 * @param {1 | 3 | 8} count nombre de médias
 *
 * @returns {Promise<void[]>} tenue quand les feuilles de la section sont chargées
 */
export function install(site, variant, count) {
  const doc = site.document;
  const sheets = Promise.all(
    ['../featured/porthole.css', 'gallery.css'].map((name) => addSheet(doc, name)),
  );
  const section = el(
    'section',
    { class: 'illus', lang: 'fr', 'data-variant': variant, 'aria-labelledby': 'illusTitle' },
    el('h4', { id: 'illusTitle' }, TITLE),
    FORMS[variant](site, MEDIA[count]),
  );
  doc.getElementById('sBody').before(section); // entre les étiquettes et la description
  const title = doc.getElementById('sTitle');
  new site.MutationObserver(() => {
    section.hidden = title.textContent !== PROJECT;
  }).observe(title, { childList: true, characterData: true, subtree: true });
  return sheets;
}
