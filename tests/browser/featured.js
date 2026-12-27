/* Groupe « Vitrine », bloc « Projets phares » (plan.md, A1, et ses restrictions). Contrat fixé
par le moniteur : `section#featured` juste avant `#dossier`, `h2[tabindex="-1"]`, puis
`.featured-list` avec un `article.project[data-id]` par projet de `projects.featured` :
`h3`, `p.summary`, `ul.tags > li`, `button.open` (même chemin qu'un projet lié), et
`button.zoom[aria-label]` ou `p.soon` sans média. Agrandissement : featured-lightbox.js. */
import { activeViews, describe, isVisible, settle, waitFor } from './harness.js';
import { overflowProblems } from './checks.js';
import { noForeignText, switchTo } from './language.js';
import {
  categoryOf,
  isZoomed,
  planetOf,
  pressEscape,
  rest as projectsRest,
  sheetOpen,
} from './projects-probe.js';
import { expectEqual, skip, test } from './runner.js';
import {
  articleOf,
  block,
  cleanProblems,
  editedFetch,
  fill,
  film,
  GROUP,
  HOME_TEXTS,
  IDS,
  needBlock,
  openFeaturedSite,
  picture,
  plain,
  projectOf,
  realData,
  textOf,
  uncaught,
} from './featured-probe.js';

const WIDE_MIN = 881; // vedette et deux panneaux au-dessus de 55em
const EDGE_WIDTHS = [880, 881];
const HUGE_WIDTH = 2560;
const ZOOMED_TEXT_WIDTHS = [320, 390, 768, 1280];
const TOLERANCE = 1; // px
const MEDIA = { devpedia: [picture(0), film(0)], wiki: [picture(1)] };

/** Ouvre, joue `cases`, ferme ; une ouverture impossible marque les cas non joués. */
async function withSite(ctx, names, open, cases) {
  let site;
  try {
    site = await open();
  } catch (error) {
    skip(ctx, names, `ouverture du site impossible (${error.message})`);
    return;
  }
  try {
    await cases(site);
  } finally {
    site.close();
  }
}

// ---------- Contenu ----------

function structureProblems(site) {
  const root = needBlock(site);
  const problems = [];
  const home = site.doc.getElementById('home');
  if (root.parentElement !== home) problems.push('section#featured : pas un enfant de #home');
  if (root.nextElementSibling?.id !== 'dossier')
    problems.push(`élément après section#featured : ${describe(root.nextElementSibling)}` +
      ' au lieu de #dossier');
  const hero = home.querySelector(':scope > .hero');
  if (!hero || root.getBoundingClientRect().top < hero.getBoundingClientRect().bottom)
    problems.push('section#featured n\'est pas sous le premier écran (.hero)');
  const title = root.querySelector('h2');
  if (title?.getAttribute('tabindex') !== '-1')
    problems.push('section#featured h2[tabindex="-1"] absent');
  const list = root.querySelector('.featured-list');
  if (!list) return [...problems, '.featured-list absente'];
  if (title && !(title.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING))
    problems.push('.featured-list avant le h2');
  const ids = [...list.children].map((each) => (each.matches('article.project[data-id]')
    ? each.dataset.id
    : describe(each)));
  return expectEqual(problems, '.featured-list', ids.join(), IDS.join());
}

/** Textes du bloc pour la langue `lang`, tirés des données réelles et du contrat. */
async function textProblems(site, lang) {
  const data = await realData(lang);
  const words = HOME_TEXTS[lang];
  const problems = [];
  const root = needBlock(site);
  expectEqual(problems, 'h2', textOf(root.querySelector('h2')), words.title);
  for (const id of IDS) {
    const article = articleOf(site, id);
    const { project } = projectOf(data, id);
    const title = plain(project.title);
    expectEqual(problems, `${id} h3`, textOf(article.querySelector('h3')), title);
    const summary = textOf(article.querySelector('p.summary'));
    expectEqual(problems, `${id} p.summary`, summary, plain(project.summary));
    const tags = [...article.querySelectorAll('ul.tags > li')].map(textOf);
    const wanted = (project.tags ?? []).map(plain);
    expectEqual(problems, `${id} ul.tags`, tags.join(' | '), wanted.join(' | '));
    const open = article.querySelector('button.open');
    expectEqual(problems, `${id} button.open`, textOf(open), words.open);
    const zoom = article.querySelector('button.zoom');
    const soon = article.querySelector('p.soon');
    if (project.media?.length) {
      const name = fill(words.zoom, { title });
      expectEqual(
        problems,
        `${id} button.zoom[aria-label]`,
        zoom?.getAttribute('aria-label'),
        name,
      );
      if (soon) problems.push(`${id} : p.soon alors que le projet a des médias`);
    } else {
      expectEqual(problems, `${id} p.soon`, textOf(soon), words.soon);
      if (zoom) problems.push(`${id} : button.zoom alors que le projet n'a aucun média`);
    }
  }
  return problems;
}

/** `button.open` : saut vers Projets, fiche du projet, puis focus sur sa planète. */
async function openSheetProblems(site, id) {
  const data = await realData('fr');
  const { system, project } = projectOf(data, id);
  const name = plain(project.title);
  const button = articleOf(site, id).querySelector('button.open');
  if (!button) return [`${id} : button.open absent`];
  button.click();
  await waitFor(() => sheetOpen(site), 6000, `fiche de « ${name} » ouverte`);
  const problems = [];
  expectEqual(problems, 'location.hash', site.win.location.hash, `#projects/${id}`);
  expectEqual(problems, '#sTitle', textOf(site.doc.getElementById('sTitle')), name);
  const category = textOf(site.doc.getElementById('sCat'));
  expectEqual(problems, '#sCat', category, categoryOf(data.projects, system));
  if (!isZoomed(site)) problems.push('système du projet non zoomé (#sysLayout.zfocus)');
  await projectsRest(site);
  pressEscape(site);
  await waitFor(() => !sheetOpen(site), 3000, 'fiche fermée par Échap');
  const planet = planetOf(site, project);
  await waitFor(() => site.doc.activeElement === planet, 2000, 'focus sur la planète')
    .catch((error) => problems.push(
      `${error.message} (focus sur ${describe(site.doc.activeElement)})`,
    ));
  return [...problems, ...uncaught(site)];
}

const CONTENT_CASES = [
  'section#featured juste avant #dossier, trois projets dans l\'ordre de featured',
  'textes français du bloc (titre, résumés, étiquettes, boutons)',
  'bascule en anglais : textes anglais du bloc, aucun texte français visible',
  'aucune vidéo du bloc n\'est lue sans action',
  'console propre et aucune réponse 4xx avec le bloc affiché',
];

async function runContent(width) {
  const ctx = { group: GROUP, width, lang: 'fr', section: 'home' };
  const [structure, french, english, videos, clean] = CONTENT_CASES;
  await withSite(ctx, CONTENT_CASES, () => openFeaturedSite(width), async (site) => {
    await test(ctx, structure, () => structureProblems(site));
    await test(ctx, french, () => textProblems(site, 'fr'));
    await test({ ...ctx, lang: 'en' }, english, async () => {
      needBlock(site);
      await switchTo(site, 'en');
      await settle(site, 'home');
      return [...await textProblems(site, 'en'), ...await noForeignText(site, 'en')];
    });
    await test(ctx, videos, () => [...needBlock(site).querySelectorAll('video')]
      .filter((v) => !v.paused || v.autoplay)
      .map((v) => `${describe(v)} : lecture automatique`));
    await test(ctx, clean, () => {
      needBlock(site);
      return cleanProblems(site);
    });
  });
}

async function runOpen(width) {
  for (const id of IDS) {
    const ctx = { group: GROUP, width, lang: 'fr', section: 'home' };
    const name = `button.open de ${id} ouvre sa fiche comme un projet lié`;
    const open = () => openFeaturedSite(width, { reduce: true });
    await withSite(ctx, [name], open, async (site) => {
      await test(ctx, name, () => openSheetProblems(site, id));
    });
  }
}

const STATE_CASES = [
  'sans média : « Illustrations à venir », pas de button.zoom ; avec médias : button.zoom',
  'featured absent : pas de bloc (présent avec featured)',
];

async function runStates(width) {
  const ctx = { group: GROUP, width, lang: 'fr', section: 'home' };
  const [soon, absent] = STATE_CASES;
  const open = () => openFeaturedSite(width, { fetch: editedFetch({ media: MEDIA }) });
  await withSite(ctx, [soon], open, async (site) => {
    await test(ctx, soon, async () => {
      const problems = [];
      const data = await realData('fr');
      for (const id of IDS) {
        const article = articleOf(site, id);
        const zoom = article.querySelector('button.zoom');
        const later = article.querySelector('p.soon');
        if (MEDIA[id]) {
          const title = plain(projectOf(data, id).project.title);
          const name = fill(HOME_TEXTS.fr.zoom, { title });
          const label = zoom?.getAttribute('aria-label');
          expectEqual(problems, `${id} button.zoom[aria-label]`, label, name);
          if (later) problems.push(`${id} : p.soon avec des médias`);
        } else {
          expectEqual(problems, `${id} p.soon`, textOf(later), HOME_TEXTS.fr.soon);
          if (zoom) problems.push(`${id} : button.zoom sans média`);
        }
      }
      return [...problems, ...cleanProblems(site)];
    });
  });
  await test(ctx, absent, async () => {
    const present = await openFeaturedSite(width);
    try {
      needBlock(present);
    } finally {
      present.close();
    }
    const fetch = editedFetch({ edit: (data) => { delete data.projects.featured; } });
    const site = await openFeaturedSite(width, { fetch });
    try {
      const found = block(site);
      const problems = found && isVisible(found)
        ? ['section#featured affichée sans projects.featured']
        : [];
      return [...problems, ...cleanProblems(site)];
    } finally {
      site.close();
    }
  });
}

// ---------- Disposition et débordement ----------

/** Au-dessus de 55em : vedette à gauche, deux petits panneaux empilés à droite. */
function layoutProblems(site, width) {
  const boxes = IDS.map((id) => articleOf(site, id).getBoundingClientRect());
  const [star, first, second] = boxes;
  const at = (box) => `x ${box.left.toFixed(0)}, y ${box.top.toFixed(0)}, ` +
    `${box.width.toFixed(0)} × ${box.height.toFixed(0)}`;
  const problems = [];
  const fail = (text) => problems.push(
    `${text} (${IDS.map((id, i) => `${id} : ${at(boxes[i])}`).join(' ; ')})`,
  );
  if (width < WIDE_MIN) {
    const aligned = [first, second].every((box) => (
      Math.abs(box.left - star.left) <= TOLERANCE &&
      Math.abs(box.width - star.width) <= TOLERANCE
    ));
    if (!aligned) fail('trois panneaux de même colonne attendus');
    if (first.top < star.bottom - TOLERANCE || second.top < first.bottom - TOLERANCE)
      fail('panneaux non empilés dans l\'ordre');
    return problems;
  }
  if (first.left < star.right - TOLERANCE || second.left < star.right - TOLERANCE)
    fail('deux panneaux à droite de la vedette attendus');
  if (Math.abs(first.left - second.left) > TOLERANCE || second.top < first.bottom - TOLERANCE)
    fail('panneaux de droite non empilés');
  if (Math.abs(first.top - star.top) > TOLERANCE)
    fail('premier panneau pas aligné sur le haut de la vedette');
  // Deux colonnes égales (plan.md, A5) : la vedette l'emporte par sa hauteur.
  if ([first, second].some((b) => b.width > star.width + TOLERANCE || b.height >= star.height))
    fail('panneaux de droite pas plus petits que la vedette');
  return problems;
}

/** Page sans débordement, le bloc ayant été trouvé. */
function overflowOfBlock(site) {
  needBlock(site);
  return overflowProblems(site);
}

async function runWidth(width, textZoomed) {
  const ctx = { group: GROUP, width, lang: 'fr', section: 'home' };
  const shape = width >= WIDE_MIN
    ? 'une vedette à gauche et deux panneaux à droite'
    : 'trois panneaux empilés';
  const names = [
    `bloc à ${width} px : ${shape}`,
    `aucun débordement horizontal à ${width} px (fr, avec et sans média)`,
    `aucun débordement horizontal à ${width} px (en)`,
  ];
  if (textZoomed) names.push(`aucun débordement à ${width} px, texte à 200 %`);
  const open = () => openFeaturedSite(width, { fetch: editedFetch({ media: MEDIA }) });
  await withSite(ctx, names, open, async (site) => {
    await test(ctx, names[0], () => layoutProblems(site, width));
    await test(ctx, names[1], () => overflowOfBlock(site));
    await test({ ...ctx, lang: 'en' }, names[2], async () => {
      needBlock(site);
      await switchTo(site, 'en');
      await settle(site, 'home');
      return overflowOfBlock(site);
    });
    if (textZoomed)
      await test({ ...ctx, lang: 'en' }, names[3], async () => {
        needBlock(site);
        site.doc.documentElement.style.fontSize = '200%';
        await waitRelayout(site);
        return zoomedTextProblems(site);
      });
  });
}

const waitRelayout = (site) => new Promise((resolve) => site.win.setTimeout(resolve, 300));

/** Texte à 200 % : la page et le bloc tiennent dans la largeur. */
function zoomedTextProblems(site) {
  const root = site.doc.documentElement;
  const problems = [];
  if (root.scrollWidth > root.clientWidth)
    problems.push(`html : scrollWidth ${root.scrollWidth} > ${root.clientWidth}`);
  const featured = needBlock(site);
  for (const el of [featured, ...featured.querySelectorAll('*')]) {
    const box = el.getBoundingClientRect();
    if (box.width && (box.left < -TOLERANCE || box.right > root.clientWidth + TOLERANCE))
      problems.push(
        `${describe(el)} : de ${box.left.toFixed(0)} à ${box.right.toFixed(0)} px`,
      );
    if (problems.length > 6) break;
  }
  if (activeViews(site)[0]?.id !== 'home') problems.push('accueil quitté');
  return problems;
}

/**
 * Bloc « Projets phares » : contenu et ouverture de fiche à `mainWidth`, états sans média et
 * sans `featured`, disposition et débordement aux largeurs demandées, à 880, 881 et 2560 px.
 */
export async function runFeatured(widths, mainWidth) {
  await runContent(mainWidth);
  await runOpen(mainWidth);
  await runStates(mainWidth);
  for (const width of widths) await runWidth(width, ZOOMED_TEXT_WIDTHS.includes(width));
  for (const width of [...EDGE_WIDTHS, HUGE_WIDTH]) await runWidth(width, false);
}
