/*
Contrat testé : chaque système de projets déclaré dans data/fr.json et data/en.json est
dessinable, sans autre modification que sa déclaration et sa teinte.
  - tintOf (js/sections/projects-art.js) renvoie deux couleurs pour le soleil et deux pour
    les planètes, pour chaque `projects.systems[].id` ;
  - systemRadii (js/sections/projects-layout.js) renvoie au moins un rayon positif ;
  - FR et EN déclarent les mêmes systèmes, dans le même ordre ;
  - rncp6 (décisions de Louis, 16/12/2026) : teinte corail sans couleur commune avec
    pro, perso, school ou piscine ; nom « RNCP6 » et projets scop, ft_linux,
    little_penguin_1 dans cet ordre, en FR et EN ; introduction à cinq systèmes.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { importModule, readLocale } from '../helpers.mjs';

const art = await importModule('js/sections/projects-art.js');
const layout = await importModule('js/sections/projects-layout.js');
const idsOf = (lang) => readLocale(lang).projects.systems.map((system) => system.id);
const colorsOf = (tint) => [...tint.sun, ...tint.planet].map((color) => color.toLowerCase());
const OTHERS = ['pro', 'perso', 'school', 'piscine'];

describe('systèmes de projets déclarés dans les données', () => {
  test('FR et EN déclarent les mêmes systèmes, dans le même ordre', () => {
    assert.deepEqual(idsOf('en'), idsOf('fr'));
  });

  for (const id of idsOf('fr')) {
    test(`${id} : une teinte de soleil et de planète`, () => {
      const tint = art.tintOf(id);
      assert.equal(tint.sun.length, 2, `soleil de ${id}`);
      assert.equal(tint.planet.length, 2, `planète de ${id}`);
    });

    test(`${id} : des rayons d'orbite positifs`, () => {
      const radii = layout.systemRadii(id, { phone: false, maxRadius: 200 });
      assert.equal(radii.length > 0 && radii.every((radius) => radius > 0), true);
    });
  }

  test('un système sans teinte est refusé en nommant son identifiant', () => {
    assert.throws(() => art.tintOf('inconnu'), /inconnu/);
  });
});

describe('système rncp6, teinte corail', () => {
  test('soleil et planète aux couleurs de Louis', () => {
    assert.deepEqual(art.tintOf('rncp6'), {
      sun: ['#ffe9e2', '#ee6a52'],
      planet: ['#ffcabb', '#b8412c'],
    });
  });

  test('aucune couleur de soleil ni de planète commune avec les autres', () => {
    const mine = colorsOf(art.tintOf('rncp6'));
    for (const id of OTHERS) {
      const shared = mine.filter((color) => colorsOf(art.tintOf(id)).includes(color));
      assert.deepEqual(shared, [], `couleur commune avec ${id}`);
    }
  });
});

describe('introduction de la rubrique Projets', () => {
  test('FR : « Cinq systèmes stellaires »', () => {
    const lede = readLocale('fr').projects.lede;
    assert.ok(lede.includes('Cinq systèmes'), `projects.lede : « ${lede} »`);
  });

  test('EN : « Five star systems »', () => {
    const lede = readLocale('en').projects.lede;
    assert.ok(lede.includes('Five star systems'), `projects.lede : « ${lede} »`);
  });
});

describe('système rncp6, données', () => {
  for (const lang of ['fr', 'en']) {
    test(`${lang} : nom « RNCP6 », projets scop, ft_linux, little_penguin_1 (ordre)`, () => {
      const system = readLocale(lang).projects.systems.find((each) => each.id === 'rncp6');
      assert.ok(system, 'système rncp6 absent');
      assert.equal(system.name, 'RNCP6');
      assert.deepEqual(
        system.projects.map((project) => project.id),
        ['scop', 'ft_linux', 'little_penguin_1'],
      );
    });
  }
});
