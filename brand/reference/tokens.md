# Tokens

One source: `brand/tokens/build.mjs`. It writes `treadmark-tokens.css` (variables), `treadmark-tailwind-v4.css` (utilities) and `design-tokens.json` (for design tools and tests), and refuses to build if a pair misses its contrast floor. Never edit the written files.

```
Primitive   raw values          stone-900 #171614 · lime-200 #E9E4DB · terra #B25B40
Semantic    what it means       accent → stone-900 (light), stone-50 (dark)
Component   where it is used    button-primary-bg → accent
```

- Screens use semantic utilities (`bg-surface`, `text-text-muted`, `border-border`) and `type-*` classes. Shared components use their component tokens. Nothing uses a primitive or a raw value.
- Three themes: light, dark (follows the phone) and `lime` (a block of wall, `data-theme="lime"`). Any block can set its own with `data-theme`.
- `art-1`, `art-2`, `art-3` are the painting's pigments. Only the logo, `Tracks` and the photo guides may use them; `npm run brand:check` fails on any other use.
- Text or icons on a solid fill use its `on-*` token.
- The PDF and link previews can't read variables: `lib/report/colors.ts` holds copies, and a test fails when they drift.

## Type styles

| Class | Cut, size/line | Use |
| --- | --- | --- |
| `type-display-xl` | display 72/74 | Landing hero on a wide screen |
| `type-display-lg` | display 42/46 | Landing headlines, prices |
| `type-heading-1` | display 30/36 | Screen titles |
| `type-heading-2` | display 22/28 | Section titles, the grade |
| `type-body-lg`, `type-body`, `type-body-sm` | text 18/28, 16/24, 14/20 | Text |
| `type-title-sm` | strong 16/22 | Row titles |
| `type-label` | strong 15/20 | Labels, buttons |
| `type-caption`, `type-caption-strong`, `type-overline` | 13/18 | Metadata, step count (sentence case) |
| `type-reading`, `type-code`, `type-code-sm` | strong, tabular | Readings, IDs, codes |

## To change something

Edit `build.mjs`, run `node brand/tokens/build.mjs`, copy any changed colour to `lib/report/colors.ts`, `lib/config.ts` and `public/offline.html`, then run the tests.
