/* Contact en PAYSAGE sur téléphone (667 x 375 et 740 x 360, mise en page téléphone jusqu'à
820 px) : le disque s'ouvre sur sa moitié DROITE (cadre RIGHT), à droite de l'écran, le
bouton de retour (`.rec-hint`) à sa gauche, visible hors de la barre d'onglets ; le texte
`section.msg` est masqué tant que le disque est ouvert ; le disque ouvert tient entre le bas
de `header.bar` et le haut de `.tabbar`, à 2 px près ; les noms gravés restent droits, sur
deux lignes pour un nom de plusieurs mots (`.arc-line2`), sans lettre hors de la face. Retour
au disque entier : cadre FULL, plus de `.arc-line2`, plus d'attribut `rotate`. Garde-fou en
portrait (390 x 844) : cadre HALF, largeur du disque égale à la colonne (358 px à 1 px près),
première ligne au-dessus de la seconde, aucune lettre hors de la face.
Mouvement réel : le disque est touché au centre (coordonnées réelles, après le défilement
automatique de l'approche) ; les mesures attendent la fin de l'ouverture. Gestes et sondes :
contact-probe.js, projects-probe.js. */
import {
  describe,
  goTo,
  isVisible,
  makeStorage,
  openSite,
  settle,
  waitFor,
  waitStatus,
} from './harness.js';
import { clickAtCentre } from './projects-probe.js';
import {
  boxProblems,
  FACE,
  FULL,
  GROUP,
  HALF,
  parts,
  RIGHT,
  sameBox,
  textOf,
  viewBoxOf,
} from './contact-probe.js';
import { test } from './runner.js';
import { stubMotion } from './warp.js';

const SIZES = [
  { width: 667, height: 375 },
  { width: 740, height: 360 },
];
const PORTRAIT = { width: 390, height: 844 };
const PORTRAIT_COLUMN = 358; // largeur de la colonne à 390 px, disque ouvert (px)
const TOLERANCE = 2; // px, rectangles de la fenêtre, de la barre et de .tabbar
const COLUMN_TOLERANCE = 1; // px, largeur du disque ouvert en portrait
const TWEEN_MS = 3000; // délai max de l'ouverture et du retour du disque (contact.js : 3 s)
const INSIDE = FACE - 2; // lettre dans la face : son coin le plus éloigné sous 316 unités
const STRAIGHT_DEG = 1; // degrés, écart max d'une lettre à l'horizontale

const px = (n) => n.toFixed(0);
const box = (r) => `${px(r.top)} à ${px(r.bottom)}`;
const uncaught = (site) => site.uncaught.map((e) => `exception non rattrapée : ${e}`);
const namesOf = (disc) => [...disc.querySelectorAll('.arc-name')];

/** Site ouvert sur Contact dans une fenêtre de `width` x `height`, mouvement réel. */
async function openAt({ width, height }) {
  const motion = { reduce: false };
  const site = await openSite({
    width,
    height,
    storage: makeStorage(),
    prepare: (opened) => stubMotion(opened, motion),
  });
  site.motion = motion;
  try {
    await waitStatus(site, 'ready');
    await settle(site, 'home');
    await goTo(site, 'contact');
  } catch (error) {
    site.close();
    throw error;
  }
  return site;
}

/**
 * Touche le disque au centre, coordonnées réelles (défilement automatique d'abord), puis
 * attend l'ouverture sur `frame`. Un cadre inattendu se signale par boxProblems, pas ici.
 */
async function touchDisc(site, frame) {
  const { disc } = parts(site);
  if (!disc) throw new Error('svg.disc absent (js/sections/contact.js non monté ?)');
  const target = await clickAtCentre(site, disc);
  if (!target || !disc.contains(target)) {
    const got = target ? describe(target) : 'rien';
    throw new Error(`toucher au centre du disque reçu par ${got}`);
  }
  const state = () => `${disc.getAttribute('viewBox')} « ${disc.className.baseVal} »`;
  await waitFor(
    () => disc.classList.contains('open') && sameBox(viewBoxOf(disc), frame),
    TWEEN_MS,
    'ouverture du disque',
    state,
  ).catch(() => {});
  await settle(site, 'contact');
}

/** Ouvre le disque s'il ne l'est pas : chaque cas peut suivre un autre sans le rouvrir. */
async function ensureOpen(site, frame) {
  if (!parts(site).disc?.classList.contains('open')) await touchDisc(site, frame);
}

/**
 * Touche le bouton de retour au centre, coordonnées réelles, puis attend le disque entier.
 * Rend false si le centre du bouton n'est pas atteint.
 */
async function closeDisc(site) {
  const { disc, hint } = parts(site);
  if (!hint) throw new Error('.rec-hint absent (js/sections/contact.js non monté ?)');
  const target = await clickAtCentre(site, hint);
  const reached = Boolean(target && hint.contains(target));
  const state = () => `${disc.getAttribute('viewBox')} « ${disc.className.baseVal} »`;
  await waitFor(
    () => !disc.classList.contains('open') && sameBox(viewBoxOf(disc), FULL),
    TWEEN_MS,
    'retour au disque entier',
    state,
  ).catch(() => {});
  await settle(site, 'contact');
  return reached;
}

/** Recouvrement vertical et horizontal de deux rectangles, en px (négatif si disjoints). */
const overlapOf = (a, b) => ({
  x: Math.min(a.right, b.right) - Math.max(a.left, b.left),
  y: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
});

/** Problème si le disque n'est pas ouvert (pas de .open). */
function openProblem(site) {
  const { disc } = parts(site);
  if (!disc) return ['svg.disc absent'];
  return disc.classList.contains('open') ? [] : ['disque non ouvert (pas de .open)'];
}

/** Disque ouvert dans la place visible, et bouton de retour visible hors de `.tabbar`. */
function landscapeProblems(site) {
  const { win, doc } = site;
  const { disc, hint } = parts(site);
  const bar = doc.querySelector('header.bar')?.getBoundingClientRect();
  const tabs = doc.querySelector('nav.tabbar')?.getBoundingClientRect();
  if (!bar || !tabs || !disc || !hint)
    return ['header.bar, nav.tabbar, svg.disc ou .rec-hint absent'];
  const d = disc.getBoundingClientRect();
  const h = hint.getBoundingClientRect();
  const where = `fenêtre ${win.innerWidth} x ${win.innerHeight}, disque ouvert ` +
    `${box(d)} (${px(d.width)} x ${px(d.height)} px), barre du haut bas ` +
    `${px(bar.bottom)}, .tabbar haut ${px(tabs.top)}, .rec-hint ${box(h)}, ` +
    `scrollY ${px(win.scrollY)}`;
  const problems = [];
  if (d.top < bar.bottom - TOLERANCE)
    problems.push(`haut du disque (${px(d.top)}) sous la barre du haut (${px(bar.bottom)})`);
  if (d.bottom > tabs.top + TOLERANCE)
    problems.push(
      `bas du disque (${px(d.bottom)}) au-delà du haut de .tabbar (${px(tabs.top)})`,
    );
  if (d.left < -TOLERANCE || d.right > win.innerWidth + TOLERANCE)
    problems.push(`disque hors de la largeur de la fenêtre (${win.innerWidth} px)`);
  if (d.top < -TOLERANCE || d.bottom > win.innerHeight + TOLERANCE)
    problems.push(`disque hors de la hauteur de la fenêtre (${win.innerHeight} px)`);
  if (!isVisible(hint)) problems.push('.rec-hint masqué');
  const seen = overlapOf(h, tabs);
  if (seen.x > TOLERANCE && seen.y > TOLERANCE)
    problems.push(`.rec-hint chevauche .tabbar (${px(seen.y)} px de haut)`);
  if (h.top < bar.bottom - TOLERANCE)
    problems.push(`.rec-hint (${px(h.top)}) sous la barre du haut (${px(bar.bottom)})`);
  if (h.top < -TOLERANCE || h.bottom > win.innerHeight + TOLERANCE)
    problems.push(`.rec-hint hors de la hauteur de la fenêtre (${win.innerHeight} px)`);
  return problems.length ? [...problems, where] : [];
}

/** Bouton de retour à gauche du disque, disque dont le centre est à droite de l'écran. */
function placeProblems(site) {
  const { disc, hint } = parts(site);
  if (!disc || !hint) return ['svg.disc ou .rec-hint absent'];
  const d = disc.getBoundingClientRect();
  const h = hint.getBoundingClientRect();
  const problems = [];
  if (h.right > d.left + TOLERANCE)
    problems.push(
      `.rec-hint (bord droit ${px(h.right)}) pas à gauche du disque (${px(d.left)})`,
    );
  const centre = (d.left + d.right) / 2;
  const half = site.win.innerWidth / 2;
  if (centre <= half)
    problems.push(
      `centre du disque en x ${px(centre)} : pas à droite de l'écran (${px(half)})`,
    );
  return problems;
}

/** `section.msg` masqué tant que le disque est ouvert. */
function msgProblems(site) {
  const { msg } = parts(site);
  if (!msg) return ['section.msg absent'];
  return isVisible(msg) ? ['section.msg visible pendant que le disque est ouvert'] : [];
}

/** Lettres droites : rotation de chaque lettre à STRAIGHT_DEG degrés près de l'horizontale. */
function straightProblems(disc) {
  const problems = [];
  for (const name of namesOf(disc)) {
    const text = textOf(name);
    if (typeof name.getRotationOfChar !== 'function') {
      problems.push(`« ${text} » : pas un texte SVG (getRotationOfChar absent)`);
      continue;
    }
    const turns = [...Array(name.getNumberOfChars()).keys()]
      .map((i) => ((name.getRotationOfChar(i) + 540) % 360) - 180);
    const turned = turns.filter((t) => Math.abs(t) > STRAIGHT_DEG);
    if (turned.length)
      problems.push(
        `« ${text} » : ${turned.length} lettre(s) tournée(s), la première de ` +
          `${turned[0].toFixed(1)}°`,
      );
  }
  return problems;
}

/** Aucune lettre hors de la face : coin le plus éloigné de l'origine, en unités du disque. */
function letterProblems(disc) {
  const back = disc.getScreenCTM()?.inverse();
  if (!back) return ['svg.disc non rendu (matrice d\'affichage absente)'];
  const point = disc.createSVGPoint();
  const problems = [];
  for (const name of namesOf(disc)) {
    const text = textOf(name);
    const ctm = name.getScreenCTM();
    if (!ctm) {
      problems.push(`« ${text} » : non rendu, lettres non mesurables`);
      continue;
    }
    for (let i = 0; i < name.getNumberOfChars(); i++) {
      const r = name.getExtentOfChar(i);
      const corners = [
        [r.x, r.y],
        [r.x + r.width, r.y],
        [r.x, r.y + r.height],
        [r.x + r.width, r.y + r.height],
      ];
      const far = Math.max(...corners.map(([x, y]) => {
        point.x = x;
        point.y = y;
        const local = point.matrixTransform(ctm).matrixTransform(back);
        return Math.hypot(local.x, local.y);
      }));
      if (far >= INSIDE)
        problems.push(
          `« ${text} » : lettre ${i + 1} à ${far.toFixed(1)} unités du centre ` +
            `(face de ${FACE})`,
        );
    }
  }
  return problems;
}

/**
 * Deux lignes : 2 `.arc-line2` ouverts, chacun placé juste après un `.arc-name` ; en portrait,
 * la première ligne est au-dessus de la seconde à l'écran.
 */
function lineProblems(disc, portrait) {
  const problems = [];
  const lines = [...disc.querySelectorAll('.arc-line2')];
  if (lines.length !== 2) problems.push(`${lines.length} .arc-line2 au lieu de 2`);
  for (const line of lines) {
    const first = line.previousElementSibling;
    if (!first?.classList.contains('arc-name') || first.classList.contains('arc-line2')) {
      problems.push(`« ${textOf(line)} » : pas placé juste après le premier .arc-name`);
      continue;
    }
    if (!portrait) continue;
    const top = first.getBoundingClientRect().top;
    const below = line.getBoundingClientRect().top;
    if (top >= below)
      problems.push(
        `« ${textOf(first)} » : première ligne (${px(top)}) pas au-dessus de la ` +
          `seconde (${px(below)})`,
      );
  }
  return problems;
}

/** Retour au disque entier : cadre FULL, plus de `.arc-line2`, plus d'attribut `rotate`. */
function closedProblems(site) {
  const { disc } = parts(site);
  if (!disc) return ['svg.disc absent'];
  const problems = [...boxProblems('retour', disc, FULL)];
  if (disc.classList.contains('open')) problems.push('.open resté après le retour');
  const lines = disc.querySelectorAll('.arc-line2').length;
  if (lines) problems.push(`${lines} .arc-line2 après le retour`);
  const rotated = namesOf(disc).filter((name) => name.hasAttribute('rotate')).length;
  if (rotated) problems.push(`${rotated} .arc-name avec un attribut rotate après le retour`);
  return problems;
}

/** Paysage : une fenêtre, tous les cas du disque ouvert puis le retour (dans cet ordre). */
async function runLandscape(size) {
  const ctx = { group: GROUP, section: 'contact', width: size.width, lang: 'fr' };
  const at = `paysage ${size.width} x ${size.height}`;
  const site = await openAt(size);
  try {
    const visible = `${at} : disque ouvert dans la place visible, ` +
      'bouton de retour visible hors de .tabbar';
    await test(ctx, visible, async () => {
      await touchDisc(site, RIGHT);
      const { disc } = parts(site);
      return [
        ...openProblem(site),
        ...(disc ? boxProblems('ouvert', disc, RIGHT) : []),
        ...landscapeProblems(site),
        ...uncaught(site),
      ];
    });
    await test(ctx, `${at} : cadre de moitié droite, disque à droite de l'écran`, async () => {
      await ensureOpen(site, RIGHT);
      const { disc } = parts(site);
      return [
        ...(disc ? boxProblems('ouvert', disc, RIGHT) : []),
        ...placeProblems(site),
        ...uncaught(site),
      ];
    });
    await test(ctx, `${at} : bouton de retour à gauche du disque`, async () => {
      await ensureOpen(site, RIGHT);
      return [...openProblem(site), ...placeProblems(site), ...uncaught(site)];
    });
    await test(ctx, `${at} : section.msg masqué pendant l'ouverture`, async () => {
      await ensureOpen(site, RIGHT);
      return [...openProblem(site), ...msgProblems(site), ...uncaught(site)];
    });
    await test(ctx, `${at} : lettres droites, aucune rotation à 1 degré près`, async () => {
      await ensureOpen(site, RIGHT);
      return [...straightProblems(parts(site).disc), ...uncaught(site)];
    });
    const lines = `${at} : deux lignes, 2 .arc-line2 pour les noms de plusieurs mots`;
    await test(ctx, lines, async () => {
      await ensureOpen(site, RIGHT);
      return [...lineProblems(parts(site).disc, false), ...uncaught(site)];
    });
    await test(ctx, `${at} : aucune lettre hors de la face`, async () => {
      await ensureOpen(site, RIGHT);
      return [...letterProblems(parts(site).disc), ...uncaught(site)];
    });
    const back = `${at} : retour au disque entier, cadre FULL, ` +
      'plus de .arc-line2 ni de rotate';
    await test(ctx, back, async () => {
      await ensureOpen(site, RIGHT);
      const reached = await closeDisc(site);
      const problems = reached ? [] : ['bouton de retour non atteint au centre'];
      return [...problems, ...closedProblems(site), ...uncaught(site)];
    });
  } finally {
    site.close();
  }
}

/** Portrait (garde-fou) : cadre HALF, colonne, deux lignes, lettres dans la face. */
async function runPortrait() {
  const ctx = { group: GROUP, section: 'contact', width: PORTRAIT.width, lang: 'fr' };
  const site = await openAt(PORTRAIT);
  try {
    const column = 'portrait 390 x 844';
    const half = `${column} : disque ouvert sur sa moitié haute, de la largeur de la colonne`;
    await test(ctx, half, async () => {
      await touchDisc(site, HALF);
      const { disc, wrap } = parts(site);
      if (!disc) return ['svg.disc absent'];
      const problems = [...openProblem(site), ...boxProblems('ouvert', disc, HALF)];
      const width = disc.getBoundingClientRect().width;
      const columnWidth = wrap?.getBoundingClientRect().width ?? 0;
      if (Math.abs(width - PORTRAIT_COLUMN) > COLUMN_TOLERANCE)
        problems.unshift(
          `disque ouvert de ${px(width)} px au lieu de ${PORTRAIT_COLUMN} px ` +
            `(colonne .record-wrap de ${px(columnWidth)} px)`,
        );
      return [...problems, ...uncaught(site)];
    });
    const order = `${column} : deux lignes, la première au-dessus de la seconde`;
    await test(ctx, order, async () => {
      await ensureOpen(site, HALF);
      return [...lineProblems(parts(site).disc, true), ...uncaught(site)];
    });
    await test(ctx, `${column} : aucune lettre hors de la face`, async () => {
      await ensureOpen(site, HALF);
      return [...letterProblems(parts(site).disc), ...uncaught(site)];
    });
  } finally {
    site.close();
  }
}

/** Joue les cas du paysage de Contact (hors du filtre `widths`). */
export async function runContactLandscape() {
  for (const size of SIZES) await runLandscape(size);
  await runPortrait();
}
