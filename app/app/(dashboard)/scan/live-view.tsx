"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui";
import { OBD } from "@/lib/config";
import { Elm327 } from "@/lib/obd/elm327";
import { formatReading } from "@/lib/obd/format";
import type { PidKey, Reading } from "@/lib/obd/pids";
import { readPids } from "@/lib/obd/scan";
import type { Strings } from "@/lib/strings";

/**
 * Polls the car's live PIDs one after another for as long as it's on screen. Leaving the view stops the
 * loop after the reading in flight, so the next command (scan again, clear) queues straight behind it.
 */
export function LiveView({ elm, keys, initial, t, onError }: { elm: Elm327; keys: PidKey[]; initial: Reading[]; t: Strings; onError: (e: unknown) => void }) {
  const [values, setValues] = useState<Map<PidKey, number>>(() => new Map(initial.map((r) => [r.key, r.value])));

  useEffect(() => {
    let running = true;
    void (async () => {
      try {
        while (running) {
          for (const key of keys) {
            if (!running) return;
            const [r] = await readPids(elm, [key]);
            if (r && running) setValues((prev) => new Map(prev).set(r.key, r.value));
          }
          await new Promise((resolve) => setTimeout(resolve, OBD.livePauseMs));
        }
      } catch (e) {
        if (running) onError(e);
      }
    })();
    return () => {
      running = false;
    };
  }, [elm, keys, onError]);

  if (keys.length === 0) {
    return (
      <Card tone="muted" className="type-body-sm text-text-muted">
        {t.obd.liveNone}
      </Card>
    );
  }

  return (
    <section aria-label={t.obd.liveTitle} className="flex flex-col gap-3">
      <p className="type-body-sm text-text-muted">{t.obd.liveHint}</p>
      {/* Two columns at 360px: label above, big mono reading below, so numbers are readable at arm's length. */}
      <ul className="grid grid-cols-2 gap-2" aria-live="off">
        {keys.map((key) => {
          const value = values.get(key);
          return (
            <li key={key} className="flex min-h-24 flex-col justify-between gap-2 rounded-lg bg-surface p-3 shadow-card">
              <span className="line-clamp-2 type-caption text-text-muted">{t.obd.pids[key]}</span>
              <span className="type-reading tabular">{value === undefined ? "-" : formatReading(t, { key, value })}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
