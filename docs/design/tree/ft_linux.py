"""
Images de la fiche ft_linux : les deux schémas de la publication LinkedIn de Louis,
redessinés à l'identique, un terminal de preuves et les captures d'écran de la machine.

Les coordonnées des schémas sont celles des images d'origine (1200 px de large), agrandies
en 1920 x 1200 sur le même fond. Le terminal reprend des sorties réelles (code/). Les
captures viennent d'une copie jetable de la machine, identifiant remplacé par « student » ;
elles ne sont converties que si leur dossier est donné.

Lancer depuis la racine du dépôt, Pillow installé (police DejaVu Sans) :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/ft_linux.py [dossier des captures]
"""
import sys
import tempfile
from html import escape
from pathlib import Path

from PIL import Image

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import born2beroot  # noqa: E402
import render  # noqa: E402

TARGET = 'ft_linux'
BACKGROUND = '#0f1120'
CARD = '#1c2039'
WHITE = '#e8eaff'
GREY = '#9096b8'
INK = '#12142a'
CYAN = '#6fd0ff'
ORANGE = '#f5c35c'
GREEN = '#80e8a0'
PURPLE = '#c78bff'
FRAME = '#4c5694'
# Étapes : titre, taille du titre, couleur, lignes de texte ; quatre par rangée.
STEPS = [
    ('Disque et VM', 20, CYAN,
     ['Machine virtuelle QEMU/KVM', '4 partitions : /boot 1 Go,', 'swap 4 Go, / 30 Go,',
      '/usr/src 25 Go']),
    ('Chaîne d\'outils', 20, CYAN,
     ['Compilateur croisé temporaire', 'pour ne pas dépendre', 'de l\'hôte (Ubuntu)',
      'binutils, GCC, glibc']),
    ('Système (chroot)', 19, CYAN,
     ['Racine isolée par chroot', '~85 paquets compilés :', 'coreutils, bash, grep,',
      'udev, e2fsprogs...']),
    ('Configuration', 20, CYAN,
     ['SysV init, fstab', 'udev (modules noyau)', 'réseau eth0, hostname', '= mon login 42']),
    ('Compiler le noyau', 18, ORANGE,
     ['Linux 6.16.1-<login>', 'sources dans /usr/src,', 'modules activés,',
      'vmlinuz dans /boot']),
    ('Chargeur GRUB', 20, ORANGE,
     ['BIOS + MBR', 'grub.cfg écrit à la main', 'pointe vers le noyau', 'et la racine']),
    ('Premier démarrage', 17, GREEN,
     ['Le noyau monte la racine', 'init (SysV) lance les', 'services, SSH installé',
      'depuis ses sources']),
    ('Bonus : interface', 19, GREEN,
     ['Xorg + Fluxbox (BLFS)', '38 paquets de plus :', 'Mesa, libinput, dbus...',
      'fenêtres dans la VM']),
]
COLUMNS = (50, 330, 610, 890)
STEP_ROWS = (131, 375)
STEP_WIDTH, STEP_HEIGHT = 257, 188
# Partitions : abscisse, largeur, couleur, nom écrit dans la barre.
PARTITIONS = [
    (50, 18, CYAN, ''),
    (69, 71, ORANGE, ''),
    (142, 548, GREEN, '/ (racine) 30 Go'),
    (693, 455, PURPLE, '/usr/src 25 Go'),
]
# Exigences tenues : deux par rangée.
REQUIREMENTS = [
    ('Noyau 6.16.1-<login>', 'version >= 4.0, login dans la version'),
    ('/boot/vmlinuz-6.16.1-<login>', 'nom imposé, référencé par GRUB'),
    ('Sources dans /usr/src/kernel-6.16.1', 'emplacement imposé par le sujet'),
    ('Hostname = <login>', 'mon login 42'),
    ('SysV + udev + GRUB', 'gestion centrale, modules noyau, bootloader'),
    ('Internet + installer un paquet', 'OpenSSH compilé depuis ses sources'),
]
TERMINAL = {
    'name': 'proofs',
    'columns': ['ft_linux_system.txt', 'ft_linux_package.txt'],
    'font': 19,
    # Machine virtuelle : aucun code à montrer.
    'min_fill': 0,
}
# Captures d'écran de la machine, converties au format des images du site.
SCREENS = ('grub', 'boot', 'desktop')
# Contrôle joué dans la page : police présente, aucun texte hors de son cadre.
CHECK = """
document.fonts.ready.then(() => {
    const context = document.createElement('canvas').getContext('2d');
    const widthOf = (family) => {
        context.font = `bold 30px ${family}`;
        return context.measureText('ft_linux : une distribution').width;
    };
    const font = widthOf('"DejaVu Sans", monospace') !== widthOf('monospace');
    const cut = [...document.querySelectorAll('text')].filter((element) => {
        const box = element.getBBox();
        return box.x + box.width > Number(element.dataset.right);
    }).map((element) => element.textContent);
    document.body.dataset.report = JSON.stringify({ font, cut, row: 24 });
});
"""


def text(
    content,
    x,
    y,
    size,
    color,
    right=1150,
    extra='',
):
    """Texte SVG, avec l'abscisse qu'il ne doit pas dépasser."""
    return (f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" '
            f'data-right="{right}" {extra}>{escape(content)}</text>')


def card(
    x,
    y,
    width,
    height,
    stroke,
):
    """Cadre arrondi."""
    return (f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="13" '
            f'fill="{CARD}" stroke="{stroke}" stroke-width="2"/>')


def arrow(points, color):
    """Flèche le long d'une ligne brisée ; la pointe suit son dernier segment."""
    (start_x, start_y), (end_x, end_y) = points[-2:]
    if start_x == end_x:
        head = f'{end_x - 6},{end_y - 9} {end_x + 6},{end_y - 9} {end_x},{end_y}'
    else:
        head = f'{end_x - 9},{end_y - 6} {end_x - 9},{end_y + 6} {end_x},{end_y}'
    path = ' '.join(f'{x},{y}' for x, y in points)
    return (f'<polyline points="{path}" fill="none" stroke="{color}" stroke-width="3"/>'
            f'<polygon points="{head}" fill="{color}"/>')


def steps_drawing():
    """Les huit étapes, reliées dans l'ordre."""
    parts = []
    for index, (title, size, color, lines) in enumerate(STEPS):
        x = COLUMNS[index % 4]
        y = STEP_ROWS[index // 4]
        right = x + STEP_WIDTH - 6
        parts.append(card(x, y, STEP_WIDTH, STEP_HEIGHT, color))
        parts.append(f'<circle cx="{x + 29}" cy="{y + 28}" r="17" fill="{color}"/>')
        parts.append(text(str(index + 1), x + 29, y + 35, 19, INK, right,
                          'font-weight="700" text-anchor="middle"'))
        parts.append(text(title, x + 56, y + 35, size, WHITE, right, 'font-weight="700"'))
        parts += [text(line, x + 18, y + 72 + 23 * row, 15, GREY, right)
                  for row, line in enumerate(lines)]
        if index % 4 < 3:
            middle = y + 94
            parts.append(arrow([(x + STEP_WIDTH + 2, middle), (x + 278, middle)], color))
    parts.append(arrow([(1019, 319), (1019, 346), (179, 346), (179, 373)], ORANGE))
    return parts


def requirements_drawing():
    """La barre des partitions, puis les exigences en deux colonnes."""
    parts = []
    for x, width, color, label in PARTITIONS:
        parts.append(f'<rect x="{x}" y="140" width="{width}" height="72" rx="9" '
                     f'fill="{color}"/>')
        if label:
            parts.append(text(label, x + width / 2, 182, 17, INK, x + width,
                              'font-weight="700" text-anchor="middle"'))
    parts.append(text('/boot (1 Go) et swap (4 Go) sont trop étroits pour leur nom : '
                      'proportions réelles du disque', 50, 235, 14, GREY))
    for index, (title, detail) in enumerate(REQUIREMENTS):
        x = (50, 610)[index % 2]
        y = 270 + 92 * (index // 2)
        parts.append(card(x, y, 539, 78, FRAME))
        parts.append(text(f'✓ {title}', x + 17, y + 31, 19, GREEN, x + 530,
                          'font-weight="700"'))
        parts.append(text(detail, x + 17, y + 58, 15, GREY, x + 530))
    return parts


# Image : nom, titre, sous-titre, hauteur d'origine, dessin.
DIAGRAMS = [
    ('steps', 'ft_linux : une distribution Linux construite à la main',
     'Aucun installeur : chaque paquet compilé depuis ses sources, du compilateur au bureau',
     609, steps_drawing),
    ('requirements', 'ft_linux : ce que le sujet impose, et ce que j\'ai fait',
     'Un disque de 60 Go virtuels, quatre partitions, un noyau à mon nom',
     585, requirements_drawing),
]


def page_html(
    title,
    subtitle,
    height,
    drawing,
):
    """Page d'un schéma : le dessin centré en hauteur sur son fond."""
    parts = [
        text(title, 50, 54, 34, WHITE, extra='font-weight="700"'),
        text(subtitle, 50, 93, 19.5, GREY),
        *drawing(),
    ]
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<style>
html, body {{ margin: 0; background: {BACKGROUND}; }}
body {{ display: flex; align-items: center; width: 1920px; height: 1200px; }}
svg {{ display: block; font-family: "DejaVu Sans", monospace; }}
</style>
</head>
<body>
<svg width="1920" height="{height * 1.6}" viewBox="0 0 1200 {height}">{''.join(parts)}</svg>
<script>{CHECK}</script>
</body>
</html>
"""


def convert_screen(source, target):
    """Capture mise en 1920 x 1200 : bandes noires jusqu'au 16:10, puis agrandissement."""
    with Image.open(source) as image:
        width = max(image.width, image.height * 16 // 10)
        height = width * 10 // 16
        canvas = Image.new('RGB', (width, height))
        canvas.paste(image.convert('RGB'),
                     ((width - image.width) // 2, (height - image.height) // 2))
        canvas.resize((render.WIDTH, render.HEIGHT), Image.LANCZOS).save(
            target, lossless=True, method=6)
    print(f'{target.relative_to(render.ROOT)} : {target.stat().st_size} octets')


def main():
    """Produit et contrôle les images de la fiche."""
    if len(sys.argv) > 2:
        sys.exit('usage : ft_linux.py [dossier des captures]')
    with tempfile.TemporaryDirectory() as folder:
        for name, *content in DIAGRAMS:
            render.render(Path(folder), f'{TARGET}/{name}', page_html(*content))
        render.render(Path(folder), f'{TARGET}/{TERMINAL["name"]}',
                      born2beroot.terminal_html(TERMINAL))
    if len(sys.argv) == 2:
        for name in SCREENS:
            convert_screen(Path(sys.argv[1]) / f'{name}.png',
                           render.ROOT / 'assets/projects' / TARGET / f'{name}.webp')


if __name__ == '__main__':
    main()
