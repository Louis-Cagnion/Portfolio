/*
Agrandissement des médias d'un projet dans un <dialog> modal en forme de télé : suite
d'images et de vidéos, zoom et déplacement sur les images (lightbox-zoom.js). Styles :
css/porthole.css et css/lightbox.css. Le dialogue modal natif garde le Tab, commandes de
la vidéo comprises : aucun piège de focus écrit ici.
*/
import { el, svg } from '../core/dom.js';
import { format } from '../core/i18n.js';
import { bindZoom, swipeStep } from './lightbox-zoom.js';

const DEFAULT_SIZE = { width: 1920, height: 1200 }; // tant qu'aucune image n'est chargée
const MIN_STAGE_HEIGHT = 96; // en dessous, le dialogue défile au lieu d'écraser l'image
const ZOOM_STEP = 1.4;
const PAN_STEP = 60;
const CONTROLS_HEIGHT = 80; // bas de la vidéo laissé à ses commandes natives
const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'M6 3l5 5-5 5',
  out: 'M3 8h10',
  in: 'M3 8h10M8 3v10',
};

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
 * @brief Construit l'écran : image, vidéo et leurs messages de repli, masqués au départ.
 *
 * @param {object} texts textes `ui.viewer`
 *
 * @returns {Record<string, HTMLElement>} stage et ses enfants
 */
function buildStage(texts) {
  const img = el('img', { draggable: 'false', hidden: true });
  const video = el('video', {
    controls: true,
    playsinline: true,
    preload: 'metadata',
    hidden: true,
  });
  const missing = el('p', { role: 'alert', hidden: true }, texts.imageMissing);
  const videoMissing = el('p', { role: 'alert', hidden: true }, texts.videoMissing);
  const stage = el('div', { class: 'lightbox-stage' }, img, video, missing, videoMissing);
  return { stage, img, video, missing, videoMissing };
}

/**
 * @brief Construit le dialogue : écran, légende, commandes.
 *
 * @param {string} caption légende, qui nomme aussi le dialogue
 * @param {boolean} several vrai pour ajouter les flèches et le compteur
 * @param {object} texts textes `ui.viewer`
 *
 * @returns {Record<string, HTMLElement>} éléments du dialogue
 */
function build(caption, several, texts) {
  const screen = buildStage(texts);
  const zoomOut = iconButton('out', texts.zoomOut);
  const zoomIn = iconButton('in', texts.zoomIn);
  for (const button of [zoomOut, zoomIn]) button.setAttribute('aria-disabled', 'true');
  const close = el('button', { type: 'button', class: 'btn' }, texts.close);
  const nav = several ? {
    previous: iconButton('previous', texts.previous),
    count: el('p', { class: 'lightbox-count', 'aria-live': 'polite' }),
    next: iconButton('next', texts.next),
  } : null;
  const zoomGroup = el('div', { class: 'lightbox-group' }, zoomOut, zoomIn);
  const bar = el(
    'div',
    { class: 'lightbox-bar' },
    el('p', { class: 'lightbox-caption', id: 'lightbox-caption' }, caption),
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
    el('div', { class: 'glass' }, screen.stage),
    bar,
  );
  const dialog = el(
    'dialog',
    // tabindex : un clic sur la télé garde le focus, donc Échap, dans le dialogue
    { class: 'lightbox', 'aria-labelledby': 'lightbox-caption', tabindex: '-1' },
    tv,
  );
  return { ...screen, ...nav, dialog, tv, bar, zoomGroup, zoomOut, zoomIn, close };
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
function fit(win, { dialog, tv, stage, bar }, size) {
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
    const free = clientHeight - 2 * gap - (tv.offsetHeight - stage.offsetHeight);
    const height = Math.max(free, MIN_STAGE_HEIGHT);
    const scale = Math.min(1, room / size.width, height / size.height);
    width = size.width * scale;
    stage.style.width = `${width}px`;
    stage.style.height = `${size.height * scale}px`;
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
    const by = swipeStep(from, { x: event.clientX, y: event.clientY });
    from = null;
    if (by) step(by);
  });
}

/**
 * @brief Met un média à l'écran et arrête la vidéo précédente.
 *
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {{ type: string, src: string, alt: string, poster?: string }} item média
 */
function present(parts, { type, src, poster, alt }) {
  const { img, video, zoomGroup, close } = parts;
  const film = type === 'video';
  const active = video.ownerDocument.activeElement;
  // Un élément qui disparaît perdrait le focus, donc le clavier, hors du dialogue
  if (film ? zoomGroup.contains(active) : active === video) close.focus();
  video.pause();
  video.hidden = !film;
  img.hidden = film;
  parts.missing.hidden = true;
  parts.videoMissing.hidden = true;
  zoomGroup.classList.toggle('off', film);
  if (film) {
    img.removeAttribute('src');
    if (poster) video.poster = poster;
    else video.removeAttribute('poster');
    video.setAttribute('aria-label', alt);
    video.src = src;
  } else {
    video.removeAttribute('src');
    video.load();
    img.alt = alt;
    img.src = src;
  }
}

/**
 * @brief Remplace par son message le média qui n'a pas pu être chargé.
 *
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {() => object} current média à l'écran
 * @param {() => void} relayout remet l'écran à sa taille
 */
function bindFailures(parts, current, relayout) {
  const { img, video, stage, close, zoomOut, zoomIn } = parts;
  img.addEventListener('error', () => {
    if (current().type !== 'image') return;
    img.hidden = true;
    parts.missing.hidden = false;
    stage.classList.remove('zoomed');
    for (const button of [zoomOut, zoomIn]) button.setAttribute('aria-disabled', 'true');
    relayout();
  });
  video.addEventListener('error', () => {
    if (current().type !== 'video') return;
    if (video.ownerDocument.activeElement === video) close.focus();
    video.hidden = true;
    parts.videoMissing.hidden = false;
  });
}

/**
 * @brief Branche la suite de médias, le zoom et le redimensionnement sur le dialogue.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {object[]} items { type, src, poster, alt }, suite montrée en boucle
 * @param {string} position gabarit du compteur, `{current}` et `{total}`
 *
 * @returns {{ view: object, show: Function, step: Function, relayout: Function }} commandes
 */
function bindMedia(win, parts, items, position) {
  const { dialog, stage, img, video, zoomOut, zoomIn, count } = parts;
  let index = 0;
  let size = null; // taille de la première image chargée, gardée pour toute la suite

  const update = ({ atMin, atMax }) => {
    zoomOut.setAttribute('aria-disabled', String(atMin));
    zoomIn.setAttribute('aria-disabled', String(atMax));
  };
  const relayout = () => {
    if (!dialog.open) return;
    if (!size && img.naturalWidth)
      size = { width: img.naturalWidth, height: img.naturalHeight };
    fit(win, parts, size ?? DEFAULT_SIZE);
    view.layout();
  };
  const show = (to) => {
    index = (to + items.length) % items.length;
    present(parts, items[index]);
    view.reset();
    if (count)
      count.textContent = format(position, { current: index + 1, total: items.length });
    relayout();
  };
  const step = (by) => count && show(index + by);
  const view = bindZoom({ stage, img, update, swipe: step });

  img.addEventListener('load', () => {
    relayout();
    if (!count) return;
    // Seules les deux voisines sont chargées d'avance (image d'attente pour une vidéo)
    for (const by of [1, -1]) {
      const near = items[(index + by + items.length) % items.length];
      const ahead = near.type === 'video' ? near.poster : near.src;
      if (ahead) new win.Image().src = ahead;
    }
  });
  bindFailures(parts, () => items[index], relayout);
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
 * @brief Branche les fermetures : bouton, Échap, clic hors du cadre, changement d'ancre.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<string, HTMLElement>} parts éléments rendus par `build`
 * @param {ReturnType<typeof bindMedia>} controls commandes de la suite
 */
function bindDialog(win, { dialog, close, video }, controls) {
  const opener = win.document.activeElement;
  const dismiss = () => {
    video.pause();
    dialog.close();
  };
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
 * openLightbox(window, [{ type: 'image', src, alt }], 0, 'Wiki', ui.viewer) -> <dialog>
 *
 * @param {Window} win fenêtre qui affiche le dialogue
 * @param {object[]} media { type, src, poster, alt } de chaque média
 * @param {number} start rang du premier média montré, à partir de 0
 * @param {string} caption légende, qui nomme aussi le dialogue
 * @param {object} texts textes `ui.viewer`
 *
 * @returns {HTMLDialogElement} dialogue ouvert (ou celui qui l'était déjà)
 *
 * @throws {RangeError} si `start` ne désigne aucun média (liste vide comprise)
 */
export function openLightbox(win, media, start, caption, texts) {
  if (!media[start])
    throw new RangeError(`Agrandissement « ${caption} » : aucun média au rang ${start}`);
  const doc = win.document;
  const current = doc.querySelector('dialog.lightbox');
  if (current?.open) return current;
  current?.remove(); // fermé, son événement `close` pas encore passé
  const parts = build(caption, media.length > 1, texts);
  const controls = bindMedia(win, parts, media, texts.position);
  bindDialog(win, parts, controls);
  doc.body.append(parts.dialog);
  parts.dialog.showModal();
  controls.show(start);
  parts.close.focus();
  return parts.dialog;
}
