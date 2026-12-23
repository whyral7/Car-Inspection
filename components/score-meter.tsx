// Brand ScoreMeter (brand/reference/components/ScoreMeter.md): the score out of 10 on the yellow plate,
// five rising ribs (the logo's own) and the grade word. One scale everywhere; the yellow is the same for a
// 2.0 and a 9.8, because the score is never coloured as a rating. Never stars.
// No hooks: renders on the server and inside client previews.
import type { ReactNode } from "react";
import { scoreBars } from "@/lib/score";

// Bar n is min + (n - 1) x step tall. Written out so Tailwind sees every class.
const BAR_HEIGHT = {
  lg: [
    "h-[var(--score-bar-min)]",
    "h-[calc(var(--score-bar-min)+var(--score-bar-step))]",
    "h-[calc(var(--score-bar-min)+2*var(--score-bar-step))]",
    "h-[calc(var(--score-bar-min)+3*var(--score-bar-step))]",
    "h-[var(--score-bar-height)]",
  ],
  // Compact meter for list rows.
  sm: ["h-1.5", "h-2", "h-2.5", "h-3", "h-3.5"],
} as const;

// Each bar starts a little after the one before it.
const BAR_DELAY = ["", "[animation-delay:60ms]", "[animation-delay:120ms]", "[animation-delay:180ms]", "[animation-delay:240ms]"];

export function ScoreBars({ score, size = "lg", animate = false, className = "" }: { score: number; size?: "lg" | "sm"; /** Rise once on arrival (the report). */ animate?: boolean; className?: string }) {
  const filled = scoreBars(score);
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-end ${size === "lg" ? "gap-[var(--score-bar-gap)]" : "gap-0.5"} ${className}`}>
      {BAR_HEIGHT[size].map((height, i) => (
        <span
          key={height}
          // The slanted top is the cut of the logo's ribs.
          className={`${size === "lg" ? "w-[var(--score-bar-width)] [clip-path:polygon(0_12px,100%_0,100%_100%,0_100%)]" : "w-1"} ${height} ${i < filled ? "bg-score-bar-on" : "bg-score-bar"} ${animate ? `origin-bottom animate-bar-in ${BAR_DELAY[i]}` : ""}`}
        />
      ))}
    </span>
  );
}

type MeterProps = {
  score: number;
  /** "8.4", already formatted with formatScore(). */
  scoreText: string;
  /** "/10" in the reader's language. */
  outOf: string;
  /** Grade word from scoreBand(), in the reader's language. */
  grade: string;
  /** One line of context under the grade, e.g. "2 amber flags, no red flags". */
  sub?: ReactNode;
  /** Spoken name: "Score 8.4 out of 10, very good". */
  label: string;
  /** Raise the bars once on arrival. Used on the report; skipped with reduced motion. */
  animate?: boolean;
  className?: string;
};

/** The score plate: number and bars on one line, then the grade and one line of context. */
export function ScoreMeter({ score, scoreText, outOf, grade, sub, label, animate, className = "" }: MeterProps) {
  return (
    <div role="img" aria-label={label} data-theme="signal" className={`flex flex-col gap-3 rounded-md bg-bg p-4 text-text ${className}`}>
      <span className="flex items-end justify-between gap-[var(--score-gap)]">
        <span className="flex shrink-0 items-baseline tabular text-score-fg">
          <span className="[font:var(--score-font)] tracking-[-0.02em]">{scoreText}</span>
          <span className="ml-1 text-score-sub [font:var(--score-unit-font)]">{outOf}</span>
        </span>
        <ScoreBars score={score} animate={animate} className="mb-1.5" />
      </span>
      <span className="flex flex-wrap items-baseline gap-x-3 border-t-2 border-score-fg pt-2.5">
        <span className="type-heading-2 text-score-fg">{grade}</span>
        {sub && <span className="type-body-sm text-score-sub">{sub}</span>}
      </span>
    </div>
  );
}

/** "8.4/10" with small bars, for list rows. */
export function ScoreChip({ score, scoreText, outOf, label }: Pick<MeterProps, "score" | "scoreText" | "outOf" | "label">) {
  return (
    <span role="img" aria-label={label} className="inline-flex shrink-0 items-end gap-1.5 tabular text-score-fg">
      <span className="[font:var(--score-font-sm)]">
        {scoreText}
        <span className="type-caption text-score-sub">{outOf}</span>
      </span>
      <ScoreBars score={score} size="sm" className="mb-1" />
    </span>
  );
}
