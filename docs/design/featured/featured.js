/*
Maquettes du bloc « Projets phares » : construit le bloc dans le vrai site (chargé en iframe
par index.html), entre le repère et le dossier du pilote. Textes des projets : data/fr.json.
*/
import { el, svg } from '../../../js/core/dom.js';
import { addSheet, openLightbox } from './lightbox.js';

const FEATURED = [
  {
    id: 'devpedia',
    shots: [
      {
        file: 'devpedia.webp',
        alt: 'Accueil de Devpédia : les douze catégories à gauche, la présentation du site '
          + 'et un tableau « Par où commencer ? »',
      },
      {
        file: 'devpedia-chapter.webp',
        alt: 'Chapitre « Qu\'est-ce qu\'un ordinateur exécute ? » : arborescence des '
          + 'chapitres à gauche, texte et exemple au centre, sommaire de la page à droite',
      },
      {
        file: 'devpedia-graph.webp',
        alt: 'Graphe des connaissances : la liste des 490 chapitres par catégorie et leurs '
          + 'points reliés, regroupés par couleur',
      },
    ],
  },
  {
    id: 'wiki',
    shots: [
      {
        file: 'wiki.webp',
        alt: 'Carte interactive du Wiki Heartopia : filtres de météo et d\'horaires à '
          + 'gauche, île avec ses lieux et les points de la faune',
      },
      {
        file: 'wiki-fauna.webp',
        alt: 'Onglet « Faune obtenue » : les poissons rangés par niveau, chacun avec une '
          + 'case à cocher',
      },
      {
        file: 'wiki-recipes.webp',
        alt: 'Onglet « Recettes » : champ de recherche, liste des recettes et onglets de '
          + 'classement par profit et par énergie',
      },
    ],
  },
  { id: 'transcendence', shots: [] }, // non déployé : pas de capture
];
const TITLE = 'Projets phares';
const CUE_ZONE = '0px 0px -15% 0px'; // même seuil que js/sections/home.js

/**
 * @brief Première capture dans un bouton qui ouvre la suite en grand, avec son repère.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {string} title titre du projet
 * @param {{ file: string, alt: string }[]} shots captures voisines, au moins une
 *
 * @returns {HTMLButtonElement} button.zoom > img + span.zoom-mark
 */
function zoomable(site, title, shots) {
  const images = shots.map(({ file, alt }) => ({
    src: new URL(file, import.meta.url).href,
    alt,
  }));
  const several = images.length > 1;
  const mark = svg(
    'svg',
    { viewBox: '0 0 16 16', width: 14, height: 14 },
    svg('path', { d: 'M9.5 2H14v4.5M14 2 9.5 6.5M6.5 14H2V9.5M2 14l4.5-4.5' }),
  );
  const label = several
    ? `Agrandir les captures : ${title} (${images.length} images)`
    : `Agrandir la capture : ${title}`;
  const button = el(
    'button',
    { type: 'button', class: 'zoom', 'aria-label': label },
    el('img', { ...images[0], width: 1920, height: 1200 }),
    el(
      'span',
      { class: 'zoom-mark', 'aria-hidden': 'true' },
      several ? String(images.length) : null,
      mark,
    ),
  );
  button.addEventListener('click', () => {
    button.focus(); // Safari ne donne pas le focus au clic : il doit revenir ici
    openLightbox(site, images, 0, title);
  });
  return button;
}

/**
 * @brief Hublot d'un projet : sa capture, ou le cadre de remplacement.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {string} title titre du projet
 * @param {{ file: string, alt: string }[]} shots captures voisines, vide sans capture
 *
 * @returns {HTMLDivElement} div.porthole > div.glass > button.zoom ou p.soon
 */
function porthole(site, title, shots) {
  const view = shots.length
    ? zoomable(site, title, shots)
    : el('p', { class: 'soon' }, 'Capture à venir');
  return el('div', { class: 'porthole' }, el('div', { class: 'glass' }, view));
}

/**
 * @brief Panneau d'un projet ; en variante C, hublot et titre partagent div.heading.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {{ id: string, title: string, summary: string, tags: string[] }} project projet
 * @param {{ file: string, alt: string }[]} shots captures, vide sans capture
 * @param {boolean} grouped vrai pour réunir hublot et titre
 *
 * @returns {HTMLElement} article.project.hud
 */
function card(site, project, shots, grouped) {
  const titleId = `featured-${project.id}`;
  const frame = porthole(site, project.title, shots);
  const title = el('h3', { id: titleId }, project.title);
  return el(
    'article',
    { class: 'project hud', 'aria-labelledby': titleId },
    ...(grouped ? [el('div', { class: 'heading' }, frame, title)] : [frame, title]),
    el('p', { class: 'summary' }, project.summary),
    el('ul', { class: 'tags' }, ...project.tags.map((tag) => el('li', {}, tag))),
    el(
      'a',
      { class: 'btn open', href: '#projects', 'aria-describedby': titleId },
      'Voir la fiche',
    ),
  );
}

/**
 * @brief Remplace le repère du site par un repère vers le bloc « Projets phares ».
 *
 * L'élément est neuf : le repère d'origine porte un écouteur qui mène au dossier.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {HTMLElement} block section des projets phares
 */
function retargetCue(site, block) {
  const cue = el(
    'a',
    { class: 'cue', id: 'cue', href: '#featured' },
    TITLE,
    el('span', { 'aria-hidden': 'true' }, '↓'),
  );
  site.document.getElementById('cue').replaceWith(cue);
  new site.IntersectionObserver(
    ([entry]) => cue.classList.toggle('gone', entry.isIntersecting),
    { rootMargin: CUE_ZONE },
  ).observe(block);
}

/**
 * @brief Insère la variante demandée dans le site, une fois son accueil monté.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {'a' | 'b' | 'c'} variant forme du bloc
 * @param {object} content contenu de data/fr.json
 *
 * @throws {Error} si un projet de FEATURED est absent des données
 */
export function install(site, variant, content) {
  const projects = content.projects.systems.flatMap((system) => system.projects);
  const cards = FEATURED.map(({ id, shots }, index) => {
    const project = projects.find((each) => each.id === id);
    if (!project) throw new Error(`Projet « ${id} » absent de data/fr.json`);
    return card(site, project, shots, variant === 'c' && index > 0);
  });
  const block = el(
    'section',
    { class: 'featured', id: 'featured', lang: 'fr', 'data-variant': variant },
    el('h2', { tabindex: '-1' }, TITLE),
    el('div', { class: 'featured-list' }, ...cards),
  );
  addSheet(site.document, 'porthole.css');
  addSheet(site.document, 'featured.css');
  site.document.getElementById('dossier').before(block);
  retargetCue(site, block);
}
