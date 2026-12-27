"""
Image de la fiche push_swap : la fenêtre de VS Code d'ide.py, l'en-tête du projet dans
l'éditeur (structure et prototypes, jamais l'algorithme) et les sorties réelles au terminal.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/push_swap.py
"""
import sys
import tempfile
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import render  # noqa: E402

SHOT = {
    'image': 'push_swap/run',
    'list': 'push_swap.txt',
    'repo': 'push_swap',
    'file': 'includes/push_swap.h',
    'open': [],
    'excerpt': 'push_swap.txt',
    'terminal': 'push_swap_demo.txt',
    'total': 101,
    'crumbs': [[]],
    'cursor': 20,
    'language': 'C',
    'indent': 'Tab Size: 4',
    'eol': 'LF',
    'font': 19,
}


def main():
    """Produit et contrôle l'image."""
    with tempfile.TemporaryDirectory() as folder:
        render.render_shot(Path(folder), SHOT)


if __name__ == '__main__':
    main()
