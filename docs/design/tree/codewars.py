"""
Images de la fiche Codewars : trois exercices en C et trois en Python, dans la fenêtre de VS
Code d'ide.py, avec la sortie réelle au terminal.

Les programmes d'appel « demo » et « *_demo.py » ne sont pas dans le dépôt des exercices : ils
lisent leurs arguments et affichent le retour de la fonction montrée.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/codewars.py
"""
import re
import sys
import tempfile
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import render  # noqa: E402
from highlight import paint_tokens  # noqa: E402

PYTHON_TOKEN = re.compile(
    r'(?P<string>[rf]?(?:"""(?:.*?"""|[^\n]*)|"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'))'
    r'|(?P<comment>#[^\n]*)'
    r'|(?P<digit>\b\d+\b)'
    r'|(?P<word>[A-Za-z_]\w*)'
    r'|(?P<bracket>[()\[\]{}])',
    re.S,
)
PYTHON_CONTROL = frozenset(
    'if else elif for while return continue break raise try except import from'.split()
)
PYTHON_STORAGE = frozenset('def class lambda and or not in is None True False'.split())
PYTHON_TYPES = frozenset('int str set list dict range map enumerate Exception'.split())


def python_class(word, rest):
    """Classe d'un identifiant Python, d'après le mot et le texte qui le suit."""
    if word in PYTHON_CONTROL:
        return 'control'
    if word in PYTHON_STORAGE:
        return 'storage'
    if word in PYTHON_TYPES:
        return 'type'
    return 'function' if rest.startswith('(') else 'variable'


def highlight_python(source):
    """HTML de chaque ligne d'un extrait Python."""
    return paint_tokens(source, PYTHON_TOKEN, python_class)


def c_shot(number, **shot):
    """Réglages communs aux images des exercices en C."""
    return {
        'image': f'codewars/tree-c-{number}',
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'CRLF',
        **shot,
    }


def python_shot(number, **shot):
    """Réglages communs aux images des exercices en Python."""
    return {
        'image': f'codewars/tree-python-{number}',
        'open': ['python/functions/RoboScript', 'python/functions/morse'],
        'language': 'Python',
        'indent': 'Tab Size: 4',
        'eol': 'CRLF',
        'paint': highlight_python,
        'side': 390,
        **shot,
    }


SHOTS = [
    c_shot(
        1,
        file='c/kyu 1/src/skyscraper.c',
        open=['c/kyu 1/includes'],
        excerpt='cw_skyscraper.txt',
        terminal='cw_skyscraper_demo.txt',
        total=46,
        crumbs=[['SolvePuzzle(int *)']],
        cursor=39,
        font=18,
    ),
    c_shot(
        2,
        file='c/assembler_interpreter/srcs/assembler_interpreter.c',
        open=['c/assembler_interpreter/includes'],
        excerpt='cw_asm.txt',
        terminal='cw_asm_demo.txt',
        total=138,
        crumbs=[['exec_routine(char **, int)']],
        cursor=66,
        font=18,
        side=360,
    ),
    c_shot(
        3,
        file='c/spiralize.c',
        open=['python', 'python/functions'],
        scroll=21,
        excerpt='cw_spiralize.txt',
        terminal='cw_spiralize_demo.txt',
        total=60,
        crumbs=[['spiralize(int, int [n][n])']],
        cursor=22,
        font=19,
    ),
    python_shot(
        1,
        file='python/functions/RoboScript/RoboScript_4.py',
        excerpt='cw_roboscript.txt',
        terminal='cw_roboscript_demo.txt',
        total=106,
        crumbs=[['expand_patterns(code, pattern_dict, call_stack)']],
        cursor=13,
        font=18,
    ),
    python_shot(
        2,
        file='python/functions/morse/decode_morse_irl.py',
        excerpt='cw_morse.txt',
        terminal='cw_morse_demo.txt',
        total=91,
        crumbs=[['decodeBitsAdvanced(bits)']],
        cursor=35,
        font=18,
    ),
    python_shot(
        3,
        file='python/functions/range_extraction.py',
        excerpt='cw_range.txt',
        terminal='cw_range_demo.txt',
        total=37,
        crumbs=[['range_extraction(args)']],
        cursor=23,
        font=19,
    ),
]


def main():
    """Produit et contrôle les images de la fiche."""
    with tempfile.TemporaryDirectory() as folder:
        for shot in SHOTS:
            render.render_shot(
                Path(folder),
                {'list': 'Codewars.txt', 'repo': 'Codewars', **shot},
            )


if __name__ == '__main__':
    main()
