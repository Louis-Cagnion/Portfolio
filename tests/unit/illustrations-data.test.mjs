/*
Données de la section « Illustrations » des fiches (docs/design/plan.md, A3 ; contrat du
moniteur) : textes `projects.illustrations` et légende `label` de chaque média.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readLocale } from '../helpers.mjs';

const TEXTS = {
  fr: {
    title: 'Illustrations',
    show: 'Montrer : {title}',
    choose: 'Choisir un média',
    zoom: 'Agrandir : {title}',
  },
  en: {
    title: 'Illustrations',
    show: 'Show: {title}',
    choose: 'Choose a media',
    zoom: 'Enlarge: {title}',
  },
};

describe('section « Illustrations » des fiches', () => {
  for (const [lang, texts] of Object.entries(TEXTS)) {
    test(`data/${lang}.json : textes projects.illustrations`, () => {
      assert.deepEqual(readLocale(lang).projects.illustrations, texts);
    });

    test(`data/${lang}.json : chaque média de projet a une légende (label)`, () => {
      const media = readLocale(lang).projects.systems
        .flatMap((system) => system.projects)
        .flatMap((project) => project.media ?? []);
      assert.ok(media.length, 'aucun média dans les données');
      const bare = media.filter((item) => !item.label?.trim()).map((item) => item.src);
      assert.deepEqual(bare, [], 'médias sans label');
    });
  }
});
