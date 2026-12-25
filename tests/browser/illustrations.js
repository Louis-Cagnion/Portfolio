/* Groupe « Illustrations », section des fiches (plan.md, A3, et « sans média, un seul,
huit »). Contrat fixé par le moniteur : `section.illus` de #sheet entre #sTags et #sBody,
`h4`, `.porthole > .glass > button.shot` avec `img`, `p.legend`, au-delà d'un média
`.thumbs[role="group"]` de `button.thumb[aria-pressed]` ; le grand hublot ouvre
`dialog.lightbox`. A4, clavier, mouvement, pannes, débordement : illustrations-media.js. */
import { click, settle } from './harness.js';
import { switchTo } from './language.js';
import { projectsData } from './projects-probe.js';
import { test } from './runner.js';
import {
  buttonNamed,
  cleanProblems,
  dialogOf,
  nameOf,
  needButton,
  textOf,
  uncaught,
  VIEWER_TEXTS,
  waitClosed,
  waitMedia,
  waitOpen,
} from './featured-probe.js';
import {
  bigShot,
  clip,
  closeSheet,
  fitProblems,
  GROUP,
  nameFor,
  need,
  openIllusSite,
  openSheet,
  section,
  shaped,
  shot,
  shownProblems,
  TEXTS,
  thumb,
  thumbs,
  titleOf,
  waitShot,
} from './illustrations-probe.js';

const MIXED = [shot(0), clip(1), shot(2)];
const OTHER = [shot(3), shot(4)];
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => (n === 3 ? clip(n) : shot(n)));
const RATIOS = [shaped(0, 1600, 1000), shaped(1, 400, 1200), shaped(2, 2400, 500), clip(3)];
const FIT_WIDTHS = [320, 1280];

/** Un cas sur un site neuf : `media` = médias injectés des projets phares. */
export async function illusCase(ctx, name, media, run, options) {
  await test(ctx, name, async () => {
    const site = await openIllusSite(ctx.width, media, options);
    try {
      return [...await run(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Choisit la vignette `n` et contrôle le hublot. */
export function choose(site, media, n, lang) {
  click(site, thumb(site, n));
  return shownProblems(site, media, n, lang);
}

async function structureProblems(site) {
  await openSheet(site, 'devpedia');
  const root = need(site, 'h4').closest('section.illus');
  const problems = [];
  const after = (a, b) => !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
  const tags = site.doc.getElementById('sTags');
  const body = site.doc.getElementById('sBody');
  if (!after(tags, root) || tags.contains(root)) problems.push('.illus pas après #sTags');
  if (!after(root, body) || body.contains(root)) problems.push('.illus pas avant #sBody');
  if (site.doc.querySelectorAll('section.illus').length !== 1)
    problems.push('plusieurs section.illus');
  const title = textOf(need(site, 'h4'));
  if (title !== TEXTS.fr.title) problems.push(`h4 « ${title} »`);
  const group = need(site, 'div.thumbs[role="group"]');
  if (group.getAttribute('aria-label') !== TEXTS.fr.choose)
    problems.push(`.thumbs[aria-label] « ${group.getAttribute('aria-label')} »`);
  const names = thumbs(site).map(nameOf).join(' | ');
  const wanted = MIXED.map((item) => nameFor('show', item)).join(' | ');
  if (names !== wanted) problems.push(`vignettes « ${names} » au lieu de « ${wanted} »`);
  if (bigShot(site).querySelectorAll('img').length !== 1)
    problems.push('button.shot : pas une seule img');
  return [...problems, ...await shownProblems(site, MIXED, 0)];
}

async function thumbProblems(site) {
  await openSheet(site, 'devpedia');
  const problems = [];
  for (const n of [1, 2, 0]) problems.push(...await choose(site, MIXED, n));
  return problems;
}

async function zoomProblems(site) {
  await openSheet(site, 'devpedia');
  const title = await titleOf('devpedia');
  const problems = [];
  for (const [n, media] of MIXED.entries()) {
    problems.push(...await choose(site, MIXED, n));
    const button = bigShot(site);
    button.focus();
    button.click();
    await waitOpen(site);
    await waitMedia(site, media);
    const caption = textOf(dialogOf(site).querySelector('.lightbox-caption'));
    if (caption !== title) problems.push(`légende « ${caption} » au lieu de « ${title} »`);
    needButton(site, VIEWER_TEXTS.fr.close).click();
    await waitClosed(site);
    if (site.doc.activeElement !== button) problems.push('focus non rendu au grand hublot');
  }
  return problems;
}

async function absentProblems(site) {
  await openSheet(site, 'devpedia');
  need(site, 'button.shot');
  await closeSheet(site);
  await openSheet(site, 'wiki');
  return section(site) ? ['section.illus sur un projet sans média'] : [];
}

async function singleProblems(site) {
  await openSheet(site, 'devpedia');
  const media = [shot(0)];
  const problems = await shownProblems(site, media, 0);
  if (section(site).querySelector('.thumbs, button.thumb'))
    problems.push('vignettes avec un seul média');
  bigShot(site).click();
  await waitOpen(site);
  await waitMedia(site, media[0]);
  for (const name of [VIEWER_TEXTS.fr.previous, VIEWER_TEXTS.fr.next])
    if (buttonNamed(site, name)) problems.push(`« ${name} » avec un seul média`);
  return problems;
}

async function eightProblems(site) {
  await openSheet(site, 'devpedia');
  const found = thumbs(site).length;
  if (found !== EIGHT.length) return [`${found} vignettes au lieu de ${EIGHT.length}`];
  return [...await choose(site, EIGHT, 7), ...await choose(site, EIGHT, 3)];
}

async function projectChangeProblems(site) {
  await openSheet(site, 'devpedia');
  const problems = await choose(site, MIXED, 2);
  await closeSheet(site);
  await openSheet(site, 'wiki');
  problems.push(...await shownProblems(site, OTHER, 0));
  if (thumbs(site).length !== OTHER.length)
    problems.push(`${thumbs(site).length} vignettes au lieu de ${OTHER.length}`);
  await closeSheet(site);
  await openSheet(site, 'devpedia');
  problems.push(...await shownProblems(site, MIXED, 0));
  return problems;
}

async function languageProblems(site) {
  await openSheet(site, 'devpedia');
  const problems = await choose(site, MIXED, 2);
  for (const lang of ['en', 'fr']) {
    await switchTo(site, lang);
    await settle(site, 'projects', { checkHash: false });
    problems.push(...await shownProblems(site, MIXED, 2, lang));
    const title = textOf(need(site, 'h4'));
    if (title !== TEXTS[lang].title) problems.push(`${lang} : h4 « ${title} »`);
    const group = need(site, '.thumbs').getAttribute('aria-label');
    if (group !== TEXTS[lang].choose) problems.push(`${lang} : groupe « ${group} »`);
    const first = nameOf(thumb(site, 0));
    if (first !== nameFor('show', MIXED[0], lang))
      problems.push(`${lang} : vignette « ${first} »`);
  }
  return problems;
}

async function ratioProblems(site) {
  await openSheet(site, 'devpedia');
  const problems = [];
  for (const [n, media] of RATIOS.entries()) {
    if (n > 0) click(site, thumb(site, n));
    const img = await waitShot(site, media);
    problems.push(...fitProblems(site, img).map((each) => `média ${n + 1} : ${each}`));
  }
  return problems;
}

/** Ouvre chaque fiche à médias et l'agrandissement : console et réseau propres. */
async function cleanRunProblems(site, ids, media) {
  for (const id of ids) {
    await openSheet(site, id);
    const count = media[id].length;
    for (let n = 0; n < count; n++) {
      if (count > 1) click(site, thumb(site, n));
      await waitShot(site, media[id][n]);
    }
    bigShot(site).click();
    await waitOpen(site);
    await waitMedia(site, media[id][count - 1]);
    needButton(site, VIEWER_TEXTS.fr.close).click();
    await waitClosed(site);
    await closeSheet(site);
  }
  return cleanProblems(site);
}

/** Fiches des données réelles qui ont des médias (projets phares). */
async function realRunProblems(site) {
  const { fr } = await projectsData();
  const all = fr.systems.flatMap((system) => system.projects);
  const ids = fr.featured.filter((id) => all.find((each) => each.id === id)?.media?.length);
  if (!ids.length) return ['aucun projet phare à médias dans les données'];
  const media = Object.fromEntries(
    ids.map((id) => [id, all.find((each) => each.id === id).media]),
  );
  return cleanRunProblems(site, ids, media);
}

const CASES = [
  [
    'section.illus entre #sTags et #sBody : titre, hublot, légende, vignettes nommées',
    { devpedia: MIXED },
    structureProblems,
  ],
  [
    'une vignette change le grand hublot, la légende et aria-pressed (images et vidéo)',
    { devpedia: MIXED },
    thumbProblems,
  ],
  [
    'le grand hublot agrandit le média choisi, légende = titre du projet, focus rendu',
    { devpedia: MIXED },
    zoomProblems,
  ],
  ['sans média : aucune section (après une fiche qui en a)', { devpedia: MIXED },
    absentProblems],
  ['un seul média : ni vignettes ni flèches', { devpedia: [shot(0)] }, singleProblems],
  ['huit médias : huit vignettes, chacune choisit le sien', { devpedia: EIGHT },
    eightProblems],
  [
    'changer de projet revient au premier média',
    { devpedia: MIXED, wiki: OTHER },
    projectChangeProblems,
  ],
  ['la bascule de langue garde le média choisi', { devpedia: MIXED }, languageProblems],
  [
    'fiches à médias d\'essai et agrandissement : console propre, aucune réponse 4xx',
    { devpedia: EIGHT, wiki: OTHER },
    (site) => cleanRunProblems(site, ['devpedia', 'wiki'], { devpedia: EIGHT, wiki: OTHER }),
  ],
  ['fiches à médias réels : console propre, aucune réponse 4xx', null, realRunProblems],
];

/** Section des fiches à `mainWidth`, et cadrage des images à 320 et 1280 px. */
export async function runIllustrations(mainWidth) {
  const ctx = { group: GROUP, width: mainWidth, lang: 'fr', section: 'projects' };
  for (const [name, media, run] of CASES) await illusCase(ctx, name, media, run);
  for (const width of FIT_WIDTHS)
    await illusCase(
      { ...ctx, width },
      `à ${width} px, chaque image entière dans son hublot, arrondie, sans barre`,
      { devpedia: RATIOS },
      ratioProblems,
    );
}
