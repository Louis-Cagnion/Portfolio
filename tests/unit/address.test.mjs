/*
Contrat testé : js/core/address.js (`location` et `history` factices).
  showDetail(view, detail, { replace }) : ajoute une entrée marquée `opened` à l'ouverture,
    remplace l'adresse si un détail y est déjà ou sur demande ; sans effet hors de `view`.
  hideDetail(view) : revient sur l'entrée ajoutée, sinon remplace l'adresse par `#view`.
  Retour en cours (asynchrone, fini par `popstate`) : jamais un second, et une ouverture
  demandée entre-temps est notée à son arrivée.
Lancer : node --test (depuis la racine du dépôt).
*/
import { test, describe, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { importModule } from '../helpers.mjs';

const load = () => importModule('js/core/address.js');
let calls;
let arrive; // rappel `popstate` du retour en cours

function stub(hash, state = null) {
  calls = [];
  arrive?.(); // retour resté en cours dans le cas précédent
  arrive = null;
  globalThis.addEventListener = (type, listener) => {
    if (type === 'popstate') arrive = () => {
      arrive = null;
      listener();
    };
  };
  globalThis.location = { hash };
  globalThis.history = {
    state,
    pushState: (data, _, url) => calls.push(['push', data, url]),
    replaceState: (data, _, url) => calls.push(['replace', data, url]),
    back: () => calls.push(['back']),
  };
}

beforeEach(() => stub('#projects'));

describe('showDetail', () => {
  test('ouverture : entrée ajoutée et marquée', async () => {
    const { showDetail } = await load();
    showDetail('projects', 'wiki');
    assert.deepEqual(calls, [['push', { opened: true }, '#projects/wiki']]);
  });

  test('autre fiche : adresse remplacée, marque gardée', async () => {
    const { showDetail } = await load();
    stub('#projects/wiki', { opened: true });
    showDetail('projects', 'chatbot');
    assert.deepEqual(calls, [['replace', { opened: true }, '#projects/chatbot']]);
  });

  test('sur demande : adresse remplacée sans entrée', async () => {
    const { showDetail } = await load();
    showDetail('projects', 'wiki', { replace: true });
    assert.deepEqual(calls, [['replace', null, '#projects/wiki']]);
  });

  test('détail déjà dans l\'adresse, ou autre rubrique : rien', async () => {
    const { showDetail } = await load();
    stub('#projects/wiki');
    showDetail('projects', 'wiki');
    showDetail('skills', 'systems');
    assert.deepEqual(calls, []);
  });
});

describe('hideDetail', () => {
  test('entrée ajoutée par le site : retour', async () => {
    const { hideDetail } = await load();
    stub('#projects/wiki', { opened: true });
    hideDetail('projects');
    assert.deepEqual(calls, [['back']]);
  });

  test('arrivée par un lien direct : adresse remplacée', async () => {
    const { hideDetail } = await load();
    stub('#projects/wiki');
    hideDetail('projects');
    assert.deepEqual(calls, [['replace', null, '#projects']]);
  });

  test('sans détail, ou autre rubrique : rien', async () => {
    const { hideDetail } = await load();
    hideDetail('projects');
    stub('#skills/systems', { opened: true });
    hideDetail('projects');
    assert.deepEqual(calls, []);
  });
});

describe('retour en cours', () => {
  test('deux fermetures : un seul retour', async () => {
    const { hideDetail } = await load();
    stub('#projects/wiki', { opened: true });
    hideDetail('projects');
    hideDetail('projects');
    assert.deepEqual(calls, [['back']]);
  });

  test('ouverture pendant le retour : notée à son arrivée', async () => {
    const { hideDetail, showDetail } = await load();
    stub('#projects/wiki', { opened: true });
    hideDetail('projects');
    showDetail('projects', 'chatbot');
    assert.deepEqual(calls, [['back']]);
    globalThis.location.hash = '#projects';
    globalThis.history.state = null;
    arrive();
    assert.deepEqual(calls.at(-1), ['push', { opened: true }, '#projects/chatbot']);
  });

  test('ouverte puis refermée pendant le retour : rien à noter', async () => {
    const { hideDetail, showDetail } = await load();
    stub('#projects/wiki', { opened: true });
    hideDetail('projects');
    showDetail('projects', 'chatbot');
    hideDetail('projects');
    globalThis.location.hash = '#projects';
    arrive();
    assert.deepEqual(calls, [['back']]);
  });
});
