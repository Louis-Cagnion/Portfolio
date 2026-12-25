/* Sonde du groupe « Vitrine » (plan.md, « Projets phares et illustrations », A1, A2, A4) :
contrat des textes, médias d'essai injectés dans les vraies données, site ouvert sur
l'accueil, éléments du bloc et de l'agrandissement, gestes synthétiques. */
import {
  describe,
  isVisible,
  makeFetch,
  makeStorage,
  openSite,
  readJson,
  readText,
  response,
  settle,
  waitFor,
  waitStatus,
} from './harness.js';
import { captureConsoleErrors } from './states.js';
import { normalize } from './text.js';
import { stubMotion } from './warp.js';

export const GROUP = 'Vitrine';
export const IDS = ['devpedia', 'wiki', 'transcendence'];
export const HOME_TEXTS = {
  fr: {
    title: 'Projets phares',
    open: 'Voir la fiche',
    soon: 'Illustrations à venir',
    zoom: 'Agrandir : {title}',
  },
  en: {
    title: 'Featured projects',
    open: 'View project',
    soon: 'Illustrations coming soon',
    zoom: 'Enlarge: {title}',
  },
};
export const VIEWER_TEXTS = {
  fr: {
    close: 'Fermer',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    previous: 'Média précédent',
    next: 'Média suivant',
    position: '{current} sur {total}',
    imageMissing: 'Image indisponible',
    videoMissing: 'Vidéo indisponible',
  },
  en: {
    close: 'Close',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    previous: 'Previous media',
    next: 'Next media',
    position: '{current} of {total}',
    imageMissing: 'Image unavailable',
    videoMissing: 'Video unavailable',
  },
};

const PICTURES = [
  'assets/projects/portfolio/home.webp',
  'assets/projects/portfolio/projects.webp',
  'assets/projects/portfolio/skills.webp',
];
const FILM = 'docs/design/gallery/example-devpedia.mp4';
const POSTER = 'docs/design/gallery/example-devpedia.webp';

/** Image d'essai de rang `n` (les fichiers tournent, le texte de remplacement est unique). */
export const picture = (n = 0) => ({
  type: 'image',
  src: PICTURES[n % PICTURES.length],
  alt: `Image d'essai ${n + 1}`,
});
/** Vidéo d'essai. */
export const film = (n = 0) => ({
  type: 'video',
  src: FILM,
  poster: POSTER,
  alt: `Vidéo d'essai ${n + 1}`,
});

export const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export const fill = (template, values) => template.replace(
  /\{(\w+)\}/g,
  (_, key) => values[key],
);
/** Texte brut d'un champ de données. */
export const plain = (html) => normalize(
  new DOMParser().parseFromString(html, 'text/html').body.textContent,
);
export const textOf = (el) => normalize(el?.textContent ?? '');
export const uncaught = (site) => site.uncaught.map((e) => `exception non rattrapée : ${e}`);

/** Projet `id` des données d'une langue. */
export function projectOf(data, id) {
  for (const system of data.projects.systems) {
    const project = system.projects.find((each) => each.id === id);
    if (project) return { system, project };
  }
  throw new Error(`projet « ${id} » absent des données`);
}

export const realData = async (lang) => readJson(`data/${lang}.json`);

/**
 * Faux fetch des vrais data/*.json : `media` = { id: [médias] } remplace les médias des
 * projets phares (absents du tableau : aucun), `edit(data)` modifie le reste.
 */
export function editedFetch({ media, edit } = {}) {
  return makeFetch(async ({ lang, site }) => {
    if (!lang) return response(site, 'introuvable', 404);
    const data = JSON.parse(await readText(`data/${lang}.json`));
    if (media) {
      data.projects.featured = IDS;
      for (const id of IDS) projectOf(data, id).project.media = media[id] ?? [];
    }
    edit?.(data);
    return response(site, JSON.stringify(data));
  });
}

/**
 * Site amorcé sur l'accueil, console.error suivi (`site.consoleErrors`), erreurs de
 * chargement d'éléments gardées (`site.brokenLoads`), mouvement réduit selon `reduce`.
 */
export async function openFeaturedSite(width, options = {}) {
  const { lang = 'fr', reduce = false, height, fetch } = options;
  const motion = { reduce };
  const settings = {
    width,
    storage: makeStorage(lang === 'en' ? { lang } : {}),
    prepare: (site) => {
      stubMotion(site, motion);
      captureConsoleErrors(site);
      site.brokenLoads = [];
      site.doc.addEventListener('error', (event) => {
        const url = event.target.currentSrc || event.target.getAttribute?.('src');
        if (url) site.brokenLoads.push(url);
      }, true);
      // Un pointeur synthétique n'est pas « actif » : la capture lèverait
      site.win.Element.prototype.setPointerCapture = () => {};
      site.win.Element.prototype.releasePointerCapture = () => {};
    },
  };
  if (height) settings.height = height;
  if (fetch) settings.fetch = fetch;
  const site = await openSite(settings);
  try {
    await waitStatus(site, 'ready');
    await settle(site, 'home');
  } catch (error) {
    site.close();
    throw error;
  }
  return site;
}

/** Bilan de propreté : console.error, exceptions, chargements en échec, réponses 4xx. */
export function cleanProblems(site) {
  const problems = uncaught(site);
  for (const args of site.consoleErrors)
    problems.push(`console.error : ${args.map((a) => String(a?.message ?? a)).join(' ')}`);
  for (const url of site.brokenLoads) problems.push(`chargement en échec : ${url}`);
  for (const entry of site.win.performance.getEntriesByType('resource'))
    if (entry.responseStatus >= 400)
      problems.push(`${entry.name} : HTTP ${entry.responseStatus}`);
  return problems.slice(0, 8);
}

// ---------- Bloc « Projets phares » ----------

export const block = (site) => site.doc.querySelector('#home section#featured');

/** Bloc, ou erreur qui dit ce qui manque. */
export function needBlock(site) {
  const found = block(site);
  if (!found) throw new Error('section#featured absente de l\'accueil');
  return found;
}

export function articleOf(site, id) {
  const found = needBlock(site)
    .querySelector(`.featured-list > article.project[data-id="${id}"]`);
  if (!found)
    throw new Error(`.featured-list > article.project[data-id="${id}"] absent`);
  return found;
}

export function zoomButton(site, id) {
  const found = articleOf(site, id).querySelector('button.zoom');
  if (!found) throw new Error(`button.zoom absent du projet « ${id} »`);
  return found;
}

// ---------- Agrandissement ----------

export const dialogOf = (site) => site.doc.querySelector('dialog.lightbox');
export const isOpen = (site) => !!dialogOf(site)?.open;

/** Attend le dialogue ouvert, ou erreur qui dit ce qui manque. */
export async function waitOpen(site) {
  await waitFor(
    () => isOpen(site),
    4000,
    'dialog.lightbox ouvert',
    () => (dialogOf(site) ? 'dialog.lightbox fermé' : 'aucun dialog.lightbox'),
  );
  return dialogOf(site);
}

export async function waitClosed(site) {
  await waitFor(() => !isOpen(site), 3000, 'dialog.lightbox fermé');
}

export const stageOf = (site) => dialogOf(site)?.querySelector('.lightbox-stage') ?? null;

/** Média montré (img ou video visible de l'écran), ou null. */
export function shownMedia(site) {
  return [...(stageOf(site)?.querySelectorAll('img, video') ?? [])].find(isVisible) ?? null;
}

/** Attend que l'écran montre le média `media`, chargé. */
export async function waitMedia(site, media) {
  const tag = media.type === 'video' ? 'video' : 'img';
  return waitFor(
    () => {
      const node = shownMedia(site);
      if (node?.localName !== tag) return null;
      if (!node.getAttribute('src')?.endsWith(media.src)) return null;
      const loaded = tag === 'img'
        ? node.complete && node.naturalWidth > 0 && node.getBoundingClientRect().width > 10
        : node.readyState >= 1;
      return loaded ? node : null;
    },
    5000,
    `.lightbox-stage montre ${tag} « ${media.src} »`,
    () => {
      const node = shownMedia(site);
      return node ? `${node.localName} ${node.getAttribute('src')}` : 'aucun média visible';
    },
  );
}

/** Nom accessible d'un bouton. */
export const nameOf = (button) => normalize(
  button.getAttribute('aria-label') || button.textContent,
);

/** Bouton du dialogue nommé `name`, visible ou non. */
export function buttonNamed(site, name) {
  return [...(dialogOf(site)?.querySelectorAll('button') ?? [])]
    .find((each) => nameOf(each) === name) ?? null;
}

/** Bouton visible nommé `name`, ou erreur qui le nomme. */
export function needButton(site, name) {
  const found = buttonNamed(site, name);
  if (!found || !isVisible(found))
    throw new Error(`bouton « ${name} » ${found ? 'masqué' : 'absent'} du dialogue`);
  return found;
}

export const countText = (site) => textOf(dialogOf(site)?.querySelector('.lightbox-count'));

export const focusProblem = (site, expected) => (site.doc.activeElement === expected
  ? []
  : [`focus sur ${describe(site.doc.activeElement)} au lieu de ${describe(expected)}`]);

// ---------- Gestes synthétiques ----------

export const focused = (site) => site.doc.activeElement ?? site.doc.body;

/** keydown `key` sur `target` ; rend l'événement. */
export function key(site, target, name) {
  const event = new site.win.KeyboardEvent('keydown', {
    key: name,
    code: name,
    bubbles: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
}

/**
 * Échap : un keydown synthétique ne ferme pas un <dialog> natif, sa réaction par défaut est
 * donc rejouée (requestClose, qui passe par `cancel`) tant que la page ne l'a pas annulée.
 */
export function escape(site) {
  const event = key(site, focused(site), 'Escape');
  const dialog = dialogOf(site);
  if (!event.defaultPrevented && dialog?.open) dialog.requestClose();
}

/** Activation au clavier d'un bouton natif : focus, Entrée, puis son clic par défaut. */
export function activateByKeyboard(site, button) {
  button.focus();
  if (site.doc.activeElement !== button)
    throw new Error(`${describe(button)} : focus clavier impossible`);
  if (!key(site, button, 'Enter').defaultPrevented) button.click();
}

export function pointer(site, target, type, x, y, pointerType = 'mouse') {
  target.dispatchEvent(new site.win.PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 7,
    pointerType,
    isPrimary: true,
    button: type === 'pointermove' ? -1 : 0,
    buttons: type === 'pointerup' ? 0 : 1,
    clientX: x,
    clientY: y,
  }));
}

/** Glisser de `from` à `to` (points { x, y }) sur `target`. */
export function drag(site, target, from, to, pointerType = 'mouse') {
  pointer(site, target, 'pointerdown', from.x, from.y, pointerType);
  const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
  pointer(site, target, 'pointermove', middle.x, middle.y, pointerType);
  pointer(site, target, 'pointermove', to.x, to.y, pointerType);
  pointer(site, target, 'pointerup', to.x, to.y, pointerType);
}

/** Balayage au doigt, horizontal, dans le haut de `target` ; `dir` -1 vers la gauche. */
export function swipe(site, target, dir) {
  const box = target.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 4;
  const reach = Math.min(90, box.width / 3);
  drag(site, target, { x: x - dir * reach, y }, { x: x + dir * reach, y }, 'touch');
}

/** Molette en (x, y) sur `target` ; rend l'événement. */
export function wheel(site, target, x, y, deltaY) {
  const event = new site.win.WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    clientX: x,
    clientY: y,
    deltaY,
  });
  target.dispatchEvent(event);
  return event;
}

/** Clic de souris en (x, y) sur `target`, avec la pression et le relâchement. */
export function clickAt(site, target, x, y) {
  const init = { bubbles: true, cancelable: true, clientX: x, clientY: y };
  pointer(site, target, 'pointerdown', x, y);
  target.dispatchEvent(new site.win.MouseEvent('mousedown', init));
  pointer(site, target, 'pointerup', x, y);
  target.dispatchEvent(new site.win.MouseEvent('mouseup', init));
  target.dispatchEvent(new site.win.MouseEvent('click', init));
}
