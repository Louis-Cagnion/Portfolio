/*
Compose l'image d'aperçu : nom et métier de meta.title (data/fr.json), ciel et systèmes de
projets du site lui-même. Pose data-ready sur <body> quand tout est en place.
*/
const SKY_ONLY = '.bar, main { visibility: hidden !important; }';
const SYSTEMS_ONLY = 'html, body { background: transparent !important; }'
    + ' #sky, .bar, .sun-sub, .sun-label { display: none !important; }';
const NO_SCROLLBAR = 'html { scrollbar-width: none; }';

/* Cadre le plan des systèmes dans la moitié droite de l'image. */
const PANEL = { left: 540, top: 55, width: 620, height: 520 };

const frame = document.querySelector('#site');
const stars = document.querySelector('#stars');

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** Charge une page du site dans un cadre et y ajoute des règles de style. */
const load = (target, url, rules) => new Promise((resolve) => {
    target.addEventListener('load', () => {
        const style = target.contentDocument.createElement('style');
        style.textContent = NO_SCROLLBAR + rules;
        target.contentDocument.head.append(style);
        resolve();
    }, { once: true });
    target.src = url;
});

const writeTitle = async () => {
    const response = await fetch('../../data/fr.json');
    const { meta } = await response.json();
    const [name, ...role] = meta.title.split(', ');
    document.querySelector('h1').textContent = name;
    document.querySelector('.role').textContent = role.join(', ');
};

const cropSystems = async () => {
    let plan = null;
    while (!plan?.getBoundingClientRect().width) {
        await nextFrame();
        plan = frame.contentDocument.querySelector('#systems');
    }
    await frame.contentDocument.fonts.ready;
    const box = plan.getBoundingClientRect();
    const scale = Math.min(PANEL.width / box.width, PANEL.height / box.height);
    const x = PANEL.left - box.left * scale;
    const y = PANEL.top + (PANEL.height - box.height * scale) / 2 - box.top * scale;
    frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    frame.style.clipPath = `inset(${box.top}px 0 0 ${box.left}px)`;
    frame.style.height = `${box.bottom}px`;
};

const compose = async () => {
    await Promise.all([
        writeTitle(),
        load(stars, '../../', SKY_ONLY),
        load(frame, '../../#projects', SYSTEMS_ONLY),
    ]);
    await cropSystems();
    await document.fonts.ready;
    document.body.dataset.ready = 'true';
};

compose();
