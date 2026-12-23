import { MARK, MARK_SMALL, TILE_RADIUS, WORD } from "@/lib/brand/artwork";
import { APP_NAME } from "@/lib/config";

// The Treadmark logo, drawn from the brand outlines (lib/brand/artwork.ts, written by
// brand/scripts/build-logo.py): never retyped, recoloured or stretched. It takes its colours from the
// ground it sits on: a yellow tile on light and dark, a black tile on yellow (data-theme="signal").

const SMALL_BELOW = 24;

export function Logo({
  variant = "lockup",
  height = 28,
  className = "",
}: {
  /** `mark` is the tile alone. */
  variant?: "lockup" | "mark";
  /** Pixels. Under 24px the ribs take the more open small cut. */
  height?: number;
  className?: string;
}) {
  const width = variant === "mark" ? 100 : WORD.x + WORD.width;
  return (
    <svg role="img" aria-label={APP_NAME} viewBox={`0 0 ${width} 100`} width={Math.round((height * width) / 100)} height={height} className={`block shrink-0 ${className}`}>
      <rect width="100" height="100" rx={TILE_RADIUS} fill="var(--highlight)" />
      <path fill="var(--on-highlight)" d={height < SMALL_BELOW ? MARK_SMALL : MARK} />
      {variant === "lockup" && <path fill="var(--text)" transform={`translate(${WORD.x} ${WORD.baseline})`} d={WORD.d} />}
    </svg>
  );
}
