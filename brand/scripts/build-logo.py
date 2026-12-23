#!/usr/bin/env python3
"""Draw the Treadmark logo.

The mark is five tyre-tread ribs that together make a tick: two falling, three rising. Everything about it
is in RIB below. The word is Anek at 92% width, weight 800, converted to outlines.

Writes brand/logos/*.svg        the logo files, for print and other people's layouts
       lib/brand/artwork.ts     the same outlines, for the app, the PDF and the link previews
Then run  node brand/scripts/build-icons.mjs  for the app icons and marketing images.

  pip install fonttools brotli skia-pathops uharfbuzz && python3 brand/scripts/build-logo.py
"""
import json
import os

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
LOGOS = os.path.join(ROOT, "brand", "logos")

YELLOW, INK, WHITE = "#FFC917", "#141412", "#FFFFFF"

# Width of a rib, gap between ribs, height of a rib, slope of its cut ends.
RIB = dict(w=13, g=3.5, h=34, s=0.85)
# Under about 24px the gaps would close up, so the small cut opens them and thickens the ribs.
RIB_SMALL = dict(w=13, g=5, h=36, s=0.85)


def n(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def ribs(w, g, h, s):
    """Five parallelograms, left to right. Returns their paths and the drawing's width and height."""
    pitch, valley = w + g, (3 * w + 2 * g) * s
    out = []
    for i in range(5):
        x = i * pitch
        a, b = (valley - (2 * w + g - x) * s, valley - (w + g - x) * s) if i < 2 else (valley - (x - 2 * pitch) * s, valley - (x - 2 * pitch + w) * s)
        out.append((x, a, b))
    return out, 5 * w + 4 * g, valley + h


def rib_path(shape, scale=1.0, dx=0.0, dy=0.0):
    r, _, _ = ribs(**shape)
    w, h = shape["w"], shape["h"]
    p = lambda x, y: f"{n(x * scale + dx)} {n(y * scale + dy)}"
    return "".join(f"M{p(x, a)}L{p(x + w, b)}L{p(x + w, b + h)}L{p(x, a + h)}Z" for x, a, b in r)


def centred(shape, box, share):
    """The ribs centred in a square `box`, `share` of it wide. The tick's weight sits right, so nudge it left."""
    _, w, h = ribs(**shape)
    k = box * share / w
    return rib_path(shape, k, (box - w * k) / 2 - box * 0.004, (box - h * k) / 2)


def outline(font, text, size):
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
        x += pos.x_advance
    os.remove(path)
    return "".join(d), x * k, font["OS/2"].sCapHeight * k


def svg(w, h, body, title="Treadmark"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}" width="{n(w)}" height="{n(h)}" role="img" aria-label="{title}">{body}</svg>\n'


def shift(d, dx, dy):
    return f'<g transform="translate({n(dx)} {n(dy)})">{d}</g>'


def main():
    os.makedirs(LOGOS, exist_ok=True)
    source = TTFont(os.path.join(ROOT, "brand", "fonts", "source", "AnekDevanagari.ttf"))
    font = instancer.instantiateVariableFont(source, dict(wght=800, wdth=92), overlap=instancer.OverlapMode.REMOVE)
    word, word_w, cap = outline(font, "Treadmark", 88)
    hindi, hindi_w, _ = outline(font, "ट्रेडमार्क", 76)

    box, radius, gap = 100, 23, 20
    mark = centred(RIB, box, 0.68)
    small = centred(RIB_SMALL, box, 0.74)
    tile = lambda bg, fg, d=mark: f'<rect width="{box}" height="{box}" rx="{radius}" fill="{bg}"/><path fill="{fg}" d="{d}"/>'
    # One colour: the ribs are holes in the tile, so the logo survives a stamp, a sticker cutter or a fax.
    rounded = f"M{radius} 0H{box - radius}A{radius} {radius} 0 0 1 {box} {radius}V{box - radius}A{radius} {radius} 0 0 1 {box - radius} {box}H{radius}A{radius} {radius} 0 0 1 0 {box - radius}V{radius}A{radius} {radius} 0 0 1 {radius} 0Z"
    solid = lambda col: f'<path fill="{col}" fill-rule="evenodd" d="{rounded}{mark}"/>'
    base = (box + cap) / 2  # capitals centred on the tile

    files = {
        "mark": svg(box, box, tile(YELLOW, INK)),
        "mark-small": svg(box, box, tile(YELLOW, INK, small)),
        "mark-on-yellow": svg(box, box, tile(INK, YELLOW)),
        "mark-mono-ink": svg(box, box, solid(INK)),
        "mark-mono-white": svg(box, box, solid(WHITE)),
    }
    _, rib_w, rib_h = ribs(**RIB)
    files["ribs-ink"] = svg(rib_w, rib_h, f'<path fill="{INK}" d="{rib_path(RIB)}"/>')
    files["ribs-white"] = svg(rib_w, rib_h, f'<path fill="{WHITE}" d="{rib_path(RIB)}"/>')
    grounds = {"on-light": (tile(YELLOW, INK), INK), "on-dark": (tile(YELLOW, INK), WHITE), "on-yellow": (tile(INK, YELLOW), INK), "mono-ink": (solid(INK), INK), "mono-white": (solid(WHITE), WHITE)}
    for name, (t, fg) in grounds.items():
        text = lambda d: f'<path fill="{fg}" d="{d}"/>'
        files[f"lockup-{name}"] = svg(box + gap + word_w, box, t + shift(text(word), box + gap, base))
        files[f"lockup-hindi-{name}"] = svg(box + gap + hindi_w, box, t + shift(text(hindi), box + gap, base), "ट्रेडमार्क")
        files[f"lockup-stacked-{name}"] = svg(word_w, box + gap + cap * 1.05, shift(t, (word_w - box) / 2, 0) + shift(text(word), 0, box + gap + cap))
    for name, body in files.items():
        with open(os.path.join(LOGOS, f"treadmark-{name}.svg"), "w", encoding="utf-8") as f:
            f.write(body)

    # One repeat of the tread: the ribs stacked so each rib's foot leaves the same gap as its side.
    pitch_x, pitch_y = rib_w + RIB["g"], RIB["h"] + RIB["g"] * 1.15
    rows = range(-3, 3)
    tread = "".join(rib_path(RIB, 1, 0, r * pitch_y) for r in rows)
    art = {
        "TILE_RADIUS": radius,
        "MARK": mark,
        "MARK_SMALL": small,
        "WORD": {"d": word, "width": round(word_w, 2), "baseline": round(base, 2), "x": box + gap},
        "WORD_HI": {"d": hindi, "width": round(hindi_w, 2), "baseline": round(base, 2), "x": box + gap},
        "RIBS": {"d": rib_path(RIB), "width": round(rib_w, 2), "height": round(rib_h, 2)},
        "TREAD": {"d": tread, "width": round(pitch_x, 2), "height": round(pitch_y, 2)},
    }
    os.makedirs(os.path.join(ROOT, "lib", "brand"), exist_ok=True)
    with open(os.path.join(ROOT, "lib", "brand", "artwork.ts"), "w", encoding="utf-8") as f:
        f.write("// The Treadmark logo as outlines. Written by brand/scripts/build-logo.py: change the drawing there, not here.\n")
        f.write("// Units: the mark's tile is 100 x 100; the word sits on `baseline`, starting at `x`.\n")
        for k, v in art.items():
            f.write(f"export const {k} = {json.dumps(v, ensure_ascii=False)} as const;\n")
    print(f"{len(files)} logo files; word {n(word_w)} wide, lockup ratio {n((box + gap + word_w) / box)}")


if __name__ == "__main__":
    main()
