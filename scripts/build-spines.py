"""
Book covers and spines from the photographs and flat jackets in `../book covers` (UI review, 27 Nov 2026).

Each source image is a spine alone, a front cover alone, or a whole binding (back, spine and front, flat
or as three separate pieces). BOOKS below names, per catalogue key, the source file and the boxes, in
source pixels (left, top, right, bottom), of its spine and of its front cover. A box whose `top` or
`bottom` is None is trimmed to the book on a white ground. A book without a spine box has none
pictured: the app prints its title over a strip of its cover instead.

Writes `assets/covers/<key>.jpg` (600 px tall) and `assets/spines/<key>.jpg` (600 px tall), and prints
each book's cloth and title colours, the `c` pair of `BOOKS` in `src/data/mock/seed/books.ts`: the
spine's dominant colour and the colour that stands out most from it.

Then, for every cover in `assets/covers`, it finds the strip a spine-less book's Spine is cut from
(`CoverStrip`, UI review 27 Nov 2026): the plainest band of the cover at either edge, as wide as the
book's Spine shows it, the one with the least fine detail and so the least lettering, and the title ink for it, the cover colour that
stands out from the strip most while being one of the cover's own (lightened or darkened only when
none reads). The title is printed on a label when anything would cross it: rows of lettering or
picture in its column (detail above the cloth's own weave), a pattern all over, or a background the
ink falls below 3:1 against anywhere along it. Writes `src/data/assets/coverStrips.ts`. A backend can compute the same two numbers and
two colours for the covers it serves; without them the app cuts at the cover's left edge.

Run: python scripts/build-spines.py   (needs Pillow 11.3 or later, for AVIF)
"""

from __future__ import annotations

import colorsys
import math
import os
import re
import sys

import numpy as np
from PIL import Image, ImageFile

# one of the Prototype's covers (invisible.jpg) ends a few bytes short; it draws whole all the same
ImageFile.LOAD_TRUNCATED_IMAGES = True

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), 'book covers')
COVERS = os.path.join(ROOT, 'assets', 'covers')
SPINES = os.path.join(ROOT, 'assets', 'spines')
STRIPS_TS = os.path.join(ROOT, 'src', 'data', 'assets', 'coverStrips.ts')
HEIGHT = 600

FULL = 'full'

# key: (source, spine box or None, cover box or FULL)
BOOKS: dict[str, tuple] = {
    # whole bindings, flat
    'greatexpectations': ('GreatExpectations.avif', (129, 0, 188, 213), (190, 0, 317, 213)),
    'mrsdalloway': ('Mrs-Dalloway.jpg', (16, 10, 100, 462), (103, 10, 414, 462)),
    'twocities': ('a-tale-of-two-cities.jpg', (393, 0, 515, 626), (519, 0, 908, 626)),
    'ageofinnocence': ('age-of-innocense.jpg', (360, 5, 439, 544), (441, 5, 800, 544)),
    'crime': ('crime and punishment.jpg', (1105, 0, 1375, 1668), (1382, 0, 2460, 1668)),
    'emma': ('emma.jpg', (329, 0, 424, 531), (428, 0, 733, 531)),
    'huckfinn': ('huckleberry-fin.jpg', (260, 20, 305, 338), (306, 20, 543, 338)),
    'janeeyre': ('jane-eyre.jpg', (326, 12, 472, 493), (494, 12, 792, 493)),
    'littlewomen': ('little-women.jpg', (392, 0, 493, 626), (497, 0, 885, 626)),
    'mobydick': ('moby-dick.jpg', (390, 0, 567, 626), (571, 0, 957, 626)),
    'persuasion': ('persuasion.jpg', (356, 0, 413, 522), (416, 0, 733, 522)),
    'pride': ('pride-prejudice-peacock-journal-notebook-cover-2.webp', (462, 218, 536, 788), (540, 218, 930, 788)),
    'sense': ('sense-and-sensibility.jpg', (393, 0, 513, 626), (517, 0, 905, 626)),
    'karamazov': ('the-brothers-karamazov.webp', (348, 0, 472, 519), (478, 0, 812, 519)),
    'gatsby': ('the-great-gatsby.jpg', (274, 0, 318, 463), (320, 0, 600, 463)),
    'tomsawyer': ('tom-sawyer.webp', (1335, 0, 1806, 2245), (1812, 0, 3124, 2245)),
    'wuthering': ('wuthering-heights.jpg', (310, 0, 488, 538), (491, 0, 798, 538)),
    # back, spine and front as separate pieces on white
    'annakarenina': ('ana-karenina.webp', (384, None, 428, None), (480, None, 782, None)),
    'montecristo': ('count-of-monte-cristo.webp', (681, None, 770, None), (852, None, 1424, None)),
    'musketeers': ('three-musketeers.webp', (676, None, 770, None), (852, None, 1424, None)),
    'warandpeace': ('war-and-peaces.webp', (542, None, 615, None), (682, None, 1139, None)),
    # a front cover alone
    'donquixote': ('Don-Quixote-COVER.webp', None, FULL),
    'bovary': ('madame-bovary.jpg', None, FULL),
    'scarlet': ('the-scarlet-letter.webp', None, FULL),
    'lesmis': ('lesmisrables-coveronly.jpg', None, FULL),
}

# a spine pictured in another file than the cover
SPINE_FROM: dict[str, tuple] = {
    'lesmis': ('lesmisrables-semiopen spine only.webp', (350, 200, 472, 705)),
}


def ink(px: tuple) -> bool:
    """Not the white ground (nor its faint shadow)."""
    return min(px[:3]) < 190


def trim_rows(im: Image.Image, x0: int, x1: int) -> tuple[int, int]:
    """The first and last rows in which most of [x0, x1) is the book rather than the white ground."""
    strip = im.crop((x0, 0, x1, im.height)).convert('RGB')
    w = strip.width
    data = strip.load()
    rows = [y for y in range(strip.height) if sum(ink(data[x, y]) for x in range(0, w, max(1, w // 40))) > 0.85 * len(range(0, w, max(1, w // 40)))]
    return (rows[0], rows[-1] + 1) if rows else (0, im.height)


def trim_full(im: Image.Image) -> Image.Image:
    """A lone cover with the white ground around it trimmed."""
    rgb = im.convert('RGB')
    y0, y1 = trim_rows(rgb, rgb.width // 4, rgb.width * 3 // 4)
    t = rgb.transpose(Image.Transpose.TRANSPOSE)
    x0, x1 = trim_rows(t, y0 + (y1 - y0) // 4, y0 + (y1 - y0) * 3 // 4)
    # a pale cover reads as ground; keep it whole rather than cut into it
    if (x1 - x0) < 0.8 * rgb.width or (y1 - y0) < 0.8 * rgb.height:
        return rgb
    return rgb.crop((x0, y0, x1, y1))


def cut(im: Image.Image, box: tuple) -> Image.Image:
    x0, y0, x1, y1 = box
    if y0 is None or y1 is None:
        t0, t1 = trim_rows(im, x0, x1)
        y0 = t0 if y0 is None else y0
        y1 = t1 if y1 is None else y1
    return im.crop((x0, y0, x1, y1)).convert('RGB')


def to_height(im: Image.Image) -> Image.Image:
    w = max(1, round(im.width * HEIGHT / im.height))
    return im.resize((w, HEIGHT), Image.Resampling.LANCZOS)


def luminance(c: tuple) -> float:
    def lin(v: float) -> float:
        v /= 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    r, g, b = c[:3]
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)


def contrast(a: tuple, b: tuple) -> float:
    la, lb = sorted((luminance(a), luminance(b)), reverse=True)
    return (la + 0.05) / (lb + 0.05)


def colours(im: Image.Image) -> tuple[str, str]:
    """The dominant colour and the most standing-out colour (by contrast, saturation as a tie-break)."""
    small = im.convert('RGB').resize((48, 96))
    q = small.quantize(colors=8, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()
    counts = sorted(q.getcolors(), reverse=True)
    total = sum(n for n, _ in counts)
    cols = [(n / total, tuple(pal[i * 3 : i * 3 + 3])) for n, i in counts]
    cloth = cols[0][1]

    def score(entry: tuple) -> float:
        share, c = entry
        if share < 0.02:
            return 0
        s = colorsys.rgb_to_hsv(*(v / 255 for v in c))[1]
        return contrast(cloth, c) * (1 + 0.5 * s)

    accent = max(cols[1:], key=score)[1] if len(cols) > 1 else (255, 255, 255)
    if contrast(cloth, accent) < 2.5:
        accent = (245, 238, 220) if luminance(cloth) < 0.3 else (30, 24, 20)
    return '#%02x%02x%02x' % cloth, '#%02x%02x%02x' % accent


# ---------------------------------------------------------------------------------------------------
# Cover strips
# ---------------------------------------------------------------------------------------------------

#: The cover's outer margin left out of the analysis (scan borders, photographed edges).
MARGIN = 0.03
#: How far in from the cover's edge a strip may move to dodge lettering, as a share of the width.
EDGE_ROOM = 0.08
#: A gradient this strong between neighbouring pixels counts as fine detail.
DETAIL = 38


def spine_sizes() -> dict[str, tuple[int, int]]:
    """Each catalogue book's Spine width and height in points, read from `books.ts` as the app makes
    them: the height from `BOOKS`, the width from the pages in `META` (`spineWidth`)."""
    src = open(os.path.join(ROOT, 'src', 'data', 'mock', 'seed', 'books.ts'), encoding='utf8').read()
    heights = {k: int(h) for k, h in re.findall(r"^  (\w+): \{ t: .*?, h: (\d+)", src, re.M)}
    pages = {k: int(n) for k, n in re.findall(r"^  (\w+): \[(?:'[^']*'|\"[^\"]*\"), (?:'[^']*'|\"[^\"]*\"), -?\d+, (\d+),", src, re.M)}
    width = lambda n: min(44, max(16, round(12 + 0.9 * math.sqrt(n))))
    return {k: (width(pages[k]), heights[k]) for k in heights if k in pages}


#: Zooms tried, as is first: a cover whose lettering crosses its whole width is shown a little
#: larger, scaled evenly (never stretched), so a band clear of it fills the Spine.
ZOOMS = (1.0, 1.15, 1.3, 1.5, 1.8)
#: What a step of zoom costs against the detail it avoids, so a cover is shown as is when it can be.
ZOOM_COST = 0.03


#: Windows set by eye where a full-bleed picture is as busy as the lettering under it, so the
#: measure cannot tell them apart: key -> (x, y, zoom).
STRIP_OVERRIDES: dict[str, tuple[float, float, float]] = {
    'phantom': (0.88, 0.36, 1.5),
    'treasure': (0.86, 0.42, 1.3),
    'kinginyellow': (0.88, 0.42, 1.3),
}


def strip_of(cover: Image.Image, share: float) -> tuple[float, float, float, tuple]:
    """The window a Spine shows of a cover: its centre `x`, `y` (shares of the cover's width and
    height) and `zoom`, picking the plainest one at either edge (moved in at most EDGE_ROOM).
    Lettering is rows of dense detail, so a window is judged by its busiest row; and the window's
    median colour."""
    small = cover.convert('RGB').resize((round(300 * cover.width / cover.height), 300))
    rgb = np.asarray(small, dtype=float)
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    W, H = lum.shape[1], lum.shape[0]
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    busy = ((gx + gy) > DETAIL).astype(float)
    Wb, Hb = busy.shape[1], busy.shape[0]
    best = None
    for zoom in ZOOMS:
        sw = min(share / zoom, 1 - 2 * MARGIN)
        sh = 1 / zoom
        xlo, xhi = MARGIN + sw / 2, 1 - MARGIN - sw / 2
        xs = [c for c in np.arange(xlo, xhi + 1e-9, 0.01) if c - xlo <= EDGE_ROOM or xhi - c <= EDGE_ROOM] or [xlo]
        ys = [0.5] if zoom == 1.0 else list(np.arange(sh / 2, 1 - sh / 2 + 1e-9, 0.02))
        for x in xs:
            a, b = int((x - sw / 2) * Wb), max(int((x + sw / 2) * Wb), int((x - sw / 2) * Wb) + 1)
            rows = busy[:, a:b].mean(axis=1)
            for y in ys:
                t = int(max(MARGIN, y - sh / 2) * Hb)
                u = int(min(1 - MARGIN, y + sh / 2) * Hb)
                detail = float(np.percentile(rows[t:u], 99))
                cost = detail + ZOOM_COST * (zoom - 1) / 0.15 + 0.02 * min(x - xlo, xhi - x)
                if best is None or cost < best[0]:
                    best = (cost, float(x), float(y), zoom, a, b, t, u)
    _, x, y, zoom, a, b, t, u = best
    band = rgb[t:u, a:b].reshape(-1, 3)
    cloth = tuple(int(v) for v in np.median(band, axis=0))
    return round(x, 3), round(y, 3), zoom, cloth


def window_colour(cover: Image.Image, share: float, x: float, y: float, zoom: float) -> tuple:
    """The median colour of the window at `x`, `y`, `zoom`."""
    rgb = np.asarray(cover.convert('RGB'), dtype=float)
    H, W = rgb.shape[0], rgb.shape[1]
    sw, sh = share / zoom, 1 / zoom
    a, b = int(max(0, x - sw / 2) * W), int(min(1, x + sw / 2) * W)
    t, u = int(max(0, y - sh / 2) * H), int(min(1, y + sh / 2) * H)
    return tuple(int(v) for v in np.median(rgb[t:u, a:b].reshape(-1, 3), axis=0))


#: The title's column on a Spine, in points: the line height of the 9.5 pt spine title type.
TITLE_COLUMN = 16
#: Under a title even faint detail clashes (print in a shade of the cloth), so its column is read at
#: a finer gradient than the window search uses.
TITLE_DETAIL = 22
#: How far above the column's median gradient (its weave) a gradient must rise to count as detail.
WEAVE_RISE = 4.0
#: A median gradient this high is no weave but a pattern or picture all over, under the whole title
#: (measured 27 Nov 2026: woven cloth up to 12, The Yellow Wallpaper's pattern 15.7, Rip Van Winkle's
#: engraving 19.3).
PATTERN_FLOOR = 14
#: A row of the title's column with at least this share of fine detail carries lettering or a stroke
#: of picture that the title would cross.
ROW_DETAIL = 0.08
#: A window is too busy for a bare title when this share of the title's rows carry detail (measured
#: 27 Nov 2026: plain cloth up to 0.016, the 'Ja' of James Joyce under Dubliners' title 0.051).
LABEL_ROWS = 0.04
#: ...or when the ink falls below this contrast against the colour of any stretch of the column
#: (a background that changes behind the title, a sunset or a picture's light and shade).
LABEL_CONTRAST = 3.0


def title_clash(cover: Image.Image, w: int, h: int, x: float, y: float, zoom: float, ink: tuple) -> tuple[float, float, float]:
    """What the printed title would run over in the window: the share of the rows of its column that
    carry detail above the cloth's weave, the ink's lowest contrast against the column's colour,
    stretch by stretch, and the column's median gradient (its weave, or a pattern all over)."""
    share = w / (h * cover.width / cover.height)
    small = cover.convert('RGB').resize((round(300 * cover.width / cover.height), 300))
    rgb = np.asarray(small, dtype=float)
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    gx = np.abs(np.diff(lum, axis=1))[:-1, :]
    gy = np.abs(np.diff(lum, axis=0))[:, :-1]
    grad = gx + gy
    Hb, Wb = grad.shape
    sw, sh = share / zoom, 1 / zoom
    x0 = min(max(x - sw / 2, 0), 1 - sw)
    y0 = min(max(y - sh / 2, 0), 1 - sh)
    col = min(0.8, TITLE_COLUMN / w) * sw
    a = int((x0 + sw / 2 - col / 2) * Wb)
    b = max(int((x0 + sw / 2 + col / 2) * Wb), a + 1)
    t, u = int((y0 + sh * 0.12) * Hb), int((y0 + sh * 0.88) * Hb)
    column = grad[t:u, a:b]
    # a photographed cloth's weave is a floor of small gradients everywhere; lettering and strokes
    # rise well above the column's own floor, however faint the print
    threshold = max(TITLE_DETAIL, WEAVE_RISE * float(np.median(column)))
    rows = (column > threshold).mean(axis=1)
    busy_rows = float((rows >= ROW_DETAIL).mean())
    floor = float(np.median(column))
    # the column's colour in stretches of a twentieth of its length
    strip = rgb[t:u, a:b]
    n = max(1, (u - t) // 20)
    lowest = min(contrast(tuple(strip[i : i + n].reshape(-1, 3).mean(axis=0)), ink) for i in range(0, u - t, n))
    return busy_rows, lowest, floor


def ink_for(cover: Image.Image, cloth: tuple) -> tuple:
    """The cover colour that reads best on `cloth`: a prominent one at 4.5:1, else at 3:1, else the
    most contrasting one taken lighter or darker until it reads."""
    q = cover.convert('RGB').resize((60, 90)).quantize(colors=10, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()
    counts = q.getcolors()
    total = sum(n for n, _ in counts)
    cols = [(n / total, tuple(pal[i * 3 : i * 3 + 3])) for n, i in counts if n / total >= 0.015]
    for need in (4.5, 3.0):
        ok = [(share, c) for share, c in cols if contrast(cloth, c) >= need]
        if ok:
            return max(ok, key=lambda e: e[0] * (1 + colorsys.rgb_to_hsv(*(v / 255 for v in e[1]))[1]))[1]
    c = max(cols, key=lambda e: contrast(cloth, e[1]))[1]
    h, l, s = colorsys.rgb_to_hls(*(v / 255 for v in c))
    up = luminance(cloth) < 0.18
    for _ in range(40):
        if contrast(cloth, c) >= 4.5:
            break
        l = min(1.0, l + 0.025) if up else max(0.0, l - 0.025)
        c = tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, s))
    return c


def hexc(c: tuple) -> str:
    return '#%02x%02x%02x' % tuple(c[:3])


def write_strips() -> None:
    rows = []
    sizes = spine_sizes()
    for f in sorted(os.listdir(COVERS)):
        if not f.endswith('.jpg'):
            continue
        cover = Image.open(os.path.join(COVERS, f)).convert('RGB')
        w, h = sizes.get(f[:-4], (30, 140))
        # the Spine shows the cover at the Spine's height, so its width is this share of the cover's
        x, y, zoom, cloth = strip_of(cover, w / (h * cover.width / cover.height))
        if f[:-4] in STRIP_OVERRIDES:
            x, y, zoom = STRIP_OVERRIDES[f[:-4]]
            cloth = window_colour(cover, w / (h * cover.width / cover.height), x, y, zoom)
        ink = ink_for(cover, cloth)
        # too busy behind the title for it to read bare: the title gets a label (`CoverStrip.label`)
        busy_rows, lowest, floor = title_clash(cover, w, h, x, y, zoom, ink)
        label = busy_rows >= LABEL_ROWS or lowest < LABEL_CONTRAST or floor >= PATTERN_FLOOR
        aspect = round(cover.width / cover.height, 4)
        tail = ', label: true' if label else ''
        rows.append(f"  {f[:-4]}: {{ x: {x}, y: {y}, zoom: {zoom}, aspect: {aspect}, cloth: '{hexc(cloth)}', ink: '{hexc(ink)}'{tail} }},")
    with open(STRIPS_TS, 'w', encoding='utf8', newline='\n') as out:
        out.write("""/**
 * Generated by `scripts/build-spines.py`; do not edit. For each bundled cover, the strip a Spine is cut
 * from when the book has no pictured spine (`CoverStrip`): the centre of the cover's plainest window at
 * an edge as shares of its width and height, how much it is enlarged, the cover's width over its
 * height, the window's colour, the title ink read against it, and whether the window is too busy for
 * the title to read bare, so it is printed on a label.
 */
import type { CoverStrip } from '@/domain';

export const COVER_STRIPS: Readonly<Record<string, CoverStrip>> = {
""")
        out.write('\n'.join(rows) + '\n};\n')
    print(f'wrote {len(rows)} cover strips to {os.path.relpath(STRIPS_TS, ROOT)}')


def main() -> int:
    os.makedirs(COVERS, exist_ok=True)
    os.makedirs(SPINES, exist_ok=True)
    only = set(sys.argv[1:])
    for key, (src, spine_box, cover_box) in BOOKS.items():
        if only and key not in only:
            continue
        im = Image.open(os.path.join(SRC, src))
        im.load()
        im = im.convert('RGB')
        cover = trim_full(im) if cover_box == FULL else cut(im, cover_box)
        to_height(cover).save(os.path.join(COVERS, f'{key}.jpg'), quality=86, optimize=True, progressive=True)
        spine = None
        if key in SPINE_FROM:
            other, box = SPINE_FROM[key]
            spine = cut(Image.open(os.path.join(SRC, other)).convert('RGB'), box)
        elif spine_box is not None:
            spine = cut(im, spine_box)
        if spine is not None:
            to_height(spine).save(os.path.join(SPINES, f'{key}.jpg'), quality=88, optimize=True, progressive=True)
        cloth, title = colours(spine if spine is not None else cover)
        print(f"{key:18s} cover {cover.width}x{cover.height}  spine {'%dx%d' % spine.size if spine else '-':>10s}  c: ['{cloth}', '{title}']")
    write_strips()
    return 0


if __name__ == '__main__':
    sys.exit(main())
