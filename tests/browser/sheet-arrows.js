/* Groupe « Flèches » : navigation entre les fiches de projets. Contrat fixé par le moniteur :
`div.sheet-nav` en tête de #sheet, à gauche de #close, avec `div.arrows` (« ← », « → ») et
`p.sheet-count[aria-live="polite"]` ; suite « liste » ou « système » selon la voie d'ouverture,
sans boucle. Sonde : sheet-arrows-probe.js. */
import { MIN_TARGET } from './checks.js';
import { describe, waitFor } from './harness.js';
import {
  cleanProblems,
  dialogOf,
  editedFetch,
  key,
  needButton,
  plain,
  textOf,
  uncaught,
  VIEWER_TEXTS,
  waitClosed,
  waitMedia,
  waitOpen,
} from './featured-probe.js';
import { bigShot, thumb, thumbs, waitShot } from './illustrations-probe.js';
import { switchTo } from './language.js';
import { IMMEDIATE_MS, sheetOpen } from './projects-probe.js';
import { test } from './runner.js';
import {
  ARROW_NAMES,
  arrowsOf,
  closeSheetBy,
  focusOn,
  listButton,
  listSequence,
  move,
  navOf,
  openArrowSite,
  openFromChip,
  openFromHome,
  openFromList,
  openFromPlanet,
  planetOfId,
  rankOf,
  sheetOf,
  stateProblems,
  systemSequence,
  textsOf,
  titleShown,
  waitRank,
} from './sheet-arrows-probe.js';

const GROUP = 'Flèches';
const FROM_LIST = 'portfolio'; // a des médias, voisin d'un projet à lien sans média
const FROM_PLANET = 'wiki';
const FROM_HOME = 'devpedia';
const SHORT_SYSTEM = 'piscine'; // réduit à un projet : aucune puce ni vitrine n'y renvoie
const WIDE = 2560;
const TEXT_SIZES = ['100%', '200%'];

/** Ouvre la fiche par la voie `way` ; rend { site, id, sequence } au rang de départ. */
async function start(way, width, texts, options) {
  if (way === 'puce') {
    const { site, id } = await openFromChip(width, texts);
    return { site, id, sequence: systemSequence(texts, id) };
  }
  const id = { liste: FROM_LIST, planète: FROM_PLANET, 'Voir la fiche': FROM_HOME }[way];
  const site = await openArrowSite(width, options);
  try {
    if (way === 'liste') await openFromList(site, texts, id);
    else if (way === 'planète') await openFromPlanet(site, texts, id);
    else await openFromHome(site, id);
  } catch (error) {
    site.close();
    throw error;
  }
  const sequence = way === 'liste' ? listSequence(texts) : systemSequence(texts, id);
  return { site, id, sequence };
}

/** Un cas sur un site neuf, fiche ouverte par `way`. */
async function arrowCase(ctx, name, way, run, options) {
  await test(ctx, name, async () => {
    const texts = await textsOf();
    const found = await start(way, ctx.width, texts, options);
    try {
      const problems = await run({ ...found, texts, rank: rankOf(found.sequence, found.id) });
      return [...problems, ...uncaught(found.site)];
    } finally {
      found.site.close();
    }
  });
}

// ---------- Structure ----------

async function structureProblems({ site, texts, sequence, rank }) {
  const nav = navOf(site);
  const close = site.doc.getElementById('close');
  const problems = [];
  if (!(nav.compareDocumentPosition(close) & Node.DOCUMENT_POSITION_FOLLOWING))
    problems.push('.sheet-nav pas avant #close');
  const arrows = arrowsOf(site);
  const glyphs = arrows.map(textOf).join(' ');
  if (glyphs !== '← →') problems.push(`flèches « ${glyphs} » au lieu de « ← → »`);
  const names = arrows.map((each) => each.getAttribute('aria-label')).join(' | ');
  if (names !== ARROW_NAMES.fr.join(' | ')) problems.push(`noms « ${names} »`);
  if (arrows.some((each) => each.type !== 'button')) problems.push('flèche sans type=button');
  const [box, count] = [nav.querySelector('div.arrows'), nav.querySelector('p.sheet-count')];
  if (count?.getAttribute('aria-live') !== 'polite')
    problems.push('p.sheet-count sans aria-live="polite"');
  else if (!(box.compareDocumentPosition(count) & Node.DOCUMENT_POSITION_FOLLOWING))
    problems.push('p.sheet-count pas après div.arrows');
  return [...problems, ...stateProblems(site, texts, sequence, rank)];
}

// ---------- Suites et extrémités ----------

/** Parcourt toute la suite (début, fin, un retour) : état à chaque rang, sans boucle. */
async function walkProblems({ site, texts, sequence, rank }) {
  let at = rank;
  const problems = stateProblems(site, texts, sequence, at);
  while (at > 0 && problems.length === 0) {
    at = await move(site, sequence, at, -1);
    problems.push(...stateProblems(site, texts, sequence, at));
  }
  if (problems.length) return problems;
  arrowsOf(site)[0].click();
  problems.push(...stateProblems(site, texts, sequence, 0));
  while (at < sequence.length - 1 && problems.length === 0) {
    at = await move(site, sequence, at, 1);
    problems.push(...stateProblems(site, texts, sequence, at));
  }
  if (problems.length) return problems;
  arrowsOf(site)[1].click();
  problems.push(...stateProblems(site, texts, sequence, at));
  at = await move(site, sequence, at, -1);
  return [...problems, ...stateProblems(site, texts, sequence, at)];
}

async function focusProblems({ site, sequence, rank }) {
  let at = await move(site, sequence, rank, 1);
  const problems = focusOn(site, arrowsOf(site)[1], 'la flèche suivante');
  at = await move(site, sequence, at, -1);
  problems.push(...focusOn(site, arrowsOf(site)[0], 'la flèche précédente'));
  while (at > 0) at = await move(site, sequence, at, -1);
  problems.push(...focusOn(site, arrowsOf(site)[1], 'la flèche suivante (début de suite)'));
  while (at < sequence.length - 1) at = await move(site, sequence, at, 1);
  problems.push(...focusOn(site, arrowsOf(site)[0], 'la flèche précédente (fin de suite)'));
  return problems;
}

// ---------- Contenu ----------

/** Étiquettes, texte, liens et « Illustrations » du projet montré. */
function contentProblems(site, project) {
  const doc = site.doc;
  const problems = [];
  const check = (what, got, wanted) => {
    if (got !== wanted)
      problems.push(`${project.id}, ${what} : « ${got} » au lieu de « ${wanted} »`);
  };
  const tags = [...doc.querySelectorAll('#sTags li')].map(textOf).join(' | ');
  check('étiquettes', tags, (project.tags ?? []).join(' | '));
  const body = textOf(doc.getElementById('sBody'));
  const texts = project.blocks.flatMap((block) => (block.type === 'text'
    ? [block.html]
    : block.items));
  for (const html of texts)
    if (!body.includes(plain(html)))
      problems.push(`${project.id}, texte absent : « ${plain(html).slice(0, 50)} »`);
  const links = [...doc.querySelectorAll('#sBody a[data-link]')]
    .map((anchor) => anchor.getAttribute('href'));
  check('liens', links.join(), (project.links ?? []).map((link) => link.href).join());
  const media = project.media ?? [];
  const section = doc.querySelector('#sheet section.illus');
  check('section Illustrations', Boolean(section), media.length > 0);
  if (section && media.length) {
    const src = section.querySelector('button.shot img')?.getAttribute('src') ?? '';
    const first = media[0].type === 'video' ? media[0].poster : media[0].src;
    check('premier média', src.endsWith(first), true);
    if (media.length > 1)
      check('vignette pressée', thumbs(site)[0]?.getAttribute('aria-pressed'), 'true');
  }
  return problems;
}

async function followProblems({ site, sequence, rank }) {
  const sheet = sheetOf(site);
  const problems = [];
  thumb(site, 1).click();
  await waitShot(site, sequence[rank].project.media[1]);
  const spacer = site.doc.createElement('div');
  spacer.style.height = '2000px';
  sheet.append(spacer); // hors de #sBody : la fiche défile pour tout projet
  let at = rank;
  for (const step of [1, 1, -1, -1]) {
    sheet.scrollTop = sheet.scrollHeight;
    const scrolled = sheet.scrollTop;
    at = await move(site, sequence, at, step);
    if (!scrolled) problems.push('la fiche ne défile pas : retour en haut non jugé');
    else if (sheet.scrollTop !== 0)
      problems.push(`${sequence[at].project.id} : scrollTop ${sheet.scrollTop} au lieu de 0`);
    problems.push(...contentProblems(site, sequence[at].project));
  }
  return problems;
}

// ---------- Clavier ----------

const focused = (site) => site.doc.activeElement ?? site.doc.body;

async function keyProblems({ site, texts, sequence, rank }) {
  navOf(site);
  let at = rank;
  const problems = [];
  const press = async (name, wanted) => {
    key(site, focused(site), name);
    await waitRank(site, sequence, wanted);
    at = wanted;
    problems.push(...stateProblems(site, texts, sequence, at));
  };
  await press('ArrowRight', at + 1);
  await press('ArrowLeft', at - 1);
  while (at > 0) await press('ArrowLeft', at - 1);
  await press('ArrowLeft', 0);
  while (at < sequence.length - 1) await press('ArrowRight', at + 1);
  await press('ArrowRight', at);
  return problems.slice(0, 6);
}

/** Agrandissement ouvert : les touches sont à lui, la fiche ne change pas. */
async function lightboxProblems({ site, sequence, rank }) {
  navOf(site);
  const title = titleShown(site);
  const problems = [];
  bigShot(site).focus();
  bigShot(site).click();
  await waitOpen(site);
  await waitMedia(site, sequence[rank].project.media[0]);
  for (const name of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) {
    key(site, focused(site), name);
    if (titleShown(site) !== title) problems.push(`${name} a changé la fiche dessous`);
  }
  needButton(site, VIEWER_TEXTS.fr.close).click();
  await waitClosed(site);
  if (dialogOf(site)?.open) problems.push('agrandissement resté ouvert');
  key(site, focused(site), 'ArrowRight');
  await waitRank(site, sequence, rank + 1);
  return problems;
}

/** Focus sur une vidéo (posée par le banc dans #sBody) : les touches sont à elle. */
async function videoProblems({ site, sequence, rank }) {
  navOf(site);
  const title = titleShown(site);
  const video = site.doc.createElement('video');
  video.controls = true;
  video.tabIndex = 0;
  site.doc.getElementById('sBody').append(video);
  video.focus();
  if (site.doc.activeElement !== video) return ['vidéo d\'essai non focalisable'];
  const problems = [];
  for (const name of ['ArrowRight', 'ArrowLeft']) {
    const event = key(site, video, name);
    if (event.defaultPrevented) problems.push(`${name} retirée à la vidéo`);
    if (titleShown(site) !== title) problems.push(`${name} sur la vidéo a changé la fiche`);
  }
  video.remove();
  arrowsOf(site)[1].focus();
  key(site, focused(site), 'ArrowRight');
  await waitRank(site, sequence, rank + 1);
  return problems;
}

// ---------- Fermeture et langue ----------

/** Fermeture après deux pas : focus au bouton de liste ou à la planète du projet montré. */
const closingProblems = (way, how) => async ({ site, texts, sequence, rank }) => {
  let at = await move(site, sequence, rank, 1);
  at = await move(site, sequence, at, 1);
  const { id } = sequence[at].project;
  await closeSheetBy(site, how);
  return way === 'liste'
    ? focusOn(site, listButton(site, texts, id), `le bouton de liste de « ${id} »`)
    : focusOn(site, planetOfId(site, texts, id), `la planète de « ${id} »`);
};

async function languageProblems({ site, texts, sequence, rank }) {
  const at = await move(site, sequence, rank, 1);
  const { id } = sequence[at].project;
  const problems = [];
  for (const lang of ['en', 'fr']) {
    await switchTo(site, lang);
    const own = lang === 'fr' ? texts : await textsOf(lang);
    const translated = systemSequence(own, id);
    await waitRank(site, translated, at);
    problems.push(...stateProblems(site, own, translated, at));
    const names = arrowsOf(site).map((each) => each.getAttribute('aria-label')).join(' | ');
    if (names !== ARROW_NAMES[lang].join(' | ')) problems.push(`${lang} : noms « ${names} »`);
  }
  await move(site, sequence, at, 1);
  return [...problems, ...stateProblems(site, texts, sequence, at + 1)];
}

// ---------- Suite d'un seul projet ----------

const shorten = (data) => {
  data.projects.systems.find((system) => system.id === SHORT_SYSTEM).projects.splice(1);
};

async function singleProblems(width) {
  const texts = await textsOf('fr', shorten);
  const { projects } = texts.projects.systems.find((each) => each.id === SHORT_SYSTEM);
  const [{ id }] = projects;
  const site = await openArrowSite(width, { fetch: editedFetch({ edit: shorten }) });
  try {
    await openFromPlanet(site, texts, id);
    const problems = [];
    if (sheetOf(site).querySelector('.sheet-nav'))
      problems.push('.sheet-nav sur une suite d\'un seul projet (planète)');
    await closeSheetBy(site, 'bouton');
    await openFromList(site, texts, id);
    const sequence = listSequence(texts);
    problems.push(...stateProblems(site, texts, sequence, rankOf(sequence, id)));
    await closeSheetBy(site, 'bouton');
    await openFromPlanet(site, texts, id);
    if (sheetOf(site).querySelector('.sheet-nav'))
      problems.push('.sheet-nav restée après une fiche ouverte par la liste');
    return [...problems, ...uncaught(site)];
  } finally {
    site.close();
  }
}

// ---------- Mouvement réduit, console, mise en page ----------

async function reducedProblems({ site, sequence, rank }) {
  const next = arrowsOf(site)[1];
  next.focus();
  next.click();
  await new Promise((resolve) => setTimeout(resolve, IMMEDIATE_MS));
  const problems = [];
  const wanted = plain(sequence[rank + 1].project.title);
  if (titleShown(site) !== wanted)
    problems.push(`à ${IMMEDIATE_MS} ms, titre « ${titleShown(site)} »`);
  if (!sheetOpen(site)) problems.push('fiche fermée par la flèche');
  const slow = sheetOf(site).getAnimations({ subtree: true })
    .filter((a) => a.effect?.getComputedTiming().duration > IMMEDIATE_MS);
  if (slow.length) problems.push(`${slow.length} animation(s) sous mouvement réduit`);
  let at = rank + 1;
  while (at > 0) at = await move(site, sequence, at, -1);
  while (at < sequence.length - 1) at = await move(site, sequence, at, 1);
  return [...problems, ...cleanProblems(site)];
}

/** Flèches de 44 px à gauche de #close, sans défilement horizontal. */
function fitNow(site, size) {
  const sheet = sheetOf(site);
  const nav = navOf(site).getBoundingClientRect();
  const close = site.doc.getElementById('close').getBoundingClientRect();
  const box = sheet.getBoundingClientRect();
  const problems = [];
  for (const arrow of arrowsOf(site)) {
    const r = arrow.getBoundingClientRect();
    if (r.width < MIN_TARGET - 0.5 || r.height < MIN_TARGET - 0.5)
      problems.push(`flèche de ${r.width.toFixed(1)} × ${r.height.toFixed(1)} px`);
  }
  if (nav.right > close.left + 1) problems.push('.sheet-nav pas à gauche de #close');
  if (nav.top >= close.bottom || nav.bottom <= close.top)
    problems.push('.sheet-nav pas sur la ligne de #close');
  const root = site.doc.documentElement;
  if (root.scrollWidth > root.clientWidth)
    problems.push(`html : scrollWidth ${root.scrollWidth} > ${root.clientWidth}`);
  if (sheet.scrollWidth > sheet.clientWidth + 1)
    problems.push(`#sheet : scrollWidth ${sheet.scrollWidth} > ${sheet.clientWidth}`);
  for (const el of sheet.querySelectorAll('.sheet-nav, .sheet-nav *, #close')) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && (r.left < box.left - 1 || r.right > box.right + 1))
      problems.push(`${describe(el)} hors de la fiche`);
  }
  return problems.slice(0, 6).map((each) => `texte à ${size} : ${each}`);
}

async function fitProblems({ site, sequence, rank }) {
  const root = site.doc.documentElement;
  const problems = [];
  let at = rank;
  for (const size of TEXT_SIZES) {
    root.style.fontSize = size;
    await waitFor(() => sheetOpen(site), 1000, 'fiche ouverte');
    problems.push(...fitNow(site, size));
    at = await move(site, sequence, at, 1);
    problems.push(...fitNow(site, size));
  }
  return problems;
}

// ---------- Lancement ----------

const WAYS = ['liste', 'planète', 'Voir la fiche', 'puce'];
const CASES = [
  ['structure, noms et compteur en tête de fiche (liste)', 'liste', structureProblems],
  ['liste : tous les projets dans l\'ordre, extrémités inactives', 'liste', walkProblems],
  ...WAYS.slice(1).map((way) => [
    `${way} : les projets du système seulement, extrémités inactives`,
    way,
    walkProblems,
  ]),
  ['le focus reste sur la flèche, passe à l\'autre aux extrémités', 'planète', focusProblems],
  ['titre, étiquettes, texte, liens, illustrations suivent, en haut', 'liste', followProblems],
  ['touches ← et → : même effet, sans boucle', 'planète', keyProblems],
  ['touches sans effet sur la fiche sous l\'agrandissement', 'liste', lightboxProblems],
  ['touches laissées à une vidéo focalisée', 'liste', videoProblems],
  ...WAYS.flatMap((way) => ['bouton', 'Échap'].map((how) => [
    `${way} : fermeture par ${how} après navigation, focus sur le projet montré`,
    way,
    closingProblems(way, how),
  ])),
  ['bascule de langue : même projet, noms et compteur traduits', 'planète', languageProblems],
  ['mouvement réduit : changement immédiat, console propre', 'liste', reducedProblems],
];

/** Cas communs à `mainWidth`, mise en page à chaque largeur et à 2560 px. */
export async function runSheetArrows(widths, mainWidth) {
  const ctx = { group: GROUP, width: mainWidth, lang: 'fr', section: 'projects' };
  for (const [name, way, run] of CASES) await arrowCase(ctx, name, way, run);
  const single = 'suite d\'un seul projet : pas de .sheet-nav';
  await test(ctx, single, () => singleProblems(mainWidth));
  for (const width of [...widths, WIDE])
    await arrowCase(
      { ...ctx, width },
      'flèches de 44 px à gauche de #close, aucun défilement horizontal, texte à 200 %',
      'liste',
      fitProblems,
    );
}
