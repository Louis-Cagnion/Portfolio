/*
Adresse de ce qui est ouvert : `#rubrique/detail` pour une fiche ou une constellation.
L'ouverture ajoute une entrée d'historique, pour que Retour referme (choix de Louis du
27/12/2026) ; la fermeture par un bouton ou Échap revient sur cette entrée. Après une arrivée
par un lien direct, aucune entrée n'est à reprendre : l'adresse est seulement remplacée.
`history.back()` n'agit qu'au `popstate` suivant : d'ici là aucun second retour, et une
ouverture attend son arrivée. La lecture de l'adresse est dans router.js.
*/
import { parseHash } from './router.js';

let leaving = false; // retour demandé, pas encore effectué
let wanted = null; // [view, detail] ouvert pendant ce retour

/**
 * @brief Note dans l'adresse la fiche ou la constellation ouverte de la rubrique affichée.
 *
 * @param {string} view identifiant de la rubrique
 * @param {string} detail identifiant du projet ou de la constellation
 * @param {{ replace?: boolean }} [options] replace : sans nouvelle entrée d'historique
 */
export function showDetail(view, detail, { replace = false } = {}) {
  if (leaving) {
    wanted = [view, detail];
    return;
  }
  const at = parseHash(location.hash);
  if (at?.id !== view || at.detail === detail) return;
  const hash = `#${view}/${detail}`;
  if (replace || at.detail) history.replaceState(history.state, '', hash);
  else history.pushState({ opened: true }, '', hash);
}

/**
 * @brief Retire de l'adresse ce qui vient d'être fermé.
 *
 * @param {string} view identifiant de la rubrique
 */
export function hideDetail(view) {
  if (leaving) {
    wanted = null;
    return;
  }
  const at = parseHash(location.hash);
  if (at?.id !== view || !at.detail) return;
  if (!history.state?.opened) {
    history.replaceState(history.state, '', `#${view}`);
    return;
  }
  leaving = true;
  addEventListener('popstate', arrived, { once: true });
  history.back();
}

/** Retour effectué (avant `hashchange`) : note ce qui a été ouvert entre-temps. */
function arrived() {
  const next = wanted;
  leaving = false;
  wanted = null;
  if (next) showDetail(...next);
}
