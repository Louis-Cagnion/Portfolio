"""Coloration d'un extrait aux couleurs « Dark+ » de VS Code (ide.css) : C, C++, JavaScript."""
import re
from html import escape

TOKEN = re.compile(
    r'(?P<comment>/\*(?:.*?\*/|[^\n]*)|//[^\n]*)'
    # Directive du préprocesseur (violet), puis fichier inclus entre chevrons (orange).
    r'|(?P<directive>(?m:^)[ \t]*#[ \t]*(?:include|define|ifndef|ifdef|endif|if|else|elif'
    r'|pragma|undef)\b)'
    r'|(?P<header>(?<=include )<[^>\n]*>)'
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


# Dans une chaîne : marqueur de format (%d, %s) et séquence d'échappement (\n).
IN_STRING = re.compile(
    r'(?P<placeholder>%[-+#0]*\d*(?:\.\d+)?(?:hh|h|ll|l|z)?[diouxXfFeEgGcspn%])'
    r'|(?P<escape>\\(?:x[0-9a-fA-F]+|[0-7]{1,3}|.))'
)


def string_html(text):
    """HTML d'une chaîne, ses marqueurs de format et échappements colorés à part."""
    parts, end = '', 0
    for match in IN_STRING.finditer(text):
        parts += escape(text[end:match.start()], quote=False)
        kind, end = match.lastgroup, match.end()
        parts += f'<i class="{kind}">{escape(match.group(), quote=False)}</i>'
    return parts + escape(text[end:], quote=False)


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
                piece = string_html(piece) if kind == 'string' else escape(piece, quote=False)
                lines[-1] += f'<b class="{kind}">{piece}</b>' if kind else piece

    for match in token.finditer(source):
        emit(source[end:match.start()])
        text, kind, end = match.group(), match.lastgroup, match.end()
        if kind == 'word':
            kind = classify(text, source[end:])
        elif kind in ('directive', 'header'):
            kind = {'directive': 'control', 'header': 'string'}[kind]
        elif kind == 'arrow':
            kind = 'storage'
        elif kind == 'bracket':
            depth -= text in ')]}'
            kind = f'depth{depth % 3}'
            depth += text in '([{'
        emit(text, kind)
    emit(source[end:])
    return lines
