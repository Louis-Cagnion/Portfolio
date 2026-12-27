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
import highlight  # noqa: E402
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
    """
    Réglages communs ; `name` désigne l'extrait et la transcription de code/. La police
    est la plus grande qui fait tenir l'éditeur et le terminal dans la hauteur.
    """
    total = len((render.HERE / f'code/piscine_{name}.txt').read_text('utf-8').splitlines())
    output = render.HERE / f'code/piscine_{name}_demo.txt'
    rows = len(output.read_text('utf-8').splitlines())
    return {
        'image': image,
        'list': 'piscine.txt',
        'repo': 'Piscine',
        'file': file,
        'open': [],
        'excerpt': f'piscine_{name}.txt',
        'terminal': f'piscine_{name}_demo.txt',
        'total': total,
        'minimum': 3,
        'cursor': total,
        'crumbs': [['main()']],
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': min(22, int(940 / (1.36 * total + 1.3 * (rows + 1)))),
        **shot,
    }


def demo_shot(name, project):
    """Image d'un programme de démonstration du dossier demo."""
    return piscine_shot(name, f'{project}/{name}', f'demo/{name}.c')


# Une image par thème : nom de la démonstration -> fiche.
DEMOS = {
    'display': 'c-foundations',
    'strings': 'c-foundations',
    'conversion': 'c-foundations',
    'memory': 'c-foundations',
    'pointers': 'memory-pointers',
    'sort': 'memory-pointers',
    'alloc': 'memory-pointers',
    'callbacks': 'memory-pointers',
    'structure': 'program-structure',
    'maths': 'recursion-data',
    'queens': 'recursion-data',
    'rect': 'rushes',
}
SHOTS = [
    *(demo_shot(name, project) for name, project in DEMOS.items()),
    # Programme au-dessus, fichier lu contre la sortie du terminal (demande de Louis).
    piscine_shot(
        'files',
        'program-structure/files',
        'C10/ex00/ft_display_file.c',
        open=['demo'],
        files=['C10/ex00/ft_display_file.c', 'demo/notes.txt'],
        paints=[highlight.highlight, plain],
        totals=[43, 3],
        crumbs=[['main(int, char **)'], []],
        focus=0,
        panel='spread',
        cursor=43,
        font=19,
    ),
    # BSQ (demande de Louis) : boucle principale à gauche, carte de départ puis carré trouvé
    # à droite.
    piscine_shot(
        'bsq',
        'rushes/bsq',
        'BSQ_final/BSQ/srcs/bsq.c',
        crumbs=[['loop_main(char *, int)'], []],
        files=['BSQ_final/BSQ/srcs/bsq.c', 'demo/plan.map'],
        paints=[highlight.highlight, plain],
        totals=[114, 13],
        focus=0,
        maximum=50,
        cursor=80,
        side=300,
        panel='corner',
        font=18,
    ),
    piscine_shot(
        'skyscraper',
        'rushes/skyscraper',
        'rushs/rush01/ex00/speedtest.sh',
        crumbs=[[]],
        language='Shell Script',
        paint=born2beroot.shell_highlight,
        open=['rushs', 'rushs/rush01', 'rushs/rush01/ex00'],
        cursor=2,
    ),
]
# Scripts shell : ils sont les réponses des exercices, aucun code à montrer ; un terminal
# commenté remplit l'image.
SCRIPTS = {'columns': ['piscine_scripts_demo.txt'], 'font': 34}


def main():
    """Produit et contrôle les images des fiches."""
    with tempfile.TemporaryDirectory() as folder:
        render.render(Path(folder), 'terminal-scripts/terminal',
                      born2beroot.terminal_html(SCRIPTS))
        for shot in SHOTS:
            render.render_shot(Path(folder), shot)


if __name__ == '__main__':
    main()
