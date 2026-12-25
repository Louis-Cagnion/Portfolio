/* Groupe « Vitrine », agrandissement des médias (plan.md, A2, A4 et restrictions). Contrat
fixé par le moniteur : `js/ui/lightbox.js`, openLightbox(win, media, start, caption, texts) ;
`dialog.lightbox`, écran `.lightbox-stage` avec `img` ou `video[controls]` sans autoplay,
boutons nommés par `texts`, compteur `.lightbox-count`, repli `p[role="alert"]` ; pas de
flèches avec un seul média, pas de zoom sur une vidéo. Ouvert depuis le bloc (médias d'essai
injectés dans les données) et, pour les replis, directement par le module. */
import { describe, isVisible, ROOT, settle, waitFor } from './harness.js';
import { overflowProblems } from './checks.js';
import { skip, test } from './runner.js';
import {
  activateByKeyboard,
  buttonNamed,
  cleanProblems,
  clickAt,
  countText,
  dialogOf,
  drag,
  editedFetch,
  escape,
  fill,
  film,
  focused,
  focusProblem,
  GROUP,
  IDS,
  isOpen,
  key,
  nameOf,
  needBlock,
  needButton,
  openFeaturedSite,
  picture,
  plain,
  projectOf,
  realData,
  shownMedia,
  sleep,
  stageOf,
  swipe,
  textOf,
  uncaught,
  VIEWER_TEXTS,
  waitClosed,
  waitMedia,
  waitOpen,
  wheel,
  zoomButton,
} from './featured-probe.js';

const TEXTS = VIEWER_TEXTS.fr;
const MIXED = [picture(0), film(0), picture(1)];
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => (n === 3 ? film(n) : picture(n)));
const WHEEL_IN = -600;
const POINT = 0.35; // point visé par la molette, en part de l'image
const ANCHOR_SLACK = 0.03;
const MOTION_WAIT = 30; // ms : laisse une transition démarrer

const position = (current, total) => fill(TEXTS.position, { current, total });
const centre = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 });

/** Site dont Devpedia porte `media`, et les autres projets phares aucun. */
const siteWith = (width, media, options = {}) => openFeaturedSite(width, {
  ...options,
  fetch: editedFetch({ media: { devpedia: media } }),
});

/** Ouvre depuis le bloc, par le clic sur le média ; rend le dialogue. */
async function openFromBlock(site, media, how = 'clic') {
  const button = zoomButton(site, 'devpedia');
  button.scrollIntoView({ block: 'center' });
  if (how === 'clavier') activateByKeyboard(site, button);
  else {
    button.focus();
    button.click();
  }
  const dialog = await waitOpen(site);
  await waitMedia(site, media[0]);
  return dialog;
}

/** Un cas sur un site neuf dont Devpedia porte `media`. */
async function lightboxCase(ctx, name, media, run, options) {
  await test(ctx, name, async () => {
    const site = await siteWith(ctx.width, media, options);
    try {
      return [...await run(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Problème si l'écran ne montre pas le média de rang `n` et le compteur correspondant. */
async function atProblems(site, media, n, how) {
  try {
    await waitMedia(site, media[n]);
  } catch (error) {
    return [`${how} : ${error.message}`];
  }
  if (media.length === 1) return [];
  const wanted = position(n + 1, media.length);
  return countText(site) === wanted
    ? []
    : [`${how} : .lightbox-count « ${countText(site)} » au lieu de « ${wanted} »`];
}

// ---------- A2 : ouverture et cadre ----------

async function openingProblems(site) {
  const dialog = await openFromBlock(site, MIXED);
  const problems = [];
  if (!dialog.matches(':modal')) problems.push('dialog.lightbox non modal');
  const media = shownMedia(site);
  if (media.getAttribute('alt') !== MIXED[0].alt)
    problems.push(`img[alt] « ${media.getAttribute('alt')} » au lieu de « ${MIXED[0].alt} »`);
  const title = plain(projectOf(await realData('fr'), 'devpedia').project.title);
  const labelled = dialog.getAttribute('aria-labelledby');
  const name = dialog.getAttribute('aria-label') ||
    textOf(labelled && site.doc.getElementById(labelled));
  if (!name.includes(title))
    problems.push(`nom du dialogue « ${name} » sans le titre « ${title} »`);
  if (!dialog.contains(site.doc.activeElement)) problems.push('focus hors du dialogue');
  problems.push(...await atProblems(site, MIXED, 0, 'ouverture'));
  return problems;
}

/** Opacité d'une couleur calculée (rgb, rgba, color(srgb … / a), transparent). */
function alphaOf(color) {
  if (color === 'transparent') return 0;
  const slash = /\/\s*([\d.]+)(%?)\s*\)/.exec(color);
  if (slash) return Number(slash[1]) / (slash[2] ? 100 : 1);
  const legacy = /^rgba\([^,]+,[^,]+,[^,]+,\s*([\d.]+)\)/.exec(color);
  return legacy ? Number(legacy[1]) : 1;
}

/** « télé au cadre du hublot, page assombrie visible derrière (jamais un plein écran) ». */
async function backdropProblems(site) {
  const dialog = await openFromBlock(site, MIXED);
  const { win, doc } = site;
  const view = { width: doc.documentElement.clientWidth, height: win.innerHeight };
  const problems = [];
  const stage = stageOf(site).getBoundingClientRect();
  if (stage.left <= 0 || stage.top <= 0 ||
    stage.right >= view.width || stage.bottom >= view.height)
    problems.push(
      `écran de ${stage.left.toFixed(0)},${stage.top.toFixed(0)} à ` +
        `${stage.right.toFixed(0)},${stage.bottom.toFixed(0)} : aucun cadre autour`,
    );
  const box = dialog.getBoundingClientRect();
  const covers = box.width >= view.width && box.height >= view.height;
  const own = win.getComputedStyle(dialog);
  const behind = win.getComputedStyle(dialog, '::backdrop');
  const shade = [behind, ...(covers ? [own] : [])];
  if (shade.some((s) => alphaOf(s.backgroundColor) >= 1))
    problems.push(`fond opaque : ${shade.map((s) => s.backgroundColor).join(' / ')}`);
  if (!shade.some((s) => alphaOf(s.backgroundColor) > 0 || s.backgroundImage !== 'none'))
    problems.push('page non assombrie derrière le dialogue');
  if (!isVisible(doc.getElementById('home'))) problems.push('la page derrière est masquée');
  return problems;
}

// ---------- A2 : suite des médias ----------

async function stepProblems(site, forward, backward, how) {
  await openFromBlock(site, MIXED);
  const problems = [];
  for (const [move, at] of [[forward, 1], [forward, 2], [backward, 1], [backward, 0]]) {
    await move();
    problems.push(...await atProblems(site, MIXED, at, how));
    if (problems.length) break;
  }
  return problems;
}

const buttonSteps = (site) => stepProblems(
  site,
  () => needButton(site, TEXTS.next).click(),
  () => needButton(site, TEXTS.previous).click(),
  'boutons',
);

const arrowSteps = (site) => {
  const press = (name) => () => key(site, needButton(site, TEXTS.close), name);
  return stepProblems(site, press('ArrowRight'), press('ArrowLeft'), 'flèches du clavier');
};

const swipeSteps = (site) => {
  const flick = (dir) => () => swipe(site, shownMedia(site), dir);
  return stepProblems(site, flick(-1), flick(1), 'balayage');
};

// ---------- A2 : zoom et déplacement ----------

const zoomPoint = (box) => ({
  x: box.left + box.width * POINT,
  y: box.top + box.height * POINT,
});

async function wheelProblems(site) {
  await openFromBlock(site, MIXED);
  const img = shownMedia(site);
  const before = img.getBoundingClientRect();
  const at = zoomPoint(before);
  const event = wheel(site, img, at.x, at.y, WHEEL_IN);
  const problems = event.defaultPrevented ? [] : ['molette : la page peut défiler'];
  await waitFor(
    () => img.getBoundingClientRect().width > before.width * 1.5,
    1500,
    'image agrandie à la molette',
    () => `largeur ${img.getBoundingClientRect().width.toFixed(0)} px`,
  );
  await sleep(300);
  const after = img.getBoundingClientRect();
  const screen = stageOf(site).getBoundingClientRect();
  for (const [axis, size, start, goal] of [
    ['horizontal', 'width', 'left', at.x],
    ['vertical', 'height', 'top', at.y],
  ]) {
    if (after[size] <= screen[size]) continue; // image plus petite que l'écran : centrée
    const part = (goal - after[start]) / after[size];
    if (Math.abs(part - POINT) > ANCHOR_SLACK)
      problems.push(
        `axe ${axis} : le point sous le pointeur était à ${POINT} de l'image, il est à ` +
          `${part.toFixed(2)} : zoom pas vers le pointeur`,
      );
  }
  return problems;
}

async function dragProblems(site) {
  await openFromBlock(site, MIXED);
  const img = shownMedia(site);
  const start = img.getBoundingClientRect();
  const middle = centre(stageOf(site).getBoundingClientRect());
  wheel(site, img, middle.x, middle.y, WHEEL_IN);
  await waitFor(
    () => img.getBoundingClientRect().width > start.width * 1.5,
    1500,
    'image agrandie avant le glissement',
  );
  await sleep(300);
  const before = img.getBoundingClientRect();
  drag(site, img, middle, { x: middle.x - 40, y: middle.y - 30 });
  await sleep(300);
  const after = img.getBoundingClientRect();
  const moved = { x: after.left - before.left, y: after.top - before.top };
  const problems = [];
  if (moved.x > -20 || moved.y > -20)
    problems.push(
      `glissement de -40, -30 px : image déplacée de ${moved.x.toFixed(0)}, ` +
        `${moved.y.toFixed(0)} px`,
    );
  problems.push(...await atProblems(site, MIXED, 0, 'glissement sur image zoomée'));
  return problems;
}

async function zoomButtonProblems(site) {
  await openFromBlock(site, MIXED);
  const img = shownMedia(site);
  const width = () => img.getBoundingClientRect().width;
  const fitted = width();
  needButton(site, TEXTS.zoomIn).click();
  await waitFor(() => width() > fitted * 1.1, 1500, `« ${TEXTS.zoomIn} » agrandit l'image`);
  await sleep(300);
  needButton(site, TEXTS.zoomOut).click();
  await waitFor(
    () => Math.abs(width() - fitted) <= 1,
    1500,
    `« ${TEXTS.zoomOut} » revient à l'image ajustée`,
  );
  return [];
}

// ---------- A2 : fermeture ----------

/** Ferme par `close` puis vérifie le focus rendu au média d'origine et la réouverture. */
async function closingProblems(site, close) {
  await openFromBlock(site, MIXED);
  const opener = zoomButton(site, 'devpedia');
  await close();
  await waitClosed(site);
  await sleep(100);
  const problems = focusProblem(site, opener);
  await openFromBlock(site, MIXED);
  return problems;
}

const byEscape = (site) => closingProblems(site, () => escape(site));
const byButton = (site) => closingProblems(
  site,
  () => needButton(site, TEXTS.close).click(),
);
const byOutside = (site) => closingProblems(
  site,
  () => clickAt(site, dialogOf(site), 2, 2),
);

async function insideProblems(site) {
  await openFromBlock(site, MIXED);
  const stage = stageOf(site);
  const at = centre(stage.getBoundingClientRect());
  clickAt(site, shownMedia(site), at.x, at.y);
  const count = dialogOf(site).querySelector('.lightbox-count');
  const spot = centre(count.getBoundingClientRect());
  clickAt(site, count, spot.x, spot.y);
  await sleep(200);
  return isOpen(site) ? [] : ['un clic dans le cadre ferme le dialogue'];
}

// ---------- Cas particuliers ----------

async function keyboardProblems(site) {
  const problems = [];
  const dialog = await openFromBlock(site, MIXED, 'clavier');
  if (!dialog.contains(site.doc.activeElement)) problems.push('focus hors du dialogue');
  if (!dialog.matches(':modal')) problems.push('dialogue non modal : Tab sort dans la page');
  for (const name of [TEXTS.close, TEXTS.previous, TEXTS.next, TEXTS.zoomIn, TEXTS.zoomOut])
    if (needButton(site, name).tabIndex < 0)
      problems.push(`« ${name} » hors de la tabulation`);
  key(site, focused(site), 'ArrowRight');
  problems.push(...await atProblems(site, MIXED, 1, 'flèche droite au clavier'));
  activateByKeyboard(site, needButton(site, TEXTS.next));
  problems.push(...await atProblems(site, MIXED, 2, 'Entrée sur « Média suivant »'));
  escape(site);
  await waitClosed(site);
  await sleep(100);
  return [...problems, ...focusProblem(site, zoomButton(site, 'devpedia'))];
}

/** Applique aux feuilles du site le mouvement réduit, que le banc ne règle pas. */
export function applyReducedRules(doc) {
  const walk = (rules) => {
    for (const rule of rules) {
      const query = /prefers-reduced-motion:\s*(reduce|no-preference)/
        .exec(rule.media?.mediaText ?? '');
      if (query) rule.media.mediaText = query[1] === 'reduce' ? 'all' : 'not all';
      if (rule.cssRules) walk(rule.cssRules);
    }
  };
  // Les feuilles d'une autre origine (polices) ne se lisent pas
  for (const sheet of doc.styleSheets)
    if (!sheet.href || sheet.href.startsWith(ROOT)) walk(sheet.cssRules);
}

async function motionProblems(site) {
  await openFromBlock(site, MIXED); // charge les feuilles de l'agrandissement
  needButton(site, TEXTS.close).click();
  await waitClosed(site);
  applyReducedRules(site.doc);
  await sleep(500);
  const problems = [];
  const look = async (when) => {
    await sleep(MOTION_WAIT);
    const running = site.doc.getAnimations().filter((a) => a.playState === 'running' &&
      a.effect?.getComputedTiming().duration > 1);
    if (running.length)
      problems.push(`${when} : ${running.length} animation(s) sous mouvement réduit`);
  };
  zoomButton(site, 'devpedia').click();
  await waitOpen(site);
  await look('ouverture');
  needButton(site, TEXTS.next).click();
  await look('changement de média');
  needButton(site, TEXTS.close).click();
  await look('fermeture');
  return problems;
}

async function singleProblems(site) {
  const media = [picture(0)];
  await openFromBlock(site, media);
  const problems = [];
  for (const name of [TEXTS.previous, TEXTS.next]) {
    const button = buttonNamed(site, name);
    if (button && isVisible(button)) problems.push(`« ${name} » affiché avec un seul média`);
  }
  const count = dialogOf(site).querySelector('.lightbox-count');
  if (count && isVisible(count) && textOf(count))
    problems.push(`compteur « ${textOf(count)} » avec un seul média`);
  key(site, needButton(site, TEXTS.close), 'ArrowRight');
  swipe(site, shownMedia(site), -1);
  await sleep(300);
  return [...problems, ...await atProblems(site, media, 0, 'un seul média')];
}

/** Dialogue ouvert : ni la page ni le dialogue ne défilent en largeur. */
function dialogOverflow(site) {
  const dialog = dialogOf(site);
  const problems = overflowProblems(site);
  if (dialog.scrollWidth > dialog.clientWidth)
    problems.push(`dialog : scrollWidth ${dialog.scrollWidth} > ${dialog.clientWidth}`);
  return problems;
}

/**
 * Texte à 200 % : seul le dialogue est jugé, la barre d'onglets déborde déjà hors de lui
 * (README, groupe `plafonnement`).
 */
function zoomedDialogOverflow(site) {
  const dialog = dialogOf(site);
  const limit = site.doc.documentElement.clientWidth;
  const problems = dialog.scrollWidth > dialog.clientWidth
    ? [`dialog : scrollWidth ${dialog.scrollWidth} > ${dialog.clientWidth}`]
    : [];
  for (const el of [dialog, ...dialog.querySelectorAll('button, p, .lightbox-stage')]) {
    const box = el.getBoundingClientRect();
    if (isVisible(el) && (box.left < -1 || box.right > limit + 1))
      problems.push(
        `${describe(el)} : de ${box.left.toFixed(0)} à ${box.right.toFixed(0)} px`,
      );
  }
  return problems.slice(0, 6);
}

async function eightProblems(site) {
  await openFromBlock(site, EIGHT);
  const problems = dialogOverflow(site);
  for (let n = 1; n < EIGHT.length && problems.length < 3; n++) {
    needButton(site, TEXTS.next).click();
    problems.push(...await atProblems(site, EIGHT, n, `média ${n + 1} sur 8`));
    problems.push(...dialogOverflow(site));
  }
  site.doc.documentElement.style.fontSize = '200%';
  site.win.dispatchEvent(new site.win.Event('resize'));
  await sleep(400);
  problems.push(...zoomedDialogOverflow(site).map((each) => `texte à 200 % : ${each}`));
  return problems;
}

async function englishProblems(site) {
  const words = VIEWER_TEXTS.en;
  await openFromBlock(site, MIXED);
  const names = [...dialogOf(site).querySelectorAll('button')].map(nameOf);
  const wanted = ['close', 'zoomIn', 'zoomOut', 'previous', 'next'].map((k) => words[k]);
  const problems = wanted.filter((name) => !names.includes(name))
    .map((name) => `bouton « ${name} » absent (boutons : ${names.join(', ')})`);
  const count = fill(words.position, { current: 1, total: MIXED.length });
  if (countText(site) !== count)
    problems.push(`.lightbox-count « ${countText(site)} » au lieu de « ${count} »`);
  return problems;
}

// ---------- A4 : vidéos ----------

const FILMS = [film(0), picture(0), film(1)];

/** La vidéo montrée, lancée par le test comme le ferait le visiteur. */
async function playing(site, media) {
  const video = await waitMedia(site, media);
  video.muted = true; // lecture sans geste réel admise par Chrome seulement sans le son
  await video.play();
  await waitFor(() => !video.paused, 2000, 'vidéo en lecture');
  return video;
}

const stopped = (video, when) => waitFor(() => video.paused, 1500, `${when} : lecture arrêtée`)
  .then(() => [], (error) => [error.message]);

async function idleVideoProblems(site) {
  await openFromBlock(site, FILMS);
  const video = shownMedia(site);
  await sleep(600);
  const problems = [];
  if (!video.controls) problems.push('video sans controls (commandes natives)');
  if (video.autoplay || video.hasAttribute('autoplay')) problems.push('video[autoplay]');
  if (!video.paused || video.currentTime > 0) problems.push('lecture sans action du visiteur');
  for (const each of site.doc.querySelectorAll('video'))
    if (each !== video && !each.paused) problems.push('une autre vidéo de la page est lue');
  return problems;
}

async function videoChangeProblems(site) {
  await openFromBlock(site, FILMS);
  const video = await playing(site, FILMS[0]);
  needButton(site, TEXTS.next).click();
  await waitMedia(site, FILMS[1]);
  const problems = await stopped(video, 'passage à une image');
  key(site, needButton(site, TEXTS.close), 'ArrowRight');
  const second = await playing(site, FILMS[2]);
  swipe(site, second, 1);
  await waitMedia(site, FILMS[1]);
  return [...problems, ...await stopped(second, 'balayage')];
}

async function videoCloseProblems(site) {
  const problems = [];
  for (const [how, close] of [
    ['« Fermer »', () => needButton(site, TEXTS.close).click()],
    ['Échap', () => escape(site)],
    ['clic hors du cadre', () => clickAt(site, dialogOf(site), 2, 2)],
  ]) {
    await openFromBlock(site, FILMS);
    const video = await playing(site, FILMS[0]);
    await close();
    await waitClosed(site);
    problems.push(...await stopped(video, how));
  }
  return problems;
}

async function videoZoomProblems(site) {
  await openFromBlock(site, FILMS);
  const video = shownMedia(site);
  await sleep(300);
  const problems = [TEXTS.zoomIn, TEXTS.zoomOut]
    .filter((name) => buttonNamed(site, name) && isVisible(buttonNamed(site, name)))
    .map((name) => `« ${name} » visible sur une vidéo`);
  const before = video.getBoundingClientRect();
  const at = centre(before);
  wheel(site, video, at.x, at.y, WHEEL_IN);
  key(site, needButton(site, TEXTS.close), '+');
  await sleep(300);
  const after = video.getBoundingClientRect();
  if (Math.abs(after.width - before.width) > 1 || Math.abs(after.left - before.left) > 1)
    problems.push(`vidéo zoomée : ${before.width.toFixed(0)} px puis ` +
      `${after.width.toFixed(0)} px de large`);
  needButton(site, TEXTS.next).click();
  await waitMedia(site, FILMS[1]);
  for (const name of [TEXTS.zoomIn, TEXTS.zoomOut]) needButton(site, name);
  return problems;
}

// ---------- Replis : module direct ----------

/** Module js/ui/lightbox.js chargé dans le cadre du site, ou erreur qui dit ce qui manque. */
async function lightboxModule(site) {
  const url = new URL('js/ui/lightbox.js', ROOT).href;
  const script = site.doc.createElement('script');
  script.type = 'module';
  script.textContent = `import(${JSON.stringify(url)}).then(
    (m) => { window.__lightbox = m; }, (e) => { window.__lightboxError = e; });`;
  site.doc.head.append(script);
  const { win } = site;
  await waitFor(() => win.__lightbox || win.__lightboxError, 5000, 'import de lightbox.js');
  if (win.__lightboxError)
    throw new Error(`js/ui/lightbox.js non chargé : ${win.__lightboxError.message}`);
  if (typeof win.__lightbox.openLightbox !== 'function')
    throw new Error('js/ui/lightbox.js n\'exporte pas openLightbox');
  return win.__lightbox;
}

/** Ouvre `media` au rang `start` par le module, depuis un bouton posé dans la page. */
async function openDirect(site, media, start, texts = TEXTS) {
  const { openLightbox } = await lightboxModule(site);
  const opener = site.doc.createElement('button');
  opener.textContent = 'origine';
  site.doc.getElementById('home').prepend(opener);
  opener.focus();
  openLightbox(site.win, media, start, 'Titre d\'essai', texts);
  await waitOpen(site);
  return opener;
}

async function moduleProblems(site) {
  const texts = Object.fromEntries(Object.keys(TEXTS).map((k) => [k, `essai ${k}`]));
  texts.position = 'essai {current}/{total}';
  const opener = await openDirect(site, MIXED, 2, texts);
  await waitMedia(site, MIXED[2]);
  const problems = [];
  for (const k of ['close', 'zoomIn', 'zoomOut', 'previous', 'next'])
    needButton(site, texts[k]);
  if (countText(site) !== 'essai 3/3')
    problems.push(`.lightbox-count « ${countText(site)} » au lieu de « essai 3/3 »`);
  needButton(site, texts.close).click();
  await waitClosed(site);
  await sleep(100);
  return [...problems, ...focusProblem(site, opener)];
}

const BROKEN = 'tests/fixtures/valid-locale.json'; // fichier présent, ni image ni vidéo
const ABSENT = 'assets/projects/portfolio/absent';

/** Média en panne au rang 0, image saine ensuite : message, puis le reste utilisable. */
async function fallbackProblems(site, bad, message) {
  const media = [bad, picture(1)];
  await openDirect(site, media, 0);
  const alertShown = () => [...dialogOf(site).querySelectorAll('p[role="alert"]')]
    .filter(isVisible).map(textOf);
  await waitFor(
    () => alertShown().join() === message,
    5000,
    `p[role="alert"] « ${message} » visible`,
    () => `alertes visibles : [${alertShown().join(', ')}]`,
  );
  const problems = [];
  needButton(site, TEXTS.next).click();
  problems.push(...await atProblems(site, media, 1, 'média sain après la panne'));
  if (alertShown().length) problems.push(`message « ${alertShown()} » resté affiché`);
  needButton(site, TEXTS.previous).click();
  await waitFor(() => alertShown().join() === message, 5000, 'message de retour');
  needButton(site, TEXTS.close).click();
  await waitClosed(site);
  return problems;
}

const imageAt = (src) => ({ type: 'image', src, alt: 'Image en panne' });
const videoAt = (src) => ({
  type: 'video',
  src,
  poster: picture(0).src,
  alt: 'Vidéo en panne',
});

// ---------- Propreté ----------

/** Chaque média réel des projets phares, puis les médias d'essai : console et réseau. */
async function cleanRunProblems(width) {
  const data = await realData('fr');
  const runs = [
    ['données réelles', () => openFeaturedSite(width), IDS.flatMap((id) => {
      const media = projectOf(data, id).project.media ?? [];
      return media.length ? [[id, media]] : [];
    })],
    ['médias d\'essai', () => siteWith(width, EIGHT), [['devpedia', EIGHT]]],
  ];
  const problems = [];
  for (const [label, open, projects] of runs) {
    const site = await open();
    try {
      needBlock(site);
      for (const [id, media] of projects) {
        zoomButton(site, id).click();
        await waitOpen(site);
        for (let n = 0; n < media.length; n++) {
          if (n > 0) needButton(site, TEXTS.next).click();
          await waitMedia(site, media[n]);
        }
        needButton(site, TEXTS.close).click();
        await waitClosed(site);
        await settle(site, 'home');
      }
      problems.push(...cleanProblems(site).map((each) => `${label} : ${each}`));
    } finally {
      site.close();
    }
  }
  return problems;
}

const CASES = [
  ['A2 : un clic sur un média l\'ouvre (dialogue modal, titre, compteur)', openingProblems],
  ['A2 : cadre de télé, page assombrie visible derrière', backdropProblems],
  ['A2 : défilement par les boutons, images et vidéo mélangées', buttonSteps],
  ['A2 : défilement par les flèches du clavier', arrowSteps],
  ['A2 : défilement par balayage', swipeSteps],
  ['A2 : la molette zoome vers le pointeur', wheelProblems],
  ['A2 : le glissement déplace l\'image zoomée', dragProblems],
  ['A2 : boutons Zoomer et Dézoomer', zoomButtonProblems],
  ['A2 : Échap ferme et rend le focus', byEscape],
  ['A2 : « Fermer » ferme et rend le focus', byButton],
  ['A2 : un clic hors du cadre ferme et rend le focus', byOutside],
  ['A2 : un clic dans le cadre ne ferme pas', insideProblems],
  ['clavier seul : ouvrir, changer de média, fermer', keyboardProblems],
  ['mouvement réduit : aucun mouvement', motionProblems],
  [
    'A4 : vidéo à l\'arrêt à l\'ouverture, commandes natives, sans autoplay',
    idleVideoProblems,
  ],
  ['A4 : la lecture s\'arrête au changement de média', videoChangeProblems],
  ['A4 : la lecture s\'arrête à la fermeture', videoCloseProblems],
  ['A4 : pas de zoom sur une vidéo', videoZoomProblems],
];

const FALLBACKS = [
  ['image introuvable', imageAt(`${ABSENT}.webp`), TEXTS.imageMissing],
  ['image illisible', imageAt(BROKEN), TEXTS.imageMissing],
  ['vidéo introuvable', videoAt(`${ABSENT}.mp4`), TEXTS.videoMissing],
  ['vidéo illisible', videoAt(BROKEN), TEXTS.videoMissing],
];

/** Un cas sur un site sans média injecté, pour le module appelé directement. */
async function directCase(ctx, name, run) {
  await test(ctx, name, async () => {
    const site = await openFeaturedSite(ctx.width);
    try {
      return [...await run(site), ...uncaught(site)];
    } finally {
      site.close();
    }
  });
}

/** Agrandissement à `mainWidth` ; débordement avec huit médias aux largeurs demandées. */
export async function runFeaturedLightbox(widths, mainWidth) {
  const ctx = { group: GROUP, width: mainWidth, lang: 'fr', section: 'home' };
  try {
    (await openFeaturedSite(mainWidth)).close();
  } catch (error) {
    skip(ctx, CASES.map(([name]) => name), `ouverture du site impossible (${error.message})`);
    return;
  }
  for (const [name, run] of CASES) await lightboxCase(ctx, name, mediaFor(name), run);
  await lightboxCase(
    ctx,
    'un seul média : ni flèches ni compteur',
    [picture(0)],
    singleProblems,
  );
  await lightboxCase(
    { ...ctx, lang: 'en' },
    'textes anglais de l\'agrandissement (ui.viewer)',
    MIXED,
    englishProblems,
    { lang: 'en' },
  );
  for (const width of widths)
    await lightboxCase(
      { ...ctx, width },
      `huit médias à ${width} px : parcours sans débordement, texte à 200 % compris`,
      EIGHT,
      eightProblems,
    );
  await directCase(ctx, 'openLightbox : textes reçus, rang de départ, focus', moduleProblems);
  for (const [label, bad, message] of FALLBACKS)
    await directCase(
      ctx,
      `${label} : « ${message} », le reste utilisable`,
      (site) => fallbackProblems(site, bad, message),
    );
  await test(ctx, 'console propre et aucune réponse 4xx pendant l\'agrandissement', () => (
    cleanRunProblems(mainWidth)
  ));
}

/** Médias du cas : les cas vidéo partent d'une vidéo, les autres d'une image. */
const mediaFor = (name) => (name.startsWith('A4') ? FILMS : MIXED);
