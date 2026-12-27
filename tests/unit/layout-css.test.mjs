/* Feuille de mise en page : invariants que le banc navigateur ne peut pas jouer (il ne règle
pas la taille de police du navigateur). */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const css = readFileSync(new URL('../../css/layout.css', import.meta.url), 'utf8');

test('la marge de défilement du bas grandit avec la police, comme la barre d\'onglets', () => {
  const [, value] = css.match(/scroll-padding-bottom:\s*([^;]+);/);
  assert.match(value, /rem/);
});
