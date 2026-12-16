/* Projets : la Piscine zoomée suit la disposition commune des systèmes, au bureau comme sur
téléphone (plan.md, Critères S6 ; décisions de Louis des 15 et 16/12/2026 : 6 planètes).
Hypothèses de contrat, tirées de la maquette validée (historique git, a49d2a5) : chaque
`.planet` contient `.pl-body`, `.pl-hit` (la zone de toucher) et `.pl-label` (l'étiquette,
avec un `text`) ; plan dans `svg#systems`.
Invariants testés, jamais des rayons : toutes les planètes et étiquettes visibles et lisibles
dans le cadre, aucune planète « nearest » (classe du mode téléphone propre à l'ancienne
Piscine), zones de toucher transparentes à toutes les largeurs ; dans chaque système zoomé,
aucune étiquette sur une autre (`runLabelsApart`).
Le site est joué en mouvement réduit : planètes figées, coordonnées stables. */
import { isVisible } from './harness.js';
import { capped } from './checks.js';
import { isZoomed, labelOf, parts, planetOf, plain, sleep } from './projects-probe.js';
import { test } from './runner.js';

const OVERLAP_PX = 1; // recouvrement toléré (arrondis)
const MIN_TEXT_PX = 10; // hauteur minimale du texte d'une étiquette à l'écran

const rect = (el) => el.getBoundingClientRect();
const bare = (text) => text.replace(/\s+/g, '');
const styleOf = (site, el) => site.win.getComputedStyle(el);

/** Mesures de chaque planète du système (zone, étiquette), dans l'ordre. */
function measure(site, system) {
  const svg = rect(parts(site).svg);
  const planets = system.projects.map((project) => {
    const el = planetOf(site, project);
    const hit = el?.querySelector('.pl-hit');
    const label = el?.querySelector('.pl-label');
    return { project, el, hit, label, box: label ? rect(label) : null };
  });
  return { svg, planets };
}

const absent = (planets) => planets
  .filter((p) => !p.el || !p.hit || !p.label)
  .map((p) => `${plain(p.project.title)} : .planet, .pl-hit ou .pl-label absent`);

const overlaps = (p, q) =>
  Math.min(p.right, q.right) - Math.max(p.left, q.left) > OVERLAP_PX &&
  Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > OVERLAP_PX;

/** Amène le plan dans la fenêtre avant de lire des coordonnées (piège 9 du contexte). */
async function bringIntoView(site) {
  parts(site).svg.scrollIntoView({ block: 'center' });
  await new Promise((resolve) => site.win.requestAnimationFrame(resolve));
  await sleep(50);
}

/** Cas qui exige le système zoomé et le contrat ; `fn(mesures)` rend les échecs. */
function zoomedCase(ctx, name, site, system, fn) {
  return test(ctx, name, async () => {
    if (!isZoomed(site)) return ['non joué : système non zoomé'];
    await bringIntoView(site);
    const found = measure(site, system);
    const missing = absent(found.planets);
    return missing.length ? capped(missing) : fn(found);
  });
}

function framedProblems({ svg, planets }) {
  const problems = [];
  for (const p of planets) {
    const name = plain(p.project.title);
    if (!isVisible(p.el) || !isVisible(p.label)) {
      problems.push(`${name} : planète ou étiquette non visible`);
      continue;
    }
    if (bare(p.label.textContent) !== bare(name))
      problems.push(`${name} : étiquette « ${p.label.textContent.trim()} »`);
    const glyph = rect(p.label.querySelector('text') ?? p.label);
    if (glyph.height < MIN_TEXT_PX)
      problems.push(`${name} : texte de ${glyph.height.toFixed(1)} px de haut`);
    const { box } = p;
    if (box.left < svg.left - 1 || box.right > svg.right + 1 ||
      box.top < svg.top - 1 || box.bottom > svg.bottom + 1)
      problems.push(`${name} : étiquette hors du cadre`);
  }
  return capped(problems);
}

/**
 * Canaux et alpha d'une couleur calculée : `rgb()`, `rgba()`, ou `color(srgb r g b / a)` que
 * Chrome rend pour `color-mix()` (canaux en fraction de 1). Null si illisible.
 */
function colorOf(value) {
  const srgb = /^color\(srgb (.*)\)$/.exec(value);
  if (srgb) {
    const parts = srgb[1].split(/[\s/]+/).filter(Boolean).map(Number);
    if (parts.length < 3 || parts.length > 4 || parts.some(Number.isNaN)) return null;
    return { alpha: parts[3] ?? 1 };
  }
  const match = /^rgba?\((.*)\)$/.exec(value);
  if (!match) return null;
  const numbers = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (numbers.length < 3 || numbers.some(Number.isNaN)) return null;
  return { alpha: numbers[3] ?? 1 };
}

/** Problèmes d'une zone de toucher cachée : remplissage transparent, aucun filet. */
function hiddenHitProblems(name, style, width) {
  const where = `${name} à ${width} px`;
  const fill = colorOf(style.fill);
  const problems = [];
  if (!fill || fill.alpha !== 0)
    problems.push(`${where} : remplissage ${style.fill} au lieu de transparent`);
  if (style.stroke !== 'none')
    problems.push(`${where} : filet ${style.stroke} au lieu de none`);
  return problems;
}

/** Cas des étiquettes d'un système zoomé : aucune ne chevauche une autre. */
export function runLabelsApart(site, ctx, system) {
  const name = `${system.name} : aucune étiquette ne chevauche une autre`;
  return zoomedCase(ctx, name, site, system, ({ planets }) => {
    const problems = [];
    planets.forEach((a, i) => {
      for (const b of planets.slice(i + 1))
        if (overlaps(a.box, b.box))
          problems.push(`${plain(a.project.title)} chevauche ${plain(b.project.title)}`);
    });
    return capped(problems);
  });
}

/** Joue les cas de la Piscine zoomée, à toute largeur ; `site` est zoomé sur la Piscine. */
export async function runPiscine(site, ctx, system) {
  const run = (name, fn) => zoomedCase(ctx, name, site, system, fn);
  await run('Piscine : planètes et étiquettes visibles, lisibles, cadrées', framedProblems);
  await run('Piscine : aucune planète « nearest », zones de toucher transparentes',
    ({ planets }) => capped(planets.flatMap((p) => [
      ...(p.el.classList.contains('nearest')
        ? [`${plain(p.project.title)} : classe « nearest » présente`]
        : []),
      ...hiddenHitProblems(plain(p.project.title), styleOf(site, p.hit), ctx.width),
    ])));
}

/** Au repos sur téléphone (aucun système zoomé), aucune zone de toucher n'est visible. */
export async function runHitRest(site, ctx) {
  await test(ctx, 'repos : aucune zone de toucher visible', () => {
    if (isZoomed(site)) return ['non joué : système zoomé'];
    const hits = [...site.doc.querySelectorAll('#projects .pl-hit')];
    if (!hits.length) return ['aucune zone .pl-hit dans la rubrique'];
    return capped(hits.flatMap((hit) => hiddenHitProblems(
      labelOf(hit.closest('.planet')),
      styleOf(site, hit),
      ctx.width,
    )));
  });
}
