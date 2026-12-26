"""
Image de la fiche Inception : le fichier docker-compose et ses services en marche, dans la
fenêtre de VS Code d'ide.py, avec la sortie réelle au terminal.

Projet d'école : seul le service exposé en HTTPS est déplié. Les captures du navigateur
(client-*.webp) sont prises à part, dans Chrome sans fenêtre à 1280 x 800 au facteur 1,5.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/inception.py
"""
import re
import sys
import tempfile
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import highlight  # noqa: E402
import render  # noqa: E402

YAML_TOKEN = re.compile(
    r'(?P<comment>#[^\n]*)'
    r'|(?P<string>"[^"\n]*")'
    r'|(?P<digit>\b\d[\d.]*\b)'
    r'|(?P<word>[A-Za-z_./][\w./-]*)'
    r'|(?P<bracket>[{}])'
)


def yaml_class(word, rest):
    """Classe d'un mot du fichier YAML : clé suivie de deux-points, ou valeur."""
    return 'storage' if rest.startswith(':') and not rest.startswith(':/') else 'string'


def highlight_yaml(source):
    """HTML de chaque ligne d'un extrait YAML."""
    return highlight.paint_tokens(source, YAML_TOKEN, yaml_class)


SHOTS = [
    {
        'image': 'inception/tree-compose',
        'list': 'inception.txt',
        'repo': 'inception',
        'open': [],
        'indent': 'Spaces: 2',
        'eol': 'LF',
        'file': 'srcs/docker-compose.yml',
        'excerpt': 'inc_compose.txt',
        'terminal': 'inc_session.txt',
        'total': 180,
        'crumbs': [['services', 'nginx']],
        'cursor': 61,
        'language': 'YAML',
        'paint': highlight_yaml,
        'font': 18,
    },
]


def main():
    """Produit et contrôle les images de la fiche."""
    with tempfile.TemporaryDirectory() as folder:
        for shot in SHOTS:
            render.render_shot(Path(folder), shot)


if __name__ == '__main__':
    main()
