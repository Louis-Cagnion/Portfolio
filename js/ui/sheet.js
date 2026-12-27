/*
Fiche projet : volet à droite (feuille du bas à 55 em et moins) qui détaille un projet.
Contrat : initSheet(doc) rend { open(view, origin, options), update(view), close(options),
isOpen() }. `options.onClose` (facultatif, sans argument) est appelé une fois à la fermeture,
focus déjà rendu ; un `open` sans `onClose` l'efface. `options.quiet` de close (fermeture
par Échap) rend le focus sans anneau de focus clavier.
view = { category, title, tags, blocks: [{ type: 'text', html } | { type: 'list', items }],
links: [{ intro, label, href }] }, `intro` sur le premier seulement. Les `html` ne passent
que par setRich. Balisage et styles : index.html, css/projects.css. Avec des `media`, la
section « Illustrations » (ui/illustrations.js) précède le corps ; elle lit aussi `id`,
`illustrations` et `viewer`.
`view.nav` (facultatif) = { previous, next, position, onStep(±1) } : flèches et compteur en
tête, touches ← et → ; `onStep` rappelle `open` avec la vue voisine, en boucle.
*/
import { linkAttributes, setRich } from '../core/dom.js';
import { createIllustrations } from './illustrations.js';

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';
const REDUCED = '(prefers-reduced-motion: reduce)';
const HIDE_DELAY_MS = 700; // repli si transitionend n'arrive pas (plus que --dur-sheet)
const KEY_STEPS = { ArrowLeft: -1, ArrowRight: 1 };
const GLYPHS = { '-1': '←', 1: '→' };
const controllers = new WeakMap();

/**
 * @brief Crée un élément dans le document de la fiche (et non celui du module).
 *
 * @param {Document} doc document porteur
 * @param {string} tag nom de balise
 * @param {Node[]} children enfants
 *
 * @returns {HTMLElement} élément créé
 */
function make(doc, tag, children = []) {
  const node = doc.createElement(tag);
  node.append(...children);
  return node;
}

/**
 * @brief Règle un lien de la fiche.
 *
 * @param {HTMLAnchorElement} anchor lien
 * @param {{ label: string, href: string }} link texte et adresse
 */
function writeLink(anchor, link) {
  anchor.textContent = link.label;
  // Le même lien sert à une autre fiche : rien de l'adresse précédente ne reste
  for (const name of ['target', 'rel']) anchor.removeAttribute(name);
  for (const [name, value] of Object.entries(linkAttributes(link.href)))
    anchor.setAttribute(name, value);
}

/**
 * @brief Paragraphe des liens : texte d'introduction, puis les liens séparés par une puce.
 *
 * @param {Document} doc document porteur
 * @param {number} count nombre de liens
 *
 * @returns {HTMLElement[]} le paragraphe, liens et introduction vides ; rien sans lien
 */
function linkLine(doc, count) {
  if (!count) return [];
  const parts = [doc.createTextNode('')];
  for (let i = 0; i < count; i++) {
    if (i) {
      const dot = make(doc, 'span', ['•']);
      dot.setAttribute('aria-hidden', 'true');
      // Espace insécable avant la puce : elle ne commence jamais une ligne
      parts.push(doc.createTextNode('\u00A0'), dot, doc.createTextNode(' '));
    }
    const anchor = make(doc, 'a');
    anchor.dataset.link = '';
    parts.push(anchor);
  }
  return [make(doc, 'p', parts)];
}

/**
 * @brief Textes à rendre dans #sBody, dans l'ordre : paragraphes, items, puis les liens.
 *
 * @param {object} view fiche
 *
 * @returns {string} empreinte de la structure (types et nombres), pour réécrire sur place
 */
function shapeOf(view) {
  const blocks = view.blocks.map((b) => (b.type === 'list' ? `l${b.items.length}` : 't'));
  return `${view.tags.length}|${blocks.join(',')}|${view.links.length}`;
}

/**
 * @brief Flèches et compteur en tête de fiche, présents seulement si la vue a une suite.
 *
 * Le focus reste sur la flèche activée.
 *
 * @param {HTMLElement} sheet fiche
 * @param {HTMLElement} close bouton de fermeture, devant lequel le bloc se place
 *
 * @returns {{ render: Function, press: Function }} render(nav) suit `view.nav` ;
 *   press(delta) active la flèche de sens -1 ou 1, faux s'il n'y a pas de suite
 */
function createNav(sheet, close) {
  const doc = sheet.ownerDocument;
  let suite = null;

  const arrow = (delta) => {
    const button = make(doc, 'button', [GLYPHS[delta]]);
    button.type = 'button';
    button.addEventListener('click', () => {
      const held = sheet.contains(doc.activeElement);
      suite.onStep(delta);
      // Le contenu réécrit a pu emporter l'élément focalisé : le focus reste dans la fiche
      if (held && !sheet.contains(doc.activeElement)) button.focus();
    });
    return button;
  };

  const arrows = [arrow(-1), arrow(1)];
  const box = make(doc, 'div', arrows);
  box.className = 'arrows';
  const count = make(doc, 'p');
  count.className = 'sheet-count';
  count.setAttribute('aria-live', 'polite');
  const root = make(doc, 'div', [box, count]);
  root.className = 'sheet-nav';

  const render = (nav) => {
    suite = nav ?? null;
    if (!suite) {
      root.remove();
      return;
    }
    if (!root.isConnected) close.before(root);
    const [previous, next] = arrows;
    previous.setAttribute('aria-label', suite.previous);
    next.setAttribute('aria-label', suite.next);
    count.textContent = suite.position;
  };

  const press = (delta) => {
    if (!suite) return false;
    arrows[delta < 0 ? 0 : 1].click();
    return true;
  };

  return { render, press };
}

/**
 * @brief Active la fiche d'un document ; un second appel rend le même contrôleur.
 *
 * const sheet = initSheet(document);
 * sheet.open(view, boutonProjet);
 *
 * @param {Document} doc document contenant #sheet, #sheetBg et #close
 *
 * @returns {{ open: Function, update: Function, close: Function, isOpen: Function }}
 *   open(view, origin, options) affiche la fiche (origin reçoit le focus à la fermeture,
 *   `options.onClose` est appelé une fois après elle), update(view) réécrit ses textes sur
 *   place, close(options) la ferme (`quiet` : par Échap, focus sans anneau), isOpen() dit
 *   si elle est ouverte
 */
export function initSheet(doc) {
  if (controllers.has(doc)) return controllers.get(doc);
  const sheet = doc.getElementById('sheet');
  const bg = doc.getElementById('sheetBg');
  const parts = {
    close: doc.getElementById('close'),
    cat: doc.getElementById('sCat'),
    title: doc.getElementById('sTitle'),
    tags: doc.getElementById('sTags'),
    body: doc.getElementById('sBody'),
  };
  const illustrations = createIllustrations(parts.body);
  const nav = createNav(sheet, parts.close);
  const state = {
    open: false,
    origin: null,
    title: '',
    shape: '',
    held: [],
    timer: 0,
    onClose: null,
  };
  const still = () => Boolean(doc.defaultView.matchMedia?.(REDUCED).matches);

  const setStill = () => {
    for (const node of [sheet, bg]) node.toggleAttribute('data-still', still());
  };

  const writeTexts = (view) => {
    parts.cat.textContent = view.category;
    parts.title.textContent = view.title;
    [...parts.tags.children].forEach((li, i) => {
      li.textContent = view.tags[i];
    });
    const texts = [...parts.body.querySelectorAll('[data-rich]')];
    const rich = view.blocks.flatMap((b) => (b.type === 'list' ? b.items : [b.html]));
    texts.forEach((node, i) => setRich(node, rich[i], `fiche ${view.title}`));
    const anchors = [...parts.body.querySelectorAll('[data-link]')];
    view.links.forEach((link, i) => writeLink(anchors[i], link));
    if (anchors.length) anchors[0].previousSibling.textContent = `${view.links[0].intro} `;
    nav.render(view.nav);
    state.title = view.title;
  };

  const build = (view) => {
    parts.tags.replaceChildren(...view.tags.map(() => make(doc, 'li')));
    const nodes = view.blocks.map((block) => (block.type === 'text'
      ? make(doc, 'p')
      : make(doc, 'ul', block.items.map(() => make(doc, 'li')))));
    for (const node of nodes)
      for (const item of node.localName === 'ul' ? node.children : [node])
        item.dataset.rich = '';
    parts.body.replaceChildren(...nodes, ...linkLine(doc, view.links.length));
    state.shape = shapeOf(view);
  };

  const hide = () => {
    clearTimeout(state.timer);
    if (state.open) return;
    sheet.hidden = true;
    bg.hidden = true;
  };

  const trap = (event) => {
    if (event.key !== 'Tab') return;
    const list = [...sheet.querySelectorAll(FOCUSABLE)];
    const edge = list[event.shiftKey ? 0 : list.length - 1];
    if (event.target !== edge && sheet.contains(event.target)) return;
    event.preventDefault();
    list[event.shiftKey ? list.length - 1 : 0]?.focus();
  };

  const restoreFocus = (quiet) => {
    const planet = [...doc.querySelectorAll('#projects .planet[tabindex="0"][aria-label]')]
      .find((node) => node.getAttribute('aria-label') === state.title);
    const targets = [state.origin, planet, doc.querySelector('#projects h2')];
    const options = quiet ? { focusVisible: false } : undefined;
    for (const target of targets) {
      target?.focus?.(options);
      if (target && doc.activeElement === target) return;
    }
  };

  const open = (view, origin, options) => {
    const wasOpen = state.open;
    state.origin = origin;
    state.onClose = options?.onClose ?? null;
    if (!wasOpen || shapeOf(view) !== state.shape) build(view);
    writeTexts(view);
    illustrations[wasOpen ? 'update' : 'show'](view);
    if (wasOpen) {
      sheet.scrollTop = 0;
      return;
    }
    state.open = true;
    clearTimeout(state.timer);
    state.held = [...doc.body.children].filter(
      (node) => node !== sheet && node !== bg && !node.inert,
    );
    state.held.forEach((node) => {
      node.inert = true;
    });
    setStill();
    sheet.hidden = false;
    bg.hidden = false;
    sheet.inert = false;
    sheet.scrollTop = 0;
    sheet.getBoundingClientRect(); // départ de transition au repos avant .open
    sheet.classList.add('open');
    bg.classList.add('open');
    parts.close.focus();
  };

  const close = (options) => {
    if (!state.open) return;
    state.open = false;
    setStill();
    sheet.classList.remove('open');
    bg.classList.remove('open');
    sheet.inert = true;
    state.held.forEach((node) => {
      node.inert = false;
    });
    state.held = [];
    restoreFocus(options?.quiet === true);
    if (still()) hide();
    else state.timer = setTimeout(hide, HIDE_DELAY_MS);
    const { onClose } = state;
    state.onClose = null;
    onClose?.();
  };

  sheet.addEventListener('keydown', trap);
  bg.addEventListener('click', close);
  parts.close.addEventListener('click', close);
  sheet.addEventListener('transitionend', (event) => {
    if (event.target === sheet && event.propertyName === 'transform') hide();
  });
  doc.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !state.open) return;
    event.preventDefault();
    close({ quiet: true });
  });
  doc.addEventListener('keydown', (event) => {
    const delta = KEY_STEPS[event.key];
    const modified = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
    if (!delta || modified || !state.open) return;
    // Les touches restent à l'agrandissement (dialogue ouvert) et à une vidéo focalisée
    if (doc.querySelector('dialog[open]') || event.target.closest?.('video')) return;
    if (nav.press(delta)) event.preventDefault();
  });

  const controller = {
    open,
    update: (view) => {
      if (!state.open) return;
      if (shapeOf(view) !== state.shape) build(view);
      writeTexts(view);
      illustrations.update(view);
    },
    close,
    isOpen: () => state.open,
  };
  controllers.set(doc, controller);
  return controller;
}
