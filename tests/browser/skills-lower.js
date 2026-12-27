/* Compétences : sur téléphone, le panneau s'abaisse pendant un saut d'étoile (titre et deux
rangées de puces au-dessus de la barre d'onglets) puis revient dès l'arrivée ; rien au bureau
ni sous mouvement réduit (demande de Louis du 18/10/2026, maquette validée le 27/12/2026). */
import { test } from './runner.js';
import { deploy } from './skills-focus-probe.js';
import { openSkillsSite, rest, sleep } from './skills-probe.js';

const GROUP = 'Compétences';
const PHONE_WIDTHS = [320, 390];
const MID_JUMP_MS = 600; // abaissement fini (0,35 s), saut encore en cours (1,4 s)
const RETURN_MS = 500;
const GAP = 8; // entre la partie visible et la barre d'onglets
const TOLERANCE = 4;

/** Bas, à l'écran, de la deuxième rangée de puces. */
function secondRowBottom(panel) {
  const chips = [...panel.querySelectorAll('.chips button')];
  const rows = [...new Set(chips.map((chip) => chip.offsetTop))];
  const kept = chips.filter((chip) => chip.offsetTop === rows[Math.min(1, rows.length - 1)]);
  return Math.max(...kept.map((chip) => chip.getBoundingClientRect().bottom));
}

async function lowerProblems(site) {
  await deploy(site, 0);
  const panel = site.doc.querySelector('.focus-panel');
  panel.querySelectorAll('.chips button')[2].click();
  await sleep(MID_JUMP_MS);
  const problems = [];
  if (!panel.classList.contains('lowered')) problems.push('panneau non abaissé pendant le saut');
  const bar = site.doc.querySelector('nav.tabbar').getBoundingClientRect().top;
  const space = bar - secondRowBottom(panel);
  if (Math.abs(space - GAP) > TOLERANCE)
    problems.push(`deuxième rangée à ${space.toFixed(0)} px de la barre au lieu de ${GAP}`);
  await rest(site);
  await sleep(RETURN_MS);
  if (panel.classList.contains('lowered')) problems.push('panneau resté abaissé à l\'arrivée');
  const { transform } = site.win.getComputedStyle(panel);
  if (transform !== 'none') problems.push(`transformation ${transform} à l'arrivée`);
  return problems;
}

async function stillProblems(site) {
  await deploy(site, 0);
  const panel = site.doc.querySelector('.focus-panel');
  panel.querySelectorAll('.chips button')[2].click();
  await sleep(MID_JUMP_MS);
  return panel.classList.contains('lowered') ? ['panneau abaissé'] : [];
}

async function siteCase(width, name, options, run) {
  const ctx = { group: GROUP, section: 'skills', width, lang: 'fr' };
  await test(ctx, name, async () => {
    const site = await openSkillsSite(width, options);
    try {
      return await run(site);
    } finally {
      site.close();
    }
  });
}

/** Saut d'étoile et panneau : téléphone, puis bureau et mouvement réduit. */
export async function runSkillsLower(widths, mainWidth) {
  for (const width of PHONE_WIDTHS.filter((each) => widths.includes(each))) {
    const name = 'saut d\'étoile : le panneau s\'abaisse puis revient à l\'arrivée';
    await siteCase(width, name, {}, lowerProblems);
    const still = 'mouvement réduit : le panneau ne bouge pas';
    await siteCase(width, still, { reduce: true }, stillProblems);
  }
  if (widths.includes(mainWidth) && mainWidth > PHONE_WIDTHS[1])
    await siteCase(mainWidth, 'bureau : le panneau ne bouge pas', {}, stillProblems);
}
