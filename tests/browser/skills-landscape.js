/* Compétences en PAYSAGE sur téléphone (844 x 390 et 667 x 375, mise en page téléphone sous
880 px) : la constellation déployée tient dans la place visible, entre la barre du haut et la
barre d'onglets (moins le chevauchement du panneau), avec l'étoile, son nom et le haut du
panneau à l'écran. Cas 3 : garde-fou en portrait (390 x 844), hauteur du plan déployé = largeur
x 1,15. Vue d'ensemble : 4 constellations par ligne sur toute la largeur dès 700 px, première
rangée au-dessus de .tabbar à l'arrivée, chapeau et lien Devpedia après le plan, rotation et
redimensionnement sans rechargement, bureau bas inchangé. Mouvement réel ; mesures en
coordonnées de la fenêtre, après tout défilement automatique et sans en provoquer. Gestes et
sondes : skills-focus-probe.js, skills-probe.js. */
import { goTo, makeStorage, openSite, settle, waitStatus } from './harness.js';
import { test } from './runner.js';
import { curStar, deploy, isDeployed, leave, uncaught } from './skills-focus-probe.js';
import { groupEls, parts, rest, skillsData, sleep } from './skills-probe.js';
import { stubMotion } from './warp.js';

const GROUP = 'Compétences';
const SIZES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
];
const PORTRAIT = { width: 390, height: 844 };
const LOW_DESK = { width: 1280, height: 420 };
const SMALL_WIDE = { width: 740, height: 340 };
const SPREAD_MIN = 700; // px (43.75em) : largeur à partir de laquelle les colonnes s'écartent
const SPREAD_TOLERANCE = 2; // px
const PHONE_RATIO = 1.15; // hauteur du plan déployé en largeurs (checklist §5, 880 px)
const DIVE_MS = 1000 + 950; // déploiement puis plongée (README.md, groupe competences)
const EXIT_MS = 1200; // retour à la vue d'ensemble
const MARGIN_MS = 300;
const TOLERANCE = 1; // px

const px = (n) => n.toFixed(0);
const box = (r) => `${px(r.top)} à ${px(r.bottom)}`;

/** Site ouvert sur Compétences dans une fenêtre de `width` x `height`, mouvement réel. */
async function openAt({ width, height }) {
  const motion = { reduce: false };
  const site = await openSite({
    width,
    height,
    storage: makeStorage(),
    prepare: (opened) => {
      stubMotion(opened, motion);
      opened.rawFrame = opened.win.requestAnimationFrame.bind(opened.win);
    },
  });
  site.motion = motion;
  try {
    await waitStatus(site, 'ready');
    await settle(site, 'home');
    await goTo(site, 'skills');
  } catch (error) {
    site.close();
    throw error;
  }
  return site;
}

/** Touche la constellation « Langages » puis attend la fin du déploiement et de la plongée. */
async function touchLanguages(site) {
  const text = (await skillsData()).fr;
  const k = text.groups.findIndex((group) => group.short === 'Langages');
  if (k < 0) throw new Error('constellation « Langages » absente des données');
  if (!groupEls(site)[k]) throw new Error(`constellation ${k} absente du plan`);
  await deploy(site, k, 'clic');
  await sleep(DIVE_MS + MARGIN_MS);
  await rest(site);
}

/** Étoile, son nom et titre du panneau dans la fenêtre, au-dessus de la barre d'onglets. */
function landscapeProblems(site) {
  const { win, doc } = site;
  const name = curStar(site)?.querySelector('text.name')?.getBoundingClientRect();
  const title = doc.querySelector('#skill h3')?.getBoundingClientRect();
  const bar = doc.querySelector('nav.tabbar')?.getBoundingClientRect();
  if (!name || !title || !bar) return ['étoile courante, #skill h3 ou nav.tabbar absent'];
  const plan = parts(site).svg.getBoundingClientRect();
  const where = `fenêtre ${win.innerWidth} x ${win.innerHeight}, plan ${box(plan)} ` +
    `(${px(plan.height)} px), nom ${box(name)}, h3 haut ${px(title.top)}, ` +
    `.tabbar haut ${px(bar.top)}, scrollY ${px(win.scrollY)}`;
  const problems = [];
  const ceiling = Math.min(win.innerHeight, bar.top);
  const free = `la place visible (0 à ${px(ceiling)})`;
  if (name.top < 0 || name.bottom > ceiling)
    problems.push(`bas du nom (${px(name.bottom)}) hors de ${free}`);
  if (title.top < 0 || title.top >= ceiling)
    problems.push(`haut du titre (${px(title.top)}) hors de ${free}`);
  return problems.length ? [...problems, where] : [];
}

/** Cas 1 : paysage, nom de l'étoile et titre du panneau visibles. */
async function runLandscape(size) {
  const ctx = { group: GROUP, section: 'skills', width: size.width, lang: 'fr' };
  const name = `paysage ${size.width} x ${size.height} : nom de l'étoile et titre ` +
    'du panneau dans la place visible, au-dessus de .tabbar';
  await test(ctx, name, async () => {
    const site = await openAt(size);
    try {
      await touchLanguages(site);
      return [...landscapeProblems(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Cas 3 : portrait, la hauteur du plan déployé vaut encore largeur x 1,15. */
async function runPortrait() {
  const ctx = { group: GROUP, section: 'skills', width: PORTRAIT.width, lang: 'fr' };
  await test(ctx, 'portrait 390 x 844 : plan déployé de hauteur largeur x 1,15', async () => {
    const site = await openAt(PORTRAIT);
    try {
      await touchLanguages(site);
      const plan = parts(site).svg.getBoundingClientRect();
      const wanted = plan.width * PHONE_RATIO;
      if (Math.abs(plan.height - wanted) <= TOLERANCE) return uncaught(site);
      return [`plan de ${plan.height.toFixed(1)} px au lieu de ${wanted.toFixed(1)} px ` +
        `(largeur ${plan.width.toFixed(1)} px)`];
    } finally {
      site.close();
    }
  });
}

/** Colonnes de la grille : abscisses distinctes des cellules des constellations. */
const columnsOf = (site) => new Set(groupEls(site).map(
  (group) => px(group.querySelector('rect.cell').getBoundingClientRect().x),
)).size;

/** Vrai si `node` suit `other` dans le document. */
const follows = (site, node, other) => Boolean(
  other.compareDocumentPosition(node) & site.win.Node.DOCUMENT_POSITION_FOLLOWING,
);

/** Colonnes et ordre du document attendus (`flat` : paysage de téléphone). */
function orderProblems(site, columns, flat) {
  const { root, lede, layout } = parts(site);
  const link = root.querySelector('p.devpedia');
  const problems = [];
  const found = columnsOf(site);
  if (found !== columns) problems.push(`${found} colonne(s) au lieu de ${columns}`);
  for (const [name, node] of [['chapeau', lede], ['lien Devpedia', link]])
    if (follows(site, node, layout) !== flat)
      problems.push(`${name} ${flat ? 'avant' : 'après'} le plan dans le document`);
  return problems;
}

/**
 * Colonnes réparties sur la largeur du plan dès `SPREAD_MIN`, jointives et centrées en
 * dessous ; la taille des cellules vient de la seule hauteur du plan.
 */
function spreadProblems(site) {
  const plan = parts(site).svg.getBoundingClientRect();
  const cells = groupEls(site).slice(0, 4)
    .map((group) => group.querySelector('rect.cell').getBoundingClientRect());
  const { width, height } = cells[0];
  const problems = [];
  if (Math.abs(height - plan.height / 2) > SPREAD_TOLERANCE)
    problems.push(`rangée de ${px(height)} px pour un plan de ${px(plan.height)} px`);
  const pitch = site.win.innerWidth >= SPREAD_MIN ? plan.width / 4 : width;
  cells.forEach((cell, k) => {
    const found = cell.x + cell.width / 2;
    const wanted = plan.x + plan.width / 2 + (k - 1.5) * pitch;
    if (Math.abs(found - wanted) > SPREAD_TOLERANCE)
      problems.push(`colonne ${k + 1} centrée à ${px(found)} au lieu de ${px(wanted)}`);
  });
  return problems;
}

/** Problèmes de la vue d'ensemble à l'arrivée, sans défiler (paysage de téléphone). */
function arrivalProblems(site) {
  const { win, doc } = site;
  const problems = [...orderProblems(site, 4, true), ...spreadProblems(site)];
  const bar = doc.querySelector('nav.tabbar').getBoundingClientRect();
  const top = parseFloat(win.getComputedStyle(doc.documentElement)
    .getPropertyValue('--bar-h'));
  if (win.scrollY !== 0) problems.push(`page défilée de ${px(win.scrollY)} px`);
  const title = parts(site).title.getBoundingClientRect();
  if (title.top < top || title.bottom > bar.top)
    problems.push(`titre de la rubrique (${box(title)}) hors de la place visible`);
  groupEls(site).slice(0, 4).forEach((group, k) => {
    const name = group.querySelector('text.cname').getBoundingClientRect();
    if (name.bottom > bar.top)
      problems.push(`titre ${k + 1} : bas ${px(name.bottom)}, .tabbar à ${px(bar.top)}`);
  });
  const cell = groupEls(site)[0].querySelector('rect.cell').getBoundingClientRect();
  if (cell.height > bar.top - top + TOLERANCE)
    problems.push(`rangée de ${px(cell.height)} px pour ${px(bar.top - top)} px de place`);
  return problems;
}

/** Cas 2 : 4 colonnes à l'arrivée, puis déploiement et retour sans changer le cadrage. */
async function runOverview(size) {
  const ctx = { group: GROUP, section: 'skills', width: size.width, lang: 'fr' };
  const label = `paysage ${size.width} x ${size.height} : `;
  await test(ctx, `${label}4 constellations par ligne, première rangée visible`, async () => {
    const site = await openAt(size);
    try {
      await rest(site);
      return [...arrivalProblems(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
  await test(ctx, `${label}retour du déploiement au même cadrage`, async () => {
    const site = await openAt(size);
    try {
      await rest(site);
      const cells = () => groupEls(site).map((group) => {
        const r = group.querySelector('rect.cell').getBoundingClientRect();
        return [r.x, r.y + site.win.scrollY, r.width, r.height];
      });
      const before = cells();
      await touchLanguages(site);
      const problems = [];
      const { svg, layout } = parts(site);
      const [plan, full] = [svg.clientWidth, layout.clientWidth];
      if (plan !== full) problems.push(`plan déployé de ${plan} px au lieu de ${full} px`);
      await leave(site, (await skillsData()).fr);
      await sleep(EXIT_MS + MARGIN_MS);
      await rest(site);
      const moved = cells().some((r, k) => r.some(
        (value, j) => Math.abs(value - before[k][j]) > TOLERANCE,
      ));
      if (moved) problems.push('cellules déplacées après le retour');
      return [...problems, ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Tourne le téléphone : nouvelles dimensions de l'iframe, puis repos. */
async function rotate(site, { width, height }) {
  Object.assign(site.frame.style, { width: `${width}px`, height: `${height}px` });
  await sleep(MARGIN_MS);
  await rest(site);
}

/** Cas 4 : rotations au repos (focus gardé sur le lien Devpedia) puis plan déployé. */
async function runRotation() {
  const ctx = { group: GROUP, section: 'skills', width: PORTRAIT.width, lang: 'fr' };
  const [flat] = SIZES;
  const name = 'rotation 390 x 844, 844 x 390 et retour : grille, ordre et focus suivis';
  await test(ctx, name, async () => {
    const site = await openAt(PORTRAIT);
    try {
      await rest(site);
      const problems = orderProblems(site, 2, false);
      const anchor = parts(site).root.querySelector('p.devpedia a');
      anchor.focus();
      for (const [size, columns] of [[flat, 4], [PORTRAIT, 2]]) {
        await rotate(site, size);
        problems.push(...orderProblems(site, columns, columns === 4));
        if (site.doc.activeElement !== anchor) problems.push('focus perdu à la rotation');
      }
      return [...problems, ...uncaught(site)];
    } finally {
      site.close();
    }
  });
  const deployed = 'rotation plan déployé : reste déployé, grille suivie au retour';
  await test(ctx, deployed, async () => {
    const site = await openAt(PORTRAIT);
    try {
      await touchLanguages(site);
      await rotate(site, flat);
      const problems = orderProblems(site, 4, true);
      if (!isDeployed(site)) problems.push('déploiement perdu à la rotation');
      await leave(site, (await skillsData()).fr);
      await sleep(EXIT_MS + MARGIN_MS);
      await rest(site);
      site.win.scrollTo(0, 0);
      await sleep(MARGIN_MS);
      problems.push(...arrivalProblems(site));
      return [...problems, ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Cas 6 : redimensionnements au repos et plan déployé, écart des colonnes mis à jour. */
async function runResize() {
  const [flat, narrow] = SIZES;
  const ctx = { group: GROUP, section: 'skills', width: flat.width, lang: 'fr' };
  await test(ctx, 'redimensionnement au repos : écart des colonnes mis à jour', async () => {
    const site = await openAt(flat);
    try {
      await rest(site);
      const problems = [];
      for (const size of [SMALL_WIDE, narrow, flat]) {
        await rotate(site, size);
        problems.push(...spreadProblems(site));
      }
      return [...problems, ...uncaught(site)];
    } finally {
      site.close();
    }
  });
  await test(ctx, 'redimensionnement plan déployé : écart suivi au retour', async () => {
    const site = await openAt(flat);
    try {
      await touchLanguages(site);
      await rotate(site, SMALL_WIDE);
      const problems = isDeployed(site) ? [] : ['déploiement perdu'];
      await leave(site, (await skillsData()).fr);
      await sleep(EXIT_MS + MARGIN_MS);
      await rest(site);
      site.win.scrollTo(0, 0);
      await sleep(MARGIN_MS);
      return [...problems, ...arrivalProblems(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Cas 5 : une fenêtre de bureau basse et large ne change rien. */
async function runLowDesktop() {
  const ctx = { group: GROUP, section: 'skills', width: LOW_DESK.width, lang: 'fr' };
  await test(ctx, 'bureau bas 1280 x 420 : ordre et plan inchangés', async () => {
    const site = await openAt(LOW_DESK);
    try {
      await rest(site);
      const problems = orderProblems(site, 4, false);
      const { svg } = parts(site);
      if (svg.style.maxHeight) problems.push(`plan borné à ${svg.style.maxHeight}`);
      return [...problems, ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Joue les cas du paysage des Compétences (hors du filtre `widths`). */
export async function runSkillsLandscape() {
  for (const size of SIZES) await runLandscape(size);
  await runPortrait();
  for (const size of [...SIZES, SMALL_WIDE]) await runOverview(size);
  await runRotation();
  await runResize();
  await runLowDesktop();
}
