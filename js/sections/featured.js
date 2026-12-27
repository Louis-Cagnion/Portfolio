/*
Accueil, bloc « Projets phares » : un panneau par projet de `projects.featured` (média dans
un hublot, titre, résumé, technologies, accès à la fiche). Le média s'agrandit (ui/lightbox.js)
et « Voir la fiche » suit le parcours d'un projet lié. Styles : css/featured.css.
*/
import { el, setRich } from '../core/dom.js';
import { format } from '../core/i18n.js';
import { openLightbox } from '../ui/lightbox.js';
import { mediaImage, zoomMark } from '../ui/media-preview.js';
import { plainTitle } from './projects-art.js';
import { openRelated } from './skills-related.js';

const SHOT_SIZE = { width: 1920, height: 1200 }; // proportions réservées avant le chargement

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
 * @param {{ title: string, id: string }} shown titre sans balise et identifiant du projet
 * @param {object} texts textes { featured: home.featured, viewer: ui.viewer }
 *
 * @returns {HTMLButtonElement} button.zoom > img + span.zoom-mark ; l'image introuvable est
 *   remplacée par son message (ui/media-preview.js)
 */
function zoomable(media, { title, id }, { featured, viewer }) {
  const [first] = media;
  const shot = `featured-shot-${id}`;
  const button = el(
    'button',
    {
      type: 'button',
      class: 'zoom',
      'aria-label': format(featured.zoom, { title }),
      'aria-describedby': shot,
    },
    mediaImage(first, viewer, { ...SHOT_SIZE, id: shot, alt: first.alt, loading: 'lazy' }),
    zoomMark(media.length),
  );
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
    ? zoomable(media, { title, id: project.id }, texts)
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
