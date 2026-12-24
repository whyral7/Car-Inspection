#!/usr/bin/env python3
"""Cut the Treadmark fonts from their variable sources.

Geist (Vercel) sets the Latin, Noto Sans Devanagari (Google) the Hindi, at matching weights:

  text     weight 400   running text                       loaded as weight 400
  strong   weight 520   labels, buttons, titles, readings  loaded as weight 600
  display  weight 370   headlines, scores, prices          loaded as weight 400, set tight

Reads  brand/fonts/source/*.ttf  (github.com/google/fonts, both SIL OFL 1.1)
Writes brand/fonts/web/<font>-<latin|latin-ext|devanagari|toggle>.woff2, loaded by brand/next/fonts.ts
       assets/fonts/Treadmark-<Font>.ttf, Latin and Devanagari in one file, for the PDF and link previews

Two changes to the sources, both allowed by the licence (the files are renamed, as it asks):
- Both get the same vertical metrics, so English and Hindi share a line box and sit centred in a button.
- Rare Devanagari conjuncts are left out of the web files (they show as half letter + letter, which reads
  correctly). Every word in lib/strings.hi.ts and the common conjuncts keep their joined form.

Run after a change to lib/strings.hi.ts that adds an unusual conjunct, or to change a setting:
  pip install fonttools brotli skia-pathops uharfbuzz && python3 brand/scripts/build-fonts.py
"""
import os
import re
import tempfile
from concurrent.futures import ProcessPoolExecutor

import uharfbuzz as hb
from fontTools import merge, subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..")
SOURCES = os.path.join(ROOT, "brand", "fonts", "source")
WEB = os.path.join(ROOT, "brand", "fonts", "web")
TTF = os.path.join(ROOT, "assets", "fonts")

FONTS = {
    "text": (400, ["latin", "latin-ext", "devanagari"]),
    "strong": (520, ["latin", "latin-ext", "devanagari", "toggle"]),
    "display": (370, ["latin", "devanagari"]),
}

# Keep in step with the unicode-range values in brand/next/fonts.ts.
LATIN = "U+0020-007E,U+00A0-00FF,U+0131,U+0152-0153,U+02C6,U+02DA,U+02DC,U+2009-200A,U+2010-2015,U+2018-2026,U+2030,U+2032-2033,U+2039-203A,U+2044,U+20AC,U+20B9,U+2122,U+2190-2193,U+2212,U+2215,U+25CF,U+2713"
FEATURES = ["kern", "liga", "ccmp", "locl", "mark", "mkmk", "tnum", "case"]
# The header's language switch shows this word on every English page; its own file saves the whole Hindi font.
TOGGLE = "हिंदी"
COMMON_CONJUNCTS = (
    "क्ष त्र ज्ञ श्र द्ध द्य द्व द्म द्द द्भ द्र ट्ट ट्ठ ठ्ठ ड्ड ड्ढ ह्म ह्य ह्र ह्न ह्व ह्ल न्न त्त क्त क्क क्य क्र क्ल क्व क्स ख्य ग्र ग्य ग्ल घ्न घ्र "
    "प्त प्र प्य प्ल प्प प्स फ्र फ़्र ब्र ब्द ब्ब ब्ल ब्ज भ्य म्ब म्प म्म म्न म्र म्ल म्ह स्त स्थ स्क स्ट स्प स्न स्म स्य स्र स्व स्ल स्स स्फ "
    "न्त न्द न्ध न्य न्म न्ह न्ट न्स न्च न्ज ण्ड ण्ट ण्ठ ण्य ल्ल ल्ह ल्प ल्क ल्ट ल्द ल्म ल्य च्च च्छ ज्ज ज्य ज्व ञ्च ञ्ज ट्र ठ्य ड्र ड्य ढ्य "
    "त्य त्व त्म त्न त्स त्थ थ्य ध्य ध्र ध्व व्य व्र श्य श्व श्च श्न श्क श्म ष्ट ष्ठ ष्ण ष्य ष्प ष्क ष्म र्र य्य व्व ग्ग स्त्र न्त्र न्द्र ष्ट्र म्प्र म्ब्र ट्स ड्स क्ट क्श"
)


def hindi_sample():
    """Words to keep in joined form: every app string, each letter with each vowel sign, common conjuncts."""
    with open(os.path.join(ROOT, "lib", "strings.hi.ts"), encoding="utf-8") as f:
        words = set(re.findall(r"[\u0900-\u097f\u200c\u200d]+", f.read()))
    letters = [chr(c) for c in range(0x915, 0x93A)] + [c + "\u093c" for c in "कखगजडढफय"]
    signs = ["", *"ािीुूृेैोौॉंँ्", "ें", "ों", "ीं", "ुं", "ूं", "ैं", "ौं", "ां"]
    for c in letters:
        for s in signs:
            words |= {c + s, "र्" + c + s, c + "्र" + s}
        words |= {"र्" + c + "िं", "र्" + c + "ीं"}
    for c in COMMON_CONJUNCTS.split():
        words |= {c + s for s in signs}
    return words


def shaped_glyphs(path, words):
    font = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
    seen = set()
    for word in words:
        buf = hb.Buffer()
        buf.add_str(word)
        buf.guess_segment_properties()
        hb.shape(font, buf)
        seen |= {g.codepoint for g in buf.glyph_infos}
    order = TTFont(path).getGlyphOrder()
    return {order[i] for i in seen}


def set_metrics(font):
    upm = font["head"].unitsPerEm
    ascent, descent = round(1.04 * upm), round(0.42 * upm)
    font["hhea"].ascent, font["hhea"].descent, font["hhea"].lineGap = ascent, -descent, 0
    os2 = font["OS/2"]
    os2.sTypoAscender, os2.sTypoDescender, os2.sTypoLineGap = ascent, -descent, 0
    os2.usWinAscent, os2.usWinDescent = ascent, descent


def rename(font, name):
    for record in list(font["name"].names):
        if record.nameID in (1, 3, 4, 16):
            font["name"].setName(f"Treadmark {name.title()}", record.nameID, record.platformID, record.platEncID, record.langID)
        elif record.nameID == 6:
            font["name"].setName(f"Treadmark-{name.title()}", 6, record.platformID, record.platEncID, record.langID)
        elif record.nameID in (2, 17):
            font["name"].setName("Regular", record.nameID, record.platformID, record.platEncID, record.langID)


def options(flavor=None):
    o = subset.Options()
    o.flavor, o.hinting, o.notdef_outline, o.name_IDs = flavor, False, True, [0, 1, 2, 3, 4, 5, 6, 13, 14]
    return o


def cut(job):
    name, (weight, parts) = job
    made = {}
    for script, file, axes in (("latin", "Geist.ttf", dict(wght=weight)), ("devanagari", "NotoSansDevanagari.ttf", dict(wght=weight, wdth=100))):
        font = instancer.instantiateVariableFont(TTFont(os.path.join(SOURCES, file)), axes, overlap=instancer.OverlapMode.REMOVE)
        set_metrics(font)
        rename(font, name)
        made[script] = os.path.join(tempfile.gettempdir(), f"tm-{name}-{script}.ttf")
        font.save(made[script])

    done = []
    covered = {k: set(TTFont(v).getBestCmap()) for k, v in made.items()}
    latin = set(subset.parse_unicodes(LATIN)) & covered["latin"]
    deva = {c for c in covered["devanagari"] if 0x900 <= c <= 0x97F} | ({0x200C, 0x200D, 0x25CC} & covered["devanagari"])
    for part in parts:
        script = "latin" if part.startswith("latin") else "devanagari"
        g = TTFont(made[script])
        o = options("woff2")
        s = subset.Subsetter(o)
        if script == "latin":
            o.layout_features = FEATURES
            s.populate(unicodes=latin if part == "latin" else covered["latin"] - latin)
        else:
            o.layout_features, o.layout_closure = ["*"], False
            words = {TOGGLE} if part == "toggle" else hindi_sample()
            s.populate(glyphs=shaped_glyphs(made[script], words), unicodes={ord(c) for c in TOGGLE} if part == "toggle" else deva)
        s.subset(g)
        g.flavor = "woff2"
        out = os.path.join(WEB, f"{name}-{part}.woff2")
        g.save(out)
        done.append(f"{name}-{part}: {g['maxp'].numGlyphs} glyphs, {os.path.getsize(out) / 1024:.1f} KB")

    # One file with everything a report can hold: Latin with accents, and Devanagari with all its conjuncts.
    pieces = []
    for script, unicodes in (("latin", covered["latin"]), ("devanagari", deva)):
        g = TTFont(made[script])
        o = options()
        o.layout_features, o.glyph_names = (FEATURES if script == "latin" else ["*"]), False
        s = subset.Subsetter(o)
        s.populate(unicodes=unicodes)
        s.subset(g)
        pieces.append(os.path.join(tempfile.gettempdir(), f"tm-{name}-{script}-piece.ttf"))
        g.save(pieces[-1])
    both = merge.Merger().merge(pieces)
    set_metrics(both)
    rename(both, name)
    ttf = os.path.join(TTF, f"Treadmark-{name.title()}.ttf")
    both.save(ttf)
    done.append(f"Treadmark-{name.title()}.ttf: {both['maxp'].numGlyphs} glyphs, {os.path.getsize(ttf) / 1024:.0f} KB")
    return done


if __name__ == "__main__":
    os.makedirs(WEB, exist_ok=True)
    os.makedirs(TTF, exist_ok=True)
    with ProcessPoolExecutor() as pool:
        for lines in pool.map(cut, FONTS.items()):
            print("\n".join(lines))
