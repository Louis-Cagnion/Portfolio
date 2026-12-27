/* Charge le site dans l'iframe et y injecte la variante demandée (?variant=a|b|c). */
const asked = new URLSearchParams(location.search).get('variant');
const variant = ['a', 'b', 'c'].includes(asked) ? asked : 'a';
document.body.className = variant;

const HIDDEN = {
    a: '',
    b: '.bar, .cue { display: none !important; } .hero { min-height: 0; padding-top: 0; }'
        + ' main { padding-top: 32px !important; } .hero h1 { font-size: 4rem; }',
    c: 'html, body { background: transparent !important; }'
        + ' #sky, .bar, .sun-sub, .sun-label { display: none !important; }',
};
const SKY_ONLY = '.bar, main { visibility: hidden !important; }';
const NO_SCROLLBAR = 'html { scrollbar-width: none; }';

/* Cadre les cinq systèmes du plan dans la moitié droite de l'image. */
const PANEL = { left: 540, top: 55, width: 620, height: 520 };

const frame = document.querySelector('#site');

const inject = (target, rules) => {
    const style = target.contentDocument.createElement('style');
    style.textContent = rules;
    target.contentDocument.head.append(style);
};

const cropSystems = () => {
    const plan = frame.contentDocument.querySelector('#systems');
    if (!plan || !plan.getBoundingClientRect().width) {
        requestAnimationFrame(cropSystems);
        return;
    }
    const box = plan.getBoundingClientRect();
    const scale = Math.min(PANEL.width / box.width, PANEL.height / box.height);
    const x = PANEL.left - box.left * scale;
    const y = PANEL.top + (PANEL.height - box.height * scale) / 2 - box.top * scale;
    frame.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    frame.style.clipPath = `inset(${box.top}px 0 0 ${box.left}px)`;
    frame.style.height = `${box.bottom}px`;
};

frame.addEventListener('load', () => {
    inject(frame, NO_SCROLLBAR + HIDDEN[variant]);
    if (variant === 'c') cropSystems();
});
frame.src = variant === 'c' ? '../../../#projects' : '../../../';

if (variant === 'c') {
    const stars = document.querySelector('#stars');
    stars.addEventListener('load', () => inject(stars, NO_SCROLLBAR + SKY_ONLY));
    stars.src = '../../../';
}
