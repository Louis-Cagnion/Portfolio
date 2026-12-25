/* Sonde du groupe « Illustrations » (plan.md, « Projets phares et illustrations », A3) :
textes du contrat, médias d'essai légendés injectés dans les vraies données par un faux
`fetch`, fiche ouverte depuis le bloc de l'accueil, éléments de la section. */
import { click, describe, goTo, isVisible, waitFor } from './harness.js';
import {
  articleOf,
  editedFetch,
  film,
  IDS,
  nameOf,
  openFeaturedSite,
  picture,
  plain,
  projectOf,
  realData,
  textOf,
} from './featured-probe.js';
import { pressEscape, rest, sheetOpen } from './projects-probe.js';

export const GROUP = 'Illustrations';
export const TEXTS = {
  fr: {
    title: 'Illustrations',
    show: 'Montrer : {title}',
    choose: 'Choisir un média',
    zoom: 'Agrandir : {title}',
    imageMissing: 'Image indisponible',
    videoMissing: 'Vidéo indisponible',
  },
  en: {
    title: 'Illustrations',
    show: 'Show: {title}',
    choose: 'Choose a media',
    zoom: 'Enlarge: {title}',
  },
};
export const LABELS = { fr: 'Légende d\'essai', en: 'Test caption' };
const TOLERANCE = 1.5; // px

/** Image d'essai légendée de rang `n`. */
export const shot = (n) => ({ ...picture(n), rank: n + 1 });
/** Vidéo d'essai légendée de rang `n`. */
export const clip = (n) => ({ ...film(n), rank: n + 1 });
/** Image de proportions choisies (SVG en data:), pour juger le cadrage. */
export const shaped = (n, width, height) => ({
  type: 'image',
  src: 'data:image/svg+xml,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">` +
      '<rect width="100%" height="100%" fill="#c60"/></svg>',
  ),
  alt: `Image ${width} × ${height}`,
  rank: n + 1,
});
export const labelOf = (media, lang = 'fr') => `${LABELS[lang]} ${media.rank}`;
export const nameFor = (template, media, lang = 'fr') => TEXTS[lang][template]
  .replace('{title}', labelOf(media, lang));

/** Faux fetch : `media` = { id: [médias] } des projets phares, légendés selon la langue. */
export const captioned = (media) => editedFetch({
  media,
  edit: (data) => {
    for (const id of IDS)
      for (const item of projectOf(data, id).project.media)
        item.label = labelOf(item, data.meta.lang);
  },
});

/** Site amorcé sur l'accueil ; sans `media`, les vraies données. */
export const openIllusSite = (width, media, options = {}) => openFeaturedSite(width, {
  reduce: true,
  ...options,
  ...(media ? { fetch: captioned(media) } : {}),
});

export async function titleOf(id, lang = 'fr') {
  return plain(projectOf(await realData(lang), id).project.title);
}

const openerOf = (site, id) => {
  const button = articleOf(site, id).querySelector('button.open');
  if (!button) throw new Error(`button.open absent du projet « ${id} »`);
  return button;
};

/** Ouvre la fiche du projet phare `id` depuis l'accueil ; `how` : « clic » ou « clavier ». */
export async function openSheet(site, id, how) {
  await goTo(site, 'home');
  const button = openerOf(site, id);
  if (how) how(site, button);
  else click(site, button);
  await waitFor(() => sheetOpen(site), 6000, `fiche « ${id} » ouverte`);
  await rest(site);
}

export async function closeSheet(site) {
  pressEscape(site);
  await waitFor(() => !sheetOpen(site), 3000, 'fiche fermée par Échap');
  await rest(site);
}

export const section = (site) => site.doc.querySelector('#sheet section.illus');

/** Élément de la section, ou erreur qui le nomme. */
export function need(site, selector) {
  const root = section(site);
  if (!root) throw new Error('section.illus absente de la fiche');
  const found = root.querySelector(selector);
  if (!found) throw new Error(`.illus ${selector} absent`);
  return found;
}

export const bigShot = (site) => need(site, '.porthole > .glass > button.shot');
export const thumbs = (site) => [
  ...(section(site)?.querySelectorAll('.thumbs button.thumb') ?? []),
];

/** Vignette de rang `n`, ou erreur. */
export function thumb(site, n) {
  const found = thumbs(site)[n];
  if (!found) throw new Error(`button.thumb de rang ${n + 1} absent`);
  return found;
}

/** Attend l'image du grand hublot sur `media` (image d'attente pour une vidéo), chargée. */
export function waitShot(site, media) {
  const wanted = media.type === 'video' ? media.poster : media.src;
  const button = bigShot(site);
  button.scrollIntoView({ block: 'center' });
  return waitFor(
    () => {
      const img = bigShot(site).querySelector('img');
      const ready = img?.getAttribute('src')?.endsWith(wanted) &&
        img.complete && img.naturalWidth > 0 && img.getBoundingClientRect().width > 10;
      return ready ? img : null;
    },
    5000,
    `grand hublot sur « ${wanted.slice(0, 60)} »`,
    () => String(bigShot(site).querySelector('img')?.getAttribute('src')).slice(0, 60),
  );
}

/** Problèmes si le grand hublot, la légende ou la vignette pressée ne sont pas ceux de `n`. */
export async function shownProblems(site, media, n, lang = 'fr') {
  const item = media[n];
  const problems = [];
  try {
    await waitShot(site, item);
  } catch (error) {
    return [`média ${n + 1} : ${error.message}`];
  }
  const check = (what, got, wanted) => {
    if (got !== wanted)
      problems.push(`média ${n + 1}, ${what} : « ${got} » au lieu de « ${wanted} »`);
  };
  const button = bigShot(site);
  check('nom du hublot', nameOf(button), nameFor('zoom', item, lang));
  check('p.legend', textOf(need(site, 'p.legend')), labelOf(item, lang));
  const play = button.querySelector('.play');
  if (item.type === 'video' && !isVisible(play)) problems.push(`vidéo ${n + 1} sans .play`);
  if (item.type === 'image' && isVisible(play)) problems.push(`image ${n + 1} avec .play`);
  if (media.length > 1) {
    const pressed = thumbs(site).map((each) => each.getAttribute('aria-pressed'));
    const wanted = media.map((_, k) => String(k === n));
    check('aria-pressed', pressed.join(), wanted.join());
  }
  return problems;
}

/** Rectangle réellement peint par l'image, selon `object-fit` (centrée). */
function paintedRect(win, img) {
  const box = img.getBoundingClientRect();
  const style = win.getComputedStyle(img);
  const [left, right, top, bottom] = ['Left', 'Right', 'Top', 'Bottom'].map(
    (side) => parseFloat(style[`padding${side}`]) + parseFloat(style[`border${side}Width`]),
  );
  const width = box.width - left - right;
  const height = box.height - top - bottom;
  const scales = [width / img.naturalWidth, height / img.naturalHeight];
  const fit = {
    contain: () => Math.min(...scales),
    cover: () => Math.max(...scales),
    none: () => 1,
    'scale-down': () => Math.min(1, ...scales),
  }[style.objectFit];
  const w = fit ? img.naturalWidth * fit() : width;
  const h = fit ? img.naturalHeight * fit() : height;
  const x = box.left + left + (width - w) / 2;
  const y = box.top + top + (height - h) / 2;
  return { left: x, top: y, right: x + w, bottom: y + h, width: w, height: h };
}

const inside = (a, b) => a.left >= b.left - TOLERANCE && a.top >= b.top - TOLERANCE &&
  a.right <= b.right + TOLERANCE && a.bottom <= b.bottom + TOLERANCE;
const radius = (win, el) => parseFloat(win.getComputedStyle(el).borderTopLeftRadius);
const size = (r) => `${r.width.toFixed(0)} × ${r.height.toFixed(0)}`;

/** « Chaque image tient entière dans son hublot et en épouse l'arrondi, sans barre ». */
export function fitProblems(site, img) {
  const { win } = site;
  const glass = need(site, '.porthole > .glass');
  const frame = glass.getBoundingClientRect();
  const painted = paintedRect(win, img);
  const problems = [];
  const natural = img.naturalWidth / img.naturalHeight;
  if (Math.abs(painted.width - painted.height * natural) > TOLERANCE * 2)
    problems.push(`image déformée : ${size(painted)} pour un rapport ${natural.toFixed(2)}`);
  if (!inside(painted, img.getBoundingClientRect()) || !inside(painted, frame))
    problems.push(`image rognée : ${size(painted)} dans un hublot de ${size(frame)}`);
  for (const el of [glass, ...glass.querySelectorAll('*')]) {
    const style = win.getComputedStyle(el);
    const scrolls = [
      [style.overflowX, el.scrollWidth - el.clientWidth],
      [style.overflowY, el.scrollHeight - el.clientHeight],
    ].some(([mode, extra]) => mode === 'scroll' || (mode === 'auto' && extra > 1));
    if (scrolls) problems.push(`barre de défilement sur ${describe(el)}`);
  }
  const fills = inside(frame, painted) && radius(win, glass) > 0 &&
    win.getComputedStyle(glass).overflow !== 'visible';
  const ownCorners = radius(win, img) > 0 && inside(img.getBoundingClientRect(), painted);
  if (!fills && !ownCorners)
    problems.push(`arrondi non épousé : image ${size(painted)}, hublot ${size(frame)}`);
  return problems;
}
