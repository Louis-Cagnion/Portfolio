/*
Maquettes du bloc « Projets phares » : construit le bloc dans le vrai site (chargé en iframe
par index.html), entre le repère et le dossier du pilote. Textes des projets : data/fr.json.
*/
import { el } from '../../../js/core/dom.js';

const FEATURED = [
  { id: 'devpedia', shot: 'devpedia.webp' },
  { id: 'wiki', shot: 'wiki.webp' },
  { id: 'transcendence', shot: null }, // non déployé : pas de capture
];
const TITLE = 'Projets phares';
const CUE_ZONE = '0px 0px -15% 0px'; // même seuil que js/sections/home.js

/**
 * @brief Hublot d'un projet : sa capture, ou le cadre de remplacement.
 *
 * @param {string} title titre du projet
 * @param {string | null} shot nom du fichier de capture voisin, null sans capture
 *
 * @returns {HTMLDivElement} div.porthole > div.glass > img ou p.soon
 */
function porthole(title, shot) {
  const view = shot
    ? el('img', {
      src: new URL(shot, import.meta.url).href,
      alt: `Capture d'écran : ${title}`,
      width: 960,
      height: 600,
    })
    : el('p', { class: 'soon' }, 'Capture à venir');
  return el('div', { class: 'porthole' }, el('div', { class: 'glass' }, view));
}

/**
 * @brief Panneau d'un projet ; en variante C, hublot et titre partagent div.heading.
 *
 * @param {{ id: string, title: string, summary: string, tags: string[] }} project projet
 * @param {string | null} shot nom du fichier de capture, null sans capture
 * @param {boolean} grouped vrai pour réunir hublot et titre
 *
 * @returns {HTMLElement} article.project.hud
 */
function card(project, shot, grouped) {
  const titleId = `featured-${project.id}`;
  const frame = porthole(project.title, shot);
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
    return card(project, shot, variant === 'c' && index > 0);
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
