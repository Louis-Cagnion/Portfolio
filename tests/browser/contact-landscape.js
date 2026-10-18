/* Contact en PAYSAGE sur téléphone (667 x 375 et 740 x 360, mise en page téléphone jusqu'à
820 px) : le disque ouvert sur sa moitié haute tient dans la place visible, entre le bord bas
de la barre du haut (`header.bar`) et le haut de `.tabbar`, à 2 px près, et le bouton de
retour (`.rec-hint`) y est visible sans chevaucher la barre d'onglets. Cas 2 : garde-fou en
portrait (390 x 844), largeur du disque ouvert égale à la colonne (358 px à 1 px près).
Mouvement réel : le disque est touché au centre (coordonnées réelles, après le défilement
automatique de l'approche) ; les mesures attendent la fin de l'ouverture (viewBox de moitié
haute, animations finies). Gestes et sondes : contact-probe.js, projects-probe.js. */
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
import { GROUP, HALF, parts, sameBox, viewBoxOf } from './contact-probe.js';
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
const TWEEN_MS = 3000; // délai max de l'ouverture du disque (contact.js : 3 s)

const px = (n) => n.toFixed(0);
const box = (r) => `${px(r.top)} à ${px(r.bottom)}`;
const uncaught = (site) => site.uncaught.map((e) => `exception non rattrapée : ${e}`);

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
 * attend la fin de l'ouverture : viewBox de moitié haute et animations finies.
 */
async function touchDisc(site) {
  const { disc } = parts(site);
  if (!disc) throw new Error('svg.disc absent (js/sections/contact.js non monté ?)');
  const target = await clickAtCentre(site, disc);
  if (!target || !disc.contains(target)) {
    const got = target ? describe(target) : 'rien';
    throw new Error(`toucher au centre du disque reçu par ${got}`);
  }
  await waitFor(
    () => disc.classList.contains('open') && sameBox(viewBoxOf(disc), HALF),
    TWEEN_MS,
    'ouverture du disque (viewBox de moitié haute)',
    () => `${disc.getAttribute('viewBox')} « ${disc.className.baseVal} »`,
  );
  await settle(site, 'contact');
}

/** Recouvrement vertical et horizontal de deux rectangles, en px (négatif si disjoints). */
const overlapOf = (a, b) => ({
  x: Math.min(a.right, b.right) - Math.max(a.left, b.left),
  y: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
});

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

/** Cas 1 : paysage, disque ouvert dans la place visible, bouton de retour visible. */
async function runLandscape(size) {
  const ctx = { group: GROUP, section: 'contact', width: size.width, lang: 'fr' };
  const name = `paysage ${size.width} x ${size.height} : disque ouvert dans la place ` +
    'visible, bouton de retour visible hors de .tabbar';
  await test(ctx, name, async () => {
    const site = await openAt(size);
    try {
      await touchDisc(site);
      return [...landscapeProblems(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Cas 2 : portrait, disque ouvert de la largeur de la colonne (358 px à 1 px près). */
async function runPortrait() {
  const ctx = { group: GROUP, section: 'contact', width: PORTRAIT.width, lang: 'fr' };
  const name = 'portrait 390 x 844 : disque ouvert de la largeur de la colonne';
  await test(ctx, name, async () => {
    const site = await openAt(PORTRAIT);
    try {
      await touchDisc(site);
      const { disc, wrap } = parts(site);
      const width = disc.getBoundingClientRect().width;
      const column = wrap?.getBoundingClientRect().width ?? 0;
      const problems = uncaught(site);
      if (Math.abs(width - PORTRAIT_COLUMN) > COLUMN_TOLERANCE)
        problems.unshift(
          `disque ouvert de ${px(width)} px au lieu de ${PORTRAIT_COLUMN} px ` +
            `(colonne .record-wrap de ${px(column)} px)`,
        );
      return problems;
    } finally {
      site.close();
    }
  });
}

/** Joue les trois cas du paysage de Contact (hors du filtre `widths`). */
export async function runContactLandscape() {
  for (const size of SIZES) await runLandscape(size);
  await runPortrait();
}
