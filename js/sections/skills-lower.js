/*
Panneau de compétence abaissé pendant un saut d'étoile, là où la barre d'onglets du bas est
affichée : il descend jusqu'à ne laisser que le titre et deux rangées de puces au-dessus
d'elle, pour dégager la plongée, puis remonte à l'arrivée. Styles : css/skills.css.
*/

const ROWS = 2; // rangées de puces laissées visibles
const MARGIN = 8; // entre la partie visible et la barre d'onglets
const EDGE = 3; // sous la dernière rangée gardée, moins que l'écart avec la suivante

/** Hauteur du haut du panneau à la fin de la dernière rangée de puces gardée. */
function visibleHeight(panel, chips) {
  const rows = [...new Set(chips.map((chip) => chip.offsetTop))];
  const last = rows[Math.min(ROWS, rows.length) - 1];
  const bottoms = chips
    .filter((chip) => chip.offsetTop === last)
    .map((chip) => chip.getBoundingClientRect().bottom);
  return Math.max(...bottoms) - panel.getBoundingClientRect().top + EDGE;
}

/**
 * @brief Couture de l'abaissement d'un panneau.
 *
 * @param {HTMLElement} panel .focus-panel, gardé d'un déploiement à l'autre
 *
 * @returns {{ lower: () => void, raise: () => void, reset: () => void, refresh: () => void }}
 *   lower abaisse (sans effet sans barre d'onglets), raise remonte, reset retire tout,
 *   refresh remesure un panneau abaissé dont les textes ont changé
 */
export function createLowering(panel) {
  const lower = () => {
    const chips = [...panel.querySelectorAll('.chips button')];
    const bar = document.querySelector('nav.tabbar');
    if (!chips.length || !bar?.getClientRects().length) return;
    const height = visibleHeight(panel, chips);
    const box = panel.getBoundingClientRect();
    // Le décalage en cours ne compte pas : la mesure part de la place au repos
    const moved = new DOMMatrix(getComputedStyle(panel).transform).m42;
    const shift = bar.getBoundingClientRect().top - MARGIN - (box.top - moved + height);
    panel.style.setProperty('--panel-shift', `${shift}px`);
    panel.style.setProperty('--panel-hidden', `${box.height - height}px`);
    panel.classList.add('can-lower', 'lowered');
  };
  return {
    lower,
    raise: () => panel.classList.remove('lowered'),
    reset: () => panel.classList.remove('can-lower', 'lowered'),
    refresh: () => {
      if (panel.classList.contains('lowered')) lower();
    },
  };
}
