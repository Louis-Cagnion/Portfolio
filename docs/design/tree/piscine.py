"""
Images des fiches de la Piscine : fenêtre de VS Code d'ide.py, avec les sorties réelles au
terminal intégré, sans aucune solution d'exercice.

L'éditeur montre un programme de démonstration écrit pour la fiche (dossier demo, hors du
dépôt de la Piscine), qui appelle ses fonctions ; pour Skyscraper, le script de mesure du
dépôt. Les extraits et transcriptions de code/ viennent d'une copie exportée du dépôt.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/piscine.py
"""
import sys
import tempfile
from html import escape
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import born2beroot  # noqa: E402
import render  # noqa: E402


def plain(source):
    """HTML de chaque ligne, sans coloration (carte de BSQ)."""
    return [escape(line) for line in source.split('\n')]


def piscine_shot(
    name,
    image,
    file,
    **shot,
):
    """Réglages communs ; `name` désigne l'extrait et la transcription de code/."""
    total = len((render.HERE / f'code/piscine_{name}.txt').read_text('utf-8').splitlines())
    return {
        'image': image,
        'list': 'piscine.txt',
        'repo': 'Piscine',
        'file': file,
        'open': [],
        'excerpt': f'piscine_{name}.txt',
        'terminal': f'piscine_{name}_demo.txt',
        'total': total,
        'minimum': 7,
        'cursor': total,
        'crumbs': [[]],
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 20,
        **shot,
    }


SHOTS = [
    piscine_shot(
        'scripts',
        'terminal-scripts/ide',
        'demo/scripts.sh',
        language='Shell Script',
        paint=born2beroot.shell_highlight,
    ),
    piscine_shot(
        'foundations',
        'c-foundations/ide',
        'demo/foundations.c',
        crumbs=[['main()']],
        font=21,
    ),
    piscine_shot(
        'memory',
        'memory-pointers/ide',
        'demo/memory.c',
        crumbs=[['main()']],
        font=21,
    ),
    piscine_shot(
        'structure',
        'program-structure/ide',
        'demo/structure.c',
        crumbs=[['main(int, char **)']],
        font=19,
    ),
    piscine_shot(
        'recursion',
        'recursion-data/ide',
        'demo/recursion.c',
        crumbs=[['main()']],
        font=20,
    ),
    piscine_shot(
        'skyscraper',
        'rushes/skyscraper',
        'rushs/rush01/ex00/speedtest.sh',
        language='Shell Script',
        paint=born2beroot.shell_highlight,
        open=['rushs', 'rushs/rush01', 'rushs/rush01/ex00'],
        cursor=2,
        font=18,
    ),
    piscine_shot(
        'bsq',
        'rushes/bsq',
        'demo/plan.map',
        language='Plain Text',
        paint=plain,
        font=18,
    ),
]


def main():
    """Produit et contrôle les images des fiches."""
    with tempfile.TemporaryDirectory() as folder:
        for shot in SHOTS:
            render.render_shot(Path(folder), shot)


if __name__ == '__main__':
    main()
