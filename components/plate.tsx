/** MH 12 AB 1234 (state, district, series, number), masked numbers included, or 22 BH 6517 A (Bharat series). */
const GROUPS = [/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})([\d•X*]{1,4})$/, /^(\d{2})(BH)([\d•X*]{4})([A-Z]{1,2})$/];

/**
 * A registration number as a number plate: black on white in both themes, like the one on the car, with
 * the groups spaced as they are on the road. The text itself stays unspaced, so it copies and searches as typed.
 * Kept on one line: a plate is at most ten characters, so it fits a phone even at 200% text.
 */
export function Plate({ reg, size = "md", className = "" }: { reg: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const sizes = {
    sm: "min-h-7 rounded-xs border-[1.5px] px-2 [font:var(--plate-font-sm)]",
    md: "min-h-9 rounded-sm border-2 px-2.5 [font:var(--plate-font-md)]",
    lg: "min-h-12 rounded-sm border-2 px-3.5 [font:var(--plate-font-lg)]",
  };
  const groups = GROUPS.map((g) => g.exec(reg)).find(Boolean)?.slice(1).filter(Boolean) ?? [reg];
  return (
    <span className={`inline-flex max-w-full items-center gap-[0.3em] border-plate-border bg-plate-bg tracking-[var(--tracking-plate)] whitespace-nowrap text-plate-fg ${sizes[size]} ${className}`}>
      {groups.map((group, i) => (
        <span key={i} className="-mr-[var(--tracking-plate)]">
          {group}
        </span>
      ))}
    </span>
  );
}
