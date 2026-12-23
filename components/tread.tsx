import { TREAD } from "@/lib/brand/artwork";

/**
 * The tread pattern: the logo's five ribs repeated like a tyre. Decoration for a yellow or black block,
 * tone on tone (`border` on its own ground), behind a heading or beside it, never under running text.
 * Fills its nearest positioned parent. `id` must be unique on the page.
 */
export function Tread({ id, scale = 1, className = "" }: { id: string; scale?: number; className?: string }) {
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full text-border ${className}`}>
      <defs>
        <pattern id={id} width={TREAD.width} height={TREAD.height} patternUnits="userSpaceOnUse" patternTransform={`scale(${scale})`}>
          <path fill="currentColor" d={TREAD.d} />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
