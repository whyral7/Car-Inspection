#!/usr/bin/env python3
"""Draw the Treadmark logo and the wall painting it comes from.

The mark is one tick cut into three tyre tracks: straight arms at 45 degrees, one shared centre for the turn,
equal gaps all the way round, and every end cut on the same line. Everything about it is in `tracks` below. The word is Geist, weight 500, in spaced capitals, converted to outlines.

Writes brand/logos/*.svg        the logo files, for print and other people's layouts
       lib/brand/artwork.ts     the same outlines, for the app, the PDF and the link previews
Then run  node brand/scripts/build-icons.mjs  for the app icons and marketing images.

  pip install fonttools brotli skia-pathops uharfbuzz && python3 brand/scripts/build-logo.py
"""
import json
import math
import os

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
LOGOS = os.path.join(ROOT, "brand", "logos")

INK, WHITE, LIME = "#171614", "#FFFFFF", "#E9E4DB"
# The mural's three pigments, inner track to outer. On a dark ground the outer one is limewash.
OCHRE, TERRA, INDIGO = "#CF9A4C", "#B25B40", "#2F3A4A"

# `w` a track, `g` the gap between tracks, `r` the inner radius of the turn, `fall` and `climb` the two arms.
MARK = dict(count=3, w=9, g=3.2, r=3.2, fall=20, climb=60)
# Under about 20px the gaps close up, so the small cut has two tracks.
MARK_SMALL = dict(count=2, w=13, g=5.5, r=3.2, fall=17, climb=55)
# The wall, 100 units to the metre: the climb runs off the edge of whatever the painting is cropped to.
WALL = dict(count=3, w=40, g=14, r=14, fall=150, climb=1100)
# The word beside a mark 100 tall: height of its capitals, and the space before it.
CAPITALS, GAP = 50, 32


def n(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def tracks(count, w, g, r, fall, climb):
    """The outlines, inner track to outer, as (points, radii) around the shared centre of the turn at 0,0."""
    q = math.sqrt(0.5)
    out = []
    for i in range(count):
        a, b = r + i * (w + g), r + i * (w + g) + w  # inner and outer radius
        left = lambda rad, run: (-q * (rad + run), q * (rad - run))
        right = lambda rad, run: (q * (rad + run), q * (rad - run))
        out.append(([left(a, fall), left(b, fall), left(b, 0), right(b, 0), right(b, climb), right(a, climb), right(a, 0), left(a, 0)], a, b))
    return out


def paths(shape, height=None):
    """One SVG path per track. With `height`, fitted to it with the top left at 0,0; returns the width too."""
    shapes = tracks(**shape)
    k = dx = dy = None
    if height:
        points = [p for pts, _, _ in shapes for p in pts]
        x0, x1, y0, y1 = min(x for x, _ in points), max(x for x, _ in points), min(y for _, y in points), shapes[-1][2]
        k = height / (y1 - y0)
        dx, dy, width = -x0 * k, -y0 * k, (x1 - x0) * k
    else:
        k, dx, dy, width = 1, 0, 0, None
    at = lambda p: f"{n(p[0] * k + dx)} {n(p[1] * k + dy)}"
    arc = lambda rad, sweep, p: f"A{n(rad * k)} {n(rad * k)} 0 0 {sweep} {at(p)}"
    return [f"M{at(p[0])}L{at(p[1])}L{at(p[2])}{arc(b, 0, p[3])}L{at(p[4])}L{at(p[5])}L{at(p[6])}{arc(a, 1, p[7])}Z" for p, a, b in shapes], width


def outline(font, text, size, spacing=0):
    """Text as one SVG path on a baseline at y=0, plus its advance and the cap height."""
    path = os.path.join("/tmp", "treadmark-wordmark.ttf")
    font.save(path)
    shaper = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(shaper, buf)
    glyphs, order = font.getGlyphSet(), font.getGlyphOrder()
    k, x, d = size / font["head"].unitsPerEm, 0, []
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        pen = SVGPathPen(glyphs, ntos=n)
        glyphs[order[info.codepoint]].draw(TransformPen(pen, (k, 0, 0, -k, (x + pos.x_offset) * k, -pos.y_offset * k)))
        d.append(pen.getCommands())
        x += pos.x_advance + spacing / k
    os.remove(path)
    return "".join(d), x * k - spacing, font["OS/2"].sCapHeight * k


def svg(w, h, body, title="Treadmark"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}" width="{n(w)}" height="{n(h)}" role="img" aria-label="{title}">{body}</svg>\n'


def shift(d, dx, dy):
    return f'<g transform="translate({n(dx)} {n(dy)})">{d}</g>'


def main():
    os.makedirs(LOGOS, exist_ok=True)
    cut = lambda file, **axes: instancer.instantiateVariableFont(TTFont(os.path.join(ROOT, "brand", "fonts", "source", file)), axes, overlap=instancer.OverlapMode.REMOVE)
    word, word_w, cap = outline(cut("Geist.ttf", wght=500), "TREADMARK", CAPITALS / 0.71, spacing=CAPITALS * 0.21)
    # Never in Devanagari: "ट्रेडमार्क" is the Hindi word for "trademark", so the Latin word serves both languages.

    box = 100
    (mark, mark_w), (small, small_w) = paths(MARK, box), paths(MARK_SMALL, box)
    x = mark_w + GAP
    paint = lambda parts, colours: "".join(f'<path fill="{c}" d="{d}"/>' for d, c in zip(parts, colours))
    on_light, on_dark = [OCHRE, TERRA, INDIGO], [OCHRE, TERRA, LIME]
    base = box * 0.5 + cap / 2  # capitals centred on the mark

    files = {
        "mark": svg(mark_w, box, paint(mark, on_light)),
        "mark-on-dark": svg(mark_w, box, paint(mark, on_dark)),
        "mark-small": svg(small_w, box, paint(small, [TERRA, INDIGO])),
        "mark-mono-ink": svg(mark_w, box, paint(mark, [INK] * 3)),
        "mark-mono-white": svg(mark_w, box, paint(mark, [WHITE] * 3)),
    }
    for name, colours, fg in (("on-light", on_light, INK), ("on-dark", on_dark, WHITE), ("mono-ink", [INK] * 3, INK), ("mono-white", [WHITE] * 3, WHITE)):
        text = lambda d: f'<path fill="{fg}" d="{d}"/>'
        m = paint(mark, colours)
        files[f"lockup-{name}"] = svg(x + word_w, box, m + shift(text(word), x, base))
        files[f"lockup-stacked-{name}"] = svg(word_w, box * 1.6 + 44 + cap, f'<g transform="translate({n((word_w - mark_w * 1.6) / 2)} 0) scale(1.6)">{m}</g>' + shift(text(word), 0, box * 1.6 + 44 + cap))
    for name, body in files.items():
        with open(os.path.join(LOGOS, f"treadmark-{name}.svg"), "w", encoding="utf-8") as f:
            f.write(body)

    # The painting, with the centre of the turn at 0,0. Crop it with a viewBox.
    art = {
        "MARK": {"tracks": mark, "width": round(mark_w, 2)},
        "MARK_SMALL": {"tracks": small, "width": round(small_w, 2)},
        "WORD": {"d": word, "width": round(word_w, 2), "baseline": round(base, 2), "x": round(x, 2)},
        "WALL": paths(WALL)[0],
    }
    os.makedirs(os.path.join(ROOT, "lib", "brand"), exist_ok=True)
    with open(os.path.join(ROOT, "lib", "brand", "artwork.ts"), "w", encoding="utf-8") as f:
        f.write("// The Treadmark logo as outlines. Written by brand/scripts/build-logo.py: change the drawing there, not here.\n")
        f.write("// Units: the mark is 100 tall and `width` wide, one path per track, inner to outer; the word sits on `baseline`, starting at `x`.\n")
        for k, v in art.items():
            f.write(f"export const {k} = {json.dumps(v, ensure_ascii=False)} as const;\n")
    print(f"{len(files)} logo files; word {n(word_w)} wide, lockup ratio {n((x + word_w) / box)}")


if __name__ == "__main__":
    main()
