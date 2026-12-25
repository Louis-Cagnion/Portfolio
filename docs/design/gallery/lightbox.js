/*
Copie de ../featured/lightbox.js étendue aux vidéos : suite d'images et de vidéos dans un
<dialog> modal en forme de télé ; zoom et déplacement sur les images seulement.
*/
import { el, svg } from '../../../js/core/dom.js';
import { bindZoom } from '../featured/lightbox-zoom.js';

const DEFAULT_SIZE = { width: 1920, height: 1200 }; // tant qu'aucune image n'est chargée
const MIN_STAGE_HEIGHT = 96; // en dessous, le dialogue défile au lieu d'écraser l'image
const ZOOM_STEP = 1.4;
const PAN_STEP = 60;
const SWIPE_MIN = 50;
const CONTROLS_HEIGHT = 80; // bas de la vidéo laissé à ses commandes natives
const SHEETS = ['../featured/porthole.css', '../featured/lightbox.css', 'gallery.css'];
const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'M6 3l5 5-5 5',
  out: 'M3 8h10',
  in: 'M3 8h10M8 3v10',
};

/**
 * @brief Feuille voisine de ce module dans le document, ajoutée au premier appel.
 *
 * @param {Document} doc document qui reçoit la feuille
 * @param {string} name nom du fichier CSS
 *
 * @returns {Promise<void>} tenue quand la feuille est chargée ou a échoué
 */
export function addSheet(doc, name) {
  const href = new URL(name, import.meta.url).href;
  let link = doc.querySelector(`link[href="${href}"]`);
  if (!link) {
    link = el('link', { rel: 'stylesheet', href });
    doc.head.append(link);
  }
  if (link.sheet) return Promise.resolve();
  return new Promise((resolve) => {
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
  });
}

/**
 * @brief Bouton carré à icône.
 *
 * @param {keyof typeof ICONS} icon tracé
 * @param {string} label nom accessible
 *
 * @returns {HTMLButtonElement} button.btn.icon
 */
function iconButton(icon, label) {
  const mark = svg(
    'svg',
    { viewBox: '0 0 16 16', width: 16, height: 16, 'aria-hidden': 'true' },
    svg('path', { d: ICONS[icon] }),
  );
  return el('button', { type: 'button', class: 'btn icon', 'aria-label': label }, mark);
}

/**
 * @brief Construit le dialogue : écran, légende, commandes.
 *
 * @param {string} caption titre, qui ouvre la légende et nomme le dialogue
 * @param {boolean} several vrai pour ajouter les flèches et le compteur
 *
 * @returns {Record<string, HTMLElement>} éléments du dialogue
 */
function build(caption, several) {
  const img = el('img', { draggable: 'false' });
  const missing = el('p', { role: 'alert', hidden: true }, 'Image indisponible');
  const stage = el('div', { class: 'lightbox-stage' }, img, missing);
  const video = el('video', {
    controls: true,
    playsinline: true,
    preload: 'metadata',
    hidden: true,
  });
  const videoMissing = el(
    'p',
    { class: 'video-missing', role: 'alert', hidden: true },
    'Vidéo indisponible',
  );
  const screen = el('div', { class: 'lightbox-screen' }, stage, video, videoMissing);
  const zoomOut = iconButton('out', 'Dézoomer');
  const zoomIn = iconButton('in', 'Zoomer');
  const close = el('button', { type: 'button', class: 'btn' }, 'Fermer');
  const nav = several ? {
    previous: iconButton('previous', 'Média précédent'),
    count: el('p', { class: 'lightbox-count', 'aria-live': 'polite' }),
    next: iconButton('next', 'Média suivant'),
  } : null;
  const text = el(
    'p',
    { class: 'lightbox-caption', id: 'lightbox-caption', 'aria-live': 'polite' },
    caption,
  );
  const zoomGroup = el('div', { class: 'lightbox-group' }, zoomOut, zoomIn);
  const bar = el(
    'div',
    { class: 'lightbox-bar' },
    text,
    el(
      'div',
      { class: 'lightbox-actions' },
      nav && el('div', { class: 'lightbox-group' }, nav.previous, nav.count, nav.next),
      zoomGroup,
      close,
    ),
  );
  const tv = el(
    'div',
    { class: 'porthole lightbox-tv' },
    el('div', { class: 'glass' }, screen),
    bar,
  );
  const dialog = el(
    'dialog',
    // tabindex : un clic sur la télé garde le focus, donc Échap, dans le dialogue
    { class: 'lightbox', 'aria-labelledby': 'lightbox-caption', tabindex: '-1' },
    tv,
  );
  return {
    dialog, tv, screen, stage, bar, text, img, missing, video, videoMissing,
    zoomGroup, zoomOut, zoomIn, close, title: caption, ...nav,
  };
}

/**
 * @brief Dimensionne l'écran et le cadre pour que la télé tienne dans la fenêtre.
 *
 * L'écran prend les proportions de `size`, sans dépasser sa taille en pixels : il ne change
 * ni au zoom ni d'une image à l'autre.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {{ width: number, height: number }} size taille de l'image de référence
 */
function fit(win, { dialog, tv, screen, stage, bar }, size) {
  const gap = parseFloat(win.getComputedStyle(dialog).getPropertyValue('--tv-gap'));
  const { clientWidth, clientHeight } = win.document.documentElement;
  const frameX = tv.offsetWidth - bar.offsetWidth;
  const room = clientWidth - 2 * gap - frameX;
  // Largeur minimale : légende et commandes lisibles, sinon l'écran couché s'écrase
  const floor = Math.min(room, 28 * parseFloat(win.getComputedStyle(tv).fontSize));
  let width = room;
  // La barre se replie selon la largeur : sa hauteur se remesure après chaque essai
  for (let pass = 0; pass < 3; pass++) {
    tv.style.width = `${Math.max(width, floor) + frameX}px`;
    const free = clientHeight - 2 * gap - (tv.offsetHeight - screen.offsetHeight);
    const height = Math.max(free, MIN_STAGE_HEIGHT);
    const scale = Math.min(1, room / size.width, height / size.height);
    width = size.width * scale;
    screen.style.width = `${width}px`;
    screen.style.height = `${size.height * scale}px`;
  }
  tv.style.width = `${Math.max(width, floor) + frameX}px`;
  // Dialogue qui déborde : un doigt sur l'image doit encore le faire défiler
  stage.classList.toggle('scrolls', dialog.scrollHeight > dialog.clientHeight);
}

/**
 * @brief Balayage au doigt sur la vidéo, hors de la zone de ses commandes.
 *
 * @param {HTMLVideoElement} video vidéo de l'écran
 * @param {(by: -1 | 1) => void} step change de média
 */
function bindVideoSwipe(video, step) {
  let from = null;
  video.addEventListener('pointerdown', (event) => {
    const free = video.getBoundingClientRect().bottom - CONTROLS_HEIGHT;
    from = event.pointerType !== 'mouse' && event.clientY < free
      ? { x: event.clientX, y: event.clientY }
      : null;
  });
  video.addEventListener('pointerup', (event) => {
    if (!from) return;
    const dx = event.clientX - from.x;
    const across = Math.abs(dx) > 1.5 * Math.abs(event.clientY - from.y);
    from = null;
    if (Math.abs(dx) > SWIPE_MIN && across) step(dx < 0 ? 1 : -1);
  });
}

/**
 * @brief Branche la suite de médias, le zoom et le redimensionnement sur le dialogue.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {object[]} items { type, src, poster, alt, label }, suite montrée en boucle
 *
 * @returns {{ view: object, show: Function, step: Function, relayout: Function }} commandes
 */
function bindMedia(win, parts, items) {
  const { dialog, stage, img, missing, video, zoomGroup, zoomOut, zoomIn, count } = parts;
  let index = 0;
  let size = null; // taille de la première image chargée, gardée pour toute la suite

  const update = ({ atMin, atMax }) => {
    zoomOut.setAttribute('aria-disabled', String(atMin));
    zoomIn.setAttribute('aria-disabled', String(atMax));
  };
  const show = (to) => {
    index = (to + items.length) % items.length;
    const { type, src, poster, alt, label } = items[index];
    const film = type === 'video';
    const active = dialog.ownerDocument.activeElement;
    // Un élément qui disparaît perdrait le focus, donc le clavier, hors du dialogue
    if (film ? zoomGroup.contains(active) : active === video) parts.close.focus();
    video.pause();
    video.hidden = !film;
    stage.hidden = film;
    parts.videoMissing.hidden = true;
    missing.hidden = true;
    zoomGroup.classList.toggle('off', film);
    parts.text.textContent = `${parts.title} : ${label}`;
    if (film) {
      video.poster = poster;
      video.setAttribute('aria-label', alt);
      video.src = src;
    } else {
      video.removeAttribute('src');
      video.load();
      img.hidden = false;
      img.alt = alt;
      img.src = src;
    }
    view.reset();
    if (count) count.textContent = `${index + 1} sur ${items.length}`;
    relayout();
  };
  const step = (by) => count && show(index + by);
  const view = bindZoom({ stage, img, update, swipe: step });
  const relayout = () => {
    if (!dialog.open) return;
    if (!size && img.naturalWidth)
      size = { width: img.naturalWidth, height: img.naturalHeight };
    fit(win, parts, size ?? DEFAULT_SIZE);
    view.layout();
  };

  img.addEventListener('load', () => {
    relayout();
    if (!count) return;
    // Seules les deux voisines sont chargées d'avance (image d'attente pour une vidéo)
    for (const by of [1, -1]) {
      const near = items[(index + by + items.length) % items.length];
      new win.Image().src = near.poster ?? near.src;
    }
  });
  img.addEventListener('error', () => {
    img.hidden = true;
    missing.hidden = false;
    stage.classList.remove('zoomed');
    update({ atMin: true, atMax: true });
    relayout();
  });
  video.addEventListener('error', () => {
    if (items[index].type !== 'video') return;
    video.hidden = true;
    parts.videoMissing.hidden = false;
  });
  bindVideoSwipe(video, step);
  zoomOut.addEventListener('click', () => view.zoomAt(1 / ZOOM_STEP));
  zoomIn.addEventListener('click', () => view.zoomAt(ZOOM_STEP));
  parts.previous?.addEventListener('click', () => show(index - 1));
  parts.next?.addEventListener('click', () => show(index + 1));
  return { view, show, relayout, step };
}

/**
 * @brief Clavier : + et - zooment, 0 ajuste, les flèches déplacent l'image zoomée, sinon
 * gauche et droite changent de média. Sur la vidéo focalisée, tout reste au navigateur.
 *
 * @param {KeyboardEvent} event appui dans le dialogue
 * @param {ReturnType<typeof bindMedia>} controls commandes de la suite
 */
function onKey(event, { view, step }) {
  // Ctrl et + : zoom de page du navigateur, à lui laisser
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.localName === 'video') return;
  const arrows = {
    ArrowLeft: [PAN_STEP, 0],
    ArrowRight: [-PAN_STEP, 0],
    ArrowUp: [0, PAN_STEP],
    ArrowDown: [0, -PAN_STEP],
  };
  const actions = {
    '+': () => view.zoomAt(ZOOM_STEP),
    '=': () => view.zoomAt(ZOOM_STEP),
    '-': () => view.zoomAt(1 / ZOOM_STEP),
    0: () => view.reset(),
  };
  if (Object.hasOwn(arrows, event.key)) {
    if (view.isZoomed()) view.pan(...arrows[event.key]);
    else if (event.key === 'ArrowLeft') step(-1);
    else if (event.key === 'ArrowRight') step(1);
    // Haut et bas sur image ajustée : le défilement du dialogue, s'il déborde
    else if (event.currentTarget.scrollHeight > event.currentTarget.clientHeight) return;
  } else if (Object.hasOwn(actions, event.key)) actions[event.key]();
  else return;
  event.preventDefault();
  event.stopPropagation();
}

/**
 * @brief Garde Tab dans le dialogue : du dernier élément au premier, et l'inverse.
 *
 * @param {HTMLDialogElement} dialog dialogue ouvert
 * @param {KeyboardEvent} event appui sur Tab, avec ou sans Maj
 */
function cycleFocus(dialog, event) {
  const items = [...dialog.querySelectorAll('button, video')]
    .filter((node) => !node.closest('[hidden], .off'));
  const at = items.indexOf(dialog.ownerDocument.activeElement);
  let next = at + (event.shiftKey ? -1 : 1);
  if (at === -1) next = event.shiftKey ? -1 : 0;
  event.preventDefault();
  event.stopPropagation();
  items.at(next % items.length).focus();
}

/**
 * @brief Branche les fermetures : bouton, Échap, clic hors du cadre, changement d'ancre.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {ReturnType<typeof bindMedia>} controls commandes de la suite
 */
function bindDialog(win, { dialog, close, video }, controls) {
  const opener = win.document.activeElement;
  const dismiss = () => dialog.close();
  close.addEventListener('click', dismiss);
  /* Fond = le dialogue lui-même, hors du cadre ; pressé et relâché dessus, pour qu'un
     glisser parti de la télé ne ferme rien. */
  let pressed = null;
  dialog.addEventListener('pointerdown', (event) => {
    pressed = event.target;
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog && pressed === dialog) dismiss();
  });
  dialog.addEventListener('keydown', (event) => {
    // Échap reste au dialogue : le panneau de fiche du site l'annulerait (js/ui/sheet.js).
    if (event.key === 'Escape') event.stopPropagation();
    else if (event.key === 'Tab') cycleFocus(dialog, event);
    else onKey(event, controls);
  });
  win.addEventListener('resize', controls.relayout);
  win.addEventListener('hashchange', dismiss);
  dialog.addEventListener('close', () => {
    video.pause();
    win.removeEventListener('hashchange', dismiss);
    win.removeEventListener('resize', controls.relayout);
    dialog.remove();
    opener?.focus({ preventScroll: true });
  });
}

/**
 * @brief Ouvre des médias en grand par-dessus la page ; à la fermeture, le focus revient à
 * l'élément qui l'avait.
 *
 * @param {Window} win fenêtre qui affiche le dialogue
 * @param {object[]} items { type, src, poster, alt, label } de chaque média
 * @param {number} start rang du premier média montré, à partir de 0
 * @param {string} caption titre, qui ouvre la légende et nomme le dialogue
 *
 * @returns {HTMLDialogElement} dialogue ouvert (ou celui qui l'était déjà)
 *
 * @throws {RangeError} si `start` ne désigne aucun média (liste vide comprise)
 */
export function openLightbox(win, items, start, caption) {
  if (!items[start])
    throw new RangeError(`Agrandissement « ${caption} » : aucun média au rang ${start}`);
  const doc = win.document;
  const current = doc.querySelector('dialog.lightbox');
  if (current) return current;
  const parts = build(caption, items.length > 1);
  const controls = bindMedia(win, parts, items);
  bindDialog(win, parts, controls);
  doc.body.append(parts.dialog);
  Promise.all(SHEETS.map((name) => addSheet(doc, name))).then(() => {
    parts.dialog.showModal();
    controls.show(start);
    parts.close.focus();
  });
  return parts.dialog;
}
