/*
Maquettes du bloc « Projets phares » : construit le bloc dans le vrai site (chargé en iframe
par index.html), entre le repère et le dossier du pilote. Textes des projets : data/fr.json.
*/
import { el, svg } from '../../../js/core/dom.js';
import { openLightbox } from './lightbox.js';

const FEATURED = [
  { id: 'devpedia', shot: 'devpedia.webp' },
  { id: 'wiki', shot: 'wiki.webp' },
  { id: 'transcendence', shot: null }, // non déployé : pas de capture
];
const TITLE = 'Projets phares';
const CUE_ZONE = '0px 0px -15% 0px'; // même seuil que js/sections/home.js

/**
 * @brief Capture dans un bouton qui l'ouvre en grand, avec son repère.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {string} title titre du projet
 * @param {string} shot nom du fichier de capture voisin
 *
 * @returns {HTMLButtonElement} button.zoom > img + span.zoom-mark
 */
function zoomable(site, title, shot) {
  const src = new URL(shot, import.meta.url).href;
  const alt = `Capture d'écran : ${title}`;
  const mark = svg(
    'svg',
    { viewBox: '0 0 16 16', width: 14, height: 14 },
    svg('path', { d: 'M9.5 2H14v4.5M14 2 9.5 6.5M6.5 14H2V9.5M2 14l4.5-4.5' }),
  );
  const button = el(
    'button',
    { type: 'button', class: 'zoom', 'aria-label': `Agrandir la capture : ${title}` },
    el('img', { src, alt, width: 1920, height: 1200 }),
    el('span', { class: 'zoom-mark', 'aria-hidden': 'true' }, mark),
  );
  button.addEventListener('click', () => {
    button.focus(); // Safari ne donne pas le focus au clic : il doit revenir ici
    openLightbox(site, src, alt, title);
  });
  return button;
}

/**
 * @brief Hublot d'un projet : sa capture, ou le cadre de remplacement.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {string} title titre du projet
 * @param {string | null} shot nom du fichier de capture voisin, null sans capture
 *
 * @returns {HTMLDivElement} div.porthole > div.glass > button.zoom ou p.soon
 */
function porthole(site, title, shot) {
  const view = shot
    ? zoomable(site, title, shot)
    : el('p', { class: 'soon' }, 'Capture à venir');
  return el('div', { class: 'porthole' }, el('div', { class: 'glass' }, view));
}

/**
 * @brief Panneau d'un projet ; en variante C, hublot et titre partagent div.heading.
 *
 * @param {Window} site fenêtre du site chargé
 * @param {{ id: string, title: string, summary: string, tags: string[] }} project projet
 * @param {string | null} shot nom du fichier de capture, null sans capture
 * @param {boolean} grouped vrai pour réunir hublot et titre
 *
 * @returns {HTMLElement} article.project.hud
 */
function card(site, project, shot, grouped) {
  const titleId = `featured-${project.id}`;
  const frame = porthole(site, project.title, shot);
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
  const cards = FEATURED.map(({ id, shot }, index) => {
    const project = projects.find((each) => each.id === id);
    if (!project) throw new Error(`Projet « ${id} » absent de data/fr.json`);
    return card(site, project, shot, variant === 'c' && index > 0);
  });
  const block = el(
    'section',
    { class: 'featured', id: 'featured', lang: 'fr', 'data-variant': variant },
    el('h2', { tabindex: '-1' }, TITLE),
    el('div', { class: 'featured-list' }, ...cards),
  );
  const sheet = el('link', {
    rel: 'stylesheet',
    href: new URL('featured.css', import.meta.url).href,
  });
  site.document.head.append(sheet);
  site.document.getElementById('dossier').before(block);
  retargetCue(site, block);
}
