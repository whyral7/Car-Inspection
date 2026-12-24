# Button

One primary per screen, for the step the screen exists for; everything else is secondary or ghost. Every button is a pill.

| Variant | Look |
| --- | --- |
| primary | Ink fill, white label (white fill, ink label in dark) |
| secondary | White, 1px `border-control` edge |
| ghost | Text with a hairline under it |
| danger | 1px red edge and red label, never a red fill; confirms or offers undo |

- 44px tall; 54px (`lg`) in the bottom bar and on the landing page.
- Label: verb first, sentence case, says what happens, with the cost if it spends a credit: "Publish report · 1 credit".
- States: hover tint, press shrinks to 0.98, 2px focus ring with 2px gap, disabled fades, loading keeps its width and says what is happening.
- Icon-only buttons are 44px circles with an `aria-label`.
