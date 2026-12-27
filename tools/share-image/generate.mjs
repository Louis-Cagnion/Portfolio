/*
Génère assets/share.png, l'image d'aperçu du lien (1200 x 630), d'après le site et ses données.
Usage : node tools/share-image/generate.mjs [--if-stale]
--if-stale ne fait rien quand l'image vient déjà des données actuelles.
*/
import { createServer } from 'node:http';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launchChrome } from '../chrome.mjs';
import { signature } from './signature.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const IMAGE = join(ROOT, 'assets/share.png');
const STAMP = join(ROOT, 'tools/share-image/signature.txt');
const WIDTH = 1200;
const HEIGHT = 630;
const TIMEOUT_MS = 30_000;
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
};

const content = JSON.parse(readFileSync(join(ROOT, 'data/fr.json'), 'utf8'));
const wanted = `${signature(content)}\n`;
const fresh = existsSync(IMAGE) && existsSync(STAMP) && readFileSync(STAMP, 'utf8') === wanted;
if (process.argv.includes('--if-stale') && fresh) process.exit(0);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sert le dépôt le temps de la capture, sans jamais sortir de sa racine. */
const server = createServer((request, response) => {
  let path = normalize(join(ROOT, new URL(request.url, 'http://local').pathname));
  if (path.endsWith(sep)) path += 'index.html';
  if (!path.startsWith(ROOT) || !existsSync(path)) {
    response.writeHead(404).end();
    return;
  }
  response.writeHead(200, { 'content-type': TYPES[extname(path)] ?? 'text/plain' });
  response.end(readFileSync(path));
});
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

/* Erreurs écrites en console par le site : la cause quand l'image n'est jamais prête. */
const siteErrors = [];
const keepError = ({ method, params }) => {
  if (method !== 'Runtime.consoleAPICalled' || params.type !== 'error') return;
  siteErrors.push(params.args.map((arg) => arg.description ?? arg.value).join(' '));
};

const chrome = await launchChrome(
  ['--mute-audio', '--hide-scrollbars', '--accept-lang=fr'],
  keepError,
);
try {
  await chrome.send('Runtime.enable');
  await chrome.send('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: false,
  });
  // Mouvement réduit : les planètes restent immobiles pendant la capture.
  await chrome.send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
  });
  const url = `http://127.0.0.1:${server.address().port}/tools/share-image/card.html`;
  await chrome.send('Page.navigate', { url });
  const deadline = Date.now() + TIMEOUT_MS;
  while (!(await chrome.evaluate('document.body?.dataset.ready === "true"'))) {
    if (Date.now() > deadline) {
      const causes = siteErrors.join('\n') || 'aucune erreur en console';
      throw new Error(`Image non prête en ${TIMEOUT_MS / 1000} s (${url}) : ${causes}`);
    }
    await sleep(200);
  }
  await sleep(500);
  const shot = await chrome.send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(IMAGE, Buffer.from(shot.result.data, 'base64'));
  writeFileSync(STAMP, wanted);
  console.log(`Image d'aperçu regénérée : ${IMAGE}`);
} finally {
  chrome.close();
  server.close();
}
