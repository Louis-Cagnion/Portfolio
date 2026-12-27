/* Projets en PAYSAGE sur téléphone (844 x 390 et 667 x 375, mise en page téléphone sous
880 px) : le système zoomé « Tressol-Chabrier » tient dans la place visible, entre le bas de la
barre du haut et le haut de la barre d'onglets : soleil entièrement visible et toutes ses
planètes (centre de chaque `.pl-body`) dans cette zone ; orbites inclinées à 0,62 (`ry / rx`,
comme au bureau). Cas 3 : garde-fou en portrait (390 x 844), hauteur du plan zoomé =
largeur x 1,25 (système hors Piscine) et orbites à 0,9. Mouvement réduit : état final stable ;
clic réel au centre du soleil (piège 9 et 12), mesures en coordonnées de la fenêtre sans
défilement ajouté. Gestes et sondes : projects-probe.js. */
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
import {
  centre,
  clickAtCentre,
  isZoomed,
  parts,
  planetOf,
  plain,
  projectsData,
  rest,
  sleep,
  sunOf,
} from './projects-probe.js';
import { test } from './runner.js';
import { stubMotion } from './warp.js';

const GROUP = 'Projets';
const SIZES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
];
const PORTRAIT = { width: 390, height: 844 };
const DESK = { width: 1280, height: 800 };
const ROTATION_MS = 600; // recadrage observé après le changement de taille
const PHONE_RATIO = 1.25; // hauteur du système zoomé en largeurs (hors Piscine)
const LANDSCAPE_TILT = 0.62; // ry / rx des orbites zoomées en paysage, comme au bureau
const PORTRAIT_TILT = 0.9; // ry / rx des orbites zoomées en portrait
const TILT_TOLERANCE = 0.01; // écart admis sur ry / rx
const TOLERANCE = 1; // px

const px = (n) => n.toFixed(0);

/** Site de `size` ouvert sur Projets, mouvement réduit (le banc ne règle que la hauteur). */
async function openAt({ width, height }) {
  const site = await openSite({
    width,
    height,
    storage: makeStorage(),
    prepare: (opened) => stubMotion(opened, { reduce: true }),
  });
  try {
    await waitStatus(site, 'ready');
    await settle(site, 'home');
    await goTo(site, 'projects');
  } catch (error) {
    site.close();
    throw error;
  }
  return site;
}

/** Site de `size` sur Projets, système `index` touché au centre de son soleil et zoomé. */
async function openZoomed(size, index) {
  const site = await openAt(size);
  try {
    const text = (await projectsData()).fr;
    const system = text.systems[index];
    const sun = sunOf(site, text, system);
    if (!sun) throw new Error(`soleil de ${system.name} introuvable`);
    const disc = sun.querySelector(':scope > circle:not(.sun-glow)');
    const target = await clickAtCentre(site, disc ?? sun);
    if (!target || !sun.contains(target)) {
      const got = target ? describe(target) : 'rien';
      throw new Error(`toucher au centre du soleil reçu par ${got}`);
    }
    await waitFor(() => isZoomed(site), 3000, 'classe zfocus sur #sysLayout');
    await rest(site);
    return { site, text, system };
  } catch (error) {
    site.close();
    throw error;
  }
}

/** Haut et bas de la place visible : bas de `header.bar`, haut de `nav.tabbar`, sinon null. */
function zoneOf(site) {
  const head = site.doc.querySelector('header.bar');
  const tabbar = site.doc.querySelector('nav.tabbar');
  if (!head || !tabbar || !tabbar.getClientRects().length) return null;
  return {
    top: head.getBoundingClientRect().bottom,
    bottom: tabbar.getBoundingClientRect().top,
  };
}

/** Vrai si le centre du `.pl-body` (corps, sans étiquette) de `project` est dans la zone. */
function inZone(site, project, zone) {
  const body = planetOf(site, project)?.querySelector('.pl-body');
  if (!body) return false;
  const { x, y } = centre(body.getBoundingClientRect());
  return x >= 0 && x <= site.win.innerWidth && y >= zone.top && y <= zone.bottom;
}

/** Valeurs `ry / rx` des orbites visibles du système zoomé (NaN si `ry` manque). */
function ratiosOf(site) {
  const orbits = [...site.doc.querySelectorAll('#projects .sys.on ellipse.orbit')];
  return orbits
    .filter((orbit) => isVisible(orbit))
    .map((orbit) => Number(orbit.getAttribute('ry')) / Number(orbit.getAttribute('rx')));
}

/** Problèmes des orbites visibles du système zoomé : `ry / rx` égal à `wanted` près. */
function tiltProblems(site, wanted) {
  const ratios = ratiosOf(site);
  if (!ratios.length) return ['aucune orbite visible dans le système zoomé'];
  const off = ratios.filter((ratio) => !(Math.abs(ratio - wanted) <= TILT_TOLERANCE));
  if (!off.length) return [];
  const low = Math.min(...ratios).toFixed(3);
  const high = Math.max(...ratios).toFixed(3);
  return [
    `${off.length} orbite(s) sur ${ratios.length} hors de ${wanted.toFixed(2)} ` +
    `à ${TILT_TOLERANCE} près (ry / rx de ${low} à ${high})`,
  ];
}

/** Cas 2 : soleil entièrement visible, toutes les planètes dans la place visible. */
async function runLandscape(size) {
  const ctx = { group: GROUP, section: 'projects', width: size.width, lang: 'fr' };
  const name = `paysage ${size.width} x ${size.height} : soleil entièrement visible et ` +
    'toutes les planètes entre le bas de header.bar et le haut de nav.tabbar';
  await test(ctx, name, async () => {
    const { site, system } = await openZoomed(size, 0);
    try {
      const { win, doc } = site;
      const zone = zoneOf(site);
      const disc = doc.querySelector('#projects .sys.on .sun-btn > circle:not(.sun-glow)');
      if (!zone || !disc) {
        return ['header.bar, nav.tabbar ou disque du soleil du système zoomé absent'];
      }
      const sun = disc.getBoundingClientRect();
      const plan = parts(site).svg.getBoundingClientRect();
      const ceiling = Math.min(win.innerHeight, zone.bottom);
      const total = system.projects.length;
      const away = system.projects.filter((project) => !inZone(site, project, zone));
      const where = `fenêtre ${win.innerWidth} x ${win.innerHeight}, plan ` +
        `${px(plan.top)} à ${px(plan.bottom)} (${px(plan.height)} px), soleil ` +
        `${px(sun.top)} à ${px(sun.bottom)}, zone ${px(zone.top)} à ${px(zone.bottom)}, ` +
        `${total - away.length} planète(s) sur ${total} dans la zone, scrollY ` +
        `${px(win.scrollY)}`;
      const problems = [];
      if (sun.top < 0 || sun.bottom > ceiling)
        problems.push(
          `soleil (${px(sun.top)} à ${px(sun.bottom)}) hors de 0 à ${px(ceiling)}`,
        );
      if (away.length) {
        const names = away.map((project) => plain(project.title)).join(', ');
        problems.push(`${away.length} planète(s) sur ${total} hors de la zone : ${names}`);
      }
      return problems.length ? [...problems, where] : [];
    } finally {
      site.close();
    }
  });
}

/** Cas 2 bis : orbites visibles du système zoomé inclinées à 0,62 (`ry / rx`). */
async function runLandscapeTilt(size) {
  const ctx = { group: GROUP, section: 'projects', width: size.width, lang: 'fr' };
  const name = `paysage ${size.width} x ${size.height} : orbites inclinées à 0,62 ` +
    '(ry / rx) dans le système zoomé';
  await test(ctx, name, async () => {
    const { site } = await openZoomed(size, 0);
    try {
      return tiltProblems(site, LANDSCAPE_TILT);
    } finally {
      site.close();
    }
  });
}

/** Cas 3 : portrait, plan zoomé de hauteur largeur x 1,25 et orbites à 0,9 (système 0). */
async function runPortrait() {
  const ctx = { group: GROUP, section: 'projects', width: PORTRAIT.width, lang: 'fr' };
  const name = 'portrait 390 x 844 : plan zoomé de hauteur largeur x 1,25, orbites à 0,9';
  await test(ctx, name, async () => {
    const { site, system } = await openZoomed(PORTRAIT, 0);
    try {
      const plan = parts(site).svg.getBoundingClientRect();
      const wanted = plan.width * PHONE_RATIO;
      const problems = [];
      if (Math.abs(plan.height - wanted) > TOLERANCE)
        problems.push(`plan de « ${plain(system.name)} » : ${plan.height.toFixed(1)} px au ` +
          `lieu de ${wanted.toFixed(1)} px (largeur ${plan.width.toFixed(1)} px)`);
      return [...problems, ...tiltProblems(site, PORTRAIT_TILT)];
    } finally {
      site.close();
    }
  });
}

/** Un système zoomé en portrait puis tourné en paysage reprend l'inclinaison du paysage. */
async function runRotation() {
  const ctx = { group: GROUP, section: 'projects', width: PORTRAIT.width, lang: 'fr' };
  const name = 'portrait tourné en paysage pendant le zoom : orbites à 0,62';
  await test(ctx, name, async () => {
    const { site } = await openZoomed(PORTRAIT, 0);
    try {
      const [landscape] = SIZES;
      site.frame.style.width = `${landscape.width}px`;
      site.frame.style.height = `${landscape.height}px`;
      await sleep(ROTATION_MS);
      return tiltProblems(site, LANDSCAPE_TILT);
    } finally {
      site.close();
    }
  });
}

/** Focus sur une planète, fenêtre passée sous 880 px : il va au soleil du même système. */
async function runResizeFocus() {
  const ctx = { group: GROUP, section: 'projects', width: DESK.width, lang: 'fr' };
  const name = 'bureau réduit au téléphone, planète focalisée : focus au soleil du système';
  await test(ctx, name, async () => {
    const { site, text, system } = await openZoomed(DESK, 0);
    try {
      planetOf(site, system.projects[0]).focus();
      site.frame.style.width = `${PORTRAIT.width}px`;
      await sleep(ROTATION_MS);
      if (site.doc.activeElement === sunOf(site, text, system)) return [];
      return [`focus sur ${describe(site.doc.activeElement)}`];
    } finally {
      site.close();
    }
  });
}

/** Joue les cinq cas du paysage de Projets (hors du filtre `widths`). */
export async function runProjectsLandscape() {
  await runResizeFocus();
  await runRotation();
  for (const size of SIZES) {
    await runLandscape(size);
    await runLandscapeTilt(size);
  }
  await runPortrait();
}
