/*
Contrat testé : spreadBoxes(boxes, bounds) de js/sections/projects-layout.js (module pur).
  boxes : [{ x, y, w, h }] (coin haut gauche, largeur, hauteur) ;
  bounds : { left, right, top, bottom } ;
  rend [{ x, y }], une nouvelle position par boîte, dans l'ordre :
    - deux boîtes qui ne se chevauchent pas ne bougent pas ;
    - après l'appel, aucune paire ne se chevauche, si la place suffit dans le cadre ;
    - une boîte qui tient dans le cadre y reste ; une boîte plus grande que le cadre est calée
      sur son bord haut ou gauche ;
    - chaque boîte bouge au plus de la profondeur de chevauchement qu'elle avait ;
    - même entrée, même sortie ; les entrées ne sont pas modifiées ;
    - cas dense réaliste (8 étiquettes de 36 px de haut et de 90 à 156 px de large dans un
      cadre de 265 x 333 px, autour d'un centre, à 40 phases de rotation et 8 permutations de
      largeurs) : aucun chevauchement dans aucun cas.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { deepFreeze, importModule } from '../helpers.mjs';

const EPS = 1e-9;
const BOUNDS = { left: 0, right: 400, top: 0, bottom: 300 };

const load = async () => {
  const mod = await importModule('js/sections/projects-layout.js');
  const message = 'projects-layout.js doit exporter spreadBoxes';
  assert.equal(typeof mod.spreadBoxes, 'function', message);
  return mod.spreadBoxes;
};

const placed = (boxes, positions) => boxes.map((box, i) => ({ ...box, ...positions[i] }));
const overlap = (a, b) => ({
  x: Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x),
  y: Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y),
});
const overlapping = (boxes) => {
  const pairs = [];
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b, k) => {
    const o = overlap(a, b);
    if (o.x > EPS && o.y > EPS) pairs.push([i, i + 1 + k]);
  }));
  return pairs;
};
const box = (x, y, w = 60, h = 20) => ({ x, y, w, h });

describe('spreadBoxes', () => {
  test('boîtes disjointes : positions inchangées', async () => {
    const spreadBoxes = await load();
    const boxes = [box(10, 10), box(100, 10), box(10, 100)];
    assert.deepEqual(spreadBoxes(boxes, BOUNDS), boxes.map(({ x, y }) => ({ x, y })));
  });

  test('boîtes qui se touchent seulement : inchangées', async () => {
    const spreadBoxes = await load();
    const boxes = [box(10, 10), box(70, 10)];
    assert.deepEqual(spreadBoxes(boxes, BOUNDS), [{ x: 10, y: 10 }, { x: 70, y: 10 }]);
  });

  test('deux boîtes qui se chevauchent : écartées, peu déplacées', async () => {
    const spreadBoxes = await load();
    const boxes = [box(100, 100), box(130, 105)];
    const out = spreadBoxes(boxes, BOUNDS);
    assert.deepEqual(overlapping(placed(boxes, out)), []);
    const depth = overlap(boxes[0], boxes[1]);
    const limit = Math.max(depth.x, depth.y);
    out.forEach(({ x, y }, i) => {
      const moved = Math.hypot(x - boxes[i].x, y - boxes[i].y);
      assert.ok(moved <= limit + EPS, `boîte ${i} trop déplacée`);
    });
  });

  test('boîtes empilées au même endroit : plus de chevauchement, dans le cadre', async () => {
    const spreadBoxes = await load();
    const boxes = Array.from({ length: 8 }, () => box(170, 140, 80, 24));
    const out = spreadBoxes(boxes, BOUNDS);
    assert.deepEqual(overlapping(placed(boxes, out)), []);
    out.forEach(({ x, y }, i) => {
      assert.ok(x >= BOUNDS.left - EPS && x + boxes[i].w <= BOUNDS.right + EPS, `x de ${i}`);
      assert.ok(y >= BOUNDS.top - EPS && y + boxes[i].h <= BOUNDS.bottom + EPS, `y de ${i}`);
    });
  });

  test('boîte séparée contre un bord : reste dans le cadre', async () => {
    const spreadBoxes = await load();
    const boxes = [box(0, 0), box(20, 5)];
    const out = spreadBoxes(boxes, BOUNDS);
    assert.deepEqual(overlapping(placed(boxes, out)), []);
    out.forEach(({ x, y }) => {
      const inside = x >= BOUNDS.left - EPS && y >= BOUNDS.top - EPS;
      assert.ok(inside, 'sorti par le haut ou la gauche');
    });
  });

  test('boîte plus grande que le cadre : calée sur le bord haut gauche', async () => {
    const spreadBoxes = await load();
    const out = spreadBoxes([box(-50, -50, 900, 900)], BOUNDS);
    assert.deepEqual(out, [{ x: 0, y: 0 }]);
  });

  test('liste vide : liste vide', async () => {
    const spreadBoxes = await load();
    assert.deepEqual(spreadBoxes([], BOUNDS), []);
  });

  test('déterministe, entrées gelées jamais modifiées', async () => {
    const spreadBoxes = await load();
    const stack = Array.from({ length: 5 }, (_, i) => box(150 + i * 8, 120 + i * 3));
    const boxes = deepFreeze(stack);
    const bounds = deepFreeze({ ...BOUNDS });
    assert.deepEqual(spreadBoxes(boxes, bounds), spreadBoxes(boxes, bounds));
  });

  test('valeurs finies pour des boîtes identiques et un cadre étroit', async () => {
    const spreadBoxes = await load();
    const boxes = Array.from({ length: 30 }, () => box(10, 10, 80, 24));
    const out = spreadBoxes(boxes, { left: 0, right: 100, top: 0, bottom: 100 });
    assert.equal(out.length, 30);
    for (const { x, y } of out) assert.ok(Number.isFinite(x) && Number.isFinite(y));
  });
});

describe('spreadBoxes, cas dense des étiquettes d\'un téléphone de 320 px', () => {
  const WIDTHS = [138, 109, 124, 142, 156, 110, 90, 114];
  const FRAME = { left: 4, right: 269, top: 4, bottom: 337 };
  const RADII = [53, 89, 124];
  const HEIGHT = 36;

  // Étiquette écartée du centre du système selon l'angle de sa planète (comme placeLabel).
  const labels = (phase, shift) => WIDTHS.map((_, k) => {
    const w = WIDTHS[(k + shift) % WIDTHS.length];
    const angle = k * 2.4 + phase;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const x = 136 + RADII[k % 3] * cos;
    const y = 170 + RADII[k % 3] * 0.9 * sin;
    return {
      x: x + 13 * cos - (w * (1 - cos)) / 2,
      y: y + 13 * sin - (HEIGHT * (1 - sin)) / 2,
      w,
      h: HEIGHT,
    };
  });

  test('aucun chevauchement pour 40 phases et 8 permutations', async () => {
    const spreadBoxes = await load();
    const failures = [];
    for (let step = 0; step < 40; step++) {
      for (let shift = 0; shift < 8; shift++) {
        const boxes = labels((step * Math.PI * 2) / 40, shift);
        const out = spreadBoxes(boxes, FRAME);
        const crossed = overlapping(placed(boxes, out)).length;
        if (crossed) failures.push(`phase ${step}, permutation ${shift}`);
      }
    }
    assert.deepEqual(failures, [], `${failures.length} cas avec chevauchement`);
  });
});
