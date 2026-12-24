import { MARK, MARK_SMALL, WORD } from "@/lib/brand/artwork";
import { APP_NAME } from "@/lib/config";

// The Treadmark logo, drawn from the brand outlines (lib/brand/artwork.ts, written by
// brand/scripts/build-logo.py): never retyped, recoloured or stretched. The tracks keep their pigments; the
// outer one and the word follow the ground (light, dark or data-theme="lime").

const SMALL_BELOW = 20;
const THREE = ["fill-art-1", "fill-art-2", "fill-art-3"];
const TWO = ["fill-art-2", "fill-art-3"];

export function Logo({
  variant = "lockup",
  height = 28,
  className = "",
}: {
  /** `mark` is the three tracks alone. */
  variant?: "lockup" | "mark";
  /** Pixels. Under 20px the mark takes the more open two-track cut. */
  height?: number;
  className?: string;
}) {
  const small = variant === "mark" && height < SMALL_BELOW;
  const mark = small ? MARK_SMALL : MARK;
  const width = variant === "mark" ? mark.width : WORD.x + WORD.width;
  return (
    <svg role="img" aria-label={APP_NAME} viewBox={`0 0 ${width} 100`} width={Math.round((height * width) / 100)} height={height} className={`block shrink-0 ${className}`}>
      {mark.tracks.map((d, i) => (
        <path key={d} d={d} className={(small ? TWO : THREE)[i]} />
      ))}
      {variant === "lockup" && <path className="fill-text" transform={`translate(${WORD.x} ${WORD.baseline})`} d={WORD.d} />}
    </svg>
  );
}
