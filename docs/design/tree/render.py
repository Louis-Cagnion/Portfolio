"""
Images des bibliothèques C, C++ et JavaScript : explorateur de fichiers au rendu du site
(tree.css), ou fenêtre de VS Code avec un extrait de code (ide.py).

Les noms viennent de lists/*.txt (un chemin par ligne). Chaque image est une page HTML
rendue par Chrome sans fenêtre, puis enregistrée en webp 1920 x 1200. Le script échoue si
un nom attendu manque, si un texte est coupé ou si une police n'est pas chargée (réseau
requis : Google Fonts).

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/render.py
"""
import json
import shutil
import subprocess
import sys
import tempfile
from html import escape
from html.parser import HTMLParser
from pathlib import Path

from PIL import Image

# Pas de __pycache__ dans le dépôt pour le module voisin.
sys.dont_write_bytecode = True
import ide  # noqa: E402

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
WIDTH, HEIGHT = 1920, 1200
# Fenêtre plus haute que l'image : la zone utile de Chrome est plus petite que la fenêtre.
WINDOW_HEIGHT = 1400
FONTS = ('https://fonts.googleapis.com/css2?'
         'family=IBM+Plex+Sans:wght@400;500;600;700&display=swap')
# Dossiers de l'image en arborescence de l'Ultimate libft C (la première montre du code).
SECOND_HALF = tuple(
    f'srcs/{name}'
    for name in ('printing', 'proto_functions', 'related_to_strings', 'verifications')
)
# Par bibliothèque : liste, nom du dépôt, grossissement, puis (image, colonnes, filtre).
LIBS = [
    ('Ultimate_libft_C.txt', 'Ultimate_libft_C', 0.92, [
        ('ultimate_libft/tree-c-2', 4, lambda path: path.startswith(SECOND_HALF)),
    ]),
    ('Ultimate_libft_CPP.txt', 'Ultimate_libft_CPP', 1.8, [
        ('ultimate_libft/tree-cpp', 1, lambda path: True),
    ]),
    ('libft.txt', 'libft', 1.6, [('libft/tree', 3, lambda path: True)]),
    ('printf.txt', 'printf', 1.9, [('ft_printf/tree', 1, lambda path: True)]),
    ('get_next_line.txt', 'get_next_line', 2.2, [
        ('get_next_line/tree', 1, lambda path: True),
    ]),
]
# Ce qui n'est pas du contenu de bibliothèque : (motif reconnu, raison).
EXCLUSIONS = [
    (lambda path: path == '.gitignore', 'réglage Git'),
    (lambda path: path.split('/')[0] == '.vscode' or '/.vscode/' in path, 'réglages IDE'),
    (lambda path: path.endswith('a.out'), 'binaire compilé'),
    (lambda path: path.endswith('.gch'), 'en-tête précompilé'),
    (lambda path: path.endswith('.pdf'), 'sujet en PDF'),
    (lambda path: path.endswith('test.txt'), 'fichier de test'),
    (lambda path: path.startswith('tests/'), 'fichiers de test'),
]
# Icône par nom ou extension : (classe de couleur, lettres).
ICONS = {
    '.c': ('source', 'C'),
    '.cpp': ('source', 'C++'),
    '.h': ('header', 'H'),
    '.hpp': ('header', 'H++'),
    '.md': ('doc', 'MD'),
    'Makefile': ('make', 'M'),
}
CHEVRON = '<svg class="chevron" viewBox="0 0 16 16"><path d="M3.5 6l4.5 4.5L12.5 6"/></svg>'
FOLDER = ('<svg class="icon folder" viewBox="0 0 24 24">'
          '<path d="M2 5.5h7l2 2.5h11v11.5H2z"/></svg>')
# Contrôle joué dans la page : police du site chargée, aucun texte ni rangée hors cadre.
CHECK = """
const font = document.fonts.load('400 20px "IBM Plex Sans"');
font.then((faces) => document.fonts.ready.then(() => {
    const frame = document.querySelector('.columns').getBoundingClientRect();
    const cut = [...document.querySelectorAll('.name')].filter((name) => {
        const box = name.getBoundingClientRect();
        const column = name.closest('.column').getBoundingClientRect();
        return name.scrollWidth > name.clientWidth || box.right > column.right
            || box.bottom > frame.bottom;
    }).map((name) => name.textContent);
    const row = document.querySelector('.row').getBoundingClientRect().height;
    document.body.dataset.report = JSON.stringify({ font: faces.length > 0, cut, row });
}));
"""


def excluded(path):
    """Raison d'écarter un chemin, ou None pour le garder."""
    return next((reason for matches, reason in EXCLUSIONS if matches(path)), None)


def read_list(name):
    """Chemins d'une liste, triés en (gardés sans « / » final, écartés avec raison)."""
    lines = (HERE / 'lists' / name).read_text(encoding='utf-8').splitlines()
    paths = [line for line in lines if line.strip()]
    if not paths:
        sys.exit(f'lists/{name} : liste vide')
    dropped = {path: excluded(path) for path in paths if excluded(path)}
    return [path.rstrip('/') for path in paths if path not in dropped], dropped


def build_tree(paths):
    """Dictionnaire imbriqué des chemins ; un fichier vaut None."""
    tree = {}
    folders = {path for path in paths if any(other.startswith(path + '/') for other in paths)}
    for path in paths:
        *parents, leaf = path.split('/')
        node = tree
        for parent in parents:
            node = node.setdefault(parent, {})
        if path in folders:
            node.setdefault(leaf, {})
        else:
            node[leaf] = None
    return tree


def flatten(tree, prefix=''):
    """Rangées (chemin, est un dossier) dans l'ordre de VS Code : dossiers d'abord."""
    order = sorted(tree, key=lambda name: (tree[name] is None, name.lower(), name))
    for name in order:
        path = prefix + name
        yield path, tree[name] is not None
        if tree[name] is not None:
            yield from flatten(tree[name], path + '/')


def ancestors(path):
    """Dossiers parents d'un chemin, du plus haut au plus proche."""
    parts = path.split('/')[:-1]
    return ['/'.join(parts[:end]) for end in range(1, len(parts) + 1)]


def fill_columns(rows, size):
    """
    Découpe les rangées en colonnes d'au plus `size` rangées. Chaque colonne rappelle en
    tête les dossiers parents de sa première rangée, et ne finit pas sur un dossier.
    """
    columns, start = [], 0
    while start < len(rows):
        sticky = [(path, True, True) for path in ancestors(rows[start][0])]
        end = min(len(rows), start + max(1, size - len(sticky)))
        while end < len(rows) and end - start > 1 and rows[end - 1][1]:
            end -= 1
        columns.append(sticky + [(*row, False) for row in rows[start:end]])
        start = end
    return columns


def balance(rows, count):
    """Colonnes les plus courtes possibles pour tenir en `count` colonnes."""
    size = max(1, len(rows) // count)
    while len(columns := fill_columns(rows, size)) > count:
        size += 1
    return columns


def file_icon(name):
    """Icône d'un fichier : feuille marquée des lettres de son type."""
    kind, letters = ICONS.get(name) or ICONS.get(Path(name).suffix) or ('doc', '')
    return (f'<svg class="icon {kind}" viewBox="0 0 24 24">'
            '<rect x="1" y="2" width="22" height="20" rx="3"/>'
            f'<text x="12" y="16">{letters}</text></svg>')


def row_html(path, is_folder, is_sticky):
    """Une rangée de l'explorateur ; `data-path` marque les rangées qui comptent."""
    name = path.rsplit('/', 1)[-1]
    guides = '<i class="guide"></i>' * path.count('/')
    lead = CHEVRON + FOLDER if is_folder else '<i class="chevron"></i>' + file_icon(name)
    mark = '' if is_sticky else f' data-path="{escape(path)}"'
    classes = 'row' + (' folder-row' if is_folder else '') + (' sticky' if is_sticky else '')
    return (f'<div class="{classes}"{mark}>{guides}{lead}'
            f'<span class="name">{escape(name)}</span></div>')


def page_html(repo, zoom, columns):
    """Page d'une image : fenêtre d'IDE, titre « EXPLORER », nom du dépôt, colonnes."""
    body = ''.join(
        '<div class="column">' + ''.join(row_html(*row) for row in column) + '</div>'
        for column in columns
    )
    layout = 'single' if len(columns) == 1 else 'grid'
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="{(ROOT / 'css/tokens.css').as_uri()}">
<link rel="stylesheet" href="{FONTS}">
<link rel="stylesheet" href="{(HERE / 'tree.css').as_uri()}">
</head>
<body style="--zoom: {zoom}; --count: {len(columns)}">
<div class="window">
  <header><i></i><i></i><i></i><span>{escape(repo)}</span></header>
  <nav><svg viewBox="0 0 24 24"><path d="M8 3h8l4 4v10H8z M8 7H4v14h11v-4"/></svg></nav>
  <main>
    <h1>EXPLORER</h1>
    <div class="repo">{CHEVRON}<span>{escape(repo)}</span></div>
    <div class="columns {layout}">{body}</div>
  </main>
</div>
<script>{CHECK}</script>
</body>
</html>
"""


class Rendered(HTMLParser):
    """Lit dans le DOM rendu le bilan du contrôle et les chemins dessinés."""

    def __init__(self, dom):
        super().__init__()
        self.report = None
        self.paths = []
        self.feed(dom)

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == 'body' and 'data-report' in values:
            self.report = json.loads(values['data-report'])
        if tag == 'div' and 'data-path' in values:
            self.paths.append(values['data-path'])


def chrome(folder, page, *options):
    """Lance Chrome sans fenêtre sur une page et renvoie sa sortie standard."""
    binary = shutil.which('google-chrome') or shutil.which('chrome')
    if not binary:
        sys.exit('Chrome introuvable : ni google-chrome ni chrome dans le PATH')
    command = [
        binary,
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--allow-file-access-from-files',
        '--force-device-scale-factor=1',
        f'--window-size={WIDTH},{WINDOW_HEIGHT}',
        f'--user-data-dir={folder / "profile"}',
        '--virtual-time-budget=10000',
        *options,
        page.as_uri(),
    ]
    done = subprocess.run(command, capture_output=True, text=True, timeout=90)
    if done.returncode:
        sys.exit(f'Chrome a échoué sur {page.name} (code {done.returncode}) : {done.stderr}')
    return done.stdout


def render(folder, name, html):
    """Rend une page, la contrôle, écrit l'image et renvoie les chemins dessinés."""
    page = folder / f'{name.replace("/", "-")}.html'
    page.write_text(html, encoding='utf-8')
    rendered = Rendered(chrome(folder, page, '--dump-dom'))
    report = rendered.report
    if not report or not report['font'] or report['cut'] or report['row'] < 24:
        sys.exit(f'{name} : contrôle de la page en échec : {report}')
    shot = page.with_suffix('.png')
    chrome(folder, page, f'--screenshot={shot}')
    target = ROOT / 'assets/projects' / f'{name}.webp'
    target.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(shot) as image:
        image.crop((0, 0, WIDTH, HEIGHT)).save(target, lossless=True, method=6)
    print(f'{target.relative_to(ROOT)} : {target.stat().st_size} octets, '
          f'{len(rendered.paths)} rangées, hauteur {report["row"]} px')
    return rendered.paths


def check_coverage(source, kept, drawn):
    """Échoue si un nom gardé manque, est répété ou si un nom dessiné n'existe pas."""
    known = {parent for path in kept for parent in ancestors(path)} | set(kept)
    missing = sorted(set(kept) - set(drawn))
    invented = sorted(set(drawn) - known)
    repeated = sorted({path for path in drawn if drawn.count(path) > 1})
    if missing or invented or repeated:
        sys.exit(f'{source} : manquants {missing}, inventés {invented}, répétés {repeated}')
    print(f'{source} : {len(kept)}/{len(kept)} entrées gardées dessinées')


def render_library(folder, source, repo, zoom, images):
    """Les arborescences d'une bibliothèque, puis le contrôle de sa liste."""
    kept, dropped = read_list(source)
    rows = list(flatten(build_tree(kept)))
    drawn = []
    for name, count, wanted in images:
        columns = balance([row for row in rows if wanted(row[0])], count)
        drawn += render(folder, name, page_html(repo, zoom, columns))
    expected = [path for path in kept if any(wanted(path) for _, _, wanted in images)]
    check_coverage(source, expected, drawn)
    for path, reason in dropped.items():
        print(f'  écarté : {path} ({reason})')


def render_shot(folder, shot):
    """Une image VS Code : explorateur déplié jusqu'au fichier ouvert, puis le code."""
    kept, _ = read_list(shot['list'])
    if shot['file'] not in kept:
        sys.exit(f'{shot["list"]} : {shot["file"]} absent, impossible de l\'ouvrir')
    open_folders = {*ancestors(shot['file']), *shot['open']}
    rows = [row for row in flatten(build_tree(kept))
            if open_folders.issuperset(ancestors(row[0]))]
    drawn = render(folder, shot['image'], ide.page_html(shot, rows, open_folders))
    check_coverage(shot['list'], [path for path, _ in rows], drawn)


def main():
    """Produit et contrôle toutes les images."""
    with tempfile.TemporaryDirectory() as folder:
        for library in LIBS:
            render_library(Path(folder), *library)
        for shot in ide.SHOTS:
            render_shot(Path(folder), shot)


if __name__ == '__main__':
    main()
