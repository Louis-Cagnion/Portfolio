/*
Compétences : huit constellations dont chaque étoile est une compétence, légende des astres.
Dessin dans skills-art.js, placement dans skills-layout.js, construction de la vue
d'ensemble dans skills-scene.js, styles dans css/skills.css.
Ce fichier monte la structure, cadre la caméra, câble les constellations et traduit.
Les projets liés (puces du panneau) sont dans skills-related.js ; la phrase Devpedia, avant le
plan et sur toute la largeur, est montée ici.
Téléphone en paysage bas : 4 constellations par ligne, plan borné pour que la première rangée
tienne à l'écran, chapeau et liens placés après le plan (choix de Louis du 25/12/2026) ; dès
700 px de large, les colonnes s'écartent sur toute la largeur.
Le déploiement d'une constellation, la plongée sur un astre et le panneau de compétence sont
dans skills-focus.js (caméra, séquences) et skills-panel.js (panneau).
Structure et mécanique de la maquette (HTML et construction).
*/
import { BREAKPOINTS, el, svg } from '../core/dom.js';
import { format } from '../core/i18n.js';
import { LEVELS_DESCENDING, levelRank } from '../core/levels.js';
import { makeCamera } from '../core/motion.js';
import { fitHeight, screenBounds } from '../core/viewport.js';
import { bodyIcon } from './skills-art.js';
import { createFocus, onActivate } from './skills-focus.js';
import { gridOf, overviewCamera } from './skills-layout.js';
import { openRelated } from './skills-related.js';
import { buildOverview, placeLabels, reflow, retext } from './skills-scene.js';

/* Mise en page téléphone et paysage bas : un bureau bas et large ne change pas. */
const FLAT = `${BREAKPOINTS.narrow} and (orientation: landscape) and (max-height: 32em)`;
const FIT_GAP = 8; // px entre la première rangée et la barre d'onglets
/* À partir de 700 px de large, les 4 colonnes du paysage bas occupent toute la largeur. */
const WIDE = '(min-width: 43.75em)';
let enterById = null; // déploiement demandé par son adresse (openConstellation)
let leaveDeployed = null; // retour demandé par l'adresse (closeConstellation)

/**
 * @brief Empreinte de la structure des données : identifiants des groupes et des étoiles.
 *
 * @param {object[]} groups `skills.groups`
 *
 * @returns {string} identique d'une langue à l'autre tant que la structure l'est
 */
const idsOf = (groups) => groups
  .map((group) => [group.id, ...group.items.map((item) => item.id)].join())
  .join('|');

/** Ordonnée d'un élément dans la page, sans les transformations du saut entre rubriques. */
const pageTop = (node) => node.offsetTop
  + (node.offsetParent ? pageTop(node.offsetParent) : 0);

/**
 * @brief Légende : une phrase puis un astre par niveau, textes vides jusqu'au premier update.
 *
 * @returns {{ node: HTMLElement, intro: HTMLElement, items: object[] }} la légende, sa
 *   phrase et, par niveau, `{ level, text }` (le nœud texte de l'entrée)
 */
function buildLegend() {
  const intro = el('span');
  const items = LEVELS_DESCENDING.map((level) => ({
    level,
    text: document.createTextNode(''),
  }));
  const entries = items.map(({ level, text }) => (
    el('span', { class: 'mag' }, bodyIcon(levelRank(level)), text)
  ));
  return { node: el('div', { class: 'legend' }, intro, ...entries), intro, items };
}

/**
 * @brief Phrase des liens (Devpedia, puis le tableau de bord) : pour chacun l'introduction,
 *   une espace et le lien ; une virgule les sépare et un point termine la phrase.
 *
 * @returns {{
 *   node: HTMLElement,
 *   links: { intro: Text, anchor: HTMLAnchorElement }[],
 * }} la phrase et, pour chaque lien, son introduction et son ancre, textes vides jusqu'au
 *   premier update
 */
function buildLink() {
  const links = [0, 1].map(() => ({
    intro: document.createTextNode(''),
    anchor: el('a', { target: '_blank', rel: 'noopener' }),
  }));
  // virgule et point en dur : la donnée n'en porte pas
  const [first, second] = links;
  return {
    node: el(
      'p',
      { class: 'devpedia' },
      first.intro,
      first.anchor,
      document.createTextNode(', '),
      second.intro,
      second.anchor,
      document.createTextNode('.'),
    ),
    links,
  };
}

/**
 * @brief Éléments fixes de la rubrique, construits une fois et insérés d'un bloc.
 *
 * @returns {object} nœuds : heading, lede, layout, plan (svg), hint, panel, link, legend
 */
function buildParts() {
  const plan = svg('svg', { class: 'viz const', id: 'constSvg', role: 'group' });
  const hint = el('p', { class: 'hint' });
  const panel = el('div', { class: 'focus-panel hud', inert: true });
  const layout = el(
    'div',
    { class: 'skills-layout', id: 'skillsLayout' },
    el('div', { class: 'viz-wrap' }, plan, hint),
    panel,
  );
  return {
    heading: el('h2', { tabindex: '-1' }),
    lede: el('p', { class: 'lede' }),
    layout,
    plan,
    hint,
    panel,
    link: buildLink(),
    legend: buildLegend(),
  };
}

/**
 * @brief Monte la rubrique Compétences : structure construite une fois, constellations au
 *   premier `update`.
 *
 * La bascule de langue réécrit les textes sur place (groupes et étoiles gardent leurs
 * nœuds, donc le focus) ; le passage de 880 px reconstruit la vue d'ensemble, celui du
 * paysage bas déplace ses constellations.
 *
 * @param {HTMLElement} root section.view#skills
 *
 * @returns {(content: object) => void} update(content) : textes d'une langue
 */
export function mount(root) {
  const narrow = matchMedia(BREAKPOINTS.narrow);
  const flat = matchMedia(FLAT);
  const wide = matchMedia(WIDE);
  const parts = buildParts();
  const camera = makeCamera(parts.plan);
  const state = {
    skills: null, // données `skills` de la langue affichée
    projects: null, // données `projects` de la langue affichée (titres des projets liés)
    signature: '', // idsOf des données affichées
    built: null, // résultat de buildOverview
    phone: narrow.matches,
    width: 0, // largeur affichée du plan, 0 tant que la rubrique n'est pas affichée
    selection: { group: null }, // identifiants, gardés d'une langue à l'autre
  };

  /**
   * @brief Hauteur maximale du plan au repos, en px (`Infinity` hors paysage bas) : sa
   *   première rangée, titres compris, finit au-dessus de la barre d'onglets à l'arrivée.
   */
  const limit = () => {
    const { built } = state;
    if (!flat.matches || !built || !parts.plan.clientWidth) return Infinity; // masqué
    const { cell } = built.groups[0];
    const bounds = screenBounds();
    const row = fitHeight({
      wanted: (parts.plan.clientWidth * cell.height) / built.baseWidth,
      windowHeight: bounds.windowHeight,
      tabbarTop: bounds.tabbarTop,
      planTop: bounds.barHeight + pageTop(parts.layout) - pageTop(root),
      margin: FIT_GAP,
    });
    return (row * built.height) / cell.height;
  };
  const focus = createFocus({
    root,
    parts,
    state,
    camera,
    onRelated: openRelated,
    limit,
  });

  /**
   * Écarte les colonnes du paysage bas large pour que le dessin, borné en hauteur, occupe la
   * largeur du plan ; sinon les rend jointives. Plan masqué : rien à mesurer.
   */
  const space = () => {
    const { built } = state;
    const { clientWidth } = parts.plan;
    if (!clientWidth) return;
    const { cell } = built.groups[0];
    const cols = built.baseWidth / cell.width;
    let pitch = cell.width;
    if (flat.matches && wide.matches) {
      const natural = (clientWidth * built.height) / built.baseWidth;
      const drawn = Math.min(natural, limit()) / built.height; // px par unité
      pitch = Math.max(pitch, clientWidth / drawn / cols);
    }
    if (Math.abs(pitch - built.width / cols) < 0.01) return;
    const grid = gridOf(built.groups.length, { phone: state.phone, flat: flat.matches });
    reflow(built, grid, parseFloat(parts.plan.style.getPropertyValue('--u')) || 1, pitch);
    focus.relayout();
  };

  /** Cadre la vue d'ensemble sur la largeur affichée et replace les noms (jamais masquée). */
  const fit = () => {
    const { built, width, selection } = state;
    if (!built || !width) return;
    space(); // aussi plan déployé : le retour trouve les colonnes à jour
    if (selection.group || focus.moving()) return;
    const height = limit();
    parts.plan.style.aspectRatio = `${built.baseWidth} / ${built.height}`;
    parts.plan.style.maxHeight = Number.isFinite(height) ? `${height}px` : '';
    camera.set(overviewCamera(built, camera.ratio()));
    placeLabels(built, camera.w / width, !state.phone);
  };

  /** Constellations : clic, Entrée et Espace appellent `focus.enter` de leur rang. */
  const wire = ({ groups }) => {
    groups.forEach((entry, index) => {
      entry.node.addEventListener('click', () => focus.enter(index));
      onActivate(entry.node, () => focus.enter(index));
    });
  };

  /** Construit la vue d'ensemble (nœuds neufs, aucun déploiement) depuis les données. */
  const build = () => {
    const { skills } = state;
    focus.reset();
    state.phone = narrow.matches;
    const built = buildOverview({
      groups: skills.groups,
      text: skills,
      phone: state.phone,
      flat: flat.matches,
    });
    state.built = built;
    state.selection = { group: null };
    parts.plan.replaceChildren(...built.children);
    parts.plan.setAttribute('viewBox', `0 0 ${built.width} ${built.height}`);
    parts.plan.style.aspectRatio = `${built.width} / ${built.height}`;
    parts.plan.style.setProperty('--bs', built.scale);
    wire(built);
    focus.attach(built);
    fit();
  };

  /**
   * Paysage bas : chapeau et liens après le plan, dans le document aussi. Le focus qu'un
   * nœud déplacé perdrait est rendu.
   */
  const order = () => {
    const anchor = flat.matches ? parts.layout : parts.heading;
    if (anchor.nextElementSibling === parts.lede) return;
    const active = document.activeElement;
    const visible = active?.matches(':focus-visible');
    anchor.after(parts.lede, parts.link.node);
    if (active !== document.activeElement)
      active.focus({ preventScroll: true, focusVisible: visible });
  };

  /** Le téléphone passe en paysage bas ou en sort : ordre et grille, sans reconstruire. */
  const turn = () => {
    order();
    const { built } = state;
    if (!built) return;
    const grid = gridOf(built.groups.length, { phone: state.phone, flat: flat.matches });
    reflow(built, grid, parseFloat(parts.plan.style.getPropertyValue('--u')) || 1);
    focus.relayout();
    fit();
  };

  /** Phrase des liens : une chaîne absente est signalée, jamais inventée. */
  const translateLink = () => {
    ['link', 'progress'].forEach((name, i) => {
      const entry = state.skills[name];
      const { intro, anchor } = parts.link.links[i];
      for (const key of ['intro', 'label', 'href'])
        if (typeof entry?.[key] !== 'string')
          console.error(`skills : chaîne absente skills.${name}.${key}`);
      intro.data = `${entry?.intro ?? ''} `;
      anchor.textContent = entry?.label ?? '';
      anchor.setAttribute('href', entry?.href ?? '');
    });
  };

  /** Légende, aide et chapeau dans la langue affichée. */
  const translateTexts = () => {
    const { skills } = state;
    const { legend } = parts;
    parts.heading.textContent = skills.title;
    parts.lede.textContent = skills.lede;
    parts.hint.textContent = skills.hint;
    parts.plan.setAttribute('aria-label', skills.title);
    legend.intro.textContent = skills.legend;
    translateLink();
    for (const { level, text } of legend.items)
      text.data = format(skills.legendItem, {
        body: skills.bodies[level],
        level: skills.levels[level],
      });
  };

  new ResizeObserver((entries) => {
    state.width = entries[0].contentRect.width;
    fit();
    focus.recentre();
  }).observe(parts.plan);
  narrow.addEventListener('change', () => {
    if (state.skills) build();
  });
  flat.addEventListener('change', turn);
  window.addEventListener('resize', fit); // hauteur seule changée (barre d'adresse mobile)
  document.fonts?.ready.then(fit); // largeurs des noms avec les polices chargées
  document.fonts?.addEventListener('loadingdone', fit);

  root.append(parts.heading, parts.lede, parts.link.node, parts.layout, parts.legend.node);
  order();

  enterById = async (id) => {
    const index = state.built?.groups.findIndex((group) => group.id === id) ?? -1;
    if (index < 0) throw new Error(`skills : constellation « ${id} » absente des données`);
    if (state.selection.group === id) return;
    await focus.leave();
    await focus.idle(); // un retour encore animé finit avant le déploiement
    // À l'arrivée directe, les polices décalent encore la page, vue d'ensemble pas cadrée
    await document.fonts?.ready;
    state.width = parts.plan.clientWidth;
    fit();
    await focus.enter(index, { arriving: true });
  };
  leaveDeployed = () => focus.leave();

  return ({ skills, projects }) => {
    const same = state.built && idsOf(skills.groups) === state.signature;
    Object.assign(state, { skills, projects });
    translateTexts();
    if (same) {
      retext(state.built, skills.groups, skills);
      focus.relabel();
      fit(); // les noms traduits changent de largeur
    } else {
      state.signature = idsOf(skills.groups);
      build();
    }
  };
}

/**
 * @brief Déploie une constellation par son identifiant (lien direct `#skills/<id>`).
 *
 * @param {string} id identifiant d'un groupe de `skills.groups[]`
 *
 * @returns {Promise<void>} résolue à la fin de la plongée sur sa première étoile
 *
 * @throws {Error} Rubrique pas montée (levée aussitôt) ; identifiant inconnu (citée, par la
 *   Promise rejetée).
 */
export function openConstellation(id) {
  if (!enterById) throw new Error('openConstellation : rubrique Compétences non montée');
  return enterById(id);
}

/**
 * @brief Revient à la vue d'ensemble (bouton Retour) ; sans effet si rien n'est déployé.
 *
 * @returns {Promise<void>} résolue à la fin du retour
 */
export function closeConstellation() {
  return leaveDeployed?.() ?? Promise.resolve();
}
