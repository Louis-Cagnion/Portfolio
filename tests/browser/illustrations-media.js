/* Groupe « Illustrations », suite (plan.md, puce A4 et restrictions de la section) : vidéos,
clavier seul, mouvement réduit, média introuvable ou illisible, aucun défilement
horizontal de 320 à 2560 px et à 200 % de texte. */
import { click, describe, isVisible, waitFor } from './harness.js';
import { overflowProblems } from './checks.js';
import { applyReducedRules } from './featured-lightbox.js';
import {
  activateByKeyboard,
  buttonNamed,
  clickAt,
  dialogOf,
  escape,
  focusProblem,
  needButton,
  shownMedia,
  sleep,
  textOf,
  VIEWER_TEXTS,
  waitClosed,
  waitMedia,
  waitOpen,
} from './featured-probe.js';
import { sheetOpen } from './projects-probe.js';
import {
  bigShot,
  clip,
  GROUP,
  need,
  openSheet,
  section,
  shot,
  shownProblems,
  TEXTS,
  thumb,
  thumbs,
} from './illustrations-probe.js';
import { choose, illusCase } from './illustrations.js';

const VIEWER = VIEWER_TEXTS.fr;
const FILMS = [clip(0), shot(1), clip(2)];
const EIGHT = [0, 1, 2, 3, 4, 5, 6, 7].map((n) => (n === 3 ? clip(n) : shot(n)));
const HUGE_WIDTH = 2560;
const MOTION_WAIT = 30; // ms : laisse une transition démarrer
const BROKEN = 'tests/fixtures/valid-locale.json'; // présent, ni image ni vidéo
const ABSENT = 'assets/projects/portfolio/absent.webp';

// ---------- A4 ----------

/** Ouvre la fiche puis l'agrandissement sur le média choisi. */
async function openViewer(site) {
  await openSheet(site, 'devpedia');
  const button = bigShot(site);
  button.focus();
  button.click();
  await waitOpen(site);
}

/** La vidéo agrandie, lancée par le test comme le ferait le visiteur. */
async function playing(site, media) {
  const video = await waitMedia(site, media);
  video.muted = true; // lecture sans geste réel admise par Chrome seulement sans le son
  await video.play();
  await waitFor(() => !video.paused, 2000, 'vidéo en lecture');
  return video;
}

const stopped = (video, when) => waitFor(() => video.paused, 1500, `${when} : lecture arrêtée`)
  .then(() => [], (error) => [error.message]);

const playingProblems = (site) => [...site.doc.querySelectorAll('video, audio')]
  .filter((each) => !each.paused || each.autoplay)
  .map((each) => `${describe(each)} : lecture sans action du visiteur`);

async function idleProblems(site) {
  await openSheet(site, 'devpedia');
  need(site, 'button.shot');
  await sleep(600);
  const problems = playingProblems(site);
  bigShot(site).click();
  await waitOpen(site);
  const video = await waitMedia(site, FILMS[0]);
  await sleep(600);
  if (!video.controls) problems.push('video sans controls (commandes natives)');
  return [...problems, ...playingProblems(site)];
}

async function changeProblems(site) {
  await openViewer(site);
  const video = await playing(site, FILMS[0]);
  needButton(site, VIEWER.next).click();
  await waitMedia(site, FILMS[1]);
  return stopped(video, 'changement de média');
}

async function closeProblems(site) {
  await openSheet(site, 'devpedia');
  const problems = [];
  for (const [how, close] of [
    ['« Fermer »', () => needButton(site, VIEWER.close).click()],
    ['Échap', () => escape(site)],
    ['clic hors du cadre', () => clickAt(site, dialogOf(site), 2, 2)],
  ]) {
    bigShot(site).click();
    await waitOpen(site);
    const video = await playing(site, FILMS[0]);
    close();
    await waitClosed(site);
    problems.push(...await stopped(video, how));
  }
  return problems;
}

async function noZoomProblems(site) {
  await openViewer(site);
  await waitMedia(site, FILMS[0]);
  await sleep(300);
  return [VIEWER.zoomIn, VIEWER.zoomOut]
    .filter((name) => buttonNamed(site, name) && isVisible(buttonNamed(site, name)))
    .map((name) => `« ${name} » visible sur une vidéo`);
}

// ---------- Clavier et mouvement ----------

async function keyboardProblems(site) {
  await openSheet(site, 'devpedia', activateByKeyboard);
  const problems = [];
  for (const button of [bigShot(site), ...thumbs(site)])
    if (button.tabIndex < 0) problems.push(`${describe(button)} hors de la tabulation`);
  activateByKeyboard(site, thumb(site, 2));
  problems.push(...await shownProblems(site, FILMS, 2));
  problems.push(...focusProblem(site, thumb(site, 2)));
  activateByKeyboard(site, bigShot(site));
  await waitOpen(site);
  await waitMedia(site, FILMS[2]);
  escape(site);
  await waitClosed(site);
  await sleep(100);
  if (!sheetOpen(site)) problems.push('Échap a aussi fermé la fiche');
  problems.push(...focusProblem(site, bigShot(site)));
  escape(site);
  await waitFor(() => !sheetOpen(site), 3000, 'fiche fermée par le second Échap');
  return problems;
}

async function motionProblems(site) {
  applyReducedRules(site.doc);
  await openSheet(site, 'devpedia');
  // Les feuilles chargées à la demande reçoivent aussi le mouvement réduit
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
  click(site, thumb(site, 1));
  await look('changement de média');
  bigShot(site).click();
  await waitOpen(site);
  await look('ouverture');
  needButton(site, VIEWER.close).click();
  await look('fermeture');
  return problems;
}

// ---------- Secours ----------

async function fallbackProblems(site, media, message) {
  await openSheet(site, 'devpedia');
  const shows = () => textOf(bigShot(site)).includes(message);
  const wait = () => waitFor(
    shows,
    5000,
    `« ${message} » dans le grand hublot`,
    () => `hublot : « ${textOf(bigShot(site))} »`,
  );
  await wait();
  const described = site.doc.querySelector('.illus .shot').getAttribute('aria-describedby');
  const unheard = !textOf(site.doc.getElementById(described)).includes(message);
  const problems = await choose(site, media, 1);
  if (unheard) problems.push(`« ${message} » non lu : le bouton ne s'y réfère pas`);
  if (shows()) problems.push(`« ${message} » resté sur le média sain`);
  click(site, thumb(site, 0));
  await wait();
  if (!isVisible(site.doc.getElementById('close'))) problems.push('#close masqué');
  if (!textOf(site.doc.getElementById('sBody'))) problems.push('description vide');
  return problems;
}

const imageAt = (src) => ({ ...shot(0), src });
const posterAt = (poster) => ({ ...clip(0), poster });
const FALLBACKS = [
  ['image introuvable', imageAt(ABSENT), TEXTS.fr.imageMissing],
  ['image illisible', imageAt(BROKEN), TEXTS.fr.imageMissing],
  ['image d\'attente de vidéo introuvable', posterAt(ABSENT), TEXTS.fr.videoMissing],
  ['image d\'attente de vidéo illisible', posterAt(BROKEN), TEXTS.fr.videoMissing],
];

// ---------- Débordement ----------

/** Fiche et section : pas de débordement de `#sheet`, rien de la section hors d'elle. */
function sheetProblems(site) {
  const sheet = site.doc.getElementById('sheet');
  const root = section(site);
  const problems = [];
  if (sheet.scrollWidth > sheet.clientWidth)
    problems.push(`#sheet : scrollWidth ${sheet.scrollWidth} > ${sheet.clientWidth}`);
  const limit = sheet.getBoundingClientRect();
  for (const el of [root, ...root.querySelectorAll('*')]) {
    const box = el.getBoundingClientRect();
    if (box.width && (box.left < limit.left - 1 || box.right > limit.right + 1))
      problems.push(`${describe(el)} hors de la fiche`);
    if (problems.length > 6) break;
  }
  return problems;
}

/** Texte à 200 % : la page et la fiche tiennent dans la largeur, sans toute la page. */
function zoomedProblems(site) {
  const root = site.doc.documentElement;
  const problems = [];
  if (root.scrollWidth > root.clientWidth)
    problems.push(`html : scrollWidth ${root.scrollWidth} > ${root.clientWidth}`);
  return [...problems, ...sheetProblems(site)];
}

async function overflowCase(site) {
  await openSheet(site, 'devpedia');
  need(site, '.thumbs');
  const found = thumbs(site).length;
  const problems = found === EIGHT.length ? [] : [`${found} vignettes au lieu de 8`];
  problems.push(...overflowProblems(site), ...sheetProblems(site));
  site.doc.documentElement.style.fontSize = '200%';
  await sleep(300);
  // Le banc ne déplace pas les @media en em : la barre d'onglets déborderait à tort.
  problems.push(...zoomedProblems(site).map((each) => `texte à 200 % : ${each}`));
  return problems;
}

const CASES = [
  ['A4 : vidéo jamais lue sans action, commandes natives', idleProblems],
  ['A4 : la lecture s\'arrête au changement de média', changeProblems],
  ['A4 : la lecture s\'arrête à la fermeture', closeProblems],
  ['A4 : pas de zoom sur une vidéo', noZoomProblems],
  ['clavier seul : ouvrir, changer de média, fermer', keyboardProblems],
  ['mouvement réduit : aucun mouvement', motionProblems],
];

/** A4, clavier, mouvement et pannes à `mainWidth` ; débordement aux largeurs et 2560 px. */
export async function runIllustrationsMedia(widths, mainWidth) {
  const ctx = { group: GROUP, width: mainWidth, lang: 'fr', section: 'projects' };
  for (const [name, run] of CASES) await illusCase(ctx, name, { devpedia: FILMS }, run);
  for (const [label, bad, message] of FALLBACKS) {
    const media = [bad, shot(1)];
    await illusCase(
      ctx,
      `${label} : « ${message} » à sa place, le reste de la fiche utilisable`,
      { devpedia: media },
      (site) => fallbackProblems(site, media, message),
    );
  }
  for (const width of [...widths, HUGE_WIDTH])
    await illusCase(
      { ...ctx, width },
      `huit médias à ${width} px : aucun défilement horizontal, texte à 200 % compris`,
      { devpedia: EIGHT },
      overflowCase,
    );
}
