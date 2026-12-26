"""
Images de la fiche des modules C++ : forme canonique, polymorphisme, conteneur de la STL et
calculatrice en notation polonaise inversée, dans la fenêtre de VS Code d'ide.py, avec la
sortie réelle au terminal.

La liste de l'explorateur réunit les dossiers cpp des cercles 5 et 6 du dépôt d'école.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/cpp_modules.py
"""
import sys
import tempfile
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import highlight  # noqa: E402
import render  # noqa: E402

CPP_CONTROL = frozenset('try catch throw'.split())
CPP_STORAGE = frozenset(
    'class public protected private template typename virtual const this new delete '
    'typedef'.split()
)
# Classes écrites dans les exercices montrés.
CPP_TYPES = frozenset('AAnimal Fixed MutantStack RPN'.split())


def cpp_class(word, rest):
    """Classe d'un identifiant C++, d'après le mot et le texte qui le suit."""
    if word in CPP_CONTROL:
        return 'control'
    if word in CPP_STORAGE:
        return 'storage'
    if word in CPP_TYPES and not rest.startswith(('(', '::' + word)):
        return 'type'
    return highlight.word_class(word, rest)


def highlight_cpp(source):
    """HTML de chaque ligne d'un extrait C++."""
    return highlight.paint_tokens(source, highlight.TOKEN, cpp_class)


def cpp_shot(name, **shot):
    """Réglages communs aux images des modules."""
    return {
        'image': f'cpp_modules/tree-{name}',
        'list': 'cpp_modules.txt',
        'repo': 'cpp',
        'open': [],
        'language': 'C++',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'paint': highlight_cpp,
        **shot,
    }


SHOTS = [
    cpp_shot(
        'canonical',
        file='module_02/ex02/Fixed.cpp',
        excerpt='cpp_fixed.txt',
        terminal='cpp_fixed_demo.txt',
        total=193,
        crumbs=[['Fixed::Fixed()'], ['Fixed::operator=(const Fixed &)']],
        cursor=76,
        font=18,
    ),
    cpp_shot(
        'polymorphism',
        file='module_04/ex02/includes/Animal.hpp',
        excerpt='cpp_animal.txt',
        terminal='cpp_animal_demo.txt',
        total=35,
        crumbs=[['AAnimal']],
        cursor=32,
        font=20,
    ),
    cpp_shot(
        'stl',
        file='module_08/ex02/main.cpp',
        excerpt='cpp_mutantstack.txt',
        terminal='cpp_mutantstack_demo.txt',
        total=85,
        crumbs=[['main()']],
        cursor=39,
        font=18,
    ),
    cpp_shot(
        'rpn',
        file='module_09/ex01/RPN.cpp',
        excerpt='cpp_rpn.txt',
        terminal='cpp_rpn_demo.txt',
        total=122,
        crumbs=[['RPN::processExpression(std::string &)']],
        cursor=97,
        font=18,
    ),
]


def main():
    """Produit et contrôle les images de la fiche."""
    with tempfile.TemporaryDirectory() as folder:
        for shot in SHOTS:
            render.render_shot(Path(folder), shot)


if __name__ == '__main__':
    main()
