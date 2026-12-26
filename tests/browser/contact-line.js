/* Contact : ligne en clair des réseaux (variante A de docs/design/contact/).
Contrat : `#contact .record-wrap > ul.contact-line`, quatre `li > a` dans l'ordre de
`contact.channels` (adresse e-mail nue sans `target`, puis les noms en `target="_blank"` et
`rel="noopener"`) ; la bascule de langue garde la liste et le focus ; survol ou focus d'un
lien allume le sillon de même rang ; bouton `.rec-hint` affiché (<= 820 px, debout comme
couché) : ligne ni affichée ni focalisable ; sinon sous le message, même bord gauche, liens de
44 px, à 844 x 390 à gauche du disque, à 1280 x 800 entière à l'arrivée ; à l'arrivée titre et
disque au-dessus de la barre d'onglets ; aucun défilement horizontal de 320 à 2560 px ni à
200 % ; clavier et anneau de focus. */
import {
  describe,
  goTo,
  isVisible,
  makeStorage,
  openSite,
  settle,
  waitStatus,
  click,
} from './harness.js';
import { MIN_TARGET, overflowProblems } from './checks.js';
import {
  blurOn,
  collect,
  contactData,
  focusOn,
  isPhone,
  mailOf,
  openContact,
  parts,
  PHONE_MAX,
  sleep,
  textOf,
  TOLERANCE,
  underMessageProblems,
} from './contact-probe.js';
import { afterFit } from './fit-words.js';
import { switchTo } from './language.js';
import { skip, test } from './runner.js';
import { stubMotion } from './warp.js';

const GROUP = 'Contact (ligne)';
const LINE = '#contact .record-wrap > ul.contact-line';
const MAX_WIDTH = 2560;
const LANDSCAPE = { width: 844, height: 390 };
const SIDEWAYS = { width: 740, height: 360 }; // téléphone couché, sous le point de rupture
const DESKTOP = { width: 1280, height: 800 };
const ARRIVALS = [{ width: 320, height: 800 }, { width: 390, height: 844 }, LANDSCAPE];
const ZOOM_WIDTHS = [320, 390, 1280];
const LIGHT_MS = 30; // laisse le site réagir au focus ou au survol

const px = (n) => n.toFixed(0);
const linksOf = (site) => [...site.doc.querySelectorAll(`${LINE} > li > a`)];
const rectOf = (el) => el.getBoundingClientRect();
const consoleProblems = (site) => [
  ...site.uncaught.map((e) => `exception non rattrapée : ${e}`),
  ...site.logged,
];

/** Retient dans `site.logged` les erreurs et avertissements de la console du site. */
function watchConsole(site) {
  site.logged = [];
  for (const level of ['error', 'warn']) {
    const original = site.win.console[level].bind(site.win.console);
    site.win.console[level] = (...args) => {
      site.logged.push(`console.${level} : ${args.join(' ')}`);
      original(...args);
    };
  }
}

/** Ouvre Contact à `width` px (mouvement réduit), console surveillée dès l'arrivée. */
async function openNarrow(width) {
  const site = await openContact(width);
  watchConsole(site);
  return site;
}

/** Ouvre Contact dans une fenêtre de `width` x `height`, mouvement réel. */
async function openSized({ width, height }) {
  const site = await openSite({
    width,
    height,
    storage: makeStorage(),
    prepare: (opened) => {
      watchConsole(opened);
      stubMotion(opened, { reduce: false });
    },
  });
  try {
    await waitStatus(site, 'ready');
    await settle(site, 'home');
    await goTo(site, 'contact');
    await afterFit(site);
  } catch (error) {
    site.close();
    throw error;
  }
  return site;
}

/**
 * Cas qui ouvre son propre site, exige la ligne et ses quatre liens, joue `fn(site, parts)`,
 * puis ajoute les erreurs de console.
 */
function lineCase(ctx, name, open, fn) {
  return test(ctx, name, async () => {
    const site = await open();
    try {
      const count = linksOf(site).length;
      if (count !== 4) return [`${LINE} : ${count} lien(s) « li > a » au lieu de 4`];
      return [...(await fn(site, parts(site))), ...consoleProblems(site)];
    } finally {
      site.close();
    }
  });
}

const labelsOf = (contact) => contact.channels.map(
  (channel, k) => (k ? channel.name : mailOf(contact)),
);

// ---------- Structure, textes et attributs ----------

function structureProblems(site, contact) {
  const [problems, eq] = collect();
  const hidden = isPhone(site.win);
  const list = site.doc.querySelector(LINE);
  eq('éléments de la liste', [...list.children].map((c) => c.localName).join(), 'li,li,li,li');
  const labels = labelsOf(contact);
  linksOf(site).forEach((link, k) => {
    const n = k + 1;
    eq(`lien ${n} texte`, textOf(link), labels[k]);
    eq(`lien ${n} href`, link.getAttribute('href'), contact.channels[k].href);
    eq(`lien ${n} target`, link.getAttribute('target'), k ? '_blank' : null);
    if (k && !/\bnoopener\b/.test(link.getAttribute('rel') ?? ''))
      problems.push(`lien ${n} : rel sans noopener`);
    if (isVisible(link) === hidden)
      problems.push(`lien ${n} ${hidden ? 'visible' : 'masqué'}`);
  });
  return problems;
}

async function structureCases(ctx, size, lang) {
  const { width } = size;
  const contact = await contactData(lang);
  const name = 'ligne : ul de 4 li > a, ordre, adresse nue, noms, href, target, rel';
  const open = async () => {
    if (size.height) {
      const sized = await openSized(size);
      await switchTo(sized, lang);
      return sized;
    }
    const site = await openContact(width, { lang });
    watchConsole(site);
    return site;
  };
  await lineCase({ ...ctx, width, lang }, name, open, (site) => (
    structureProblems(site, contact)
  ));
}

async function languageCase(ctx, { width, height }) {
  const fr = await contactData('fr');
  const en = await contactData('en');
  const name = 'bascule de langue : même liste, mêmes liens, noms à jour, focus gardé';
  const open = () => (height ? openSized({ width, height }) : openNarrow(width));
  await lineCase({ ...ctx, width }, name, open, async (site) => {
    const problems = [];
    const list = site.doc.querySelector(LINE);
    const links = linksOf(site);
    focusOn(site, links[2]);
    for (const [lang, contact] of [['en', en], ['fr', fr]]) {
      await switchTo(site, lang);
      if (site.doc.querySelector(LINE) !== list) problems.push(`${lang} : liste recréée`);
      if (linksOf(site).some((link, k) => link !== links[k]))
        problems.push(`${lang} : liens recréés`);
      if (site.doc.activeElement !== links[2])
        problems.push(`${lang} : focus perdu (${describe(site.doc.activeElement)})`);
      problems.push(...structureProblems(site, contact));
    }
    return problems;
  });
}

// ---------- Sillons allumés ----------

/** Sillons et noms gravés allumés, comparés au seul rang `lit` (-1 : aucun). */
function litProblems(site, lit, when) {
  const { tracks, names } = parts(site);
  if (tracks.length !== 4 || names.length < 4) return ['sillons ou noms gravés absents'];
  const problems = [];
  for (let i = 0; i < 4; i++) {
    const on = i === lit;
    if (tracks[i].classList.contains('lit') !== on)
      problems.push(`${when} : sillon ${i + 1} ${on ? 'éteint' : 'allumé'}`);
    if (names[i].classList.contains('on') !== on)
      problems.push(`${when} : nom gravé ${i + 1} ${on ? 'éteint' : 'allumé'}`);
  }
  return problems;
}

/** Répond vrai à `(hover: hover)` : Chrome headless est sans survol. */
function stubHover(site) {
  const original = site.win.matchMedia.bind(site.win);
  site.win.matchMedia = (query) => original(
    /\(\s*hover\s*:\s*hover\s*\)/.test(query) ? 'all' : query,
  );
}

/** Événements d'entrée ou de sortie d'une souris sur `el`. */
function hover(site, el, entering) {
  const types = entering
    ? ['pointerover', 'pointerenter', 'mouseover', 'mouseenter']
    : ['pointerout', 'pointerleave', 'mouseout', 'mouseleave'];
  for (const type of types) {
    const Event = type.startsWith('pointer') ? site.win.PointerEvent : site.win.MouseEvent;
    const bubbles = !/(enter|leave)$/.test(type);
    el.dispatchEvent(new Event(type, { bubbles, pointerType: 'mouse' }));
  }
}

async function lightCases(ctx, { width, height }) {
  const openHover = async () => {
    const site = await openSite({ width, height, prepare: stubHover });
    watchConsole(site);
    try {
      await waitStatus(site, 'ready');
      await settle(site, 'home');
      await goTo(site, 'contact');
    } catch (error) {
      site.close();
      throw error;
    }
    return site;
  };
  const openPlain = () => (height ? openSized({ width, height }) : openNarrow(width));
  const gestures = [
    ['focus', openPlain, focusOn, blurOn],
    ['survol', openHover, (s, el) => hover(s, el, true), (s, el) => hover(s, el, false)],
  ];
  for (const [label, open, enter, leave] of gestures) {
    const name = `${label} d'un lien : sillon et nom de même rang allumés, éteints ensuite`;
    await lineCase({ ...ctx, width }, name, open, async (site) => {
      const problems = [];
      for (const [k, link] of linksOf(site).entries()) {
        enter(site, link);
        await sleep(LIGHT_MS);
        problems.push(...litProblems(site, k, `${label} du lien ${k + 1}`));
        leave(site, link);
        await sleep(LIGHT_MS);
        problems.push(...litProblems(site, -1, `${label} quitté, lien ${k + 1}`));
      }
      return problems;
    });
  }
}

// ---------- Clavier ----------

/** Toutes les règles de style d'une liste, règles imbriquées (@media) comprises. */
const styleRules = (rules) => [...rules].flatMap(
  (rule) => (rule.selectorText ? [rule] : styleRules(rule.cssRules ?? [])),
);

/** Règles d'une feuille ; aucune si elle vient d'une autre origine (illisible). */
const rulesOf = (sheet) => {
  try {
    return [...sheet.cssRules];
  } catch {
    return [];
  }
};

/**
 * Le lanceur headless n'a pas de focus visible : les règles `:focus-visible` du site sont
 * copiées avec la classe `.kbd` à la place.
 */
function simulateFocusVisible(site) {
  const copies = [...site.doc.styleSheets]
    .flatMap((sheet) => styleRules(rulesOf(sheet)))
    .filter((rule) => rule.selectorText.includes(':focus-visible'))
    .map((rule) => rule.cssText.replaceAll(':focus-visible', '.kbd'));
  const style = site.doc.createElement('style');
  style.textContent = copies.join('\n');
  site.doc.head.append(style);
}

async function keyboardCase(ctx, { width, height }) {
  const name = 'clavier : 4 liens dans la tabulation, anneau de focus visible';
  const open = () => (height ? openSized({ width, height }) : openNarrow(width));
  await lineCase({ ...ctx, width }, name, open, (site) => {
    const problems = [];
    simulateFocusVisible(site);
    for (const [k, link] of linksOf(site).entries()) {
      const n = k + 1;
      if (link.tabIndex !== 0) problems.push(`lien ${n} : tabIndex ${link.tabIndex}`);
      if (link.closest('[inert], [aria-hidden="true"]'))
        problems.push(`lien ${n} : inert ou aria-hidden`);
      focusOn(site, link);
      if (site.doc.activeElement !== link) problems.push(`lien ${n} : focus refusé`);
      link.classList.add('kbd');
      const style = site.win.getComputedStyle(link);
      const outline = style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) > 0;
      if (!outline && style.boxShadow === 'none')
        problems.push(`lien ${n} : ni contour ni ombre au focus`);
      link.classList.remove('kbd');
    }
    return problems;
  });
}

// ---------- Téléphone en une colonne ----------

/** Téléphone : ligne non affichée, liens qui refusent le focus. */
function hiddenProblems(site) {
  const list = site.doc.querySelector(LINE);
  const problems = isVisible(list) ? ['ligne visible sur téléphone'] : [];
  linksOf(site).forEach((link, k) => {
    focusOn(site, link);
    if (site.doc.activeElement === link)
      problems.push(`lien ${k + 1} focalisable sur téléphone`);
  });
  return problems;
}

/** Une colonne : disque, invite, message, sans la ligne. */
function phoneProblems(site, p) {
  const order = [
    ['disque', p.disc],
    ['invite', p.hint],
    ['message', p.msg],
  ];
  const problems = order.filter(([, el]) => !el || !isVisible(el))
    .map(([label]) => `${label} absent ou masqué`);
  if (problems.length) return problems;
  order.slice(1).forEach(([label, el], i) => {
    const [above, previous] = order[i];
    if (rectOf(previous).bottom > rectOf(el).top + TOLERANCE)
      problems.push(
        `${label} (haut ${px(rectOf(el).top)}) pas sous ${above} ` +
          `(bas ${px(rectOf(previous).bottom)})`,
      );
  });
  return [...problems, ...hiddenProblems(site)];
}

/** Disque ouvert puis refermé : bouton affiché, ligne masquée à chaque étape. */
function toggleProblems(site, p) {
  const problems = isVisible(p.hint) ? [] : ['.rec-hint masqué'];
  const list = site.doc.querySelector(LINE);
  const check = (when) => {
    if (isVisible(list)) problems.push(`ligne visible ${when}`);
  };
  check('disque fermé');
  click(site, p.disc);
  if (!p.disc.classList.contains('open')) problems.push('disque non ouvert');
  check('disque ouvert');
  click(site, p.hint);
  check('après la fermeture du disque');
  return problems;
}

/** Cas en une colonne à `width` x 800. */
async function phoneCases(ctx, width) {
  const at = { ...ctx, width };
  const open = () => openNarrow(width);
  const order = 'une colonne : disque, invite, message, sans la ligne';
  await lineCase(at, order, open, phoneProblems);
  const hidden = 'une colonne : ligne masquée disque fermé et ouvert';
  await lineCase(at, hidden, open, toggleProblems);
}

/** Téléphone couché : le bouton est là, la ligne est masquée. */
async function sidewaysCase(ctx) {
  const { width, height } = SIDEWAYS;
  const name = `couché ${width} x ${height} : ligne masquée disque fermé et ouvert`;
  await lineCase({ ...ctx, width }, name, () => openSized(SIDEWAYS), toggleProblems);
}

// ---------- Sans bouton, arrivée, largeur ----------

/** Sans bouton : ligne sous le message, du côté `side` du disque, liens de 44 px. */
function placeProblems(site, p, side) {
  const list = site.doc.querySelector(LINE);
  const problems = underMessageProblems(list, p.msg);
  if (!p.disc || !isVisible(list)) return [...problems, 'disque absent ou ligne masquée'];
  if (isVisible(p.hint)) problems.push('.rec-hint affiché avec la ligne');
  const line = rectOf(list);
  const disc = rectOf(p.disc);
  const beside = side === 'gauche'
    ? line.right <= disc.left + TOLERANCE
    : line.left >= disc.right - TOLERANCE;
  if (!beside)
    problems.push(
      `ligne de ${px(line.left)} à ${px(line.right)} pas à ${side} du disque ` +
        `(${px(disc.left)} à ${px(disc.right)})`,
    );
  linksOf(site).forEach((link, k) => {
    const { height } = rectOf(link);
    if (height + TOLERANCE < MIN_TARGET)
      problems.push(`lien ${k + 1} : ${height.toFixed(1)} px de haut`);
  });
  return problems;
}

async function placeCase(ctx, size, side) {
  const { width, height } = size;
  const name = `${width} x ${height} : ligne sous le message, à ${side} du disque`;
  await lineCase({ ...ctx, width }, name, () => openSized(size), (site, p) => (
    placeProblems(site, p, side)
  ));
}

async function lineArrivalCase(ctx) {
  const { width, height } = DESKTOP;
  const name = `arrivée ${width} x ${height} : ligne entière visible sans défiler`;
  await lineCase({ ...ctx, width }, name, () => openSized(DESKTOP), (site) => {
    const bar = site.doc.querySelector('header.bar');
    const list = site.doc.querySelector(LINE);
    if (!bar || !isVisible(list)) return ['header.bar absent ou ligne masquée'];
    const problems = [];
    if (site.win.scrollY > TOLERANCE) problems.push(`page défilée de ${px(site.win.scrollY)}`);
    const line = rectOf(list);
    const top = rectOf(bar).bottom;
    const bottom = site.win.innerHeight;
    if (line.top < top - TOLERANCE || line.bottom > bottom + TOLERANCE)
      problems.push(
        `ligne de ${px(line.top)} à ${px(line.bottom)}, place visible de ` +
          `${px(top)} à ${px(bottom)}`,
      );
    return problems;
  });
}

async function arrivalCase(ctx, size) {
  const name = `arrivée ${size.width} x ${size.height} : titre et disque entiers au-dessus ` +
    'de la barre d\'onglets, sans défiler';
  await lineCase({ ...ctx, width: size.width }, name, () => openSized(size), (site, p) => {
    const bar = site.doc.querySelector('header.bar');
    const tabs = site.doc.querySelector('nav.tabbar');
    if (!bar || !tabs || !isVisible(tabs) || !p.h2 || !p.disc)
      return ['header.bar, nav.tabbar visible, h2 ou svg.disc absent'];
    const problems = [];
    if (site.win.scrollY > TOLERANCE) problems.push(`page défilée de ${px(site.win.scrollY)}`);
    for (const [label, el] of [['titre', p.h2], ['disque', p.disc]]) {
      const r = rectOf(el);
      if (r.top < rectOf(bar).bottom - TOLERANCE || r.bottom > rectOf(tabs).top + TOLERANCE)
        problems.push(
          `${label} de ${px(r.top)} à ${px(r.bottom)}, place visible de ` +
            `${px(rectOf(bar).bottom)} à ${px(rectOf(tabs).top)}`,
        );
    }
    return problems;
  });
}

/** Liens de la ligne entiers dans la largeur de la page. */
function insideProblems(site) {
  const limit = site.doc.documentElement.clientWidth;
  return linksOf(site).flatMap((link, k) => {
    const r = rectOf(link);
    const inside = r.width > 0 && r.left >= -TOLERANCE && r.right <= limit + TOLERANCE;
    return inside ? [] : [`lien ${k + 1} de ${px(r.left)} à ${px(r.right)} sur ${limit} px`];
  });
}

/** Ligne dans la page ; sur téléphone, où elle est masquée, rien à y mesurer. */
const placedProblems = (site) => (
  isPhone(site.win) ? hiddenProblems(site) : insideProblems(site)
);

async function widthCase(ctx, width) {
  const name = 'aucun défilement horizontal, ligne dans la page (masquée sur téléphone)';
  await lineCase({ ...ctx, width }, name, () => openNarrow(width), (site) => (
    [...overflowProblems(site), ...placedProblems(site)]
  ));
}

async function zoomCase(ctx, width) {
  const name = 'texte à 200 % : aucun défilement horizontal, ligne dans la page ou masquée';
  await lineCase({ ...ctx, width }, name, () => openNarrow(width), async (site) => {
    const root = site.doc.documentElement;
    root.style.fontSize = '200%';
    await afterFit(site);
    const problems = root.scrollWidth > root.clientWidth
      ? [`scrollWidth ${root.scrollWidth} > clientWidth ${root.clientWidth}`] : [];
    return [...problems, ...placedProblems(site)];
  });
}

// ---------- Lancement ----------

/** Joue le groupe `contact-ligne` : les cas fixes, puis les largeurs de la suite. */
export async function runContactLine(widths, mainWidth) {
  const ctx = { group: GROUP, section: 'contact', lang: 'fr' };
  const phones = widths.filter((w) => w <= PHONE_MAX);
  const wideWidth = widths.find((w) => w > PHONE_MAX) ?? 1280;
  const phoneWidth = phones.includes(mainWidth) ? mainWidth : phones[0] ?? 390;
  // Sur téléphone, les liens sont masqués : leurs gestes se jouent au-delà.
  const shown = [LANDSCAPE, { width: wideWidth }];
  const structured = [{ width: phoneWidth }, SIDEWAYS, ...shown];
  const columns = [...new Set([...phones, PHONE_MAX])];
  const steps = [
    ...structured.flatMap((size) => ['fr', 'en'].map(
      (lang) => () => structureCases(ctx, size, lang),
    )),
    ...shown.map((size) => () => languageCase(ctx, size)),
    ...shown.map((size) => () => lightCases(ctx, size)),
    ...shown.map((size) => () => keyboardCase(ctx, size)),
    ...columns.map((width) => () => phoneCases(ctx, width)),
    () => sidewaysCase(ctx),
    () => placeCase(ctx, LANDSCAPE, 'gauche'),
    () => placeCase(ctx, DESKTOP, 'droite'),
    () => lineArrivalCase(ctx),
    ...ARRIVALS.map((size) => () => arrivalCase(ctx, size)),
    ...[...widths, MAX_WIDTH].map((width) => () => widthCase(ctx, width)),
    ...ZOOM_WIDTHS.map((width) => () => zoomCase(ctx, width)),
  ];
  for (const [i, step] of steps.entries()) {
    try {
      await step();
    } catch (error) {
      skip(ctx, [`étape ${i + 1}`], `scénario interrompu : ${error?.message ?? error}`);
    }
  }
}
