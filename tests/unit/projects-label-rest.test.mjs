/*
Contrat testé : placeLabel(planet, point, view) de js/sections/projects-art.js.
Au repos (`zoomedIndex < 0`), l'étiquette va à droite de la planète ; si la place manque à
droite, elle passe à gauche ; puis elle reste bornée au bord gauche de la vue.
Le système zoomé (`zoomedIndex === systemIndex`) garde sa branche inchangée.
  - place suffisante à droite : décalage `size + GAP * u`, échelle `u` ;
  - place manquante à droite : la boîte entière est à gauche de la planète ;
  - ni à droite ni à gauche : boîte calée sur le bord gauche de la vue ;
  - système zoomé : même résultat qu'avant le correctif, bornée à droite.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { importModule } from '../helpers.mjs';

const GAP = 6; // écart planète-étiquette, en pixels d'écran (projects-art.js)
const EDGE = 4; // marge au bord de la vue, en pixels d'écran (projects-art.js)

const load = async () => {
  const mod = await importModule('js/sections/projects-art.js');
  const message = 'projects-art.js doit exporter placeLabel';
  assert.equal(typeof mod.placeLabel, 'function', message);
  return mod.placeLabel;
};

describe('placeLabel au repos', () => {
  test('place suffisante à droite : décalage et échelle inchangés', async () => {
    const placeLabel = await load();
    const planet = { size: 5, labelWidth: 60, labelHeight: 20, systemIndex: 0, angle: 0 };
    const view = { u: 2, camera: { cx: 0, w: 400 }, zoomedIndex: -1 };
    const label = placeLabel(planet, { x: 0, y: 0 }, view);
    assert.equal(label.dx, planet.size + GAP * view.u);
    assert.equal(label.scale, view.u);
  });

  test('place manquante à droite : boîte entière à gauche de la planète', async () => {
    const placeLabel = await load();
    const planet = { size: 5, labelWidth: 60, labelHeight: 20, systemIndex: 0, angle: 0 };
    const view = { u: 1, camera: { cx: 0, w: 400 }, zoomedIndex: -1 };
    const label = placeLabel(planet, { x: 150, y: 0 }, view);
    const offset = planet.size + GAP;
    assert.ok(label.dx + planet.labelWidth <= -offset, `dx trop à droite : ${label.dx}`);
  });

  test('ni à droite ni à gauche : boîte calée sur le bord gauche de la vue', async () => {
    const placeLabel = await load();
    const planet = { size: 5, labelWidth: 80, labelHeight: 20, systemIndex: 0, angle: 0 };
    const camera = { cx: 0, w: 100 };
    const view = { u: 1, camera, zoomedIndex: -1 };
    const label = placeLabel(planet, { x: 20, y: 0 }, view);
    const left = camera.cx - camera.w / 2 + EDGE;
    assert.equal(20 + label.dx, left);
  });
});

describe('placeLabel dans le système zoomé', () => {
  test('bornée à droite comme avant le correctif', async () => {
    const placeLabel = await load();
    const planet = { size: 5, labelWidth: 60, labelHeight: 20, systemIndex: 2, angle: 0 };
    const view = { u: 1, camera: { cx: 0, w: 400 }, zoomedIndex: 2 };
    const label = placeLabel(planet, { x: 150, y: 0 }, view);
    // Calcul à la main : boîte à 161, bornée à droite à 196 - 60 = 136, soit dx = -14 ;
    // sur le côté (sin = 0), elle passe sous la planète : dy = size + GAP = 11.
    assert.equal(label.dx, -14);
    assert.equal(label.dy, planet.size + GAP);
    assert.equal(label.scale, 1);
  });
});
