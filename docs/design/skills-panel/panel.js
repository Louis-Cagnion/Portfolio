/*
Maquette du panneau de compétence abaissé pendant un saut d'étoile sur téléphone : dans le
vrai site (chargé en iframe par index.html), suit la classe `traveling` de `#skill`.
*/

const DURATION = '0.35s';
const ROWS = 2; // rangées de puces laissées visibles pendant le saut
const MARGIN = 8; // entre la partie visible et la barre d'onglets
const EDGE = 3; // sous la dernière rangée gardée, moins que l'écart avec la suivante

/** Hauteur du haut du panneau jusqu'à la fin de la dernière rangée de puces gardée. */
function visibleHeight(panel) {
    const chips = [...panel.querySelectorAll('.chips button')];
    const rows = [...new Set(chips.map((chip) => chip.offsetTop))];
    const last = rows[Math.min(ROWS, rows.length) - 1];
    const kept = chips.filter((chip) => chip.offsetTop === last);
    const bottom = Math.max(...kept.map((chip) => chip.getBoundingClientRect().bottom));
    return bottom - panel.getBoundingClientRect().top + EDGE;
}

/**
 * @brief Abaisse le panneau pendant chaque saut et le remonte à l'arrivée.
 *
 * @param {Window} site fenêtre du site, constellation déployée
 */
export function install(site) {
    const page = site.document;
    const panel = page.querySelector('.focus-panel');
    const skill = page.getElementById('skill');
    let lowered = false;

    const lower = () => {
        const height = visibleHeight(panel);
        const floor = page.querySelector('.tabbar').getBoundingClientRect().top - MARGIN;
        const shift = floor - (panel.getBoundingClientRect().top + height);
        const hidden = panel.getBoundingClientRect().height - height;
        panel.style.clipPath = `inset(0 0 ${hidden}px 0)`;
        panel.style.transform = `translateY(${shift}px)`;
    };

    new site.MutationObserver(() => {
        const travelling = skill.classList.contains('traveling');
        if (travelling === lowered) return;
        lowered = travelling;
        panel.style.transition = `transform ${DURATION}, clip-path ${DURATION}`;
        if (travelling) {
            lower();
        } else {
            panel.style.transform = 'none';
            panel.style.clipPath = 'inset(0)';
        }
    }).observe(skill, { attributes: true, attributeFilter: ['class'] });
}
