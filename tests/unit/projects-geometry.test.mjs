/*
Contrat testé : geometry(count, phone) de js/sections/projects-art.js (plan des systèmes).
  - au bureau, deux colonnes de 550 px sur des rangées de 270 px : cellule k en
    x = 550 x (k % 2), y = 270 x floor(k / 2) ; avec un nombre impair de systèmes, le dernier,
    seul sur sa rangée, est centré (x = 275) ; width 1100, height 270 x rangées ;
  - sur téléphone, une colonne de 360 px : cellule k en x = 0, y = 270 x k, height 270 x count.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { importModule } from '../helpers.mjs';

const load = async () => {
  const mod = await importModule('js/sections/projects-art.js');
  assert.equal(typeof mod.geometry, 'function', 'projects-art.js doit exporter geometry');
  return mod.geometry;
};

const cell = (x, y, w = 550) => ({ x, y, w, h: 270 });

describe('geometry, bureau', () => {
  test('5 systèmes : deux par deux, le cinquième centré sous la deuxième rangée', async () => {
    const geometry = await load();
    const plan = geometry(5, false);
    assert.equal(plan.width, 1100);
    assert.equal(plan.height, 810);
    assert.deepEqual(plan.cells, [
      cell(0, 0),
      cell(550, 0),
      cell(0, 270),
      cell(550, 270),
      cell(275, 540),
    ]);
  });

  test('4 systèmes : deux par deux, aucune cellule centrée, height 540', async () => {
    const geometry = await load();
    const plan = geometry(4, false);
    assert.equal(plan.width, 1100);
    assert.equal(plan.height, 540);
    assert.deepEqual(plan.cells, [
      cell(0, 0),
      cell(550, 0),
      cell(0, 270),
      cell(550, 270),
    ]);
  });

  test('6 systèmes : deux par deux, aucune cellule centrée, height 810', async () => {
    const geometry = await load();
    const plan = geometry(6, false);
    assert.equal(plan.width, 1100);
    assert.equal(plan.height, 810);
    assert.deepEqual(plan.cells, [
      cell(0, 0),
      cell(550, 0),
      cell(0, 270),
      cell(550, 270),
      cell(0, 540),
      cell(550, 540),
    ]);
  });

  test('1 système : seul sur sa rangée, centré (x = 275)', async () => {
    const geometry = await load();
    const plan = geometry(1, false);
    assert.equal(plan.width, 1100);
    assert.equal(plan.height, 270);
    assert.deepEqual(plan.cells, [cell(275, 0)]);
  });
});

describe('geometry, téléphone', () => {
  test('5 systèmes : une colonne de 360 px, aucune cellule centrée, height 1350', async () => {
    const geometry = await load();
    const plan = geometry(5, true);
    assert.equal(plan.width, 360);
    assert.equal(plan.height, 1350);
    assert.deepEqual(plan.cells, [0, 1, 2, 3, 4].map((k) => ({
      x: 0,
      y: 270 * k,
      w: 360,
      h: 270,
    })));
  });
});
