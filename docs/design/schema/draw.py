#!/usr/bin/env python3
"""
Redessine au format 16:10 le schéma de base de données de Transcendence : mêmes tables,
colonnes, marques et cardinalités que le schéma dbdiagram d'origine, disposées en paysage.

Lancer depuis la racine du dépôt : python3 docs/design/schema/draw.py
Les coordonnées sont en unités du schéma d'origine, agrandies à l'enregistrement.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = ROOT / "assets/projects/transcendence/database-schema.webp"
FONT_DIR = Path("/usr/share/fonts/truetype/dejavu")

SIZE = (1920, 1200)
SUPER = 3
MARGIN = 40

BACKGROUND = (251, 251, 251)
CARD = (242, 242, 242)
HIGHLIGHT = (222, 236, 243)
HEADER = (49, 104, 150)
LINE = (96, 154, 203)
TEXT = (45, 45, 45)
MUTED = (110, 110, 110)
BADGE = (216, 216, 216)
DOT = (76, 128, 175)
WHITE = (255, 255, 255)

HEAD_HEIGHT = 24
ROW_HEIGHT = 24
PADDING = 8

# Une colonne : (nom, type, marques). Marques : key, link, note, nn, hl (ligne surlignée).
TABLES = [
    {
        "name": "User",
        "box": (208, 54, 178),
        "columns": [
            ("id", "varchar", {"key", "note", "hl"}),
            ("email", "varchar", {"nn"}),
            ("username", "varchar", {"nn"}),
            ("passwordHash", "varchar", {"nn"}),
            ("twoFAEnabled", "boolean", {"note"}),
            ("twoFASecret", "varchar", set()),
            ("isOnline", "boolean", {"note"}),
            ("avatar", "varchar", {"note"}),
            ("createdAt", "timestamp", {"note"}),
            ("updatedAt", "timestamp", {"note"}),
        ],
    },
    {
        "name": "GameMatch",
        "box": (466, 0, 155),
        "columns": [
            ("id", "int", {"key"}),
            ("createdAt", "timestamp", {"note"}),
            ("player1Id", "varchar", {"link", "hl"}),
            ("player2Name", "varchar", set()),
            ("player1Score", "int", set()),
            ("player2Score", "int", set()),
            ("winner", "varchar", {"note"}),
            ("gameType", "varchar", set()),
        ],
    },
    {
        "name": "UserStats",
        "box": (466, 256, 155),
        "columns": [
            ("userId", "varchar", {"key", "link", "hl"}),
            ("games", "int", {"note"}),
            ("wins", "int", {"note"}),
            ("losses", "int", {"note"}),
        ],
    },
    {
        "name": "UserAdd",
        "note": True,
        "box": (0, 246, 148),
        "columns": [
            ("userId", "varchar", {"link", "hl"}),
            ("addedUserId", "varchar", {"link", "hl"}),
        ],
    },
]

# Traits (suites de points à angles droits) : de User.id vers les colonnes liées.
# Les deux traits vers UserAdd partagent leur tronc : le second n'en est que la branche.
LINKS = [
    [(208, 84), (178, 84), (178, 282), (148, 282)],
    [(178, 275), (178, 306), (148, 306)],
    [(386, 84), (466, 84)],
    [(386, 96), (426, 96), (426, 292), (466, 292)],
]

# Extrémités côté User : (x, y, sens du trait, cardinalité).
ONE_ENDS = [
    (208, 84, -1, "0..1"),
    (386, 84, 1, "0..1"),
    (386, 96, 1, "1"),
]

# Extrémités « plusieurs » : (x, y de la colonne, sens du trait en quittant la table).
MANY_ENDS = [
    (148, 282, 1),
    (148, 306, 1),
    (466, 84, -1),
    (466, 292, -1),
]


class Canvas:
    """Dessin en unités du schéma, converties en pixels suréchantillonnés."""

    def __init__(self, bounds):
        """
        Args:
            bounds: (gauche, haut, droite, bas) du dessin, en unités.
        """
        left, top, right, bottom = bounds
        width, height = SIZE
        self.scale = SUPER * min(
            (width - 2 * MARGIN) / (right - left),
            (height - 2 * MARGIN) / (bottom - top),
        )
        self.offset = (
            (width * SUPER - (right + left) * self.scale) / 2,
            (height * SUPER - (bottom + top) * self.scale) / 2,
        )
        self.image = Image.new("RGB", (width * SUPER, height * SUPER), BACKGROUND)
        self.draw = ImageDraw.Draw(self.image)
        self.fonts = {}

    def point(self, x, y):
        return (self.offset[0] + x * self.scale, self.offset[1] + y * self.scale)

    def box(self, x, y, width, height):
        return [*self.point(x, y), *self.point(x + width, y + height)]

    def font(self, name, size):
        key = (name, size)
        if key not in self.fonts:
            path = FONT_DIR / f"{name}.ttf"
            if not path.is_file():
                sys.exit(f"Police introuvable : {path}")
            self.fonts[key] = ImageFont.truetype(str(path), round(size * self.scale))
        return self.fonts[key]

    def text(self, x, y, value, font, color, anchor="lm"):
        """Écrit un texte et renvoie sa largeur en unités."""
        self.draw.text(self.point(x, y), value, font=font, fill=color, anchor=anchor)
        return self.draw.textlength(value, font=font) / self.scale

    def rect(self, x, y, width, height, color, radius=0):
        self.draw.rounded_rectangle(
            self.box(x, y, width, height),
            radius=radius * self.scale,
            fill=color,
        )

    def line(self, points, color, width):
        self.draw.line(
            [self.point(x, y) for x, y in points],
            fill=color,
            width=round(width * self.scale),
            joint="curve",
        )

    def dot(self, x, y, radius, color):
        self.draw.ellipse(
            self.box(x - radius, y - radius, 2 * radius, 2 * radius),
            fill=color,
        )

    def ring(self, x, y, radius, color, width):
        self.draw.ellipse(
            self.box(x - radius, y - radius, 2 * radius, 2 * radius),
            fill=BACKGROUND,
            outline=color,
            width=round(width * self.scale),
        )


def table_height(table):
    return HEAD_HEIGHT + ROW_HEIGHT * len(table["columns"])


def draw_shadows(canvas):
    """Pose une ombre douce sous chaque table."""
    mask = Image.new("L", canvas.image.size, 0)
    painter = ImageDraw.Draw(mask)
    for table in TABLES:
        x, y, width = table["box"]
        painter.rectangle(canvas.box(x, y + 1, width, table_height(table)), fill=45)
    mask = mask.filter(ImageFilter.GaussianBlur(3 * canvas.scale))
    canvas.image.paste((0, 0, 0), mask=mask)


def draw_key(canvas, x, y):
    """Clé : anneau en bas à gauche, tige et deux dents vers la droite."""
    canvas.draw.ellipse(
        canvas.box(x, y - 0.6, 4.4, 4.4),
        outline=TEXT,
        width=round(0.9 * canvas.scale),
    )
    canvas.line([(x + 3.7, y), (x + 8, y - 3.8)], TEXT, 0.9)
    canvas.line([(x + 6.2, y - 2.2), (x + 7.6, y - 0.8)], TEXT, 0.9)
    canvas.line([(x + 7.8, y - 3.6), (x + 9, y - 2.4)], TEXT, 0.9)


def draw_link(canvas, x, y):
    """Chaîne : deux maillons en biais."""
    for left, top in ((x, y - 1), (x + 3.4, y - 4)):
        canvas.draw.rounded_rectangle(
            canvas.box(left, top, 5.2, 4.6),
            radius=2.2 * canvas.scale,
            outline=TEXT,
            width=round(0.9 * canvas.scale),
        )
    canvas.line([(x + 3, y + 0.8), (x + 5.8, y - 1.8)], TEXT, 0.9)


def draw_note(canvas, x, y, color=TEXT):
    """Note : feuille au coin corné."""
    outline = [(x, y - 4), (x + 8, y - 4), (x + 8, y + 1), (x + 5, y + 4), (x, y + 4)]
    canvas.line([*outline, outline[0], outline[1]], color, 0.9)
    canvas.line([(x + 8, y + 1), (x + 5, y + 1), (x + 5, y + 4)], color, 0.9)


ICONS = (("key", draw_key), ("link", draw_link), ("note", draw_note))


def draw_type(canvas, right, middle, kind, marks):
    """Écrit le type aligné à droite, suivi du badge « NN » si demandé."""
    bold = "key" in marks
    if "nn" in marks:
        canvas.rect(right - 16, middle - 7, 16, 14, BADGE, 1.5)
        badge_font = canvas.font("DejaVuSans", 9)
        canvas.text(right - 8, middle, "NN", badge_font, TEXT, "mm")
        right -= 19
    font = canvas.font("DejaVuSansMono-Bold" if bold else "DejaVuSansMono", 8.4)
    canvas.text(right, middle, kind, font, TEXT if bold else MUTED, "rm")


def draw_row(canvas, x, top, width, column):
    name, kind, marks = column
    middle = top + ROW_HEIGHT / 2
    if "hl" in marks:
        canvas.rect(x, top, width, ROW_HEIGHT, HIGHLIGHT)
    face = "DejaVuSans-Bold" if "key" in marks else "DejaVuSans"
    cursor = x + PADDING
    cursor += canvas.text(cursor, middle, name, canvas.font(face, 9.6), TEXT) + 3
    for mark, icon in ICONS:
        if mark in marks:
            icon(canvas, cursor, middle)
            cursor += 11
    draw_type(canvas, x + width - PADDING, middle, kind, marks)


def draw_table(canvas, table):
    x, y, width = table["box"]
    canvas.rect(x, y, width, table_height(table), CARD, 3)
    canvas.rect(x, y, width, HEAD_HEIGHT, HEADER, 3)
    canvas.rect(x, y + HEAD_HEIGHT - 4, width, 4, HEADER)
    middle = y + HEAD_HEIGHT / 2
    title_font = canvas.font("DejaVuSansCondensed-Bold", 10.6)
    title = canvas.text(x + PADDING, middle, table["name"], title_font, WHITE)
    if table.get("note"):
        draw_note(canvas, x + PADDING + title + 4, middle, WHITE)
    for index, column in enumerate(table["columns"]):
        draw_row(canvas, x, y + HEAD_HEIGHT + index * ROW_HEIGHT, width, column)


def rounded_path(points, radius=5, steps=8):
    """Arrondit les angles d'une suite de points par des courbes de Bézier."""
    path = [points[0]]
    for before, corner, after in zip(points, points[1:], points[2:]):
        start = toward(corner, before, radius)
        end = toward(corner, after, radius)
        for step in range(steps + 1):
            t = step / steps
            path.append(tuple(
                (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t ** 2 * c
                for a, b, c in zip(start, corner, end)
            ))
    path.append(points[-1])
    return path


def toward(origin, target, distance):
    """Point situé à `distance` de `origin` en direction de `target`."""
    length = abs(target[0] - origin[0]) + abs(target[1] - origin[1])
    return tuple(o + (t - o) * distance / length for o, t in zip(origin, target))


def draw_link_dots(canvas, points, spacing=31):
    """Repères ronds régulièrement espacés le long des segments d'un trait."""
    for (x1, y1), (x2, y2) in zip(points, points[1:]):
        length = abs(x2 - x1) + abs(y2 - y1)
        count = int(length // spacing)
        for index in range(1, count + 1):
            t = index / (count + 1)
            canvas.dot(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 1.4, DOT)


def draw_one_end(canvas, x, y, direction, label):
    """Extrémité côté User : rond (0..1) ou barre (1), avec sa cardinalité."""
    if label == "0..1":
        canvas.ring(x + 9 * direction, y, 2.6, LINE, 1.3)
    else:
        canvas.line([(x + 7 * direction, y - 3.5), (x + 7 * direction, y + 3.5)], LINE, 1.3)
    above = y - 7 if label == "0..1" else y - 5.5
    canvas.text(
        x + 2 * direction,
        above,
        label,
        canvas.font("DejaVuSans-Bold", 8),
        TEXT,
        "lm" if direction > 0 else "rm",
    )


def draw_many_end(canvas, x, y, direction):
    """Patte d'oie et « * » contre la table liée."""
    for spread in (-4, 0, 4):
        canvas.line([(x + 8 * direction, y), (x, y + spread)], LINE, 1.2)
    canvas.text(
        x + 6 * direction,
        y - 8,
        "*",
        canvas.font("DejaVuSans", 12),
        TEXT,
        "mm",
    )


def drawing_bounds():
    """Rectangle englobant les tables (les traits restent à l'intérieur)."""
    boxes = [(*table["box"], table_height(table)) for table in TABLES]
    return (
        min(x for x, _, _, _ in boxes),
        min(y for _, y, _, _ in boxes),
        max(x + width for x, _, width, _ in boxes),
        max(y + height for _, y, _, height in boxes),
    )


def render():
    canvas = Canvas(drawing_bounds())
    draw_shadows(canvas)
    for table in TABLES:
        draw_table(canvas, table)
    for points in LINKS:
        canvas.line(rounded_path(points), LINE, 1.4)
    for points in LINKS:
        draw_link_dots(canvas, points)
    for end in ONE_ENDS:
        draw_one_end(canvas, *end)
    for end in MANY_ENDS:
        draw_many_end(canvas, *end)
    return canvas.image.resize(SIZE, Image.LANCZOS)


if __name__ == "__main__":
    render().save(OUTPUT, "WEBP", lossless=True, quality=100, method=6)
    print(f"{OUTPUT} : {OUTPUT.stat().st_size} octets")
