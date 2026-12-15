/*
Contrat testé : data/fr.json et data/en.json, système `piscine` regroupé par notion (plan du
15/12/2026, « Attractivité » de todo.md). Les 20 modules d'origine sont figés dans
tests/fixtures/piscine-modules.json ; ils se retrouvent, sans perdre un texte, dans 8 fiches.
  - 8 projets, dans l'ordre des groupes, mêmes identifiants en FR et en EN ;
  - groupe de plusieurs modules : titre du groupe, `summary` = résumés d'origine joints par
    une espace, `tags` = tags d'origine sans doublon (ordre d'apparition), deux blocs :
    texte « Modules de ce groupe : » puis liste d'items « <titre du module> : <phrase> » ;
  - groupe d'un seul module (Rush01, BSQ) : le projet d'origine, inchangé ;
  - chaque phrase et chaque résumé d'origine se retrouve mot pour mot, une fois ;
  - l'introduction du système dit que chaque planète regroupe des modules.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFixture, readLocale } from '../helpers.mjs';

const LANGS = ['fr', 'en'];
const GROUPS = [
  { id: 'terminal-scripts', modules: ['shell00', 'shell01'],
    title: { fr: 'Terminal et scripts', en: 'Terminal and scripts' } },
  { id: 'c-foundations', modules: ['c00', 'c02', 'c03', 'c04', 'c06'],
    title: { fr: 'Fondations du C', en: 'C fundamentals' } },
  { id: 'memory-pointers', modules: ['c01', 'c07', 'c11'],
    title: { fr: 'Mémoire et pointeurs', en: 'Memory and pointers' } },
  { id: 'program-structure', modules: ['c08', 'c09', 'c10'],
    title: { fr: 'Structurer un programme', en: 'Structuring a program' } },
  { id: 'recursion-data', modules: ['c05', 'c12', 'c13'],
    title: {
      fr: 'Récursivité et structures de données',
      en: 'Recursion and data structures',
    } },
  { id: 'team-rushes', modules: ['rush00', 'rush02'],
    title: { fr: 'Rushs en équipe', en: 'Team rushes' } },
  { id: 'rush01', modules: ['rush01'], title: { fr: 'Rush01', en: 'Rush01' } },
  { id: 'bsq', modules: ['bsq'], title: { fr: 'BSQ', en: 'BSQ' } },
];
const LEAD = { fr: 'Modules de ce groupe :', en: 'Modules in this group:' };
const INTRO = { fr: /regroupe des modules/, en: /groups several modules/ };
const OLD_INTRO = { fr: /est l'un de ses modules/, en: /is one of its modules/ };

const originals = readFixture('piscine-modules.json');
const piscineOf = (lang) => readLocale(lang).projects.systems.find((s) => s.id === 'piscine');
const originalOf = (lang, id) => originals[lang].find((module) => module.id === id);
const unique = (list) => [...new Set(list)];

describe('Piscine regroupée par notion : structure', () => {
  for (const lang of LANGS) {
    test(`${lang} : les 8 groupes, dans l'ordre`, () => {
      assert.deepEqual(piscineOf(lang).projects.map((p) => p.id), GROUPS.map((g) => g.id));
    });

    test(`${lang} : un titre par groupe`, () => {
      const titles = piscineOf(lang).projects.map((p) => p.title);
      assert.deepEqual(titles, GROUPS.map((g) => g.title[lang]));
    });

    test(`${lang} : les 20 modules sont répartis sans oubli ni doublon`, () => {
      const used = GROUPS.flatMap((g) => g.modules);
      assert.deepEqual([...used].sort(), originals[lang].map((m) => m.id).sort());
    });

    test(`${lang} : l'introduction dit que chaque planète regroupe des modules`, () => {
      const { intro } = piscineOf(lang);
      assert.match(intro, INTRO[lang]);
      assert.doesNotMatch(intro, OLD_INTRO[lang]);
    });
  }
});

describe('Piscine regroupée par notion : fiche d\'un groupe de plusieurs modules', () => {
  for (const lang of LANGS) {
    for (const group of GROUPS.filter((g) => g.modules.length > 1)) {
      const modules = group.modules.map((id) => originalOf(lang, id));
      const project = () => piscineOf(lang).projects.find((p) => p.id === group.id);

      test(`${lang} ${group.id} : deux blocs, texte puis liste « module : phrase »`, () => {
        const items = modules.map((module) => `${module.title} : ${module.html}`);
        assert.deepEqual(project().blocks, [
          { type: 'text', html: LEAD[lang] },
          { type: 'list', items },
        ]);
      });

      test(`${lang} ${group.id} : résumé et tags tirés des modules`, () => {
        assert.equal(project().summary, modules.map((m) => m.summary).join(' '));
        assert.deepEqual(project().tags, unique(modules.flatMap((m) => m.tags)));
      });

      test(`${lang} ${group.id} : ni lien ni média`, () => {
        assert.deepEqual(project().links, []);
        assert.deepEqual(project().media, []);
      });
    }
  }
});

describe('Piscine regroupée par notion : groupe d\'un seul module', () => {
  for (const lang of LANGS) {
    for (const group of GROUPS.filter((g) => g.modules.length === 1)) {
      test(`${lang} ${group.id} : le projet d'origine, inchangé`, () => {
        const original = originalOf(lang, group.modules[0]);
        const project = piscineOf(lang).projects.find((p) => p.id === group.id);
        assert.deepEqual(project, {
          id: original.id,
          title: original.title,
          summary: original.summary,
          tags: original.tags,
          blocks: [{ type: 'text', html: original.html }],
          links: [],
          media: [],
        });
      });
    }
  }
});

describe('Piscine regroupée par notion : aucun texte perdu', () => {
  for (const lang of LANGS) {
    test(`${lang} : phrases et résumés d'origine retrouvés, une fois chacun`, () => {
      const { projects } = piscineOf(lang);
      const blocks = JSON.stringify(projects.map((p) => p.blocks));
      const summaries = projects.map((p) => p.summary).join('\n');
      const countIn = (haystack, text) => haystack.split(text).length - 1;
      for (const module of originals[lang]) {
        const escaped = JSON.stringify(module.html).slice(1, -1);
        assert.equal(countIn(blocks, escaped), 1, `phrase de ${module.id}`);
        assert.equal(countIn(summaries, module.summary), 1, `résumé de ${module.id}`);
      }
    });
  }
});
