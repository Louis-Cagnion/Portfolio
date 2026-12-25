/*
Format des images de la section « Illustrations » : chaque image de assets/projects/ citée
par `media` dans data/fr.json est au 16:10, format du hublot, lu dans l'en-tête webp.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROOT_URL, readLocale } from '../helpers.mjs';

const VIDEO = /\.(mp4|webm)$/;

/** Dimensions lues dans chacune des trois formes d'un fichier webp. */
const READERS = {
  'VP8 ': (data) => [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff],
  VP8L: (data) => {
    const bits = data.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  },
  VP8X: (data) => [data.readUIntLE(24, 3) + 1, data.readUIntLE(27, 3) + 1],
};

/** [largeur, hauteur] d'un fichier webp ; lève si ce n'en est pas un. */
function webpSize(src) {
  const data = readFileSync(new URL(src, ROOT_URL));
  const isWebp = data.toString('latin1', 0, 4) === 'RIFF'
    && data.toString('latin1', 8, 12) === 'WEBP';
  const read = READERS[data.toString('latin1', 12, 16)];
  assert.ok(isWebp && read, `${src} : en-tête webp non reconnu`);
  return read(data);
}

test('chaque image des médias de assets/projects/ est au format 16:10', () => {
  const images = readLocale('fr').projects.systems
    .flatMap((system) => system.projects)
    .flatMap((project) => project.media ?? [])
    .map((item) => item.src)
    .filter((src) => src.startsWith('assets/projects/') && !VIDEO.test(src));
  assert.ok(images.length, 'aucune image dans les données');
  const wrong = images.flatMap((src) => {
    const [width, height] = webpSize(src);
    return width * 10 === height * 16 ? [] : [`${src} : ${width} x ${height}`];
  });
  assert.deepEqual(wrong, [], 'images hors du format 16:10');
});
