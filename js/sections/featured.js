/*
Accueil, bloc « Projets phares » : un panneau par projet de `projects.featured` (média dans
un hublot, titre, résumé, technologies, accès à la fiche). Le média s'agrandit (ui/lightbox.js)
et « Voir la fiche » suit le parcours d'un projet lié. Styles : css/featured.css.
*/
import { el, setRich, svg } from '../core/dom.js';
import { format } from '../core/i18n.js';
import { openLightbox } from '../ui/lightbox.js';
import { plainTitle } from './projects-art.js';
import { openRelated } from './skills-related.js';

const SHOT_SIZE = { width: 1920, height: 1200 }; // proportions réservées avant le chargement
const ZOOM_MARK = 'M9.5 2H14v4.5M14 2 9.5 6.5M6.5 14H2V9.5M2 14l4.5-4.5';

/**
 * @brief Projets phares des données, dans l'ordre de `featured`.
 *
 * @param {object} projects données `projects` de la langue affichée
 *
 * @returns {object[]} projets connus ; un identifiant absent est signalé en console.error
 */
function featuredOf(projects) {
  const all = projects.systems.flatMap((system) => system.projects);
  return (projects.featured ?? []).flatMap((id) => {
    const project = all.find((each) => each.id === id);
    if (project) return [project];
    console.error(`featured : projet phare « ${id} » absent de projects.systems`);
    return [];
  });
}

/**
 * @brief Premier média dans un bouton qui ouvre la suite en grand, avec son repère.
 *
 * @param {object[]} media médias du projet, au moins un
 * @param {string} title titre du projet sans balise
 * @param {object} texts textes { featured: home.featured, viewer: ui.viewer }
 *
 * @returns {HTMLButtonElement} button.zoom > img + span.zoom-mark ; l'image introuvable est
 *   remplacée par son message
 */
function zoomable(media, title, { featured, viewer }) {
  const [first] = media;
  const film = first.type === 'video';
  const img = el('img', {
    ...SHOT_SIZE,
    alt: first.alt,
    loading: 'lazy',
    src: film ? first.poster : first.src,
  });
  const mark = svg(
    'svg',
    { viewBox: '0 0 16 16', width: 14, height: 14 },
    svg('path', { d: ZOOM_MARK }),
  );
  const button = el(
    'button',
    { type: 'button', class: 'zoom', 'aria-label': format(featured.zoom, { title }) },
    img,
    el(
      'span',
      { class: 'zoom-mark', 'aria-hidden': 'true' },
      media.length > 1 ? String(media.length) : null,
      mark,
    ),
  );
  img.addEventListener('error', () => {
    const message = film ? viewer.videoMissing : viewer.imageMissing;
    img.replaceWith(el('span', { class: 'missing' }, message));
  });
  button.addEventListener('click', () => {
    button.focus(); // Safari ne donne pas le focus au clic : il doit revenir ici
    openLightbox(window, media, 0, title, viewer);
  });
  return button;
}

/**
 * @brief Panneau d'un projet ; les petits panneaux réunissent hublot et titre.
 *
 * @param {object} project projet des données
 * @param {number} index rang dans `featured`, 0 pour la vedette
 * @param {object} texts textes { featured: home.featured, viewer: ui.viewer }
 *
 * @returns {HTMLElement} article.project.hud[data-id]
 */
function card(project, index, texts) {
  const title = plainTitle(project.title);
  const titleId = `featured-${project.id}`;
  const media = project.media ?? [];
  const view = media.length
    ? zoomable(media, title, texts)
    : el('p', { class: 'soon' }, texts.featured.soon);
  const frame = el('div', { class: 'porthole' }, el('div', { class: 'glass' }, view));
  const heading = el('h3', { id: titleId }, title);
  const summary = el('p', { class: 'summary' });
  setRich(summary, project.summary, `projects « ${project.id} ».summary`);
  const open = el(
    'button',
    { type: 'button', class: 'btn open', 'aria-describedby': titleId },
    texts.featured.open,
  );
  open.addEventListener('click', () => openRelated(project.id, open));
  return el(
    'article',
    { class: 'project hud', 'data-id': project.id, 'aria-labelledby': titleId },
    ...(index ? [el('div', { class: 'heading' }, frame, heading)] : [frame, heading]),
    summary,
    el('ul', { class: 'tags' }, ...(project.tags ?? []).map((tag) => el('li', {}, tag))),
    open,
  );
}

/**
 * @brief Construit le bloc, vide et masqué tant qu'aucun projet phare n'est connu.
 *
 * @returns {{ section: HTMLElement, title: HTMLElement, update: (content: object) => void }}
 *   section#featured, son h2 focalisable, et la mise à jour des textes d'une langue
 */
export function createFeatured() {
  const title = el('h2', { tabindex: '-1' });
  const list = el('div', { class: 'featured-list' });
  const section = el(
    'section',
    { class: 'featured', id: 'featured', hidden: true },
    title,
    list,
  );
  const update = ({ home, ui, projects }) => {
    const texts = { featured: home.featured, viewer: ui.viewer };
    const cards = featuredOf(projects).map((project, index) => card(project, index, texts));
    title.textContent = home.featured.title;
    list.replaceChildren(...cards);
    section.hidden = !cards.length;
  };
  return { section, title, update };
}
