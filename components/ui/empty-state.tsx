import type { ReactNode } from "react";
import { Tracks } from "@/components/tracks";

/**
 * What a list or screen shows when there's nothing in it yet: what it is, why it's empty and the one
 * thing to do next, under a corner of the painted wall. `plain` drops the card for use inside another card.
 */
export function EmptyState({
  icon,
  title,
  body,
  children,
  plain,
  as: Heading = "h2",
}: {
  icon: ReactNode;
  title: string;
  body?: ReactNode;
  children?: ReactNode;
  plain?: boolean;
  as?: "h1" | "h2" | "h3";
}) {
  return (
    <div className={`flex flex-col items-center px-6 pt-6 pb-8 text-center ${plain ? "" : "rounded-lg bg-surface shadow-card"}`}>
      <div data-theme="lime" className="relative flex h-32 w-full max-w-xs items-start overflow-hidden rounded-md bg-bg text-text">
        <Tracks crop="panel" className="absolute inset-0 size-full" />
        <span className="relative m-3 flex size-10 items-center justify-center rounded-full bg-white">{icon}</span>
      </div>
      <Heading className="mt-6 type-heading-2">{title}</Heading>
      {body && <div className="mt-2 max-w-sm type-body text-text-muted">{body}</div>}
      {children && <div className="mt-6 flex w-full max-w-xs flex-col gap-2">{children}</div>}
    </div>
  );
}
