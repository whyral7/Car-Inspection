# Treadmark design system in the app

The look is the **Treadmark brand**: ink on limewash, light large type, real photographs, and one painting (three tyre tracks that form a tick). The rules are not in this file. They live in:

- the brand kit: [`brand/`](../brand) (tokens, component specs, logo rules, voice profile);
- the working rules for anyone changing UI or copy: [`.claude/skills/treadmark-brand/SKILL.md`](../.claude/skills/treadmark-brand/SKILL.md);
- `npm run brand:check`, which fails the build on raw colours, default Tailwind colours, painting pigments on controls, off-brand fonts and banned copy.

This file says how the app applies them. Every component in every state is on `/dev/brand` (off in production unless `SHOW_BRAND_PAGE=1`).

## Where things are

| What | Where |
|---|---|
| Tokens and Tailwind mapping | `brand/tokens/*`, imported in [`app/globals.css`](../app/globals.css). Screens use brand utilities (`bg-surface`, `text-text-muted`, `text-pass`) and `type-*` styles only |
| Motion | `app/globals.css`: `animate-fade-in`, `animate-rise-in`, `animate-sheet-in`, `animate-pop`, timed on `--dur-fast` and `--dur-base`. Reduced motion keeps the spinner |
| Fonts | `brand/next/fonts.ts` (Geist, Noto Sans Devanagari), cut by `brand/scripts/build-fonts.py`; the PDF and previews read `assets/fonts` |
| Logo and painting | [`components/logo.tsx`](../components/logo.tsx), [`components/tracks.tsx`](../components/tracks.tsx), drawn from `lib/brand/artwork.ts`. Never typed, boxed or recoloured |
| Photographs | [`components/photo.tsx`](../components/photo.tsx) over `public/photos`, made by `brand/scripts/build-photos.mjs` |
| Shared components | [`components/ui`](../components/ui), plus `components/brand-header.tsx`, `score-meter.tsx`, `verdict-badge.tsx`, `red-flag.tsx`, `plate.tsx` |
| PDF and link preview colours | `lib/report/colors.ts`, the only place hex values are allowed besides `lib/config.ts` |

## Components

| Component | Brand spec | Notes |
|---|---|---|
| `Button`, `LinkButton`, `TextButton` | Button | Pills. 44px; 54px inside the bottom bar. Danger is outlined. `loading` keeps the width and shows a spinner |
| `Field`, `SelectField`, `TextAreaField` | TextField | 48px, 16px text. `plate` sets a number plate; `unit` adds km, mm, V |
| `Segmented` | ChecklistItem rating | Joined segments; a chosen rating takes its tint. `columns` stacks long options |
| `StickyBar` | BottomBar | The one primary action. Optional step count, title and progress. Publishes `--sticky-bar-height` |
| `Badge`, `VerdictBadge`, `SeverityBadge` | VerdictBadge | Ratings always carry a word and a glyph. `tone="highlight"` is the one limewash badge a screen may have |
| `ScoreMeter`, `ScoreChip` | ScoreMeter | Large light number, five segments, grade word. Never a rating colour |
| Photo tile in `photo-capture.tsx` | PhotoSlot | Empty, uploading, done, needs retake |
| `RedFlag` | RedFlag | Red or amber, a fact then an action, with the evidence photo when there is one |
| Header card in `report-view.tsx` | ReportHeader | Issuer, report ID, masked plate, facts, score, at most three rating badges |
| `Plate` | plate tokens | Strong tabular capitals, 1px outline |
| `BrandHeader` | App and PWA | Logo + हिंदी toggle on every screen |

Built from semantic tokens, with no spec of their own: `Toast`, `BottomSheet`, `ConfirmSheet`, `Skeleton`, `EmptyState`, `Switch` (drawn as a checkbox), `StepHeader`, `ProgressBar`, `Card` tones.

## Rules the app adds on top of the book

- **One primary button per screen, in the bottom bar.** Everything else is secondary or ghost. My cars shows "Continue" when an inspection is open, otherwise "Add car".
- **Rating colours are for ratings only.** Progress, prompts, "saved" and "accepted" are ink. Information sits on `accent-tint` with ink text.
- **Numbers that are readings are strong and tabular:** plates, kilometres, prices, credit counts, report IDs.
- **Every async action has three states:** a spinner on the button with a label that says what is happening, then a toast or the next screen, or an error that says the fix.
- **Destructive or paid actions confirm** in a `ConfirmSheet`, or offer Undo in a toast.
- **Forms filled in at the car keep a draft** (`lib/draft.ts`); inspection screens remember the step (`lib/resume.ts`).
- **Nothing that changes how good a car looks is shown early.** The score waits for the damage notes to be reviewed; every flagged check is named above the score.
- **Public means masked.** `forPublic()` in `lib/report/view.ts` hides the middle of the registration on the public page, PDF and link preview.
- **Hindi is first-class.** Strings in `lib/strings.hi.ts` have the same shape as English (a test fails otherwise); layouts are checked at 360px in both languages.

Screenshots from the passes before this brand are in [`design-system/`](design-system/).
