# Treadmark brand book

Treadmark inspects used cars and turns what was seen into a score and a report people believe. It should feel like a well-kept wall with one good painting on it: quiet, light, confident, and honest about what it found.

**One idea:** a limewashed wall, an ordinary Indian car, and three tyre tracks that turn into a tick. The tracks are the logo. Everything else is ink, white space and photographs.

## The four parts

1. **Ink on limewash.** Black type and buttons on warm off-white. No brand colour on controls, so the ratings and the photographs are the only colour on a working screen.
2. **Light, large type.** Headlines, prices and scores are big and light, set tight. Size does the shouting, never weight.
3. **The painting.** Three tracks in ochre, terracotta and indigo. Once, large, on a landing page; a corner of it on an empty screen; tiny in the logo. Never behind text, never on a control, never near a rating.
4. **Real photographs.** Everyday Indian cars in daylight, shadows and dust included.

## Colour

| Role | Token | Light | Dark |
| --- | --- | --- | --- |
| Page | `bg` | #F7F6F4 | #0F0E0D |
| Card | `surface` | #FFFFFF | #211F1C |
| Text | `text` | #171614 | #F7F6F4 |
| Quiet text | `text-muted` | #635F58 | #CBC6BD |
| Hairline | `border` | #E4E0D9 | #383530 |
| Action | `accent` | #171614 | #F7F6F4 |
| Call-out | `highlight` | #DDD6C9 | #DDD6C9 |
| Pass, Attention, Fail | `pass`, `attention`, `fail` | #1B6B4A, #8A4B0B, #A3262F | #7CCBA0, #E8AE66, #F29A93 |
| The painting | `art-1`, `art-2`, `art-3` | #CF9A4C, #B25B40, #2F3A4A | third track turns limewash |

- `data-theme="lime"` makes a block of wall (#E9E4DB) for the painting or a photograph of it. It stays pale in dark mode.
- About 90% white and limewash, 8% ink, 2% pigment on any page.
- `highlight` is limewash: at most one call-out on a screen ("Best value", "Demo data").
- Ratings always carry a word and a glyph. Pigments are never used for a rating: terracotta near a Fail would lie.

## Type

- **Geist** (Vercel, SIL OFL) for Latin, **Noto Sans Devanagari** (Google, SIL OFL) for Hindi, cut to matching weights and sharing one line box.
- Three cuts: **display** (370) for headlines, prices and scores; **text** (400); **strong** (520) for labels, buttons, titles and figures. Nothing heavier exists.
- Display is set tight, -0.025em at 22px to -0.05em at 72px. Hindi is never letter-spaced.
- No capitals for emphasis. Capitals are for the wordmark and number plates.
- Figures in columns, plates and codes use tabular numbers. ₹4,85,000 and "₹5.60 to 5.85 lakh"; 48,320 km.
- Inputs are never smaller than 16px.

## Space and shape

- 4px base. Screen gutter 16px; sections 32px apart in the app, 64px or more on the site.
- Buttons and badges are pills. Cards are 12px with a hairline ring and no shadow. Photos and plates are 4 to 8px.
- Rules and tracks are thin: 1px hairlines, 3px progress and score segments.
- Every control is at least 44px tall; the bottom bar's button is 54px.

## Motion

Short and functional: 120ms for presses, 200ms for sheets, once 360ms for the score filling. Nothing bounces. `prefers-reduced-motion` drops to fades.

## Photography

- Everyday Indian cars (an 800, a Swift, a WagonR, a Creta), clean but not new, in daylight, on a street, in a yard or by the wall. Never a supercar, a studio floor, a spotlight or a turntable.
- No maker's badge in brand pictures, and a made-up plate (MH 12 AB 1234).
- The brand pictures are renders, so never caption them as a real inspection. The sample report says so on the page.
- Photos inside reports are the user's own and are never edited, filtered or cropped to hide anything.
- Masters live in `brand/photos`; `node brand/scripts/build-photos.mjs` makes the web files (under 50 KB each).

## Voice

See [voice-profile.md](voice-profile.md). Tagline: "Every car, properly checked." · "हर गाड़ी की पक्की जाँच"
