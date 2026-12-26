/* Sonde du groupe « Flèches » : suites de projets calculées depuis les données, ouverture de
la fiche par ses voies (liste, planète, « Voir la fiche », puce « Projets liés ») et lecture
des flèches et du compteur. */
import { click, describe, goTo, waitFor } from './harness.js';
import { fill, openFeaturedSite, plain, realData, textOf } from './featured-probe.js';
import { openSheet } from './illustrations-probe.js';
import {
  categoryOf,
  listOf,
  planetOf,
  pressEscape,
  rest,
  sheetOpen,
  sunOf,
  zoomIn,
} from './projects-probe.js';
import { deploy } from './skills-focus-probe.js';
import { openSkillsSite, skillsData } from './skills-probe.js';

export const ARROW_NAMES = {
  fr: ['Projet précédent', 'Projet suivant'],
  en: ['Previous project', 'Next project'],
};
const STEP_MS = 1500;

/** Textes `projects` et gabarit du compteur d'une langue (données servies telles quelles). */
export async function textsOf(lang = 'fr', edit) {
  const data = JSON.parse(JSON.stringify(await realData(lang)));
  edit?.(data);
  return { projects: data.projects, position: data.ui.viewer.position };
}

const entriesOf = (systems) => systems.flatMap(
  (system) => system.projects.map((project) => ({ system, project })),
);

/** Suite « liste » : tous les projets, dans l'ordre de la liste. */
export const listSequence = (texts) => entriesOf(texts.projects.systems);

/** Suite « système » du projet `id`. */
export function systemSequence(texts, id) {
  const system = texts.projects.systems.find(
    (each) => each.projects.some((project) => project.id === id),
  );
  if (!system) throw new Error(`projet « ${id} » absent des données`);
  return entriesOf([system]);
}

export const rankOf = (sequence, id) => {
  const rank = sequence.findIndex((entry) => entry.project.id === id);
  if (rank < 0) throw new Error(`projet « ${id} » absent de la suite`);
  return rank;
};

// ---------- Ouvertures ----------

/** Site sur Projets, console suivie, mouvement réduit par défaut. */
export async function openArrowSite(width, options = {}) {
  const site = await openFeaturedSite(width, { reduce: true, ...options });
  try {
    await goTo(site, 'projects');
  } catch (error) {
    site.close();
    throw error;
  }
  return site;
}

async function opened(site, title) {
  await waitFor(() => sheetOpen(site), 6000, `fiche de « ${title} » ouverte`);
  await rest(site);
}

export function listButton(site, texts, id) {
  const sequence = listSequence(texts);
  const found = listOf(site, texts.projects)?.querySelectorAll('button')[
    rankOf(sequence, id)
  ];
  if (!found) throw new Error(`bouton de liste de « ${id} » absent`);
  return found;
}

export async function openFromList(site, texts, id) {
  const button = listButton(site, texts, id);
  button.focus();
  click(site, button);
  await opened(site, id);
}

export function planetOfId(site, texts, id) {
  const { project } = systemSequence(texts, id).find((each) => each.project.id === id);
  const planet = planetOf(site, project);
  if (!planet) throw new Error(`planète de « ${id} » absente`);
  return planet;
}

export async function openFromPlanet(site, texts, id) {
  const [{ system }] = systemSequence(texts, id);
  await zoomIn(site, sunOf(site, texts.projects, system), 'clic');
  click(site, planetOfId(site, texts, id));
  await opened(site, id);
}

export async function openFromHome(site, id) {
  await openSheet(site, id);
  await rest(site);
}

/** Puce « Projets liés » : première étoile de la première constellation, projet en milieu. */
export async function chipTarget(texts) {
  const { fr } = await skillsData();
  const [item] = fr.groups[0].items;
  for (const [chip, id] of item.projects.entries()) {
    const sequence = systemSequence(texts, id);
    const rank = rankOf(sequence, id);
    if (rank > 0 && rank < sequence.length - 1) return { chip, id };
  }
  throw new Error('aucune puce liée vers un projet en milieu de système');
}

/** Ouvre Compétences puis la puce liée ; rend le site et l'identifiant montré. */
export async function openFromChip(width, texts) {
  const { chip, id } = await chipTarget(texts);
  const site = await openSkillsSite(width, { reduce: true });
  try {
    await deploy(site, 0, 'Entrée');
    const button = site.doc.querySelectorAll('#skill .related button')[chip];
    if (!button) throw new Error(`puce « Projets liés » de rang ${chip + 1} absente`);
    click(site, button);
    await opened(site, id);
  } catch (error) {
    site.close();
    throw error;
  }
  return { site, id };
}

// ---------- Flèches et compteur ----------

export const sheetOf = (site) => site.doc.getElementById('sheet');
export const titleShown = (site) => textOf(site.doc.getElementById('sTitle'));

export function navOf(site) {
  const nav = sheetOf(site).querySelector('div.sheet-nav');
  if (!nav) throw new Error('div.sheet-nav absente de #sheet');
  return nav;
}

/** [flèche précédente, flèche suivante]. */
export function arrowsOf(site) {
  const buttons = [...navOf(site).querySelectorAll('div.arrows > button')];
  if (buttons.length !== 2)
    throw new Error(`.sheet-nav div.arrows : ${buttons.length} bouton(s) au lieu de 2`);
  return buttons;
}

/** Problèmes si titre, catégorie ou compteur ne sont pas ceux du rang, ou flèche inactive. */
export function stateProblems(site, texts, sequence, rank) {
  const { system, project } = sequence[rank];
  const count = navOf(site).querySelector('p.sheet-count');
  const [previous, next] = arrowsOf(site);
  const label = `rang ${rank + 1} (${project.id})`;
  const wanted = [
    ['#sTitle', titleShown(site), plain(project.title)],
    ['#sCat', textOf(site.doc.getElementById('sCat')), categoryOf(texts.projects, system)],
    [
      'p.sheet-count',
      textOf(count),
      fill(texts.position, { current: rank + 1, total: sequence.length }),
    ],
    ['précédent inactif', previous.disabled, false],
    ['suivant inactif', next.disabled, false],
  ];
  return wanted
    .filter(([, got, want]) => got !== want)
    .map(([what, got, want]) => `${label}, ${what} : « ${got} » au lieu de « ${want} »`);
}

/** Attend le titre du projet de rang `rank`. */
export function waitRank(site, sequence, rank) {
  const wanted = plain(sequence[rank].project.title);
  return waitFor(
    () => titleShown(site) === wanted,
    STEP_MS,
    `fiche sur « ${wanted} »`,
    () => `titre « ${titleShown(site)} »`,
  );
}

/** Rang voisin dans la suite, parcourue en boucle. */
export const neighbour = (sequence, rank, step) =>
  (rank + step + sequence.length) % sequence.length;

/** Active la flèche de sens `step` (-1 ou 1), focus d'abord, et attend le projet voisin. */
export async function move(site, sequence, rank, step) {
  const button = arrowsOf(site)[step < 0 ? 0 : 1];
  button.focus();
  click(site, button);
  const wanted = neighbour(sequence, rank, step);
  await waitRank(site, sequence, wanted);
  return wanted;
}

export async function closeSheetBy(site, how) {
  if (how === 'Échap') pressEscape(site);
  else click(site, site.doc.getElementById('close'));
  await waitFor(() => !sheetOpen(site), 3000, `fiche fermée par ${how}`);
  await rest(site);
}

export const focusOn = (site, expected, what) => (site.doc.activeElement === expected
  ? []
  : [`focus sur ${describe(site.doc.activeElement)} au lieu de ${what}`]);
