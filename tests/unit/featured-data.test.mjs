/*
Données des « Projets phares » (docs/design/plan.md, A1, A2, A4 ; contrat du moniteur) :
`projects.featured`, `media` des projets, textes `home.featured` et `ui.viewer`, en français
et en anglais, et fichiers des médias (présents, au plus 5 Mo comme tout fichier d'assets/).
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { readLocale, ROOT } from '../helpers.mjs';

const LANGS = ['fr', 'en'];
const FEATURED = ['devpedia', 'wiki', 'transcendence'];
const MAX_BYTES = 5 * 1024 * 1024;
const HOME_TEXTS = {
  fr: {
    title: 'Projets phares',
    open: 'Voir la fiche',
    soon: 'Capture à venir',
    zoom: 'Agrandir : {title}',
  },
  en: {
    title: 'Featured projects',
    open: 'View project',
    soon: 'Screenshot coming soon',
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
  }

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
