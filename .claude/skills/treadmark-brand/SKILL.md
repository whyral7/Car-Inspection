---
name: treadmark-brand
description: Treadmark's brand rules for this app. Use whenever you build or change UI, screens, components, the report page or PDF, emails, the landing page, marketing copy, app icons or any user-facing text, in English or Hindi.
---

# Treadmark brand

Treadmark should feel like a well-kept wall with one good painting on it: quiet, light, confident, honest. Ink on limewash, large light type, real photographs, and three tyre tracks that turn into a tick. The files in `brand/` are the source of truth.

## Where things are
- Tokens: `brand/tokens/build.mjs` is the one source; it writes the CSS, the Tailwind v4 mapping and `design-tokens.json`, and checks contrast. Font stacks and Hindi line heights: `treadmark-base.css`.
- Fonts: Geist + Noto Sans Devanagari in three cuts (text, strong, display), made by `brand/scripts/build-fonts.py`, loaded by `brand/next/fonts.ts`. The PDF and link previews read `assets/fonts` through `lib/report/brand-assets.ts`.
- Logo and painting: `brand/scripts/build-logo.py` writes `brand/logos` and `lib/brand/artwork.ts`; use `components/logo.tsx` and `components/tracks.tsx`. Icons, splash and store images: `brand/scripts/build-icons.mjs`.
- Photographs: masters in `brand/photos`, web files by `brand/scripts/build-photos.mjs`, shown with `components/photo.tsx`.
- Score: `lib/score.ts`. Icons: `components/icons.tsx`. PDF and previews: `lib/report/pdf.tsx`, `lib/report/og-image.tsx`, `app/(site)/opengraph-image.tsx`; their hex values live only in `lib/report/colors.ts`.
- Components: `components/ui`, plus `brand-header`, `score-meter`, `verdict-badge`, `red-flag`, `plate`. Every state is on `/dev/brand`. Specs: `brand/reference/components/*.md`. How the app applies them: `docs/design-system.md`.
- Brand book, logo rules, tokens, voice: `brand/reference/*.md`. Read the relevant one before building a component or writing copy.

## Non-negotiables
1. **No raw values.** No hex, rgb or Tailwind default colours; no hand-set font sizes or families. Brand utilities (`bg-surface`, `text-text-muted`) and `type-*` classes only.
2. **Colour is rare.** Controls are ink. One primary button per screen. `highlight` (limewash) at most once per screen. The pigments `art-1` to `art-3` are for the logo, `Tracks` and the photo guides, never a control or a verdict.
3. **The painting** at most once per screen, on `data-theme="lime"`, never behind text, a form or a finding.
4. **Verdicts** use only the pass / attention / fail tokens and always show a word and a glyph.
5. **Score:** out of 10 with one decimal and its grade word, five level segments, large and light. No stars, no percentages, never coloured as a verdict.
6. **Type:** headlines, prices and scores in the light display cut; nothing bolder than `strong`; no capitals for emphasis; no italics. Inputs at 16px or more.
7. **Shape:** buttons and badges are pills, cards 12px with a hairline and no shadow, photos and plates 4 to 8px, tracks 3px.
8. **Photographs:** everyday Indian cars in daylight. No studio shots, no supercars, no maker's badges. Renders are never presented as a real inspection.
9. **Logo:** never retyped, recoloured, boxed or stretched, and never written in Devanagari ("ट्रेडमार्क" means "trademark").
10. **Bilingual:** every user-facing string lives in `lib/strings.ts` and `lib/strings.hi.ts` (same shape; `lib/i18n.test.ts` fails on anything untranslated). Server code uses `await getT()`, client components `useT()`; never import the English `t` into a screen. Validation schemas return message keys; turn them into text with `errorText(t, key)`. The PDF, link previews and legal pages stay English. Leave room for Hindi (about 1.6x line height).
11. **Accessibility:** text 4.5:1, controls and focus 3:1 (the tokens pass in every theme; don't invent pairs). Tap targets at least 44px. Visible focus. Respect reduced motion.
12. **Dark mode** comes from the tokens and follows the phone. Never write `dark:` colours by hand.
13. **Voice:** fact, then action. Numbers over adjectives. Sentence case, no exclamation marks, no emoji, no banned words (voice-profile.md). Claim only what was inspected, with counts from the config.

## Before you finish any UI or copy change
- Run `npm run brand:check` and fix every finding (or mark a deliberate exception with `// brand-check-ignore` and say why).
- Check the screen at 360px wide, in light and dark, in English and Hindi.
