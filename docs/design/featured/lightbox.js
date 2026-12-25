/*
Agrandissement d'une image dans un <dialog> modal en forme de télé : ajustée à la fenêtre,
ou à sa taille réelle en la faisant défiler. Feuilles porthole.css et lightbox.css.
*/
import { el } from '../../../js/core/dom.js';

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
 * @brief Dimensionne l'écran et le cadre pour que la télé tienne dans la fenêtre.
 *
 * Ajustée, l'image entière ; à taille réelle, l'écran grandit jusqu'à la marge. Le bouton de
 * bascule disparaît quand l'image est déjà entière à sa taille réelle.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<'dialog' | 'tv' | 'stage' | 'bar' | 'img' | 'toggle', HTMLElement>} parts
 */
function fit(win, { dialog, tv, stage, bar, img, toggle }) {
  const { naturalWidth, naturalHeight } = img;
  if (!dialog.open || !naturalWidth) return;
  const gap = parseFloat(win.getComputedStyle(dialog).getPropertyValue('--tv-gap'));
  const { clientWidth, clientHeight } = win.document.documentElement;
  const real = stage.classList.contains('real');
  const frameX = tv.offsetWidth - bar.offsetWidth;
  const room = clientWidth - 2 * gap - frameX;
  // Largeur minimale : légende et boutons sur une rangée, sinon l'écran couché s'écrase
  const floor = Math.min(room, 28 * parseFloat(win.getComputedStyle(tv).fontSize));
  let width = room;
  // La barre se replie selon la largeur : sa hauteur se remesure après chaque essai
  for (let pass = 0; pass < 3; pass++) {
    tv.style.width = `${Math.max(width, floor) + frameX}px`;
    const height = clientHeight - 2 * gap - (tv.offsetHeight - stage.offsetHeight);
    const scale = Math.min(1, room / naturalWidth, height / naturalHeight);
    width = real ? Math.min(room, naturalWidth) : naturalWidth * scale;
    stage.style.width = `${width}px`;
    stage.style.height = `${real ? Math.min(height, naturalHeight) : naturalHeight * scale}px`;
    toggle.hidden = !real && scale === 1;
  }
  tv.style.width = `${Math.max(width, floor) + frameX}px`;
}

/**
 * @brief Branche la bascule « ajustée / taille réelle » sur le bouton et sur l'image.
 *
 * Le point touché reste au centre de l'écran.
 *
 * @param {Window} win fenêtre qui porte le dialogue
 * @param {Record<string, HTMLElement>} parts éléments attendus par `fit`
 *
 * @returns {() => void} débranche l'écoute de la fenêtre
 */
function bindZoom(win, parts) {
  const { stage, img, toggle } = parts;
  const isReal = () => stage.classList.contains('real');
  const refit = () => fit(win, parts);
  const setReal = (real, x = 0.5, y = 0.5) => {
    stage.classList.toggle('real', real);
    toggle.setAttribute('aria-pressed', String(real));
    // Défilable au clavier seulement à taille réelle
    if (real) stage.setAttribute('tabindex', '0');
    else {
      // Retirer tabindex de l'élément focalisé sortirait le focus du dialogue
      if (stage.ownerDocument.activeElement === stage) stage.closest('dialog').focus();
      stage.removeAttribute('tabindex');
    }
    refit();
    if (!real) return;
    stage.scrollLeft = x * img.offsetWidth - stage.clientWidth / 2;
    stage.scrollTop = y * img.offsetHeight - stage.clientHeight / 2;
  };
  toggle.addEventListener('click', () => setReal(!isReal()));
  img.addEventListener('click', (event) => {
    if (toggle.hidden) return;
    const box = img.getBoundingClientRect();
    setReal(
      !isReal(),
      (event.clientX - box.left) / box.width,
      (event.clientY - box.top) / box.height,
    );
  });
  img.addEventListener('load', refit);
  win.addEventListener('resize', refit);
  return () => win.removeEventListener('resize', refit);
}

/**
 * @brief Garde Tab dans le dialogue : du dernier élément au premier, et l'inverse.
 *
 * @param {HTMLDialogElement} dialog dialogue ouvert
 * @param {KeyboardEvent} event appui sur Tab, avec ou sans Maj
 */
function cycleFocus(dialog, event) {
  const items = [...dialog.querySelectorAll('button:not([hidden]), [tabindex="0"]')];
  const at = items.indexOf(dialog.ownerDocument.activeElement);
  let next = at + (event.shiftKey ? -1 : 1);
  if (at === -1) next = event.shiftKey ? -1 : 0;
  event.preventDefault();
  event.stopPropagation();
  items.at(next % items.length).focus();
}

/**
 * @brief Ouvre une image en grand par-dessus la page ; à la fermeture, le focus revient à
 * l'élément qui l'avait.
 *
 * openLightbox(window, 'shot.webp', 'Capture d'écran : Wiki', 'Wiki') -> <dialog>
 *
 * @param {Window} win fenêtre qui affiche le dialogue
 * @param {string} src adresse de l'image
 * @param {string} alt texte alternatif de l'image
 * @param {string} caption légende, qui nomme aussi le dialogue
 *
 * @returns {HTMLDialogElement} dialogue ouvert (ou celui qui l'était déjà)
 */
export function openLightbox(win, src, alt, caption) {
  const doc = win.document;
  const current = doc.querySelector('dialog.lightbox');
  if (current) return current;
  const opener = doc.activeElement;
  const img = el('img', { src, alt });
  const stage = el('div', { class: 'lightbox-stage', role: 'group', 'aria-label': alt }, img);
  const toggle = el(
    'button',
    { type: 'button', class: 'btn', 'aria-pressed': 'false', hidden: true },
    'Taille réelle',
  );
  const close = el('button', { type: 'button', class: 'btn' }, 'Fermer');
  const bar = el(
    'div',
    { class: 'lightbox-bar' },
    el('p', { id: 'lightbox-caption' }, caption),
    el('div', { class: 'lightbox-actions' }, toggle, close),
  );
  const tv = el(
    'div',
    { class: 'porthole lightbox-tv' },
    el('div', { class: 'glass' }, stage),
    bar,
  );
  const dialog = el(
    'dialog',
    // tabindex : un clic sur la télé garde le focus, donc Échap, dans le dialogue
    { class: 'lightbox', 'aria-labelledby': 'lightbox-caption', tabindex: '-1' },
    tv,
  );
  const parts = { dialog, tv, stage, bar, img, toggle };
  const release = bindZoom(win, parts);
  const dismiss = () => dialog.close();
  img.addEventListener('error', () => {
    toggle.remove();
    stage.removeAttribute('style');
    tv.removeAttribute('style');
    stage.replaceChildren(el('p', { role: 'alert' }, 'Image indisponible'));
  });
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
  });
  win.addEventListener('hashchange', dismiss);
  dialog.addEventListener('close', () => {
    win.removeEventListener('hashchange', dismiss);
    release();
    dialog.remove();
    opener?.focus({ preventScroll: true });
  });
  doc.body.append(dialog);
  const sheets = ['porthole.css', 'lightbox.css'].map((name) => addSheet(doc, name));
  Promise.all(sheets).then(() => {
    dialog.showModal();
    fit(win, parts);
    close.focus();
  });
  return dialog;
}
