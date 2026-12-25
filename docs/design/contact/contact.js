/*
Maquettes de la rubrique Contact : les quatre réseaux en liens texte à côté du disque d'or du
vrai site (chargé par index.html), sous trois formes (ligne, liste, bouton). Le survol ou le
focus d'un lien allume le sillon du même réseau.
*/
import { el } from '../../../js/core/dom.js';

// Seul texte absent de data/fr.json : à ajouter dans `contact` si la forme C est retenue.
const REVEAL_LABEL = 'Voir les adresses';
const MAILTO = 'mailto:';
const GAP = 12; // écart entre le bouton et le panneau, et marge aux bords de l'écran
const PHONE = '(max-width: 51.25em)';

/** Adresse lisible d'un réseau : l'e-mail nu, ou l'URL sans protocole ni « www. ». */
const readable = (href) => (href.startsWith(MAILTO)
  ? href.slice(MAILTO.length)
  : href.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));

/**
 * @brief Lien texte d'un réseau, ouvert dans un nouvel onglet comme les sillons du disque.
 *
 * @param {Document} doc document du site
 * @param {{ href: string }} channel réseau des données
 * @param {number} k rang du sillon du même réseau
 * @param {(string|Node)[]} children contenu visible du lien
 *
 * @returns {HTMLAnchorElement} lien qui allume son sillon
 */
function channelLink(doc, channel, k, ...children) {
  const link = el('a', { href: channel.href }, ...children);
  if (!channel.href.startsWith(MAILTO)) {
    link.target = '_blank';
    link.rel = 'noopener';
  }
  const light = (on) => {
    const track = doc.querySelectorAll('#contact .groove-track')[k];
    const name = doc.querySelectorAll('#contact .arc-name:not(.arc-line2)')[k];
    track?.classList.toggle('lit', on);
    name?.classList.toggle('on', on);
  };
  link.addEventListener('mouseenter', () => light(true));
  link.addEventListener('focus', () => light(true));
  link.addEventListener('mouseleave', () => light(false));
  link.addEventListener('blur', () => light(false));
  return link;
}

/** Ligne : l'adresse e-mail en entier, puis le nom de chaque réseau. */
const line = (doc, channels) => el(
  'ul',
  { class: 'cx cx-line' },
  ...channels.map((channel, k) => el(
    'li',
    {},
    channelLink(
      doc,
      channel,
      k,
      channel.href.startsWith(MAILTO) ? readable(channel.href) : channel.name,
    ),
  )),
);

/** Liste : une rangée par réseau, son nom puis son adresse, comme au dos d'une pochette. */
const list = (doc, channels) => el(
  'ul',
  { class: 'cx cx-list' },
  ...channels.map((channel, k) => el(
    'li',
    {},
    channelLink(
      doc,
      channel,
      k,
      el('span', { class: 'cx-name' }, channel.name),
      el('span', { class: 'cx-address' }, readable(channel.href)),
    ),
  )),
);

/**
 * @brief Pose le panneau au-dessus de la barre d'onglets (téléphone) ou contre son bouton.
 *
 * @param {Window} site fenêtre du site
 * @param {HTMLElement} button bouton déclencheur
 * @param {HTMLElement} panel panneau ouvert
 */
function place(site, button, panel) {
  const phone = site.matchMedia(PHONE).matches;
  panel.classList.toggle('sheet-like', phone);
  if (phone) {
    panel.style.left = panel.style.top = '';
    return;
  }
  const anchor = button.getBoundingClientRect();
  const { width, height } = panel.getBoundingClientRect();
  const room = site.innerHeight - anchor.bottom - GAP;
  const top = room >= height ? anchor.bottom + GAP : anchor.top - GAP - height;
  const left = Math.min(anchor.left, site.innerWidth - width - GAP);
  panel.style.left = `${Math.max(GAP, left)}px`;
  panel.style.top = `${Math.max(GAP, top)}px`;
}

/** Bouton et panneau (popover natif : Échap et clic ailleurs le ferment). */
function reveal(site, channels) {
  const button = el(
    'button',
    { type: 'button', class: 'cx-reveal', popovertarget: 'cxPanel' },
    REVEAL_LABEL,
  );
  const panel = el(
    'div',
    { id: 'cxPanel', class: 'cx-panel', popover: 'auto' },
    list(site.document, channels),
  );
  panel.addEventListener('toggle', (event) => {
    if (event.newState === 'open') place(site, button, panel);
  });
  site.addEventListener('hashchange', () => panel.hidePopover());
  site.addEventListener('resize', () => panel.hidePopover());
  return el('div', { class: 'cx cx-disclosure' }, button, panel);
}

/**
 * @brief Ajoute la forme demandée à la rubrique Contact du site.
 *
 * @param {Window} site fenêtre du site chargé dans l'iframe
 * @param {'a'|'b'|'c'} variant forme demandée
 * @param {{ channels: { name: string, href: string }[] }} contact données `contact`
 *
 * @returns {Promise<void>} résolue quand la feuille de la maquette est appliquée
 */
export async function install(site, variant, contact) {
  const doc = site.document;
  const sheet = el('link', { rel: 'stylesheet', href: 'docs/design/contact/contact.css' });
  await new Promise((resolve, reject) => {
    sheet.addEventListener('load', resolve);
    sheet.addEventListener('error', () => reject(new Error('contact.css absent')));
    doc.head.append(sheet);
  });
  const { channels } = contact;
  const block = {
    a: () => line(doc, channels),
    b: () => list(doc, channels),
    c: () => reveal(site, channels),
  }[variant]();
  doc.querySelector('#contact').dataset.cx = variant;
  doc.querySelector('#contact .record-wrap').append(block);
}
