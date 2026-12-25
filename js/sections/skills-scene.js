/*
Compétences, vue d'ensemble : construit les huit constellations (dessin de skills-art.js,
placement de skills-layout.js) et tient leurs textes et leurs noms d'étoile à jour. Aucun
écouteur, aucun état : skills.js câble et mesure. Au repos, le nom sur deux lignes d'une étoile
(`lines`) est décalé de `NAME_SHIFT` px d'écran vers la gauche de l'astre ; un nom qui en
gênerait un autre ou quitterait sa cellule change de place (`placeLabels`, skills-names.js).
Le nom complet de chaque étoile (`name`) est gardé sur l'objet étoile ; `nameLines` des
données ne sert qu'au tracé du nom (deux lignes).
Structure et mécanique de la maquette.
*/
import { format } from '../core/i18n.js';
import { levelRank } from '../core/levels.js';
import {
  constellationGroup,
  LABEL_GAP,
  labelOffset,
  moveLabel,
  NAME_SHIFT,
  nameRise,
  setName,
  skillsDefs,
} from './skills-art.js';
import { bodyScale, gridOf, layoutConstellation, walkOrder } from './skills-layout.js';
import { ASCENT, DESCENT, placeNames, usualSpot } from './skills-names.js';
import { placeStars as poseStars } from './skills-pose.js';

const CENTER_SHIFT_Y = 14; // centre des étoiles remonté dans la cellule
const TITLE_RISE = 22; // nom court à 22 unités du bas de la cellule
const NAME_FONT = 12.5; // px : police d'un nom d'étoile (`.const .name` de skills.css)
const TITLE_FONT = 14; // px : police du nom d'une constellation (`.const .cname`)
const CELL_OVERFLOW = 0.2; // part de sa cellule dont un nom peut dépasser de chaque côté

/**
 * @brief Étoiles d'une constellation, placées dans la grille et rangées dans l'ordre du
 *   parcours (angle autour du centre, en partant de la première étoile des données).
 *
 * @param {object} group constellation de `skills.groups`
 * @param {{ x: number, y: number }} origin coin haut gauche de sa cellule
 * @param {{ x: number, y: number }} center centre des étoiles
 * @param {{ width: number, height: number }} size taille de la cellule
 *
 * @returns {{ id: string, name: string, lines?: string[], level: number, x: number,
 *   y: number }[]} étoiles
 */
function placeStars(group, origin, center, size) {
  const placed = layoutConstellation(group, size).map((point) => ({
    id: point.id,
    x: origin.x + point.x,
    y: origin.y + point.y,
  }));
  const byId = new Map(placed.map((point) => [point.id, point]));
  const items = new Map(group.items.map((item) => [item.id, item]));
  return walkOrder(placed, center).map((id) => ({
    ...byId.get(id),
    name: items.get(id).name,
    lines: items.get(id).nameLines,
    level: levelRank(items.get(id).level),
  }));
}

/**
 * @brief Construit la vue d'ensemble : un groupe SVG par constellation, dans la grille.
 *
 * Aucune dimension d'écran n'est lue : tout est en unités du dessin (la caméra de skills.js
 * cadre ensuite). Les étoiles sont `tabindex="-1"` au repos.
 *
 * @param {object} options
 * @param {object[]} options.groups `skills.groups` de la langue affichée
 * @param {object} options.text `skills` de la langue affichée (`explore`)
 * @param {boolean} options.phone grille de téléphone (2 colonnes) plutôt que de bureau
 * @param {boolean} [options.flat] téléphone en paysage bas : 4 colonnes
 *
 * @returns {{ children: SVGElement[], width: number, baseWidth: number, height: number,
 *   scale: number, groups: object[] }} nœuds à placer dans le svg (skillsDefs d'abord),
 *   taille de la grille (`baseWidth` : largeur colonnes jointives), échelle de repos et, par
 *   constellation, `{ id, node, title, center, cell, stars }` :
 *   `cell` est sa cellule `{ x, y, width, height }`, `stars` suit l'ordre du parcours, `{ id,
 *   name, level, x, y, element, body, hit, label }` (`name` complet, jamais lu dans `label`)
 */
export function buildOverview({ groups, text, phone, flat }) {
  const grid = gridOf(groups.length, { phone, flat });
  const size = { width: grid.cellWidth, height: grid.cellHeight };
  const scale = bodyScale({ phone, focused: false });
  const built = groups.map((group, k) => {
    const origin = {
      x: (k % grid.cols) * size.width,
      y: Math.floor(k / grid.cols) * size.height,
    };
    const middle = origin.x + size.width / 2;
    const center = { x: middle, y: origin.y + size.height / 2 - CENTER_SHIFT_Y };
    const stars = placeStars(group, origin, center, size);
    const drawn = constellationGroup({
      label: format(text.explore, { name: group.title }),
      title: group.short,
      cell: { ...origin, ...size },
      titleAt: { x: middle, y: origin.y + size.height - TITLE_RISE },
      stars,
      scale,
    });
    drawn.stars.forEach((node) => node.element.setAttribute('tabindex', '-1'));
    return {
      id: group.id,
      node: drawn.group,
      title: drawn.group.querySelector('.cname'),
      center,
      cell: { ...origin, ...size },
      stars: stars.map((star, j) => ({ ...star, ...drawn.stars[j] })),
    };
  });
  return {
    children: [skillsDefs(), ...built.map((entry) => entry.node)],
    width: grid.width,
    baseWidth: grid.width,
    height: grid.height,
    scale,
    groups: built,
  };
}

/**
 * @brief Déplace les constellations vers les cellules d'une autre grille, sans créer de nœud
 *   (le focus et le déploiement restent).
 *
 * Étoiles, astres et liens sont posés au repos ; `placeLabels` replace ensuite les noms, et
 * une constellation déployée se recadre (`relayout` de skills-focus.js).
 *
 * @param {object} built résultat de buildOverview, mis à jour
 * @param {{ cols: number, width: number, height: number }} grid résultat de gridOf
 * @param {number} unit unités du dessin par pixel affiché
 * @param {number} [pitch] pas des colonnes en unités, au moins la largeur d'une cellule :
 *   chaque cellule est centrée dans sa colonne
 */
export function reflow(built, grid, unit, pitch = built.groups[0].cell.width) {
  built.groups.forEach((entry, k) => {
    const { cell, center } = entry;
    const dx = (k % grid.cols) * pitch + (pitch - cell.width) / 2 - cell.x;
    const dy = Math.floor(k / grid.cols) * cell.height - cell.y;
    for (const point of [cell, center, ...entry.stars]) {
      point.x += dx;
      point.y += dy;
    }
    const frame = entry.node.querySelector('.cell');
    frame.setAttribute('x', cell.x);
    frame.setAttribute('y', cell.y);
    entry.title.setAttribute('x', center.x);
    entry.title.setAttribute('y', cell.y + cell.height - TITLE_RISE);
    poseStars(entry, entry.stars, {
      t: 0,
      drop: 0,
      scale: built.scale,
      unit,
      phone: true,
    });
  });
  built.width = grid.cols * pitch;
  built.baseWidth = grid.width;
  built.height = grid.height;
}

/**
 * @brief Recopie les textes d'une langue sur les nœuds déjà en place (bascule de langue).
 *
 * Les groupes et les étoiles restent les mêmes nœuds : le focus n'est pas perdu.
 *
 * @param {{ groups: object[] }} built résultat de buildOverview
 * @param {object[]} groups `skills.groups` de la nouvelle langue (mêmes identifiants)
 * @param {object} text `skills` de la nouvelle langue
 */
export function retext(built, groups, text) {
  built.groups.forEach((entry, k) => {
    const group = groups[k];
    const items = new Map(group.items.map((item) => [item.id, item]));
    entry.node.setAttribute('aria-label', format(text.explore, { name: group.title }));
    entry.title.textContent = group.short;
    for (const star of entry.stars) {
      const item = items.get(star.id);
      star.name = item.name;
      star.lines = item.nameLines;
      setName(star.label, item.name, item.nameLines);
    }
  });
}

/** Demi-largeur du texte le plus large d'un nœud SVG (ses lignes, ou lui-même). */
function halfWidth(node) {
  const lines = node.childElementCount ? [...node.children] : [node];
  return Math.max(...lines.map((line) => line.getComputedTextLength())) / 2;
}

/** Boîte du nom court d'une constellation, que les noms d'étoiles évitent. */
function titleBox(title, unit) {
  const [x, y] = [Number(title.getAttribute('x')), Number(title.getAttribute('y'))];
  const half = halfWidth(title);
  const font = TITLE_FONT * unit;
  return { l: x - half, r: x + half, t: y - ASCENT * font, b: y + DESCENT * font };
}

/** Boîte d'un astre au repos, à l'unité d'écran courante. */
function bodyBox(star, radius) {
  return { l: star.x - radius, r: star.x + radius, t: star.y - radius, b: star.y + radius };
}

/**
 * @brief Replace le nom de chaque étoile à l'unité d'écran courante : au-dessus de son
 *   astre, ou à la première place libre s'il gênerait un autre nom (`placeNames`).
 *
 * @param {{ groups: object[], scale: number, width: number }} built résultat de
 *   buildOverview
 * @param {number} unit unités du dessin par pixel affiché (`--u` de la caméra)
 * @param {boolean} [avoid] vrai : un nom gênant change de place, près de sa cellule, hors
 *   des titres et des astres voisins ; faux (téléphone, noms masqués au repos) : place
 *   habituelle
 */
export function placeLabels(built, unit, avoid = false) {
  const lift = LABEL_GAP * unit;
  const radiusOf = (star) => labelOffset(star.level, built.scale, unit) - lift;
  const others = avoid ? built.groups.map((entry) => [
    titleBox(entry.title, unit),
    ...entry.stars.map((star) => bodyBox(star, radiusOf(star))),
  ]) : [];
  built.groups.forEach((entry, rank) => {
    const names = entry.stars.map((star) => ({
      cx: star.x,
      y: star.y,
      radius: radiusOf(star),
      half: halfWidth(star.label),
      rise: nameRise(star.label),
      shift: star.lines ? NAME_SHIFT * unit : 0,
    }));
    const { x, width } = entry.cell;
    const spots = avoid
      ? placeNames(names, {
        min: Math.max(0, x - width * CELL_OVERFLOW),
        max: Math.min(built.width, x + width * (1 + CELL_OVERFLOW)),
        font: NAME_FONT * unit,
        lift,
        obstacles: [others[rank][0], ...others.filter((_, k) => k !== rank).flat()],
      })
      : names.map((name) => usualSpot(name, lift));
    entry.stars.forEach((star, k) => moveLabel(star.label, spots[k].x, spots[k].base));
  });
}
