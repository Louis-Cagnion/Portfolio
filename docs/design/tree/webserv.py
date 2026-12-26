"""
Images de la fiche Webserv : fichier de configuration et traitement des requêtes, dans la
fenêtre de VS Code d'ide.py, avec la sortie réelle au terminal.

Seule la part personnelle de ce projet de groupe est montrée. Les captures du site servi
(client-*.webp) sont prises à part, dans Chrome sans fenêtre à 1280 x 800 au facteur 1,5.

Lancer depuis la racine du dépôt, Pillow installé :
sh ~/claude_custom_commands/tools/lancer-test.sh -m 2G -t 600 \\
    python3 docs/design/tree/webserv.py
"""
import re
import sys
import tempfile
from pathlib import Path

# Pas de __pycache__ dans le dépôt pour les modules voisins.
sys.dont_write_bytecode = True
import cpp_modules  # noqa: E402
import highlight  # noqa: E402
import render  # noqa: E402

SERVER_TYPES = frozenset('Locations Request Response ResponseHandler Session'.split())
CONF_TOKEN = re.compile(
    r'(?P<comment>#[^\n]*)'
    r'|(?P<digit>\b\d[\w.:]*)'
    r'|(?P<word>[A-Za-z_/.][\w/.-]*)'
    r'|(?P<bracket>[{}])'
)
BLOCKS = frozenset('server location'.split())
DIRECTIVES = frozenset(
    'listen root client_max_body_size error_pages methods upload_dir index sensitive '
    'autoindex cgi cgi_extension cgi_path'.split()
)


def server_class(word, rest):
    """Classe d'un identifiant du serveur, d'après le mot et le texte qui le suit."""
    if word in SERVER_TYPES and not rest.startswith(('(', '::')):
        return 'type'
    return cpp_modules.cpp_class(word, rest)


def highlight_server(source):
    """HTML de chaque ligne d'un extrait C++ du serveur."""
    return highlight.paint_tokens(source, highlight.TOKEN, server_class)


def conf_class(word, rest):
    """Classe d'un mot du fichier de configuration : bloc, directive ou valeur."""
    if word in BLOCKS:
        return 'control'
    return 'storage' if word in DIRECTIVES else 'string'


def highlight_conf(source):
    """HTML de chaque ligne du fichier de configuration."""
    return highlight.paint_tokens(source, CONF_TOKEN, conf_class)


def server_shot(name, **shot):
    """Réglages communs aux images du serveur."""
    return {
        'image': f'webserv/tree-{name}',
        'list': 'webserv.txt',
        'repo': 'webserv',
        'open': [],
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        **shot,
    }


SHOTS = [
    server_shot(
        'config',
        file='config/default.conf',
        excerpt='ws_config.txt',
        terminal='ws_errors.txt',
        total=79,
        crumbs=[['server']],
        cursor=10,
        language='Properties',
        paint=highlight_conf,
        font=18,
    ),
    server_shot(
        'requests',
        file='srcs/ResponseHandler.cpp',
        excerpt='ws_delete.txt',
        terminal='ws_session.txt',
        total=676,
        crumbs=[['ResponseHandler::handleDelete()']],
        cursor=204,
        language='C++',
        paint=highlight_server,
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
