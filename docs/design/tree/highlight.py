"""Coloration d'un extrait aux couleurs « Dark+ » de VS Code (ide.css) : C, C++, JavaScript."""
import re
from html import escape

TOKEN = re.compile(
    r'(?P<comment>/\*(?:.*?\*/|[^\n]*)|//[^\n]*)'
    r'|(?P<string>"(?:\\.|[^"\\\n])*"|\'(?:\\.|[^\'\\\n])*\'|`(?:\\.|[^`\\])*`)'
    r'|(?P<digit>\b\d+\b)'
    r'|(?P<word>[A-Za-z_]\w*)'
    r'|(?P<arrow>=>)'
    r'|(?P<bracket>[()\[\]{}])',
    re.S,
)
CONTROL = frozenset('if else for while do return continue break switch case'.split())
STORAGE = frozenset(
    'const let var function new typeof null true false undefined '
    'int char bool void long double float unsigned static struct sizeof '
    'NULL static_cast'.split()
)
# Espace de noms et classes de la bibliothèque standard C++.
STD_TYPES = frozenset('std string ostringstream'.split())
# Un nom suivi de « ( », ou une clé qui reçoit une fonction.
CALLED = re.compile(r'\s*(\(|:\s*\()')


def word_class(word, rest):
    """Classe d'un identifiant, d'après le mot et le texte qui le suit."""
    if word in CONTROL:
        return 'control'
    if word in STORAGE:
        return 'storage'
    if word == 'va_list' or word in STD_TYPES or word.startswith('t_') or word.endswith('_t'):
        return 'type'
    if CALLED.match(rest):
        return 'function'
    return 'variable'


def highlight(source):
    """HTML de chaque ligne d'un extrait C, C++ ou JavaScript."""
    return paint_tokens(source, TOKEN, word_class)


def paint_tokens(source, token, classify):
    """
    HTML de chaque ligne de `source`, découpée par l'expression `token` d'un langage. Les
    paires de crochets prennent trois couleurs selon leur profondeur : `source` commence donc
    hors de tout bloc (lignes collantes d'abord).
    """
    lines, depth, end = [''], 0, 0

    def emit(text, kind=None):
        for index, piece in enumerate(text.split('\n')):
            if index:
                lines.append('')
            if piece:
                piece = escape(piece, quote=False)
                lines[-1] += f'<b class="{kind}">{piece}</b>' if kind else piece

    for match in token.finditer(source):
        emit(source[end:match.start()])
        text, kind, end = match.group(), match.lastgroup, match.end()
        if kind == 'word':
            kind = classify(text, source[end:])
        elif kind == 'arrow':
            kind = 'storage'
        elif kind == 'bracket':
            depth -= text in ')]}'
            kind = f'depth{depth % 3}'
            depth += text in '([{'
        emit(text, kind)
    emit(source[end:])
    return lines
