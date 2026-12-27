/*
Chrome sans fenêtre piloté par CDP, commun au lanceur de la suite et à l'image d'aperçu.
La variable CHROME remplace le chemin par défaut.
*/
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const DEFAULT_PATH = process.platform === 'win32'
  ? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
  : '/usr/bin/google-chrome';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* Port écrit par Chrome en première ligne de DevToolsActivePort (--remote-debugging-port=0),
   ce qui permet de lancer plusieurs Chrome en même temps. */
async function pageSocketUrl(portFile) {
  for (let i = 0; i < 50; i++) {
    try {
      const port = readFileSync(portFile, 'utf8').split('\n')[0].trim();
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((target) => target.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* Chrome pas encore prêt */ }
    await sleep(200);
  }
  throw new Error(`Chrome injoignable en 10 s : ${portFile} absent ou port fermé`);
}

/**
 * @brief Lance Chrome et se connecte à son unique page.
 *
 * Un Chrome introuvable termine le processus avec le code 2 et le chemin essayé.
 *
 * @param {string[]} args options de ligne de commande ajoutées
 * @param {Function} onEvent reçoit chaque événement CDP
 *
 * @returns {Promise<{ send: Function, evaluate: Function, close: Function }>}
 */
export async function launchChrome(args = [], onEvent = () => {}) {
  const path = process.env.CHROME || DEFAULT_PATH;
  const profile = mkdtempSync(join(tmpdir(), 'headless-chrome-'));
  const chrome = spawn(path, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    ...args,
    'about:blank',
  ], { stdio: 'ignore' });
  chrome.on('error', (error) => {
    console.error(`Chrome non lancé (${path}) : ${error.message}`);
    process.exit(2);
  });

  const ws = new WebSocket(await pageSocketUrl(join(profile, 'DevToolsActivePort')));
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = () => reject(new Error('connexion CDP impossible'));
  });
  let nextId = 0;
  const pending = new Map();
  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    if (pending.has(message.id)) {
      pending.get(message.id)(message);
      pending.delete(message.id);
    } else if (message.method) {
      onEvent(message);
    }
  };
  const send = (method, params = {}) => new Promise((resolve) => {
    const id = ++nextId;
    pending.set(id, resolve);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true });
    return reply.result?.result?.value;
  };
  const close = () => {
    ws.close();
    chrome.kill();
  };
  return { send, evaluate, close };
}
