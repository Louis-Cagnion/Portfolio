"""
Images de la fiche born2beroot : sorties réelles de la machine virtuelle, sans dépôt.

monitoring.sh s'ouvre dans la fenêtre de VS Code sans explorateur ni branche Git (le script
vit dans /usr/local/bin, hors de tout dépôt) ; les autres sorties s'affichent en terminal
plein cadre aux couleurs du site. La page WordPress est la capture de la machine, convertie.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/born2beroot.py /chemin/vers/wordpress.png
"""
import re
import sys
import tempfile
from html import escape
from pathlib import Path

from PIL import Image

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import ide  # noqa: E402
import render  # noqa: E402

TARGET = 'born2beroot'
TOKENS_CSS = (render.ROOT / 'css/tokens.css').as_uri()
# Jetons d'un script shell : la chaîne d'abord, pour qu'un « # » cité ne soit pas un
# commentaire.
SHELL = re.compile(
    r'(?P<string>"(?:\\.|[^"\\])*"|\'[^\']*\')'
    r'|(?P<comment>(?<![^\s])#[^\n]*)'
    r'|(?P<variable>\$\w+|\$\{\w+\})'
    r'|(?P<control>\b(?:if|then|else|fi|echo)\b)'
    r'|(?P<function>(?:(?<=\$\()|(?<=\| )|(?<=^wall)\b)[a-z]+|^wall\b)',
    re.M,
)
INSIDE_STRING = re.compile(r'(\$\{?\w+\}?)')
# Image en terminal : nom et transcriptions de code/, une par colonne ; `min_fill` : part
# de la hauteur à remplir (2/3 sinon), 0 quand il n'y a aucun code à montrer.
TERMINALS = [
    {'name': 'partitions', 'columns': ['b2br_partitions.txt'], 'font': 26,
     'min_fill': 0},
    {'name': 'policies', 'columns': ['b2br_passwords.txt', 'b2br_sudo.txt'], 'font': 19,
     'min_fill': 0},
]
TERMINAL_CSS = """
html, body { margin: 0; background: var(--void); }
body { display: flex; gap: 40px; box-sizing: border-box; width: 1920px; height: 1200px;
    padding: 40px 48px; overflow: hidden; color: var(--text);
    font: 400 var(--font)/1.35 "Cascadia Mono", monospace; font-variant-ligatures: none; }
section { flex: auto; min-width: 0; }
section + section { padding-left: 40px; border-left: 1px solid var(--accent-edge); }
.line { white-space: pre-wrap; overflow-wrap: anywhere; min-height: 1.35em; }
.command { color: var(--accent); font-weight: 700; }
.comment { color: var(--dim); }
"""
# Contrôle joué dans la page : polices chargées, aucune ligne hors de l'image, et le
# texte descend assez bas (sinon la fiche demande la vue IDE).
TERMINAL_CHECK = """
const fonts = ['22px "Cascadia Mono"', 'bold 22px "Cascadia Mono"'];
Promise.all(fonts.map((font) => document.fonts.load(font))).then((faces) => {
    document.fonts.ready.then(() => {
        const cut = [...document.querySelectorAll('.line')].filter((element) => {
            const box = element.getBoundingClientRect();
            return element.scrollWidth > element.clientWidth
                || box.right > 1920 || box.bottom > 1200 - 16;
        }).map((element) => element.textContent);
        const bottom = Math.max(...[...document.querySelectorAll('.line')]
            .map((element) => element.getBoundingClientRect().bottom));
        if (bottom < 1200 * Number(document.body.dataset.fill))
            cut.push(`terminal rempli à ${Math.round(bottom / 12)} % de la hauteur`);
        const row = document.querySelector('.line').getBoundingClientRect().height;
        const font = faces.every((face) => face.length > 0);
        document.body.dataset.report = JSON.stringify({ font, cut, row });
    });
});
"""


def shell_highlight(source):
    """HTML de chaque ligne d'un script shell, aux classes de ide.css."""
    lines, end = [''], 0

    def emit(text, kind=None):
        for index, piece in enumerate(text.split('\n')):
            if index:
                lines.append('')
            if piece:
                piece = escape(piece, quote=False)
                lines[-1] += f'<b class="{kind}">{piece}</b>' if kind else piece

    for match in SHELL.finditer(source):
        emit(source[end:match.start()])
        text, kind, end = match.group(), match.lastgroup, match.end()
        if kind == 'string' and text.startswith('"'):
            for index, part in enumerate(INSIDE_STRING.split(text)):
                emit(part, 'variable' if index % 2 else 'string')
        else:
            emit(text, kind)
    emit(source[end:])
    return lines


MONITORING = {
    'file': 'monitoring.sh',
    'excerpt': 'b2br_monitoring.txt',
    'broadcast': 'b2br_broadcast.txt',
    'paint': shell_highlight,
    'total': 33,
    'cursor': 22,
    'font': 19,
    # Le script entier serait la solution de l'exercice : moins de lignes que les autres.
    'minimum': 15,
}


def monitoring_html():
    """Fenêtre de VS Code sans explorateur : le script, puis la diffusion reçue de cron."""
    shot = MONITORING
    groups = ide.read_excerpt(shot['excerpt'], shot['minimum'])
    menus = ''.join(f'<span class="menu">{menu}</span>'
                    for menu in 'File Edit Selection View Go Run Terminal Help'.split())
    activity = ''.join(
        ide.outline(paths, 'active' if key == 'files' else key)
        for key, paths in ide.ACTIVITY.items())
    foot = ''.join(ide.outline(paths, key) for key, paths in ide.FOOT.items())
    output = ''.join(f'<div class="output">{escape(line)}&#8203;</div>'
                     for line in ide.read_code(shot['broadcast']).split('\n'))
    views = ''.join(f'<span class="view">{view}</span>'
                    for view in ('PROBLEMS', 'OUTPUT', 'DEBUG CONSOLE'))
    column = ide.cursor_column(groups[-1], shot['cursor'])
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="{ide.FONTS.replace('&', '&amp;')}">
<link rel="stylesheet" href="{(render.HERE / 'ide.css').as_uri()}">
<style>.window {{ grid-template-columns: 68px 0 1fr; }} main {{ grid-column: 3; }}</style>
</head>
<body style="--font: {shot['font']}px; --first: {len(groups[0])}">
<div class="window single">
  <div class="title-bar"><i class="logo"></i>{menus}
    <span class="title">{shot['file']} - Visual Studio Code</span>
    <i class="controls">─&#8195;☐&#8195;✕</i></div>
  <nav>{activity}<div class="foot">{foot}</div></nav>
  <main>{ide.editor(shot, groups[0], [], True)}<section class="panel">
    <div class="views">{views}<span class="view active">TERMINAL</span>
      <span class="view">PORTS</span>
      <span class="shell">＋ bash ⌄&#8195;···&#8195;×</span></div>
    <div class="shell-text">{output}</div>
  </section></main>
  <div class="status">
    <span>ⓧ 0&#8195;⚠ 0</span>
    <span class="right">Ln {shot['cursor']}, Col {column}</span>
    <span>Tab Size: 4</span><span>UTF-8</span><span>LF</span>
    <span>{{ }} Shell Script</span>
  </div>
</div>
<script>{ide.CHECK}</script>
</body>
</html>
"""


def terminal_html(shot):
    """Terminal plein cadre : les commandes en couleur, les sorties telles quelles."""
    columns = ''
    for name in shot['columns']:
        lines = ''
        for line in ide.read_code(name).split('\n'):
            kind = ' command' if line.startswith('$ ') else ''
            kind = ' comment' if line.startswith('$ # ') else kind
            lines += f'<div class="line{kind}">{escape(line)}</div>'
        columns += f'<section>{lines}</section>'
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="{ide.FONTS.replace('&', '&amp;')}">
<link rel="stylesheet" href="{TOKENS_CSS}">
<style>{TERMINAL_CSS}</style>
</head>
<body data-fill="{shot.get('min_fill', 2 / 3)}" style="--font: {shot['font']}px">
{columns}
<script>{TERMINAL_CHECK}</script>
</body>
</html>
"""


def main():
    """Produit et contrôle les images de la fiche, et elles seules."""
    if len(sys.argv) != 2:
        sys.exit('usage : born2beroot.py capture-wordpress.png')
    with tempfile.TemporaryDirectory() as folder:
        render.render(Path(folder), f'{TARGET}/monitoring', monitoring_html())
        for shot in TERMINALS:
            render.render(Path(folder), f'{TARGET}/{shot["name"]}', terminal_html(shot))
    target = render.ROOT / 'assets/projects' / TARGET / 'wordpress.webp'
    with Image.open(sys.argv[1]) as image:
        if image.size != (render.WIDTH, render.HEIGHT):
            sys.exit(f'capture WordPress : {image.size}, 1920 x 1200 attendus')
        image.save(target, lossless=True, method=6)
    print(f'{target.relative_to(render.ROOT)} : {target.stat().st_size} octets')


if __name__ == '__main__':
    main()
