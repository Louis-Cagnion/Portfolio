/*
Image de la fiche Chatbot : une vraie conversation avec le modèle Mistral local, dans
l'interface du projet, à 1280 x 800 au facteur 1,5. Les réponses changent d'un lancement
à l'autre : elles s'affichent sur la sortie standard, à relire avant de garder l'image.

Prérequis : Ollama avec « mistral », Pillow, et le serveur du dépôt Chatbot lancé à part
(node server.js, port 3000).

Lancer depuis la racine du dépôt :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \
    node docs/design/tree/chatbot.mjs
*/
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const URL_CHAT = 'http://127.0.0.1:3000/';
const TARGET = 'assets/projects/chatbot/conversation.webp';
const QUESTIONS = [
  'En une phrase, à quoi sert Git ?',
  'Comment dit-on « bonne journée » en anglais et en espagnol ?',
  'Propose-moi un nom original pour un chat qui adore dormir.',
];
const REPLY_MAX_MS = 180000;

const folder = mkdtempSync(join(tmpdir(), 'chatbot-shot-'));
const portFile = join(folder, 'profile', 'DevToolsActivePort');
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Adresse du canal CDP de la page, lue une fois le port écrit par Chrome. */
async function pageSocketUrl() {
  for (let attempt = 0; attempt < 50; attempt++) {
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

/** Ouvre le canal CDP et renvoie la fonction d'envoi d'une commande. */
async function connect() {
  const socket = new WebSocket(await pageSocketUrl());
  const pending = new Map();
  let lastId = 0;
  await new Promise((resolve, reject) => {
    socket.onopen = resolve;
    socket.onerror = () => reject(new Error('connexion CDP impossible'));
  });
  socket.onmessage = (event) => {
    const message = JSON.parse(event.data);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  };
  return (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++lastId;
    pending.set(id, (reply) => (reply.error
      ? reject(new Error(`${method} : ${reply.error.message}`))
      : resolve(reply.result)));
    socket.send(JSON.stringify({ id, method, params }));
  });
}

/** Pose une question et attend que sa réponse soit entièrement écrite. */
async function ask(evaluate, question, number) {
  await evaluate(`document.getElementById('input').value = ${JSON.stringify(question)};
    document.querySelector('button').click();`);
  const deadline = Date.now() + REPLY_MAX_MS;
  let previous = '';
  while (Date.now() < deadline) {
    await sleep(2000);
    const reply = await evaluate(`(() => {
      const bots = document.querySelectorAll('.message.bot:not(.loading)');
      return bots.length === ${number} ? bots[${number - 1}].innerText : '';
    })()`);
    if (reply && reply === previous) return reply;
    previous = reply;
  }
  throw new Error(`pas de réponse complète en ${REPLY_MAX_MS / 1000} s : « ${question} »`);
}

const chrome = spawn('google-chrome', [
  '--headless=new',
  '--hide-scrollbars',
  '--remote-debugging-port=0',
  `--user-data-dir=${join(folder, 'profile')}`,
  '--no-first-run',
  'about:blank',
], { stdio: 'ignore' });
chrome.on('error', (error) => {
  console.error(`Chrome non lancé : ${error.message}`);
  process.exit(2);
});

try {
  const send = await connect();
  const evaluate = async (expression) => {
    const reply = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (reply.exceptionDetails) throw new Error(reply.exceptionDetails.text);
    return reply.result.value;
  };
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280,
    height: 800,
    deviceScaleFactor: 1.5,
    mobile: false,
  });
  await send('Page.navigate', { url: URL_CHAT });
  await sleep(2000);
  for (const [index, question] of QUESTIONS.entries()) {
    const reply = await ask(evaluate, question, index + 1);
    console.log(`> ${question}\n${reply}\n`);
  }
  // Rien de rogné ni de défilé à l'image, et aucune bulle d'erreur.
  const flaw = await evaluate(`(() => {
    const chat = document.getElementById('chat');
    if (chat.scrollHeight > chat.clientHeight) return 'conversation plus haute que la page';
    return chat.innerText.includes('Erreur serveur') ? 'erreur serveur affichée' : '';
  })()`);
  if (flaw) throw new Error(flaw);
  const { data } = await send('Page.captureScreenshot', { format: 'png' });
  const shot = join(folder, 'shot.png');
  writeFileSync(shot, Buffer.from(data, 'base64'));
  mkdirSync('assets/projects/chatbot', { recursive: true });
  execFileSync('python3', [
    '-c',
    'import sys; from PIL import Image; '
      + 'Image.open(sys.argv[1]).save(sys.argv[2], lossless=True, method=6)',
    shot,
    TARGET,
  ]);
  console.log(`${TARGET} écrite`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  const closed = new Promise((resolve) => chrome.once('exit', resolve));
  chrome.kill();
  await closed;
  // Les sous-processus de Chrome écrivent encore un instant après sa fin.
  rmSync(folder, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 });
}
process.exit();
