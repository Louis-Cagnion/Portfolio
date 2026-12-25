/*
Noms des flèches entre fiches de projets : textes `projects.previous` et `projects.next`
(contrat du moniteur). Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readLocale } from '../helpers.mjs';

const TEXTS = {
  fr: { previous: 'Projet précédent', next: 'Projet suivant' },
  en: { previous: 'Previous project', next: 'Next project' },
};

describe('flèches des fiches de projets', () => {
  for (const [lang, texts] of Object.entries(TEXTS))
    test(`data/${lang}.json : textes projects.previous et projects.next`, () => {
      const { previous, next } = readLocale(lang).projects;
      assert.deepEqual({ previous, next }, texts);
    });
});
