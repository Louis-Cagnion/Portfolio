/*
Tests de l'aperçu du lien partagé : balises d'index.html, image et fraîcheur de l'image.
Critères : docs/design/plan.md, « Aperçu du lien partagé ».
*/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT, readLocale } from './helpers.mjs';
import { signature } from '../tools/share-image/signature.mjs';

const SITE = 'https://louis-cagnion.github.io/Portfolio/';
const IMAGE = 'assets/share.png';
const MAX_BYTES = 5 * 1024 * 1024;

const html = readFileSync(join(ROOT, 'index.html'), 'utf8');

/** Valeur de l'attribut `content` de la balise meta nommée, sinon null. */
function meta(name) {
  const found = html.match(
    new RegExp(`<meta\\s+(?:name|property)="${name}"\\s+content="([^"]*)"`),
  );
  return found ? found[1] : null;
}

test('titre et description de la page reprennent data/fr.json', () => {
  const { title, description } = readLocale('fr').meta;
  assert.equal(html.match(/<title>([^<]*)<\/title>/)?.[1], title);
  assert.equal(meta('og:title'), title);
  assert.equal(meta('og:image:alt'), title);
  assert.equal(meta('description'), description);
  assert.equal(meta('og:description'), description);
});

test('le titre commence par le nom, suivi du métier, dans les deux langues', () => {
  for (const lang of ['fr', 'en'])
    assert.match(readLocale(lang).meta.title, /^Louis Cagnion, \S/);
});

test('adresse, type et carte de l\'aperçu', () => {
  assert.equal(html.match(/<link rel="canonical" href="([^"]*)">/)?.[1], SITE);
  assert.equal(meta('og:url'), SITE);
  assert.equal(meta('og:type'), 'website');
  assert.equal(meta('twitter:card'), 'summary_large_image');
});

test('image absolue, 1200 x 630, 5 Mo au plus', () => {
  assert.equal(meta('og:image'), SITE + IMAGE);
  assert.equal(meta('og:image:width'), '1200');
  assert.equal(meta('og:image:height'), '630');
  const path = join(ROOT, IMAGE);
  assert.ok(existsSync(path), `${IMAGE} absente`);
  const header = readFileSync(path).subarray(0, 24);
  assert.equal(header.toString('latin1', 1, 4), 'PNG');
  assert.deepEqual([header.readUInt32BE(16), header.readUInt32BE(20)], [1200, 630]);
  assert.ok(statSync(path).size <= MAX_BYTES, `${IMAGE} dépasse 5 Mo`);
});

test('l\'image vient des données actuelles', () => {
  const stamp = readFileSync(join(ROOT, 'tools/share-image/signature.txt'), 'utf8').trim();
  assert.equal(
    stamp,
    signature(readLocale('fr')),
    'image périmée : lancer node tools/share-image/generate.mjs',
  );
});

test('la signature change avec le titre, un système ou un projet de plus', () => {
  const data = readLocale('fr');
  const [first] = data.projects.systems;
  const withProject = structuredClone(data);
  withProject.projects.systems[0].projects.push({ id: 'new-project' });
  const withSystem = structuredClone(data);
  withSystem.projects.systems.push({ id: 'new-system', projects: [first.projects[0]] });
  const renamed = structuredClone(data);
  renamed.meta.title += ' senior';
  for (const changed of [withProject, withSystem, renamed])
    assert.notEqual(signature(changed), signature(data));
});
