// Brand ScoreMeter (brand/reference/components/ScoreMeter.md): the grade word, the score out of 10 in the light
// display cut, and five level segments filled to the band. One look for a 2.0 and a 9.8, because the score is
// never coloured as a rating. Never stars.
// No hooks: renders on the server and inside client previews.
import type { ReactNode } from "react";
import { scoreBars } from "@/lib/score";

const SEGMENTS = [1, 2, 3, 4, 5];

// Each segment starts a little after the one before it.
const DELAY = ["", "[animation-delay:60ms]", "[animation-delay:120ms]", "[animation-delay:180ms]", "[animation-delay:240ms]"];

export function ScoreBars({ score, size = "lg", animate = false, className = "" }: { score: number; size?: "lg" | "sm"; /** Fill once on arrival (the report). */ animate?: boolean; className?: string }) {
  const filled = scoreBars(score);
  return (
    <span aria-hidden="true" className={`flex shrink-0 ${size === "lg" ? "w-full gap-[var(--score-bar-gap)]" : "gap-0.5"} ${className}`}>
      {SEGMENTS.map((n, i) => (
        <span key={n} className={`h-[var(--score-bar-height)] overflow-hidden rounded-full bg-score-bar ${size === "lg" ? "flex-1" : "w-2.5"}`}>
          {n <= filled && <span className={`block h-full rounded-full bg-score-bar-on ${animate ? `origin-left animate-bar-in ${DELAY[i]}` : ""}`} />}
        </span>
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
  /** One line of context by the grade, e.g. "2 amber flags, no red flags". */
  sub?: ReactNode;
  /** Spoken name: "Score 8.4 out of 10, very good". */
  label: string;
  /** Fill the segments once on arrival. Used on the report; skipped with reduced motion. */
  animate?: boolean;
  className?: string;
};

/** The grade and its context on the left, the number on the right, the segments under both. */
export function ScoreMeter({ score, scoreText, outOf, grade, sub, label, animate, className = "" }: MeterProps) {
  return (
    <div role="img" aria-label={label} className={`flex flex-col gap-4 text-text ${className}`}>
      <span className="flex items-end justify-between gap-[var(--score-gap)]">
        <span className="flex min-w-0 flex-col gap-0.5">
          {sub && <span className="type-body-sm text-score-sub">{sub}</span>}
          <span className="type-heading-2 text-score-fg">{grade}</span>
        </span>
        <span className="flex shrink-0 items-baseline tabular text-score-fg">
          <span className="-my-1.5 tracking-[-0.035em] [font:var(--score-font)]">{scoreText}</span>
          <span className="ml-1.5 text-score-sub [font:var(--score-unit-font)]">{outOf}</span>
        </span>
      </span>
      <ScoreBars score={score} animate={animate} />
    </div>
  );
}

/** "8.4/10" with small bars, for list rows. */
export function ScoreChip({ score, scoreText, outOf, label }: Pick<MeterProps, "score" | "scoreText" | "outOf" | "label">) {
  return (
    <span role="img" aria-label={label} className="inline-flex shrink-0 items-center gap-2 tabular text-score-fg">
      <span className="[font:var(--score-font-sm)]">
        {scoreText}
        <span className="type-caption text-score-sub">{outOf}</span>
      </span>
      <ScoreBars score={score} size="sm" />
    </span>
  );
}
