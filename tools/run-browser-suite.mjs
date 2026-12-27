/*
Joue tests/browser/ dans un Chrome headless (CDP, port choisi par Chrome), écrit le bilan.
Usage : node tools/run-browser-suite.mjs <url> <fichier-json> [délai max en s]
Code de sortie 1 si un cas échoue ou si la suite n'aboutit pas dans le délai.
*/
import { writeFileSync } from 'node:fs';
import { launchChrome } from './chrome.mjs';

const [url, outFile, maxSeconds = '600'] = process.argv.slice(2);
if (!url || !outFile) {
  console.error(
    'usage : node tools/run-browser-suite.mjs <url> <fichier-json> [délai max en s]',
  );
  process.exit(2);
}
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const deadline = Date.now() + Number(maxSeconds) * 1000;
const { send, evaluate, close } = await launchChrome(['--window-size=1400,1000']);

let status = 'timeout';
let results = null;
try {
  await send('Page.navigate', { url });
  while (Date.now() < deadline) {
    await sleep(2000);
    results = await evaluate('window.__results ?? null');
    if (results?.done) {
      status = 'done';
      break;
    }
  }
  if (status === 'timeout') results = await evaluate('window.__results ?? null');
} finally {
  writeFileSync(outFile, JSON.stringify({ status, results }, null, 1));
  close();
}
console.log(
  status,
  results ? `passed=${results.passed} failed=${results.failed}` : 'aucun résultat',
);
process.exitCode = status === 'done' && results.failed === 0 ? 0 : 1;
