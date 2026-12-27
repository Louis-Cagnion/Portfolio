/*
Liens des fiches projet (todo.md, « Accès rapide ») : site en ligne, dépôt public et
publication LinkedIn, dans cet ordre, les mêmes en français et en anglais, réunis en une
phrase. Une fiche absente
de la table n'a aucun lien. Les dépôts des projets d'école sont privés : jamais liés.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readLocale } from '../helpers.mjs';

const LANGS = ['fr', 'en'];
const repo = (name) => `https://github.com/Louis-Cagnion/${name}`;
const pages = (name) => `https://louis-cagnion.github.io/${name}/`;
const post = (id) => `https://www.linkedin.com/feed/update/urn:li:activity:${id}/`;
const LINKS = {
  portfolio: [repo('Portfolio'), post('7531099938332614656')],
  chatbot: [repo('Chatbot'), post('7451267704898043904')],
  wiki: [
    pages('Heartopia_map_tracking'),
    repo('Heartopia_map_tracking'),
    post('7461880309450444800'),
  ],
  devpedia: [pages('Devpedia'), repo('Devpedia'), post('7488832742684770304')],
  codewars: [repo('Codewars'), post('7507201253605572608')],
  creativity_box: [repo('Creativity-box')],
  games: [repo('Games')],
  scop: [post('7531086873532878849')],
  ft_linux: [post('7531090657365372929')],
  little_penguin_1: [post('7534674166751342593')],
};
const PRIVATE = [
  'cub3d',
  'minishell',
  'webserv',
  'transcendence',
  'inception',
  'Ultimate_libft_C',
];

const projectsOf = (lang) => readLocale(lang).projects.systems.flatMap((s) => s.projects);
const hrefsOf = (project) => (project.links ?? []).map((link) => link.href);

for (const lang of LANGS) {
  describe(`liens des fiches (${lang})`, () => {
    test('chaque fiche porte exactement ses liens, dans l\'ordre', () => {
      const projects = projectsOf(lang);
      for (const project of projects)
        assert.deepEqual(hrefsOf(project), LINKS[project.id] ?? [], project.id);
      for (const id of Object.keys(LINKS))
        assert.ok(projects.some((p) => p.id === id), `fiche absente : ${id}`);
    });

    test('une seule phrase : l\'introduction est sur le premier lien seulement', () => {
      for (const project of projectsOf(lang))
        (project.links ?? []).forEach((link, i) => assert.equal(
          Boolean(link.intro),
          i === 0,
          `${project.id}, lien ${i + 1}`,
        ));
    });

    test('aucun dépôt privé n\'est lié', () => {
      const hrefs = projectsOf(lang).flatMap(hrefsOf);
      for (const name of PRIVATE)
        assert.ok(!hrefs.some((h) => h.toLowerCase() === repo(name).toLowerCase()), name);
    });
  });
}
