"""
Images de la fiche Netpractice : le schéma du réseau de netpractice_check.py et la sortie
réelle de ce programme, en terminal plein cadre aux couleurs du site.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/netpractice.py
"""
import subprocess
import sys
import tempfile
from html import escape
from ipaddress import ip_interface
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import born2beroot  # noqa: E402
import netpractice_check as check  # noqa: E402
import render  # noqa: E402

FONTS = ('https://fonts.googleapis.com/css2?family=Michroma'
         '&family=IBM+Plex+Mono:wght@400;600&display=swap')
TRANSCRIPT = 'netpractice_check.txt'
# Couleur d'un sous-réseau : jeton de css/tokens.css.
COLORS = {
    'wan': 'var(--dim)',
    'link': 'var(--text)',
    'lan': 'var(--accent)',
    'desk': 'var(--live)',
    'srv': 'var(--lava)',
}
# Appareil : centre et taille de sa boîte.
BOXES = {
    'Internet': (150, 360, 220, 120),
    'R2': (640, 360, 150, 120),
    'R1': (1180, 360, 150, 120),
    'S1': (1505, 360, 110, 80),
    'A': (1765, 210, 230, 130),
    'B': (1765, 510, 230, 130),
    'C': (1180, 720, 230, 130),
    'D': (640, 720, 230, 130),
}
# Zone d'un sous-réseau dont les machines sont des feuilles : rectangle.
ZONES = {
    'lan': (1420, 90, 476, 660),
    'desk': (1025, 610, 310, 310),
    'srv': (485, 610, 310, 310),
}
# Câble : sous-réseau et points de la ligne.
CABLES = [
    ('wan', [(260, 360), (565, 360)]),
    ('link', [(715, 360), (1105, 360)]),
    ('lan', [(1255, 360), (1450, 360)]),
    ('lan', [(1560, 345), (1600, 345), (1600, 210), (1650, 210)]),
    ('lan', [(1560, 375), (1600, 375), (1600, 510), (1650, 510)]),
    ('desk', [(1180, 420), (1180, 655)]),
    ('srv', [(640, 420), (640, 655)]),
]
# Adresse d'un port de routeur, au bord de sa boîte : position et alignement du texte.
PORTS = {
    ('R2', 'wan'): (556, 343, 'end'),
    ('R2', 'link'): (724, 343, 'start'),
    ('R2', 'srv'): (656, 510, 'start'),
    ('R1', 'link'): (1096, 343, 'end'),
    ('R1', 'lan'): (1264, 343, 'start'),
    ('R1', 'desk'): (1196, 510, 'start'),
}
# Nom d'un sous-réseau et son masque : position et alignement.
BLOCK_NAMES = {
    'wan': (412, 400, 'middle'),
    'link': (910, 400, 'middle'),
    'lan': (1658, 678, 'middle'),
    'desk': (1180, 862, 'middle'),
    'srv': (640, 862, 'middle'),
}
# Table de routage d'un routeur : coin haut gauche et largeur.
TABLES = {
    'Internet': (24, 965, 590),
    'R2': (665, 965, 590),
    'R1': (1306, 965, 590),
}
STYLE = """
html, body { margin: 0; background: var(--void); }
svg { display: block; fill: var(--text); font-family: "IBM Plex Mono", monospace; }
text { font-size: 25px; }
.name { font-family: "Michroma", sans-serif; font-size: 30px; }
.dim { fill: var(--dim); font-size: 22px; }
.strong { font-weight: 600; }
.port-address { font-size: 22px; font-weight: 600; }
.box { fill: var(--panel); stroke: var(--link-sel); stroke-width: 2; }
.zone { fill-opacity: 0.07; stroke-opacity: 0.5; stroke-width: 2; stroke-dasharray: 8 8; }
.cable { fill: none; stroke-width: 4; }
"""
# Contrôle joué dans la page : polices chargées, aucun texte hors de l'image, sur un autre
# texte ou à cheval sur le bord d'une boîte.
CHECK = """
const fonts = ['25px "IBM Plex Mono"', '600 25px "IBM Plex Mono"', '30px "Michroma"'];
Promise.all(fonts.map((font) => document.fonts.load(font))).then((faces) => {
    document.fonts.ready.then(() => {
        const texts = [...document.querySelectorAll('text')];
        const boxes = [...document.querySelectorAll('.box')];
        const rect = (element) => element.getBoundingClientRect();
        const meet = (a, b) => a.left < b.right && b.left < a.right
            && a.top < b.bottom && b.top < a.bottom;
        const within = (a, b) => a.left >= b.left && a.right <= b.right
            && a.top >= b.top && a.bottom <= b.bottom;
        const cut = texts.filter((text, index) => {
            const own = rect(text);
            return !within(own, { left: 8, right: 1912, top: 8, bottom: 1192 })
                || texts.slice(index + 1).some((other) => meet(own, rect(other)))
                || boxes.some((box) => meet(own, rect(box)) && !within(own, rect(box)));
        }).map((text) => text.textContent);
        const row = rect(texts[0]).height;
        const font = faces.every((face) => face.length > 0);
        document.body.dataset.report = JSON.stringify({ font, cut, row });
    });
});
"""


def text(x, y, content, anchor='middle', kind=''):
    """Un texte du schéma."""
    return (f'<text x="{x}" y="{y}" text-anchor="{anchor}" class="{kind}">'
            f'{escape(content)}</text>')


def box(center_x, center_y, width, height):
    """Le fond d'un appareil."""
    return (f'<rect class="box" x="{center_x - width / 2}" y="{center_y - height / 2}" '
            f'width="{width}" height="{height}" rx="10"/>')


def device(name):
    """Boîte d'un appareil ; une machine y porte son adresse et sa passerelle."""
    x, y, width, height = BOXES[name]
    drawn = box(x, y, width, height)
    if name in ('R1', 'R2', 'S1'):
        return drawn + text(x, y + 11, name, kind='name')
    entry = check.DEVICES[name]
    address = str(ip_interface(next(iter(entry['interfaces'].values()))).ip)
    color = COLORS[next(iter(entry['interfaces']))]
    gateway = entry['routes'][0][1].split('.')[-1]
    note = 'via R2' if name == 'Internet' else f'gateway .{gateway}'
    return (drawn + text(x, y - 18, name, kind='name')
            + f'<g style="fill: {color}">{text(x, y + 20, address, kind="strong")}</g>'
            + text(x, y + 50, note, kind='dim'))


def table(name):
    """Table de routage d'un routeur, tirée de ses routes."""
    x, y, width = TABLES[name]
    routes = check.DEVICES[name]['routes']
    drawn = (f'<rect class="box" x="{x}" y="{y}" width="{width}" height="160" rx="10"/>'
             + text(x + 24, y + 44, f'{name} routes', 'start', 'strong'))
    for index, (block, gateway) in enumerate(routes):
        block = 'default' if block == '0.0.0.0/0' else block
        line = y + 92 + index * 42
        drawn += (text(x + 24, line, block, 'start')
                  + text(x + width - 24, line, f'via {gateway}', 'end'))
    return drawn


def diagram_html():
    """Page du schéma : zones, câbles, appareils, adresses et tables de routage."""
    blocks = check.subnets(check.DEVICES)
    drawn = ''
    for segment, (x, y, width, height) in ZONES.items():
        color = COLORS[segment]
        drawn += (f'<rect class="zone" x="{x}" y="{y}" width="{width}" height="{height}" '
                  f'rx="18" style="fill: {color}; stroke: {color}"/>')
    for segment, points in CABLES:
        path = ' '.join(f'{x},{y}' for x, y in points)
        drawn += (f'<polyline class="cable" points="{path}" '
                  f'style="stroke: {COLORS[segment]}"/>')
    drawn += ''.join(device(name) for name in BOXES)
    for (name, segment), (x, y, anchor) in PORTS.items():
        address = str(ip_interface(check.DEVICES[name]['interfaces'][segment]).ip)
        drawn += (f'<g style="fill: {COLORS[segment]}">'
                  f'{text(x, y, address, anchor, "port-address")}</g>')
    for segment, (x, y, anchor) in BLOCK_NAMES.items():
        network = blocks[segment]
        drawn += (f'<g style="fill: {COLORS[segment]}">'
                  f'{text(x, y, str(network), anchor, "strong")}</g>'
                  + text(x, y + 32, str(network.netmask), anchor, 'dim'))
    drawn += ''.join(table(name) for name in TABLES)
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}">
<link rel="stylesheet" href="{born2beroot.TOKENS_CSS}">
<style>{STYLE}</style>
</head>
<body>
<svg width="1920" height="1200" viewBox="0 0 1920 1200">{drawn}</svg>
<script>{CHECK}</script>
</body>
</html>
"""


def write_transcript():
    """Lance le programme de vérification et garde sa commande et sa sortie réelles."""
    done = subprocess.run(
        [sys.executable, '-B', str(render.HERE / 'netpractice_check.py')],
        capture_output=True,
        text=True,
        timeout=30,
    )
    if done.returncode:
        sys.exit(f'netpractice_check.py : code {done.returncode} : {done.stderr}')
    transcript = f'$ python3 netpractice_check.py\n{done.stdout}'.rstrip('\n')
    (render.HERE / 'code' / TRANSCRIPT).write_text(transcript + '\n', encoding='utf-8')


def main():
    """Produit et contrôle les deux images de la fiche."""
    write_transcript()
    shot = {'columns': [TRANSCRIPT], 'font': 36}
    with tempfile.TemporaryDirectory() as folder:
        render.render(Path(folder), 'netpractice/network', diagram_html())
        render.render(Path(folder), 'netpractice/check', born2beroot.terminal_html(shot))


if __name__ == '__main__':
    main()
