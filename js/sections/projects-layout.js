/*
Placement des planètes de la section Projets : module pur, sans accès au DOM.
Valeurs de la maquette validée (historique git, a49d2a5).
Tous les systèmes, Piscine comprise, suivent la même disposition : le placement ne dépend que
de l'ordre des projets, la taille que de leur nombre de blocs.
*/

export const TAU = 2 * Math.PI;
const SIZE_BASE = 7;
const SIZE_PER_BLOCK = 1.4;
const SIZE_BONUS_MAX = 6;
const DEFAULT_RADII = [72, 120, 168];
const RING_COUNT = DEFAULT_RADII.length;
const ANGLE_STEP = 2.4;
const SPREAD_PASSES = 200; // tours de séparation au plus par appel de spreadBoxes
const SPREAD_TOLERANCE = 1e-9; // chevauchement ignoré (arrondis), en unités du plan
const X_PUSH_RATIO = 0.25; // écart horizontal seulement s'il vaut moins du quart du vertical

/**
 * @brief taille d'une planète selon le nombre de blocs du projet
 *
 * @example planetSize({ blocks: [{}, {}] }) -> 9.8
 *
 * @param {{ blocks: Array }} project projet dont on compte les blocs
 *
 * @returns {number} 7 plus 1,4 par bloc, avec un bonus plafonné à 6
 * @throws {TypeError} si `blocks` n'est pas un tableau
 */
export function planetSize(project) {
  const blocks = project?.blocks;
  if (!Array.isArray(blocks))
    throw new TypeError(`planetSize : blocks doit être un tableau, reçu ${String(blocks)}`);
  return SIZE_BASE + Math.min(SIZE_BONUS_MAX, SIZE_PER_BLOCK * blocks.length);
}

/**
 * @brief rayons des orbites, les mêmes pour tous les systèmes
 *
 * @example systemRadii() -> [72, 120, 168]
 *
 * @returns {number[]} rayons, du centre vers le bord (tableau neuf)
 */
export function systemRadii() {
  return [...DEFAULT_RADII];
}

/**
 * @brief emplacement de chaque planète d'un système, dans l'ordre des projets
 *
 * @example planetSlots(system, { systemIndex: 1 })[0] -> { id, ring: 0, radius: 72, ... }
 *
 * @param {{ projects: object[] }} system système à placer
 * @param {{ systemIndex?: number }} options décalage d'angle du système (0 par défaut)
 *
 * @returns {{ id: string, ring: number, radius: number, angle: number, size: number }[]}
 *   un élément par projet : anneau `j % 3`, angle `j x 2,4` plus le décalage, taille
 *   `planetSize`
 */
export function planetSlots(system, { systemIndex = 0 } = {}) {
  const radii = systemRadii();
  return system.projects.map((project, j) => {
    const ring = j % RING_COUNT;
    return {
      id: project.id,
      ring,
      radius: radii[ring],
      angle: j * ANGLE_STEP + systemIndex,
      size: planetSize(project),
    };
  });
}

/**
 * @brief coupe un titre à l'espace le plus proche du milieu (le premier à égalité)
 *
 * @example splitTitle('Hello world') -> ['Hello', 'world']
 *
 * @param {string} title titre à couper
 *
 * @returns {string[]} `[title]` sans espace, sinon deux parties, espace supprimé
 */
export function splitTitle(title) {
  const middle = title.length / 2;
  let best = -1;
  for (let k = 0; k < title.length; k++) {
    if (title[k] !== ' ') continue;
    if (best < 0 || Math.abs(k - middle) < Math.abs(best - middle)) best = k;
  }
  return best < 0 ? [title] : [title.slice(0, best), title.slice(best + 1)];
}

/**
 * @brief chevauchement de deux segments d'un axe
 *
 * @param {number} a début du premier segment
 * @param {number} sizeA longueur du premier segment
 * @param {number} b début du second segment
 * @param {number} sizeB longueur du second segment
 *
 * @returns {number} longueur commune (négative ou nulle si les segments sont disjoints)
 */
const axisOverlap = (a, sizeA, b, sizeB) => Math.min(a + sizeA, b + sizeB) - Math.max(a, b);

/**
 * @brief ramène chaque boîte dans le cadre (une boîte trop grande : bord haut gauche)
 *
 * @param {{ w: number, h: number }[]} boxes boîtes
 * @param {{ x: number, y: number }[]} pos positions, modifiées sur place
 * @param {{ left: number, right: number, top: number, bottom: number }} bounds cadre
 */
function clampBoxes(boxes, pos, bounds) {
  boxes.forEach((box, i) => {
    pos[i].x = Math.max(bounds.left, Math.min(bounds.right - box.w, pos[i].x));
    pos[i].y = Math.max(bounds.top, Math.min(bounds.bottom - box.h, pos[i].y));
  });
}

/**
 * @brief paires de boîtes qui se chevauchent
 *
 * @param {{ w: number, h: number }[]} boxes boîtes
 * @param {{ x: number, y: number }[]} pos positions
 *
 * @returns {number[][]} un `[i, j, ox, oy]` par paire qui se chevauche (`i < j`) : indices
 *   des boîtes et profondeurs du chevauchement en x et en y
 */
function collisions(boxes, pos) {
  const found = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const ox = axisOverlap(pos[i].x, boxes[i].w, pos[j].x, boxes[j].w);
      const oy = axisOverlap(pos[i].y, boxes[i].h, pos[j].y, boxes[j].h);
      if (ox > SPREAD_TOLERANCE && oy > SPREAD_TOLERANCE) found.push([i, j, ox, oy]);
    }
  }
  return found;
}

/**
 * @brief sépare les paires qui se chevauchent, moitié-moitié, tour après tour
 *
 * @param {{ x: number, y: number, w: number, h: number }[]} boxes boîtes
 * @param {{ left: number, right: number, top: number, bottom: number }} bounds cadre
 *
 * @returns {{ x: number, y: number }[]} positions écartées, dans le cadre
 */
function relaxBoxes(boxes, bounds) {
  const pos = boxes.map(({ x, y }) => ({ x, y }));
  clampBoxes(boxes, pos, bounds);
  for (let pass = 0; pass < SPREAD_PASSES; pass++) {
    const found = collisions(boxes, pos);
    if (!found.length) break;
    for (const [i, j, ox, oy] of found) {
      const axis = ox < oy * X_PUSH_RATIO ? 'x' : 'y';
      const size = axis === 'x' ? 'w' : 'h';
      const half = (axis === 'x' ? ox : oy) / 2;
      const after = pos[j][axis] + boxes[j][size] / 2 >= pos[i][axis] + boxes[i][size] / 2;
      pos[j][axis] += after ? half : -half;
      pos[i][axis] += after ? -half : half;
    }
    clampBoxes(boxes, pos, bounds);
  }
  return pos;
}

/**
 * @brief place les boîtes une à une, du haut vers le bas, à la position libre la plus proche
 *
 * Repli de `relaxBoxes` quand le cadre est dense : chaque boîte prend, parmi sa position
 * voulue et celles collées aux boîtes déjà placées, la plus proche qui ne chevauche personne.
 *
 * @param {{ x: number, y: number, w: number, h: number }[]} boxes boîtes
 * @param {{ left: number, right: number, top: number, bottom: number }} bounds cadre
 * @param {{ x: number, y: number }[]} wanted positions voulues
 *
 * @returns {{ x: number, y: number }[]} positions, une par boîte (la voulue, recalée dans le
 *   cadre, si aucune place libre n'existe)
 */
function packBoxes(boxes, bounds, wanted) {
  const order = wanted.map((_, i) => i).sort((a, b) => wanted[a].y - wanted[b].y || a - b);
  const pos = [];
  const done = [];
  const fits = (i, p) => p.x >= bounds.left && p.y >= bounds.top
    && p.x + boxes[i].w <= bounds.right && p.y + boxes[i].h <= bounds.bottom
    && done.every((j) => axisOverlap(p.x, boxes[i].w, pos[j].x, boxes[j].w) <= SPREAD_TOLERANCE
      || axisOverlap(p.y, boxes[i].h, pos[j].y, boxes[j].h) <= SPREAD_TOLERANCE);
  for (const i of order) {
    const want = { ...wanted[i] };
    clampBoxes([boxes[i]], [want], bounds);
    const beside = done.flatMap((j) => [pos[j].x - boxes[i].w, pos[j].x + boxes[j].w, want.x]
      .flatMap((x) => [pos[j].y - boxes[i].h, pos[j].y + boxes[j].h, want.y]
        .map((y) => ({ x, y }))));
    const distance = (p) => Math.hypot(p.x - wanted[i].x, p.y - wanted[i].y);
    const free = [want, ...beside].filter((p) => fits(i, p));
    pos[i] = free.length ? free.reduce((a, b) => (distance(b) < distance(a) ? b : a)) : want;
    done.push(i);
  }
  return pos;
}

/**
 * @brief écarte des boîtes qui se chevauchent, sans les sortir d'un cadre
 *
 * Écartement progressif (chaque paire se sépare, de préférence en hauteur : les étiquettes
 * sont plus larges que hautes), puis, si le cadre est trop dense pour qu'il aboutisse,
 * placement une boîte après l'autre. Une boîte trop grande se cale sur son bord haut gauche.
 *
 * @example spreadBoxes([{ x: 0, y: 0, w: 10, h: 10 }, { x: 4, y: 0, w: 10, h: 10 }], bounds)
 *   -> [{ x: -2, y: 0 }, { x: 6, y: 0 }] avant recalage dans le cadre
 *
 * @param {{ x: number, y: number, w: number, h: number }[]} boxes boîtes (coin haut gauche)
 * @param {{ left: number, right: number, top: number, bottom: number }} bounds cadre
 *
 * @returns {{ x: number, y: number }[]} une position par boîte, dans l'ordre
 */
export function spreadBoxes(boxes, bounds) {
  const relaxed = relaxBoxes(boxes, bounds);
  return collisions(boxes, relaxed).length ? packBoxes(boxes, bounds, relaxed) : relaxed;
}
