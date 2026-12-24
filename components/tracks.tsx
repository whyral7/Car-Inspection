import { WALL } from "@/lib/brand/artwork";

// The part of the painting to show, as [x, y, width, height] around the centre of the turn. The climb runs off the top right.
const CROPS = {
  /** The whole tick, for a wide block with words on its left. */
  wide: "-420 -560 1180 760",
  /** The tick leaving by the right edge, for a phone: the climb is never cut off flat. */
  tall: "-260 -330 580 530",
  /** The whole tick, small, for a panel. */
  panel: "-620 -230 1000 420",
} as const;

const INK = ["fill-art-1", "fill-art-2", "fill-art-3"];

/**
 * The wall painting: three tyre tracks that turn and climb into a tick, the logo at full size. It fills its
 * box and keeps to the bottom right. Decoration only: at most once per screen, never behind text or a rating.
 */
export function Tracks({ crop = "wide", className = "" }: { crop?: keyof typeof CROPS; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox={CROPS[crop]} preserveAspectRatio="xMaxYMid slice" className={`pointer-events-none ${className}`}>
      {WALL.map((d, i) => (
        <path key={d} d={d} className={INK[i]} />
      ))}
    </svg>
  );
}
