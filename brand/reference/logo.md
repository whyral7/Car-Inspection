# Logo

One tick, cut into three tyre tracks. Beside it, TREADMARK in Geist 500 capitals, spaced. Drawn by `brand/scripts/build-logo.py`; files in `brand/logos`; in the app use `components/logo.tsx`. Never retype it.

## Construction

| Part | Rule |
| --- | --- |
| Arms | Both at 45 degrees, so the tick is square to the page |
| Turn | The three tracks share one centre, so the gaps are equal all the way round |
| Track and gap | 9 to 3.2; the inner turn's radius equals the gap |
| Ends | All cut square, on one line at each end |
| Word | Capitals half the mark's height, centred on it, a third of its height away, spaced 0.21em |

## Versions

| File | Use it for |
| --- | --- |
| `lockup-on-light`, `lockup-on-dark` | Default: header, documents, link previews. On dark the outer track is limewash |
| `lockup-stacked-*` | Square spaces: splash, stickers, the back of a card |
| `mark`, `mark-on-dark` | Beside the name when it is already in text; profile pictures |
| `mark-small` | Under 20px: two tracks, wider apart (the favicon) |
| `*-mono-ink`, `*-mono-white` | One-colour print, stamps, engraving, over a photograph |

## Rules

- Clear space: the height of the capitals on every side.
- Smallest size: lockup 22px tall, mark 20px (small cut below that).
- The tracks are always ochre, terracotta, indigo from the inside out. Never recolour, reorder, outline, shadow, tilt or box them.
- Never write the name in Devanagari: "ट्रेडमार्क" is the Hindi word for "trademark". Hindi material keeps the Latin wordmark.
- The mark is not a seal. A user ran the inspection, so nothing may look as if Treadmark certified the car.

## App icon

The three tracks on limewash, corner radius 23% where the platform doesn't round. Built by `brand/scripts/build-icons.mjs`, with the favicon, Android icons, splash screens and store images.

## The painting

The same tracks at wall size (`WALL` in `lib/brand/artwork.ts`, `components/tracks.tsx`). It runs off an edge, usually the top right. One per screen: the landing hero and closing block, empty and "not found" screens, link preview, store graphic. Never on a report's findings, a form, or behind words.
