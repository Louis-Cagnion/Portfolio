"""
Images des bibliothèques C, C++ et JavaScript : fenêtre de VS Code, explorateur de fichiers
et extrait de code (ide.py).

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
from html.parser import HTMLParser
from pathlib import Path

from PIL import Image

# Pas de __pycache__ dans le dépôt pour le module voisin.
sys.dont_write_bytecode = True
import ide  # noqa: E402

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
WIDTH, HEIGHT = 1920, 1200
# Rangées entières que l'explorateur montre ; au-delà, VS Code fait défiler.
TREE_ROWS = 32
# Fenêtre plus haute que l'image : la zone utile de Chrome est plus petite que la fenêtre.
WINDOW_HEIGHT = 1400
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


def render_shot(folder, shot):
    """Une image : explorateur déplié jusqu'au fichier ouvert, puis le code."""
    kept, _ = read_list(shot['list'])
    if shot['file'] not in kept:
        sys.exit(f'{shot["list"]} : {shot["file"]} absent, impossible de l\'ouvrir')
    open_folders = {*ancestors(shot['file']), *shot['open']}
    rows = [row for row in flatten(build_tree(kept))
            if open_folders.issuperset(ancestors(row[0]))]
    start = shot.get('scroll', 0)
    rows = rows[start:start + TREE_ROWS]
    drawn = render(folder, shot['image'], ide.page_html(shot, rows, open_folders))
    check_coverage(shot['list'], [path for path, _ in rows], drawn)


def main():
    """Produit et contrôle toutes les images."""
    with tempfile.TemporaryDirectory() as folder:
        for shot in ide.SHOTS:
            render_shot(Path(folder), shot)


if __name__ == '__main__':
    main()
