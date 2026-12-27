/*
Données des « Projets phares » (docs/design/plan.md, A1, A2, A4 ; contrat du moniteur) :
`projects.featured`, `media` des projets, textes `home.featured` et `ui.viewer`, en français
et en anglais, et fichiers des médias (présents, au plus 5 Mo comme tout fichier d'assets/).
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readLocale, ROOT } from '../helpers.mjs';

const LANGS = ['fr', 'en'];
const FEATURED = ['devpedia', 'wiki', 'transcendence'];
const WITH_MEDIA = ['devpedia', 'wiki']; // projets phares qui montrent déjà un média
const MAX_BYTES = 5 * 1024 * 1024;
const HOME_TEXTS = {
  fr: {
    title: 'Projets phares',
    open: 'Voir la fiche',
    soon: 'Illustrations à venir',
    zoom: 'Agrandir : {title}',
  },
  en: {
    title: 'Featured projects',
    open: 'View project',
    soon: 'Illustrations coming soon',
    zoom: 'Enlarge: {title}',
  },
};
const VIEWER_TEXTS = {
  fr: {
    close: 'Fermer',
    zoomIn: 'Zoomer',
    zoomOut: 'Dézoomer',
    previous: 'Média précédent',
    next: 'Média suivant',
    position: '{current} sur {total}',
    imageMissing: 'Image indisponible',
    videoMissing: 'Vidéo indisponible',
  },
  en: {
    close: 'Close',
    zoomIn: 'Zoom in',
    zoomOut: 'Zoom out',
    previous: 'Previous media',
    next: 'Next media',
    position: '{current} of {total}',
    imageMissing: 'Image unavailable',
    videoMissing: 'Video unavailable',
  },
};

const projectsOf = (lang) => readLocale(lang).projects.systems.flatMap((s) => s.projects);

/** Bloc annoncé par les données : sans lui, les règles sur les médias ne jugent rien. */
function needFeatured(lang) {
  const { featured } = readLocale(lang).projects;
  assert.ok(Array.isArray(featured), `data/${lang}.json : projects.featured absent`);
  return featured;
}

/** Écarts d'un média au contrat, pour le projet `id`. */
function mediaProblems(media, id) {
  if (media === null || typeof media !== 'object') return ['média qui n\'est pas un objet'];
  const problems = [];
  const file = (field, extension) => {
    const pattern = new RegExp(`^assets/projects/${id}/[^/\\\\]+\\.${extension}$`);
    if (!pattern.test(media[field] ?? ''))
      problems.push(`${field} « ${media[field]} » hors de la forme ` +
        `assets/projects/${id}/<nom>.${extension}`);
    else if (!statSync(join(ROOT, media[field]), { throwIfNoEntry: false })?.isFile())
      problems.push(`${field} : fichier ${media[field]} introuvable`);
  };
  if (media.type === 'image') file('src', 'webp');
  else if (media.type === 'video') {
    file('src', 'mp4');
    file('poster', 'webp');
  } else problems.push(`type « ${media.type} » ni image ni video`);
  if (typeof media.alt !== 'string' || !media.alt.trim()) problems.push('alt absent ou vide');
  return problems;
}

/**
 * Numéros des lignes où un même objet du texte JSON répète la clé "media" : JSON.parse ne
 * garde que la dernière, sans rien signaler.
 */
function duplicateMediaLines(text) {
  const open = []; // un booléen par objet ouvert : "media" déjà vue
  const lines = [];
  for (const match of text.matchAll(/"((?:[^"\\]|\\.)*)"(\s*:)?|[{}]/g)) {
    const [token, key, colon] = match;
    if (token === '{') open.push(false);
    else if (token === '}') open.pop();
    else if (colon && key === 'media') {
      if (open.at(-1)) lines.push(text.slice(0, match.index).split('\n').length);
      open[open.length - 1] = true;
    }
  }
  return lines;
}

/** Fichiers d'un dossier, sous-dossiers compris. */
const filesUnder = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const path = join(dir, entry.name);
  return entry.isDirectory() ? filesUnder(path) : [path];
});

describe('projets phares : données', () => {
  for (const lang of LANGS) {
    test(`${lang} : projects.featured, la vedette d'abord`, () => {
      assert.deepEqual(needFeatured(lang), FEATURED);
      const known = new Set(projectsOf(lang).map((p) => p.id));
      for (const id of FEATURED) assert.ok(known.has(id), `${lang} : projet ${id} absent`);
    });

    test(`${lang} : textes home.featured`, () => {
      assert.deepEqual(readLocale(lang).home.featured, HOME_TEXTS[lang]);
    });

    test(`${lang} : textes ui.viewer`, () => {
      assert.deepEqual(readLocale(lang).ui.viewer, VIEWER_TEXTS[lang]);
    });

    test(`${lang} : chaque média suit le contrat et son fichier existe`, () => {
      needFeatured(lang);
      const problems = projectsOf(lang).flatMap((project) => {
        const media = project.media ?? [];
        if (!Array.isArray(media)) return [`${project.id} : media n'est pas une liste`];
        return media.flatMap((each, i) => mediaProblems(each, project.id)
          .map((problem) => `${project.id}.media[${i}] : ${problem}`));
      });
      assert.deepEqual(problems, [], `data/${lang}.json :\n${problems.join('\n')}`);
    });

    test(`${lang} : devpedia et wiki ont au moins un média`, () => {
      const projects = projectsOf(lang);
      const bare = WITH_MEDIA
        .filter((id) => !projects.find((p) => p.id === id)?.media?.length);
      assert.deepEqual(bare, [], `data/${lang}.json : sans média : ${bare.join(', ')}`);
    });

    test(`${lang} : aucune clé media en double dans un projet (texte brut)`, () => {
      const lines = duplicateMediaLines(readFileSync(join(ROOT, `data/${lang}.json`), 'utf8'));
      assert.deepEqual(lines, [], `data/${lang}.json : media en double, ligne(s) ${lines}`);
    });
  }

  test('titres de projets distincts : la fiche rend le focus à la planète par son titre', () => {
    for (const lang of LANGS) {
      const titles = projectsOf(lang).map(({ title }) => title);
      const twice = titles.filter((title, k) => titles.indexOf(title) !== k);
      assert.deepEqual(twice, [], `data/${lang}.json : titres en double`);
    }
  });

  test('chaque vidéo a son image d\'attente, sinon sa vignette serait vide', () => {
    const bare = LANGS.flatMap((lang) => projectsOf(lang).flatMap((project) => (
      (project.media ?? [])
        .filter(({ type, poster }) => type === 'video' && !poster)
        .map(({ src }) => `${lang} : ${src}`)
    )));
    assert.deepEqual(bare, []);
  });

  test('type, src et poster des médias égaux en français et en anglais', () => {
    needFeatured('fr');
    const files = (lang) => projectsOf(lang).map((project) => ({
      id: project.id,
      media: (project.media ?? []).map(({ type, src, poster }) => ({ type, src, poster })),
    }));
    assert.deepEqual(files('en'), files('fr'));
  });

  test('aucun fichier sous assets/ de plus de 5 Mo', () => {
    needFeatured('fr');
    const heavy = filesUnder(join(ROOT, 'assets'))
      .filter((path) => statSync(path).size > MAX_BYTES);
    assert.deepEqual(heavy, [], `fichiers de plus de 5 Mo : ${heavy.join(', ')}`);
  });
});
