/* Groupe « Liens » : arrivée par l'adresse d'une fiche (`#projects/<id>`) ou d'une
constellation (`#skills/<id>`), identifiants inconnus, langue portée par `?lang=`, reprise
après un chargement en échec, puis adresse et bouton Retour autour de ce qui est ouvert. */
import {
  activeViews,
  click,
  goTo,
  makeFetch,
  makeStorage,
  openSite,
  readJson,
  readText,
  response,
  waitFor,
  waitStatus,
} from './harness.js';
import { textOf, uncaught } from './featured-probe.js';
import { plain, pressEscape, sheetOpen, sleep } from './projects-probe.js';
import { expectEqual, test } from './runner.js';
import { captureConsoleErrors } from './states.js';
import { stubMotion } from './warp.js';

const GROUP = 'Liens';
const WIDTHS = [390, 1280];
const PROJECTS = ['wiki', 'ft_linux'];
const CONSTELLATION = 'systems';
const ARRIVAL_MS = 8000; // caméra d'un projet lié, ou déploiement puis plongée
const SETTLED_MS = 3000; // une ouverture annulée aurait eu lieu dans ce délai
const PLAN_TOP_MAX = 120; // plan amené sous la barre du haut

/** Ouvre le site directement sur `hash` (sans #), erreurs console suivies. */
async function arrive(width, hash, { reduce = false, ...options } = {}) {
  const site = await openSite({
    width,
    hash,
    ...options,
    prepare: (opened) => {
      stubMotion(opened, { reduce });
      captureConsoleErrors(opened);
    },
  });
  return site;
}

/** Un cas sur un site neuf ; exceptions non rattrapées comptées en échec. */
async function linkCase(width, lang, name, hash, run, options) {
  await test({ group: GROUP, width, lang, section: null }, name, async () => {
    const data = await readJson(`data/${lang}.json`);
    const site = await arrive(width, hash, options);
    try {
      const problems = await run({ site, data });
      return [...problems, ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

const view = (site) => activeViews(site).map((each) => each.id).join();
const errorsOf = (site) => site.consoleErrors.map((args) => args.map(String).join(' '));

const projectTitle = (data, id) => plain(
  data.projects.systems.flatMap((system) => system.projects)
    .find((project) => project.id === id).title,
);

async function sheetArrival({ site, data }, id) {
  await waitStatus(site, 'ready');
  await waitFor(() => sheetOpen(site), ARRIVAL_MS, `fiche de « ${id} » ouverte`);
  const problems = [];
  expectEqual(problems, 'rubrique', view(site), 'projects');
  expectEqual(problems, 'titre', textOf(site.doc.getElementById('sTitle')),
    projectTitle(data, id));
  expectEqual(problems, 'système zoomé',
    site.doc.getElementById('sysLayout').classList.contains('zfocus'), true);
  expectEqual(problems, 'adresse', site.win.location.hash, `#projects/${id}`);
  expectEqual(problems, 'erreurs console', errorsOf(site).join(' | '), '');
  return problems;
}

async function constellationArrival({ site, data }, id) {
  await waitStatus(site, 'ready');
  await waitFor(
    () => site.doc.querySelector('#skill:not(.traveling) h3')?.textContent,
    ARRIVAL_MS,
    `constellation « ${id} » déployée`,
  );
  const rank = data.skills.groups.findIndex((group) => group.id === id);
  const groups = [...site.doc.querySelectorAll('#constSvg > g.group')];
  const problems = [];
  expectEqual(problems, 'rubrique', view(site), 'skills');
  expectEqual(problems, 'constellation déployée',
    groups.findIndex((node) => node.classList.contains('sel')), rank);
  expectEqual(problems, 'adresse', site.win.location.hash, `#skills/${id}`);
  await sleep(1000); // fin du défilement jusqu'au plan
  const { top } = site.doc.getElementById('skillsLayout').getBoundingClientRect();
  if (top < 0 || top > PLAN_TOP_MAX)
    problems.push(`plan à ${Math.round(top)} px du haut, hors de 0 à ${PLAN_TOP_MAX}`);
  expectEqual(problems, 'erreurs console', errorsOf(site).join(' | '), '');
  return problems;
}

/** Identifiant sans fiche ni constellation : rubrique au repos, adresse ramenée. */
async function unknownArrival({ site }, rubric, value) {
  await waitStatus(site, 'ready');
  await waitFor(
    () => site.win.location.hash === `#${rubric}`,
    ARRIVAL_MS,
    `adresse ramenée à #${rubric}`,
  );
  const problems = [];
  expectEqual(problems, 'rubrique', view(site), rubric);
  expectEqual(problems, 'fiche ouverte', sheetOpen(site), false);
  const logged = errorsOf(site).join(' | ');
  if (!logged.includes(value))
    problems.push(`aucune erreur console ne nomme « ${value} » : ${logged || 'console vide'}`);
  return problems;
}

/** Données injoignables au premier essai, servies ensuite. */
function failingOnce() {
  let failed = false;
  return makeFetch(async ({ lang, site }) => {
    if (failed) return response(site, await readText(`data/${lang}.json`));
    failed = true;
    return response(site, 'panne', 503);
  });
}

const hashIs = (site, hash) => waitFor(
  () => site.win.location.hash === hash,
  ARRIVAL_MS,
  `adresse ${hash}`,
  () => site.win.location.hash,
);
const sheetIs = (site, open) => waitFor(
  () => sheetOpen(site) === open,
  ARRIVAL_MS,
  `fiche ${open ? 'ouverte' : 'fermée'}`,
);
const deployed = (site) => site.doc.getElementById('skillsLayout')
  .classList.contains('focus');
const listButtons = (site) => [...site.doc.querySelectorAll('#projects .plist button')];
const firstOf = (data) => data.projects.systems[0].projects;

/** Ouvre Projets puis la fiche du premier projet de la liste. */
async function openFirst({ site, data }) {
  await waitStatus(site, 'ready');
  await goTo(site, 'projects');
  listButtons(site)[0].click();
  await sheetIs(site, true);
  await hashIs(site, `#projects/${firstOf(data)[0].id}`);
}

/** Après fermeture, Retour mène à la rubrique d'avant : aucune entrée n'est restée. */
async function backHome(site, problems) {
  await sleep(100);
  site.win.history.back();
  await waitFor(() => view(site) === 'home', ARRIVAL_MS, 'Retour à l\'accueil');
  expectEqual(problems, 'fiche ouverte après Retour', sheetOpen(site), false);
  return problems;
}

async function backClosesSheet(ctx) {
  const { site, data } = ctx;
  await openFirst(ctx);
  site.doc.querySelector('#sheet .sheet-nav button:last-child').click();
  await hashIs(site, `#projects/${firstOf(data)[1].id}`);
  site.win.history.back();
  await sheetIs(site, false);
  await hashIs(site, '#projects');
  const problems = [];
  expectEqual(problems, 'rubrique', view(site), 'projects');
  site.win.history.forward();
  await sheetIs(site, true);
  expectEqual(problems, 'titre après Suivant',
    textOf(site.doc.getElementById('sTitle')), projectTitle(data, firstOf(data)[1].id));
  return problems;
}

async function closingLeavesNoEntry(ctx, how) {
  const { site } = ctx;
  await openFirst(ctx);
  if (how === 'Échap') pressEscape(site);
  else site.doc.getElementById('close').click();
  await sheetIs(site, false);
  await hashIs(site, '#projects');
  return backHome(site, []);
}

async function closingDirectArrival(ctx) {
  const { site } = ctx;
  await sheetArrival(ctx, PROJECTS[0]);
  site.doc.getElementById('close').click();
  await hashIs(site, '#projects');
  const problems = [];
  expectEqual(problems, 'rubrique', view(site), 'projects');
  expectEqual(problems, 'fiche ouverte', sheetOpen(site), false);
  return problems;
}

async function backDuringFlight({ site }) {
  await waitStatus(site, 'ready');
  await goTo(site, 'projects');
  site.win.location.hash = `#projects/${PROJECTS[0]}`;
  await sleep(300);
  const problems = [];
  expectEqual(problems, 'trajet commencé',
    site.doc.getElementById('sysLayout').classList.contains('zfocus'), true);
  site.win.history.back();
  await sleep(SETTLED_MS);
  expectEqual(problems, 'fiche ouverte', sheetOpen(site), false);
  expectEqual(problems, 'adresse', site.win.location.hash, '#projects');
  return problems;
}

async function deploy({ site, data }) {
  await waitStatus(site, 'ready');
  await goTo(site, 'skills');
  const rank = data.skills.groups.findIndex((group) => group.id === CONSTELLATION);
  click(site, site.doc.querySelectorAll('#constSvg > g.group')[rank]);
  await hashIs(site, `#skills/${CONSTELLATION}`);
  await waitFor(() => site.doc.querySelector('#skill:not(.traveling) h3')?.textContent,
    ARRIVAL_MS, 'constellation déployée');
}

async function backClosesConstellation(ctx) {
  const { site } = ctx;
  await deploy(ctx);
  site.win.history.back();
  await waitFor(() => !deployed(site), ARRIVAL_MS, 'vue d\'ensemble');
  await hashIs(site, '#skills');
  return expectEqual([], 'rubrique', view(site), 'skills');
}

async function backDuringDeploy({ site, data }) {
  await waitStatus(site, 'ready');
  await goTo(site, 'skills');
  const rank = data.skills.groups.findIndex((group) => group.id === CONSTELLATION);
  click(site, site.doc.querySelectorAll('#constSvg > g.group')[rank]);
  await sleep(300);
  const problems = expectEqual([], 'déploiement commencé', deployed(site), true);
  site.win.history.back();
  await sleep(SETTLED_MS);
  expectEqual(problems, 'déployée', deployed(site), false);
  expectEqual(problems, 'adresse', site.win.location.hash, '#skills');
  return problems;
}

async function buttonClosesConstellation(ctx) {
  const { site } = ctx;
  await deploy(ctx);
  site.doc.querySelector('#skills .focus-panel .back').click();
  await hashIs(site, '#skills');
  await sleep(2000); // retour animé
  const problems = expectEqual([], 'déployée', deployed(site), false);
  site.win.history.back();
  await waitFor(() => view(site) === 'home', ARRIVAL_MS, 'Retour à l\'accueil');
  return problems;
}

async function keptAcrossSections(ctx) {
  const { site } = ctx;
  await deploy(ctx);
  await goTo(site, 'home');
  click(site, site.doc.querySelector('header.bar nav.nav [data-go="skills"]'));
  await hashIs(site, `#skills/${CONSTELLATION}`);
  return expectEqual([], 'déployée', deployed(site), true);
}

export async function runLinks() {
  for (const width of WIDTHS) {
    for (const id of PROJECTS)
      await linkCase(width, 'fr', `lien direct vers la fiche « ${id} »`, `projects/${id}`,
        (ctx) => sheetArrival(ctx, id));
    await linkCase(width, 'fr', 'lien direct vers une constellation',
      `skills/${CONSTELLATION}`, (ctx) => constellationArrival(ctx, CONSTELLATION));
  }
  const [narrow, wide] = WIDTHS;
  await linkCase(wide, 'fr', 'lien direct en mouvement réduit', `projects/${PROJECTS[0]}`,
    (ctx) => sheetArrival(ctx, PROJECTS[0]), { reduce: true });
  for (const [rubric, value] of [
    ['projects', 'inconnu'],
    ['projects', '%zz'],
    ['skills', 'inconnu'],
    ['contact', 'inconnu'],
  ])
    await linkCase(narrow, 'fr', `identifiant « ${value} » sous #${rubric}`,
      `${rubric}/${value}`, (ctx) => unknownArrival(ctx, rubric, value));
  await linkCase(wide, 'en', '?lang=en passe avant la langue mémorisée',
    `projects/${PROJECTS[0]}`, (ctx) => sheetArrival(ctx, PROJECTS[0]),
    { search: '?lang=en', storage: makeStorage({ lang: 'fr' }) });
  await linkCase(wide, 'fr', 'chargement en échec puis « Réessayer »',
    `projects/${PROJECTS[0]}`, async (ctx) => {
      const { site } = ctx;
      await waitStatus(site, 'error');
      const problems = [];
      expectEqual(problems, 'adresse sur l\'écran d\'erreur', site.win.location.hash,
        `#projects/${PROJECTS[0]}`);
      site.doc.querySelector('#status [data-action="retry"]').click();
      site.consoleErrors.length = 0;
      return [...problems, ...await sheetArrival(ctx, PROJECTS[0])];
    }, { fetch: failingOnce() });
  for (const [name, run, hash] of [
    ['Retour ferme la fiche, Suivant la rouvre', backClosesSheet],
    ['« × » ne laisse aucune entrée', (ctx) => closingLeavesNoEntry(ctx, '×')],
    ['Échap ne laisse aucune entrée', (ctx) => closingLeavesNoEntry(ctx, 'Échap')],
    ['fermer après un lien direct reste sur le site', closingDirectArrival,
      `projects/${PROJECTS[0]}`],
    ['Retour pendant le trajet : aucune fiche', backDuringFlight],
    ['Retour ferme la constellation', backClosesConstellation],
    ['Retour pendant le déploiement : vue d\'ensemble', backDuringDeploy],
    ['son bouton retour ne laisse aucune entrée', buttonClosesConstellation],
    ['constellation gardée d\'une rubrique à l\'autre', keptAcrossSections],
  ])
    await linkCase(wide, 'fr', name, hash, run);
  await linkCase(narrow, 'fr', 'téléphone : Retour ferme la fiche', undefined, async (ctx) => {
    await waitStatus(ctx.site, 'ready');
    ctx.site.win.location.hash = '#projects';
    await waitFor(() => view(ctx.site) === 'projects', ARRIVAL_MS, 'Projets');
    await sleep(1500);
    listButtons(ctx.site)[0].click();
    await sheetIs(ctx.site, true);
    ctx.site.win.history.back();
    await sheetIs(ctx.site, false);
    return expectEqual([], 'rubrique', view(ctx.site), 'projects');
  });
}
