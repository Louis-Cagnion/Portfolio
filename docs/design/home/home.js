/*
Maquettes de la clarté de l'accueil : dans le vrai site (chargé en iframe par index.html),
change les libellés de la télémétrie et du dossier, et ajoute la feuille home.css qui
resserre le bloc des projets phares selon data-variant. Textes français seulement.
*/
import { el } from '../../../js/core/dom.js';

export const LABELS = {
    a: 'A · Rangée de trois, libellé clair après le nom',
    b: 'B · Vedette couchée, libellé clair devant',
    c: 'C · Forme actuelle resserrée, nom entre parenthèses',
};

/* Titres par variante : [texte principal, nom secondaire à droite ou chaîne vide]. */
const TITLES = {
    a: {
        telemetry: ['Télémétrie : mon parcours en bref', ''],
        dossier: ['Dossier du pilote : qui je suis', ''],
    },
    b: {
        telemetry: ['En bref', 'télémétrie'],
        dossier: ['Qui je suis', 'dossier du pilote'],
    },
    c: {
        telemetry: ['Mon parcours (télémétrie)', ''],
        dossier: ['Qui je suis (dossier du pilote)', ''],
    },
};

function retitle(heading, [text, alias]) {
    heading.replaceChildren(el('span', {}, text));
    if (alias) heading.append(el('span', { class: 'alias' }, alias));
}

/**
 * @brief Applique une variante au site chargé.
 *
 * @param {Window} site fenêtre du site, accueil monté
 * @param {string} variant clé de LABELS
 *
 * @returns {Promise<void>} tenue quand la feuille de la maquette est appliquée
 */
export function install(site, variant) {
    const page = site.document;
    page.documentElement.dataset.variant = variant;
    retitle(page.querySelector('.telemetry h3'), TITLES[variant].telemetry);
    retitle(page.querySelector('.dossier h2'), TITLES[variant].dossier);
    page.querySelector('.dossier .kicker').remove();
    const sheet = el('link', {
        rel: 'stylesheet',
        href: new URL('home.css', import.meta.url).href,
    });
    return new Promise((resolve, reject) => {
        sheet.addEventListener('load', () => resolve());
        sheet.addEventListener('error', () => reject(new Error('home.css introuvable')));
        page.head.append(sheet);
    });
}
