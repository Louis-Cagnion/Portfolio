/* Remplit les trois cadres avec la variante demandée (?variant=a|b|c) et son libellé. */
const LABELS = {
    a: 'A · Capture brute du premier écran',
    b: 'B · Capture sans la barre, agrandie',
    c: 'C · Image composée : nom, métier et systèmes de projets',
};
const TITLE = 'Louis Cagnion, alternant Ingénieur Tech & Data';

const asked = new URLSearchParams(location.search).get('variant');
const variant = Object.hasOwn(LABELS, asked) ? asked : 'a';
document.title = LABELS[variant];
document.querySelector('h1').textContent = LABELS[variant];

document.querySelectorAll('figure').forEach((figure) => {
    const width = parseInt(figure.style.getPropertyValue('--w'), 10);
    const shot = document.createElement('div');
    shot.className = 'shot';
    const frame = document.createElement('iframe');
    frame.title = LABELS[variant];
    frame.src = `card.html?variant=${variant}`;
    frame.style.setProperty('--scale', width / 1200);
    shot.append(frame);
    const caption = document.createElement('figcaption');
    const title = document.createElement('strong');
    title.textContent = TITLE;
    const host = document.createElement('span');
    host.textContent = 'louis-cagnion.github.io';
    caption.append(title, host);
    figure.append(shot, caption);
});
