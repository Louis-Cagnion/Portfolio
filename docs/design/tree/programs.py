"""
Images des fiches minitalk et pipex : sorties réelles des programmes, en terminal plein cadre.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/programs.py
"""
import sys
import tempfile
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import born2beroot  # noqa: E402
import render  # noqa: E402

# Une image par fiche : chemin sous assets/projects et transcriptions, une par colonne.
TERMINALS = [
    {
        'name': 'minitalk/terminals',
        'columns': ['minitalk_server.txt', 'minitalk_client.txt'],
        'font': 38,
        # À refaire en vue IDE après la correction de ses défauts (Louis).
        'min_fill': 0,
    },
    {
        'name': 'pipex/shell',
        'columns': ['pipex_mandatory.txt', 'pipex_bonus.txt'],
        'font': 28,
    },
]


def main():
    """Produit et contrôle les images des deux fiches."""
    with tempfile.TemporaryDirectory() as folder:
        for shot in TERMINALS:
            render.render(Path(folder), shot['name'], born2beroot.terminal_html(shot))


if __name__ == '__main__':
    main()
