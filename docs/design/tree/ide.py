"""
Images « VS Code » des bibliothèques : explorateur à gauche, un extrait réel à droite et,
si l'image en a un, le panneau « Terminal » avec la sortie réelle d'un programme.

Les extraits sont dans code/*.txt, recopiés à l'identique des dépôts sources : « numéro de
ligne, tabulation, ligne » ; « * » après le numéro marque une ligne collante (l'en-tête du
bloc parent, que VS Code garde en haut) ; « + » une ligne repliée, suivi du solde de blocs
caché s'il n'est pas nul ; « --- » sépare deux éditeurs empilés. Les lignes repliées ne sont
jamais écrites ici : les extraits de l'école ne doivent pas suffire à refaire l'exercice.
Une transcription de terminal garde les séquences de couleur émises par le programme.
"""
import re
import sys
from html import escape
from pathlib import Path

from highlight import highlight

HERE = Path(__file__).resolve().parent
FONTS = ('https://fonts.googleapis.com/css2?'
         'family=Cascadia+Mono:wght@400;700&family=Open+Sans:wght@400;600;700&display=swap')
# Une image par entrée. `open` : dossiers dépliés en plus de ceux du fichier ouvert ;
# `crumbs` : symboles du fil d'Ariane, un tableau par éditeur ; `total` : lignes du fichier ;
# `scroll` : rangées de l'explorateur défilées hors de vue ;
# `terminal` : transcription du terminal dans code/, commandes précédées de « $ », que le
# rendu remplace par l'invite zsh.
# `paint` : coloration d'un autre langage que ceux de highlight.py ;
# `side` : largeur de l'explorateur en pixels, pour des noms longs (320 sinon).
# `panel` : « right » place le terminal à droite de l'éditeur, « corner » le place en bas
# à droite, sous le second éditeur, « spread » répartit le vide entre deux éditeurs
# empilés et le terminal (terminal sous les éditeurs sinon).
# `files`, `paints`, `totals` : fichier, coloration et lignes de chaque éditeur quand ils
# diffèrent ; `focus` : rang de l'éditeur actif (le dernier sinon) ; `maximum` : lignes
# d'extrait admises (35 sinon).
# `minimum` : lignes de code exigées, pour un fichier court (20 sinon).
SHOTS = [
    {
        'image': 'little_penguin_1/usb',
        'list': 'little_penguin.txt',
        'repo': 'little-penguin-1-done',
        'file': '04/main.c',
        'open': [],
        'excerpt': 'lp_usb.txt',
        'minimum': 10,
        'terminal': 'lp_usb_demo.txt',
        'total': 18,
        'crumbs': [[]],
        'cursor': 15,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 26,
    },
    {
        'image': 'little_penguin_1/misc',
        'list': 'little_penguin.txt',
        'repo': 'little-penguin-1-done',
        'file': '05/main.c',
        'open': [],
        'excerpt': 'lp_misc.txt',
        'terminal': 'lp_misc_demo.txt',
        'total': 56,
        'crumbs': [['file_op']],
        'cursor': 32,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 20,
    },
    {
        'image': 'little_penguin_1/debugfs',
        'list': 'little_penguin.txt',
        'repo': 'little-penguin-1-done',
        'file': '07/foo.c',
        'open': [],
        'excerpt': 'lp_debugfs.txt',
        'terminal': 'lp_debugfs_demo.txt',
        'total': 53,
        'crumbs': [['read_foo(struct file *, char *, size_t, loff_t *)']],
        'cursor': 17,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 18,
    },
    {
        'image': 'little_penguin_1/mymounts',
        'list': 'little_penguin.txt',
        'repo': 'little-penguin-1-done',
        'file': '09/main.c',
        'open': [],
        'excerpt': 'lp_mymounts.txt',
        'terminal': 'lp_mymounts_demo.txt',
        'total': 108,
        'crumbs': [['create_mymounts(void)']],
        'cursor': 89,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 19,
    },
    {
        'image': 'ultimate_libft/tree-c-1',
        'list': 'Ultimate_libft_C.txt',
        'repo': 'Ultimate_libft_C',
        'file': 'srcs/free/multi_free.c',
        'open': ['includes'],
        'excerpt': 'multi_free.txt',
        'terminal': 'multi_free_demo.txt',
        'total': 64,
        'crumbs': [['multi_free(char *, ...)']],
        'cursor': 58,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'CRLF',
        'font': 20,
    },
    {
        'image': 'libft_javascript/tree',
        'list': 'LibftJavaScript.txt',
        'repo': 'LibftJavaScript',
        'file': 'srcs/parseMd.js',
        'open': [],
        'excerpt': 'parseMd.txt',
        'terminal': 'parseMd_demo.txt',
        'total': 872,
        'crumbs': [['parseAppendText']],
        'cursor': 840,
        'language': 'JavaScript',
        'indent': 'Spaces: 4',
        'eol': 'LF',
        'font': 20,
    },
    {
        'image': 'ultimate_libft/tree-c-2',
        'list': 'Ultimate_libft_C.txt',
        'repo': 'Ultimate_libft_C',
        'file': 'srcs/chain_lists/modification/ft_list_sort.c',
        'open': ['includes'],
        'excerpt': 'list_sort.txt',
        'terminal': 'list_sort_demo.txt',
        'total': 74,
        'crumbs': [['ft_list_sort(t_list **)']],
        'cursor': 54,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 22,
    },
    {
        'image': 'ultimate_libft/tree-cpp',
        'list': 'Ultimate_libft_CPP.txt',
        'repo': 'Ultimate_libft_CPP',
        'file': 'srcs/getGradientColor.cpp',
        'open': ['includes'],
        'excerpt': 'gradient.txt',
        'terminal': 'gradient_demo.txt',
        'total': 27,
        'crumbs': [['getGradientColor(double, double, double)']],
        'cursor': 8,
        'language': 'C++',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 21,
    },
    {
        'image': 'libft/tree',
        'list': 'libft.txt',
        'repo': 'libft',
        'file': 'ft_split.c',
        'open': [],
        'scroll': 12,
        'excerpt': 'libft_split.txt',
        'terminal': 'libft_demo.txt',
        'total': 188,
        'crumbs': [['ft_split(char const *, char)']],
        'cursor': 89,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 23,
    },
    {
        'image': 'ft_printf/tree',
        'list': 'printf.txt',
        'repo': 'printf',
        'file': 'ft_printf/ft_printf.c',
        'open': [],
        'excerpt': 'parser.txt',
        'terminal': 'printf_demo.txt',
        'total': 130,
        'crumbs': [['parser(int, int *, t_struct, va_list)']],
        'cursor': 28,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 22,
    },
    {
        'image': 'get_next_line/tree',
        'list': 'get_next_line.txt',
        'repo': 'get_next_line',
        'file': 'gnl/get_next_line.c',
        'open': [],
        'excerpt': 'line_save.txt',
        'terminal': 'gnl_demo.txt',
        'total': 141,
        'crumbs': [['get_next_line(int)']],
        'cursor': 87,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 22,
    },
    {
        'image': 'libft/tree-libc',
        'list': 'libft.txt',
        'repo': 'libft',
        'file': 'ft_atoi.c',
        'open': [],
        'excerpt': 'atoi.txt',
        'terminal': 'libc_demo.txt',
        'total': 49,
        'crumbs': [['ft_atoi(char const *)']],
        'cursor': 26,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 19,
    },
    {
        'image': 'libft/tree-mem',
        'list': 'libft.txt',
        'repo': 'libft',
        'file': 'ft_split.c',
        'open': [],
        'scroll': 12,
        'excerpt': 'split_free.txt',
        'terminal': 'split_fail_demo.txt',
        'total': 188,
        'crumbs': [['ft_free(char **, int)']],
        'cursor': 70,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 19,
    },
    {
        'image': 'ultimate_libft/tree-mem',
        'list': 'Ultimate_libft_C.txt',
        'repo': 'Ultimate_libft_C',
        'file': 'srcs/memory_allocation/ft_arrdup.c',
        'open': ['includes'],
        'excerpt': 'arrdup.txt',
        'terminal': 'arrdup_fail_demo.txt',
        'total': 57,
        'crumbs': [['ft_arrdup(char **)']],
        'cursor': 39,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 20,
    },
    {
        'image': 'get_next_line/tree-mem',
        'list': 'get_next_line.txt',
        'repo': 'get_next_line',
        'file': 'gnl/get_next_line.c',
        'open': [],
        'excerpt': 'gnl_free.txt',
        'terminal': 'gnl_fail_demo.txt',
        'total': 141,
        'crumbs': [['get_next_line(int)']],
        'cursor': 101,
        'language': 'C',
        'indent': 'Tab Size: 4',
        'eol': 'LF',
        'font': 20,
    },
]
# Icône « Seti » (thème d'icônes par défaut) par nom ou extension : (classe, lettres).
ICONS = {
    '.c': ('blue', 'C'),
    '.cpp': ('blue', 'C+'),
    '.h': ('purple', 'H'),
    '.hpp': ('purple', 'H+'),
    '.js': ('yellow', 'JS'),
    '.py': ('blue', 'PY'),
    '.txt': ('purple', '≡'),
    '.md': ('blue', 'ⓘ'),
    '.sh': ('orange', '$'),
    '.html': ('orange', '<>'),
    '.conf': ('purple', '⚙'),
    '.cnf': ('purple', '⚙'),
    '.yml': ('purple', '!'),
    '.jpg': ('purple', '▣'),
    '.jpeg': ('purple', '▣'),
    '.svg': ('purple', '▣'),
    '.css': ('blue', '#'),
    '.json': ('yellow', '{}'),
    'Makefile': ('orange', 'M'),
    'Dockerfile': ('blue', '▤'),
    'test': ('purple', '≡'),
    '.env': ('yellow', '⚙'),
    '.gitignore': ('orange', '◆'),
    '.config': ('purple', '⚙'),
    '.log': ('purple', '≡'),
    '.patch': ('purple', '≡'),
    '.rules': ('purple', '⚙'),
}
# Marque d'une ligne d'extrait : numéro, collante, repliée et solde de blocs caché.
MARK = re.compile(r'(\d+)(\*)?(\+(-?\d+)?)?')
# Séquence ANSI de style d'un terminal, et couleurs de base du terminal sombre de VS Code.
ANSI = re.compile(r'\x1b\[([\d;]*)m')
ANSI_COLORS = {31: '#cd3131', 32: '#0dbc79', 33: '#e5e510', 35: '#bc3fbc', 36: '#11a8cd'}
# Invite du thème zsh « robbyrussell », sans nom d'utilisateur ni de machine.
PROMPT = ('<b class="prompt-arrow">➜</b>  <b class="prompt-folder">{folder}</b> '
          '<b class="prompt-git">git:(</b><b class="prompt-branch">main</b>'
          '<b class="prompt-git">)</b> ')
# Invite du shell d'une machine distante (SSH), telle que la transcription la porte.
REMOTE = '-bash-5.3# '
# En-tête de l'école 42 ou adresse e-mail : jamais dans une image.
PERSONAL = re.compile(r'[\w.+-]+@\S+\.\w|\bBy:|\*{10}')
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
const fonts = ['22px "Cascadia Mono"', 'bold 22px "Cascadia Mono"', '20px "Open Sans"'];
Promise.all(fonts.map((font) => document.fonts.load(font))).then((faces) => {
    document.fonts.ready.then(() => {
        const frames = '.code, .side, .crumbs, .tabs, .panel, .title-bar, .status';
        const texts = '.number, .text, .name, .crumbs span, .tab, .menu, .title,'
            + ' .status span, .panel span';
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


def read_code(name):
    """Texte d'un fichier de code/, refusé s'il contient un en-tête d'école ou une adresse."""
    text = (HERE / 'code' / name).read_text(encoding='utf-8')
    if PERSONAL.search(text):
        sys.exit(f'code/{name} : en-tête d\'école ou adresse e-mail dans l\'extrait')
    return text.rstrip('\n')


def read_excerpt(name, minimum=20, maximum=35):
    """Éditeurs d'un extrait : listes de (numéro, est collante, ligne, solde replié)."""
    groups = []
    for block in read_code(name).split('\n---\n'):
        rows = [line.split('\t', 1) for line in block.split('\n')]
        group = []
        for mark, code in rows:
            number, sticky, folded, hidden = MARK.fullmatch(mark).groups()
            delta = int(hidden or 0) if folded else None
            group.append((int(number), bool(sticky), code, delta))
        groups.append(group)
    shown = sum(len(group) for group in groups)
    if not minimum <= shown <= maximum:
        sys.exit(f'code/{name} : {shown} lignes de code, {minimum} à {maximum} attendues')
    return groups


def icon(name):
    """Icône d'un fichier : les lettres colorées de son type."""
    kind, letters = ICONS.get(name) or ICONS.get(Path(name).suffix, ('purple', '≡'))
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


def colors(rows, paint=highlight):
    """
    HTML de chaque ligne montrée. Une ligne d'accolades ajoutée après un repli, puis
    retirée, garde aux crochets la couleur que leur donne le code caché.
    """
    source, shown = [], []
    for _, _, code, delta in rows:
        shown.append(len(source))
        source.append(code)
        if delta:
            source.append(('{' if delta > 0 else '}') * abs(delta))
    colored = paint('\n'.join(source))
    return [colored[index] for index in shown]


def code_line(number, is_sticky, last_sticky, is_folded, html, source, is_current):
    """Une ligne de code : numéro réel, guides d'indentation et texte coloré."""
    indent = len(source.expandtabs(4)) - len(source.expandtabs(4).lstrip())
    classes = 'line' + (' sticky' if is_sticky else '') + (' last' if last_sticky else '')
    classes += ' current' if is_current else ''
    classes += ' folded' if is_folded else ''
    guides = f'<i class="guides" style="width: {indent // 4 * 4}ch"></i>' if indent else ''
    caret = '<i class="caret"></i>' if is_current else ''
    chevron = '<i class="chevron"></i>' if is_folded else ''
    dots = '<i class="ellipsis">⋯</i>' if is_folded else ''
    return (f'<div class="{classes}"><span class="number">{number}</span>{guides}'
            f'{chevron}<span class="text">{html}{caret}{dots}</span></div>')


def editor(shot, rows, crumbs, focused):
    """Un éditeur : onglet, fil d'Ariane, code et barre de défilement."""
    name = shot['file'].rsplit('/', 1)[-1]
    path = [escape(part) for part in shot['file'].split('/')[:-1]]
    path.append(icon(name) + escape(name))
    path += [f'<i class="symbol"></i>{escape(symbol)}' for symbol in crumbs]
    trail = '<i class="sep">›</i>'.join(f'<span>{part}</span>' for part in path)
    stuck = sum(is_sticky for _, is_sticky, _, _ in rows)
    lines = ''.join(
        code_line(number, is_sticky, index == stuck - 1, delta is not None, html, source,
                  focused and number == shot['cursor'])
        for index, ((number, is_sticky, source, delta), html)
            in enumerate(zip(rows, colors(rows, shot.get('paint', highlight))))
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


def ansi_style(codes, style):
    """Style d'un terminal après une séquence : couleur, gras et souligné cumulés."""
    values = [int(value or 0) for value in codes.split(';')]
    if values[:2] == [38, 2]:
        return {**style, 'color': f'rgb({values[2]}, {values[3]}, {values[4]})'}
    for value in values:
        if value == 0:
            style = {}
        elif value == 1:
            style = {**style, 'font-weight': '700'}
        elif value == 4:
            style = {**style, 'text-decoration': 'underline'}
        else:
            style = {**style, 'color': ANSI_COLORS[value]}
    return style


def terminal_line(line):
    """HTML d'une ligne de terminal : les couleurs et styles ANSI du programme sont rendus."""
    parts = ANSI.split(escape(line))
    html, style = parts[0], {}
    for codes, text in zip(parts[1::2], parts[2::2]):
        style = ansi_style(codes, style)
        css = '; '.join(f'{key}: {value}' for key, value in style.items())
        html += f'<b style="{css}">{text}</b>' if css and text else text
    return html


def terminal(name, folder):
    """
    Panneau « Terminal » de VS Code : la transcription, puis une invite en attente, celle
    du poste, ou celle de la machine distante si la transcription finit sur elle.
    """
    if not name:
        return ''
    prompt = PROMPT.format(folder=escape(folder))
    source = read_code(name).split('\n')
    waiting = prompt
    if source[-1].rstrip() == REMOTE.rstrip():
        source.pop()
        waiting = REMOTE
    rows = []
    for line in source:
        start = next((mark for mark in ('$ ', REMOTE) if line.startswith(mark)), None)
        if start:
            lead = prompt if start == '$ ' else REMOTE
            command = terminal_line(line[len(start):])
            rows.append(f'<span>{lead}<b class="prompt-command">{command}</b></span>')
        else:
            rows.append(f'<span>{terminal_line(line) or "&#8203;"}</span>')
    rows.append(f'<span>{waiting}</span><i class="block"></i>')
    lines = ''.join(f'<div class="output">{row}</div>' for row in rows)
    views = ''.join(f'<span class="view">{view}</span>'
                    for view in ('PROBLEMS', 'OUTPUT', 'DEBUG CONSOLE'))
    return f"""<section class="panel">
  <div class="views">{views}<span class="view active">TERMINAL</span>
    <span class="view">PORTS</span><span class="shell">＋ zsh ⌄&#8195;···&#8195;×</span></div>
  <div class="shell-text">{lines}</div>
</section>"""


def cursor_column(group, number):
    """Colonne de la fin de la ligne du curseur, tabulations comptées sur quatre."""
    source = next(source for row, _, source, _ in group if row == number)
    return len(source.expandtabs(4)) + 1


def page_html(shot, tree_rows, open_folders):
    """Page d'une image : la fenêtre entière de VS Code."""
    groups = read_excerpt(shot['excerpt'], shot.get('minimum', 20), shot.get('maximum', 35))
    name = shot['file'].rsplit('/', 1)[-1]
    focus = shot.get('focus', len(groups) - 1)
    views = [
        {**shot,
         'file': shot.get('files', [shot['file']] * len(groups))[index],
         'total': shot.get('totals', [shot['total']] * len(groups))[index],
         'paint': shot.get('paints', [shot.get('paint', highlight)] * len(groups))[index]}
        for index in range(len(groups))
    ]
    menus = ''.join(f'<span class="menu">{menu}</span>'
                    for menu in 'File Edit Selection View Go Run Terminal Help'.split())
    tree = ''.join(tree_row(*row, shot, open_folders) for row in tree_rows)
    editors = ''.join(
        editor(views[index], rows, shot['crumbs'][index], index == focus)
        for index, rows in enumerate(groups)
    )
    activity = outline(ACTIVITY['files'], 'active') + ''.join(
        outline(paths, key) for key, paths in ACTIVITY.items() if key != 'files')
    foot = ''.join(outline(paths, key) for key, paths in FOOT.items())
    column = cursor_column(groups[focus], shot['cursor'])
    columns = f"grid-template-columns: 68px {shot.get('side', 320)}px 1fr"
    layout = 'split-view' if len(groups) > 1 else 'single'
    layout += f" panel-{shot.get('panel', 'bottom')}"
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="{FONTS.replace('&', '&amp;')}">
<link rel="stylesheet" href="{(HERE / 'ide.css').as_uri()}">
</head>
<body style="--font: {shot['font']}px; --first: {len(groups[0])}; --second: {len(groups[-1])}">
<div class="window {layout}" style="{columns}">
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
  <main>{editors}{terminal(shot.get('terminal'), shot['repo'])}</main>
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
