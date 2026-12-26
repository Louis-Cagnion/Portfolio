"""
Images « VS Code » des bibliothèques : explorateur à gauche, un extrait réel à droite.

Les extraits sont dans code/*.txt, recopiés à l'identique des dépôts sources : « numéro de
ligne, tabulation, ligne » ; « * » après le numéro marque une ligne collante (l'en-tête du
bloc parent, que VS Code garde en haut) ; « --- » sépare deux éditeurs empilés.
"""
import re
import sys
from html import escape
from pathlib import Path

from highlight import highlight

HERE = Path(__file__).resolve().parent
FONTS = ('https://fonts.googleapis.com/css2?'
         'family=Cascadia+Mono&family=Open+Sans:wght@400;600;700&display=swap')
# Une image par entrée. `open` : dossiers dépliés en plus de ceux du fichier ouvert ;
# `crumbs` : symboles du fil d'Ariane, un tableau par éditeur ; `total` : lignes du fichier.
SHOTS = [
    {
        'image': 'ultimate_libft/tree-c-1',
        'list': 'Ultimate_libft_C.txt',
        'repo': 'Ultimate_libft_C',
        'file': 'srcs/free/multi_free.c',
        'open': ['includes'],
        'excerpt': 'multi_free.txt',
        'total': 64,
        'crumbs': [['multi_free(char *, ...)']],
        'cursor': 58,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'CRLF',
        'font': 27,
    },
    {
        'image': 'libft_javascript/tree',
        'list': 'LibftJavaScript.txt',
        'repo': 'LibftJavaScript',
        'file': 'srcs/parseMd.js',
        'open': [],
        'excerpt': 'parseMd.txt',
        'total': 872,
        'crumbs': [['parseAppendText', 'rules'], ['parseAppendText']],
        'cursor': 840,
        'language': 'JavaScript',
        'indent': 'Spaces: 4',
        'eol': 'LF',
        'font': 22,
    },
]
# Icône « Seti » (thème d'icônes par défaut) par nom ou extension : (classe, lettres).
ICONS = {
    '.c': ('blue', 'C'),
    '.h': ('purple', 'H'),
    '.js': ('yellow', 'JS'),
    '.md': ('blue', 'ⓘ'),
    'Makefile': ('orange', 'M'),
}
# En-tête de l'école 42 ou adresse e-mail : jamais dans une image.
PERSONAL = re.compile(r'\S+@\S+\.\w|\bBy:|\*{10}')
ACTIVITY = {
    'files': 'M8 3h8l4 4v10H8z M8 7H4v14h11v-4',
    'search': 'M14 4a6 6 0 1 1 0 12a6 6 0 1 1 0-12 M9.8 14.2 4 20',
    'branch': 'M7 3a2 2 0 1 1 0 4a2 2 0 1 1 0-4 M7 17a2 2 0 1 1 0 4a2 2 0 1 1 0-4 '
              'M17 5a2 2 0 1 1 0 4a2 2 0 1 1 0-4 M7 7v10 M17 9c0 5-10 3-10 8',
    'debug': 'M10 4l10 7-8 6 M10 4v6 M7 13a3 3 0 0 1 3 3v2a3 3 0 0 1-6 0v-2a3 3 0 0 1 3-3z',
    'blocks': 'M3 8h7v7h7v6H3z M3 14h7v7 M14 3h7v7h-7z',
}
FOOT = {
    'account': 'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18 M12 7a3 3 0 1 1 0 6a3 3 0 1 1 0-6 '
               'M6 19c1-7 11-7 12 0',
    'gear': 'M12 9a3 3 0 1 1 0 6a3 3 0 1 1 0-6 M10 3h4l.6 3 2.900 1.2 2.5-1.700 2 3.500'
            '-2.4 2v2l2.4 2-2 3.500-2.500-1.700-2.900 1.200-.6 3h-4l-.6-3-2.9-1.200-2.5 1.7'
            '-2-3.500 2.4-2v-2l-2.400-2 2-3.500 2.500 1.700 2.900-1.200z',
}
# Contrôle joué dans la page : polices chargées, aucun texte hors de son cadre.
CHECK = """
const fonts = ['22px "Cascadia Mono"', '20px "Open Sans"'];
Promise.all(fonts.map((font) => document.fonts.load(font))).then((faces) => {
    document.fonts.ready.then(() => {
        const frames = '.code, .side, .crumbs, .tabs, .title-bar, .status';
        const texts = '.number, .text, .name, .crumbs span, .tab, .menu, .title, .status span';
        const cut = [...document.querySelectorAll(texts)].filter((element) => {
            const box = element.getBoundingClientRect();
            const frame = element.closest(frames).getBoundingClientRect();
            return element.scrollWidth > element.clientWidth && element.clientWidth > 0
                || box.right > frame.right - (element.matches('.text') ? 14 : 0)
                || box.bottom > frame.bottom + 0.5;
        }).map((element) => element.textContent);
        const menu = [...document.querySelectorAll('.menu')].pop().getBoundingClientRect();
        if (document.querySelector('.title').getBoundingClientRect().left < menu.right)
            cut.push('title over menu');
        const row = document.querySelector('.line').getBoundingClientRect().height;
        const font = faces.every((face) => face.length > 0);
        document.body.dataset.report = JSON.stringify({ font, cut, row });
    });
});
"""


def read_excerpt(name):
    """Éditeurs d'un extrait : listes de (numéro, est collante, ligne)."""
    text = (HERE / 'code' / name).read_text(encoding='utf-8')
    if PERSONAL.search(text):
        sys.exit(f'code/{name} : en-tête d\'école ou adresse e-mail dans l\'extrait')
    groups = []
    for block in text.rstrip('\n').split('\n---\n'):
        rows = [line.split('\t', 1) for line in block.split('\n')]
        groups.append([(int(mark.rstrip('*')), mark.endswith('*'), code)
                       for mark, code in rows])
    shown = sum(len(group) for group in groups)
    if not 20 <= shown <= 35:
        sys.exit(f'code/{name} : {shown} lignes de code, 20 à 35 attendues')
    return groups


def icon(name):
    """Icône d'un fichier : les lettres colorées de son type."""
    kind, letters = ICONS.get(name) or ICONS[Path(name).suffix]
    return f'<i class="seti {kind}">{letters}</i>'


def outline(paths, name):
    """Pictogramme au trait, à partir de chemins SVG."""
    return f'<svg class="{name}" viewBox="0 0 24 24"><path d="{paths}"/></svg>'


def tree_row(path, is_folder, shot, open_folders):
    """Une rangée de l'explorateur."""
    name = path.rsplit('/', 1)[-1]
    guides = '<i class="guide"></i>' * path.count('/')
    if is_folder:
        lead = f'<i class="chevron{" down" if path in open_folders else ""}"></i>'
    else:
        lead = icon(name)
    selected = ' selected' if path == shot['file'] else ''
    return (f'<div class="row{selected}" data-path="{escape(path)}">{guides}{lead}'
            f'<span class="name">{escape(name)}</span></div>')


def code_line(number, is_sticky, last_sticky, html, source, is_current):
    """Une ligne de code : numéro réel, guides d'indentation et texte coloré."""
    indent = len(source.expandtabs(4)) - len(source.expandtabs(4).lstrip())
    classes = 'line' + (' sticky' if is_sticky else '') + (' last' if last_sticky else '')
    classes += ' current' if is_current else ''
    guides = f'<i class="guides" style="width: {indent // 4 * 4}ch"></i>' if indent else ''
    caret = '<i class="caret"></i>' if is_current else ''
    return (f'<div class="{classes}"><span class="number">{number}</span>{guides}'
            f'<span class="text">{html}{caret}</span></div>')


def editor(shot, rows, crumbs, focused):
    """Un éditeur : onglet, fil d'Ariane, code et barre de défilement."""
    name = shot['file'].rsplit('/', 1)[-1]
    path = [escape(part) for part in shot['file'].split('/')[:-1]]
    path.append(icon(name) + escape(name))
    path += [f'<i class="symbol"></i>{escape(symbol)}' for symbol in crumbs]
    trail = '<i class="sep">›</i>'.join(f'<span>{part}</span>' for part in path)
    colored = highlight('\n'.join(source for _, _, source in rows))
    stuck = sum(is_sticky for _, is_sticky, _ in rows)
    lines = ''.join(
        code_line(number, is_sticky, index == stuck - 1, html, source,
                  focused and number == shot['cursor'])
        for index, ((number, is_sticky, source), html) in enumerate(zip(rows, colored))
    )
    first, last = rows[stuck][0], rows[-1][0]
    top = 100 * (first - 1) / shot['total']
    size = max(5, 100 * (last - first + 1) / shot['total'])
    return f"""<section class="group{' focused' if focused else ''}">
  <div class="tabs"><div class="tab">{icon(name)}{escape(name)}<i class="close">×</i></div>
    <i class="split"></i><i class="more">···</i></div>
  <div class="crumbs">{trail}</div>
  <div class="code">{lines}<i class="thumb" style="top: {top}%; height: {size}%"></i></div>
</section>"""


def cursor_column(groups, number):
    """Colonne de la fin de la ligne du curseur, tabulations comptées sur quatre."""
    source = next(source for row, _, source in groups[-1] if row == number)
    return len(source.expandtabs(4)) + 1


def page_html(shot, tree_rows, open_folders):
    """Page d'une image : la fenêtre entière de VS Code."""
    groups = read_excerpt(shot['excerpt'])
    name = shot['file'].rsplit('/', 1)[-1]
    menus = ''.join(f'<span class="menu">{menu}</span>'
                    for menu in 'File Edit Selection View Go Run Terminal Help'.split())
    tree = ''.join(tree_row(*row, shot, open_folders) for row in tree_rows)
    editors = ''.join(
        editor(shot, rows, shot['crumbs'][index], index == len(groups) - 1)
        for index, rows in enumerate(groups)
    )
    activity = outline(ACTIVITY['files'], 'active') + ''.join(
        outline(paths, key) for key, paths in ACTIVITY.items() if key != 'files')
    foot = ''.join(outline(paths, key) for key, paths in FOOT.items())
    column = cursor_column(groups, shot['cursor'])
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}">
<link rel="stylesheet" href="{(HERE / 'ide.css').as_uri()}">
</head>
<body style="--font: {shot['font']}px; --first: {len(groups[0])}">
<div class="window {'split-view' if len(groups) > 1 else 'single'}">
  <div class="title-bar"><i class="logo"></i>{menus}
    <span class="title">{escape(name)} - {escape(shot['repo'])} - Visual Studio Code</span>
    <i class="controls">─&#8195;☐&#8195;✕</i></div>
  <nav>{activity}<div class="foot">{foot}</div></nav>
  <aside class="side">
    <div class="heading">EXPLORER<i>···</i></div>
    <div class="section repo"><i class="chevron down"></i>{escape(shot['repo'])}</div>
    <div class="tree">{tree}</div>
    <div class="section fold"><i class="chevron"></i>OUTLINE</div>
    <div class="section fold"><i class="chevron"></i>TIMELINE</div>
  </aside>
  <main>{editors}</main>
  <div class="status">
    <span class="remote">&gt;&lt;</span>
    <span>{outline(ACTIVITY['branch'], 'small')}main</span>
    <span>ⓧ 0&#8195;⚠ 0</span>
    <span class="right">Ln {shot['cursor']}, Col {column}</span>
    <span>{shot['indent']}</span><span>UTF-8</span><span>{shot['eol']}</span>
    <span>{{ }} {shot['language']}</span>
  </div>
</div>
<script>{CHECK}</script>
</body>
</html>
"""
