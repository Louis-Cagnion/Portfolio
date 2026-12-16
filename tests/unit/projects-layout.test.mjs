/*
Contrat testé : js/sections/projects-layout.js (placement des planètes de Projets).
Module pur, sans accès au DOM. Valeurs de la maquette validée (historique git, a49d2a5).
  planetSize(project) -> 7 + min(6, 1.4 x nombre de blocs) (text et list comptés) ;
  systemRadii(systemId, { phone }) -> [72, 120, 168] pour tout système, Piscine comprise,
    au bureau comme au téléphone, sans rayon maximal à fournir (maxRadius sans effet) ;
  planetSlots(system, { phone, systemIndex }) ->
    [{ id, ring, radius, angle, size }],
    un élément par projet, dans l'ordre ; pour tout système, Piscine comprise, quel que soit
    le nombre de projets et le mode : ring = j % 3, angle = j x 2.4 + systemIndex (défaut 0),
    size = planetSize du projet (la longueur des textes n'y entre jamais) ;
  le module n'exporte plus aucun identifiant de système (PISCINE_ID retiré) ;
  splitTitle(title) -> [title] sans espace, sinon coupe à l'espace le plus proche du
    milieu (à égalité le premier), l'espace supprimé ;
  nearestPlanet et HIT_RADIUS n'existent plus (toucher au centre le plus proche, propre à
    l'ancienne Piscine sur téléphone).
Position, anneau, rayon, angle et taille ne dépendent que de l'ordre des projets et de leur
nombre de blocs, jamais des textes, de la langue ni de l'identifiant du système.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { clone, deepFreeze, importModule, readLocale } from '../helpers.mjs';

const EPS = 1e-9;
const LANGS = ['fr', 'en'];

const load = async () => {
  const mod = await importModule('js/sections/projects-layout.js');
  const names = ['planetSize', 'systemRadii', 'planetSlots', 'splitTitle'];
  for (const name of names) {
    assert.equal(typeof mod[name], 'function', `projects-layout.js doit exporter ${name}`);
  }
  return mod;
};

const near = (actual, expected, message) => {
  assert.ok(
    Math.abs(actual - expected) < EPS,
    `${message ?? 'valeur'} : ${actual} attendu ${expected}`,
  );
};
const nearAll = (actual, expected, message) => {
  assert.equal(actual.length, expected.length, `${message} : longueur`);
  expected.forEach((value, i) => near(actual[i], value, `${message}[${i}]`));
};

const makeProject = (id, blockCount) => ({
  id,
  title: `Titre ${id}`,
  summary: `Résumé ${id}`,
  tags: ['a', 'b'],
  blocks: Array.from({ length: blockCount }, (_, i) =>
    i % 2 ? { type: 'list', items: [`item ${i}`] } : { type: 'text', html: `Texte ${i}` }),
});
const makeSystem = (id, count) => ({
  id,
  name: `Système ${id}`,
  intro: 'Introduction',
  projects: Array.from({ length: count }, (_, j) => makeProject(`${id}-${j}`, (j % 6) + 1)),
});

describe('planetSize', () => {
  test('1 bloc : 8,4', async () => {
    const { planetSize } = await load();
    near(planetSize(makeProject('p', 1)), 8.4);
  });

  test('4 blocs : 12,6', async () => {
    const { planetSize } = await load();
    near(planetSize(makeProject('p', 4)), 12.6);
  });

  test('5 blocs et plus : plafonné à 13', async () => {
    const { planetSize } = await load();
    for (const count of [5, 6, 10, 1000]) {
      near(planetSize(makeProject('p', count)), 13, `${count} blocs`);
    }
  });

  test('0 bloc : 7', async () => {
    const { planetSize } = await load();
    near(planetSize(makeProject('p', 0)), 7);
  });

  test('compte les blocs text et list de la même façon', async () => {
    const { planetSize } = await load();
    const texts = { blocks: [{ type: 'text', html: 'a' }, { type: 'text', html: 'b' }] };
    const lists = { blocks: [{ type: 'list', items: ['a'] }, { type: 'list', items: ['b'] }] };
    near(planetSize(texts), 9.8);
    near(planetSize(lists), 9.8);
  });

  test('croît avec le nombre de blocs puis reste constant', async () => {
    const { planetSize } = await load();
    const sizes = [0, 1, 2, 3, 4, 5, 6, 7].map(n => planetSize(makeProject('p', n)));
    for (let i = 1; i < sizes.length; i++) {
      assert.ok(sizes[i] >= sizes[i - 1] - EPS, `taille décroissante à ${i} blocs`);
    }
  });

  test('projet sans tableau blocks : lève, ou renvoie 7', async () => {
    const { planetSize } = await load();
    for (const bad of [{ id: 'x' }, { id: 'x', blocks: null }, { id: 'x', blocks: 'abc' }]) {
      try {
        near(planetSize(bad), 7, 'projet sans blocs');
      } catch (error) {
        assert.ok(error instanceof Error);
        assert.notEqual(error.name, 'AssertionError', error.message);
      }
    }
  });

  test('ne modifie pas un projet gelé', async () => {
    const { planetSize } = await load();
    const project = deepFreeze(makeProject('p', 3));
    near(planetSize(project), 11.2);
  });
});

describe('systemRadii', () => {
  test('tous les systèmes, Piscine comprise : [72, 120, 168], sans maxRadius', async () => {
    const { systemRadii } = await load();
    for (const id of ['pro', 'perso', 'school', 'piscine']) {
      for (const phone of [false, true]) {
        nearAll(systemRadii(id, { phone }), [72, 120, 168], `${id}, phone ${phone}`);
      }
    }
  });

  test('maxRadius fourni, absent ou invalide : sans effet', async () => {
    const { systemRadii } = await load();
    for (const id of ['school', 'piscine']) {
      for (const maxRadius of [215, 100, NaN, 0, -5, undefined]) {
        const radii = systemRadii(id, { phone: false, maxRadius });
        nearAll(radii, [72, 120, 168], `${id}, maxRadius ${maxRadius}`);
      }
    }
  });

  test('renvoie un tableau neuf à chaque appel', async () => {
    const { systemRadii } = await load();
    const first = systemRadii('pro', { phone: false });
    first[0] = -1;
    nearAll(systemRadii('pro', { phone: false }), [72, 120, 168], 'second appel');
  });
});

describe('planetSlots, hors Piscine', () => {
  test('ring = j % 3 et angle = j x 2.4, au bureau et au téléphone', async () => {
    const { planetSlots } = await load();
    const system = makeSystem('school', 16);
    for (const phone of [false, true]) {
      const slots = planetSlots(system, { phone });
      assert.equal(slots.length, 16);
      slots.forEach((slot, j) => {
        assert.equal(slot.id, system.projects[j].id);
        assert.equal(slot.ring, j % 3);
        near(slot.angle, j * 2.4, `angle ${j}`);
        near(slot.radius, [72, 120, 168][j % 3], `rayon ${j}`);
      });
    }
  });

  test('systemIndex s\'ajoute à l\'angle, rien d\'autre ne change', async () => {
    const { planetSlots } = await load();
    const system = makeSystem('perso', 9);
    const base = planetSlots(system, { phone: false, systemIndex: 0 });
    for (const systemIndex of [1, 2, 3]) {
      const shifted = planetSlots(system, { phone: false, systemIndex });
      shifted.forEach((slot, j) => {
        near(slot.angle, base[j].angle + systemIndex, `angle ${j}`);
        assert.deepEqual({ ...slot, angle: 0 }, { ...base[j], angle: 0 });
      });
    }
  });

  test('systemIndex absent vaut 0', async () => {
    const { planetSlots } = await load();
    const system = makeSystem('pro', 8);
    assert.deepEqual(planetSlots(system, { phone: false }), planetSlots(system, {
      phone: false,
      systemIndex: 0,
    }));
  });

  test('size = planetSize du projet', async () => {
    const { planetSlots, planetSize } = await load();
    const system = makeSystem('pro', 8);
    planetSlots(system, { phone: false }).forEach((slot, j) => {
      near(slot.size, planetSize(system.projects[j]), `taille ${j}`);
    });
  });

  test('système sans projet : tableau vide', async () => {
    const { planetSlots } = await load();
    assert.deepEqual(planetSlots(makeSystem('pro', 0), { phone: false }), []);
  });
});

describe('planetSlots, la Piscine suit la disposition commune', () => {
  test('le module n\'exporte aucun identifiant de système', async () => {
    const mod = await load();
    assert.equal('PISCINE_ID' in mod, false);
  });

  test('ring = j % 3, angle = j x 2.4, rayons communs, quel que soit le nombre', async () => {
    const { planetSlots } = await load();
    for (const count of [0, 1, 8, 20]) {
      for (const phone of [false, true]) {
        const system = makeSystem('piscine', count);
        const slots = planetSlots(system, { phone });
        assert.equal(slots.length, count, `${count} projets`);
        slots.forEach((slot, j) => {
          assert.equal(slot.id, system.projects[j].id);
          assert.equal(slot.ring, j % 3, `anneau ${j}`);
          near(slot.angle, j * 2.4, `angle ${j}`);
          near(slot.radius, [72, 120, 168][j % 3], `rayon ${j}`);
        });
      }
    }
  });

  test('systemIndex s\'ajoute à l\'angle', async () => {
    const { planetSlots } = await load();
    const system = makeSystem('piscine', 8);
    planetSlots(system, { phone: true, systemIndex: 3 }).forEach((slot, j) => {
      near(slot.angle, j * 2.4 + 3, `angle ${j}`);
    });
  });

  test('size = planetSize du projet, jamais la longueur de son texte', async () => {
    const { planetSlots, planetSize } = await load();
    const system = makeSystem('piscine', 8);
    system.projects[2].blocks[0].html = 'y'.repeat(900);
    system.projects[5].blocks[0].html = '';
    for (const phone of [false, true]) {
      planetSlots(system, { phone }).forEach((slot, j) => {
        near(slot.size, planetSize(system.projects[j]), `taille ${j}`);
      });
    }
  });
});

describe('planetSlots, données réelles', () => {
  for (const lang of LANGS) {
    test(`${lang} : 5 systèmes, une orbite et des valeurs finies par projet`, async () => {
      const { planetSlots, systemRadii } = await load();
      const systems = readLocale(lang).projects.systems;
      assert.deepEqual(systems.map(s => s.id), ['pro', 'perso', 'rncp6', 'school', 'piscine']);
      systems.forEach((system, systemIndex) => {
        for (const phone of [false, true]) {
          const options = { phone, systemIndex };
          const slots = planetSlots(system, options);
          const radii = systemRadii(system.id, options);
          assert.deepEqual(slots.map(s => s.id), system.projects.map(p => p.id));
          for (const slot of slots) {
            for (const key of ['ring', 'radius', 'angle', 'size']) {
              assert.ok(Number.isFinite(slot[key]), `${system.id} ${slot.id} : ${key}`);
            }
            assert.ok(Number.isInteger(slot.ring) && slot.ring >= 0, `${slot.id} : ring`);
            assert.ok(slot.ring < radii.length, `${slot.id} : planète sans orbite`);
            near(slot.radius, radii[slot.ring], `${slot.id} : rayon`);
            assert.ok(slot.size >= 7 - EPS && slot.size <= 13 + EPS, `${slot.id} : taille`);
          }
        }
      });
    });

    test(`${lang} : la Piscine compte 8 planètes`, () => {
      const piscine = readLocale(lang).projects.systems.find(s => s.id === 'piscine');
      assert.equal(piscine.projects.length, 8);
    });
  }
});

describe('planetSlots, indépendance de la langue', () => {
  test('fr et en donnent les mêmes sorties', async () => {
    const { planetSlots } = await load();
    const fr = readLocale('fr').projects.systems;
    const en = readLocale('en').projects.systems;
    fr.forEach((system, systemIndex) => {
      for (const phone of [false, true]) {
        const options = { phone, systemIndex };
        assert.deepEqual(planetSlots(system, options), planetSlots(en[systemIndex], options));
      }
    });
  });

  test('textes réécrits : sorties inchangées', async () => {
    const { planetSlots } = await load();
    const systems = readLocale('fr').projects.systems;
    systems.forEach((system, systemIndex) => {
      const changed = clone(system);
      changed.name = 'Autre nom';
      changed.intro = 'Autre introduction';
      for (const project of changed.projects) {
        project.title = `Titre réécrit ${'é'.repeat(80)}`;
        project.summary = '';
        project.tags = ['x'];
        for (const block of project.blocks) {
          if (block.html !== undefined) block.html = 'y'.repeat(900);
          if (block.items !== undefined) block.items = block.items.map(() => 'z');
        }
      }
      for (const phone of [false, true]) {
        const options = { phone, systemIndex };
        assert.deepEqual(planetSlots(changed, options), planetSlots(system, options));
      }
    });
  });

  test('entrées gelées : jamais modifiées, sortie identique', async () => {
    const { planetSlots, systemRadii, planetSize } = await load();
    const systems = deepFreeze(clone(readLocale('fr').projects.systems));
    const reference = readLocale('fr').projects.systems;
    systems.forEach((system, systemIndex) => {
      const options = deepFreeze({ phone: true, systemIndex });
      const expected = planetSlots(reference[systemIndex], options);
      assert.deepEqual(planetSlots(system, options), expected);
      systemRadii(system.id, options);
      system.projects.forEach(project => planetSize(project));
    });
    assert.deepEqual(systems, reference);
  });
});

describe('splitTitle', () => {
  test('sans espace : le titre seul', async () => {
    const { splitTitle } = await load();
    assert.deepEqual(splitTitle('Portfolio'), ['Portfolio']);
    assert.deepEqual(splitTitle(''), ['']);
  });

  test('un seul espace : coupe là, espace supprimé', async () => {
    const { splitTitle } = await load();
    assert.deepEqual(splitTitle('Hello world'), ['Hello', 'world']);
    assert.deepEqual(splitTitle('a bcdefghij'), ['a', 'bcdefghij']);
  });

  test('plusieurs espaces : le plus proche du milieu', async () => {
    const { splitTitle } = await load();
    // milieu 10,5 : espaces en 2, 8 et 11 -> 11 (distance 0,5)
    assert.deepEqual(splitTitle('Un outil de recherche'), ['Un outil de', 'recherche']);
    assert.deepEqual(splitTitle('aaaa bb cccccccc'), ['aaaa bb', 'cccccccc']);
  });

  test('à égalité de distance : le premier espace', async () => {
    const { splitTitle } = await load();
    // longueur 7, milieu 3,5 : espaces en 3 et 4, distances 0,5 et 0,5
    assert.deepEqual(splitTitle('abc  de'), ['abc', ' de']);
  });

  test('espace en tête ou en queue : coupe sans perdre le reste', async () => {
    const { splitTitle } = await load();
    assert.deepEqual(splitTitle(' abc'), ['', 'abc']);
    assert.deepEqual(splitTitle('abc '), ['abc', '']);
  });

  test('reconstitue le titre : avant + espace + après', async () => {
    const { splitTitle } = await load();
    for (const lang of LANGS) {
      for (const system of readLocale(lang).projects.systems) {
        for (const { title } of system.projects) {
          const parts = splitTitle(title);
          assert.ok(parts.length === 1 || parts.length === 2);
          assert.equal(parts.join(' '), title);
        }
      }
    }
  });
});
