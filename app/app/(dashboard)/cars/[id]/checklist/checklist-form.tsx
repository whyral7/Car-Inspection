"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useOnline } from "@/components/connection-banner";
import { useT } from "@/components/i18n-provider";
import { ArrowRightIcon, CheckIcon, ChevronDownIcon, CloudUploadIcon, HelpIcon, PencilIcon, PlusIcon } from "@/components/icons";
import { RememberStep } from "@/components/remember-step";
import { Badge, Button, Card, ConfirmSheet, FormError, ProgressBar, Segmented, StepHeader, StickyBar, TextAreaField, TextButton, useToast, type BadgeTone, type SegmentOption } from "@/components/ui";
import { CHECKLIST_GROUPS, CHECKLIST_KEYS, checklistProgress, hasNote, isMustAnswer, missingNotes, needsNote, usuallyNotApplicable, type ChecklistKey, type NotApplicableReason } from "@/lib/checklist";
import { FINDING_LIMITS } from "@/lib/findings";
import { checklistOutbox } from "@/lib/outbox";
import type { Strings } from "@/lib/strings";
import type { ChecklistResult } from "@/lib/supabase/database.types";
import { finishInspection, saveChecklistItem, saveChecklistItems } from "./actions";

// Every answer is written to the phone's outbox first, then sent. Failed sends (no signal) are
// retried when the connection comes back and every RETRY_MS while online, so nothing is lost and
// nobody has to hunt for red "not saved" items before finishing.

type SaveState = "idle" | "saving" | "saved" | "waiting" | "error";
type Item = {
  result: ChecklistResult | null;
  note: string;
  noteOpen: boolean;
  helpOpen: boolean;
  save: SaveState;
};
type Items = Record<ChecklistKey, Item>;

const RETRY_MS = 15_000;
/** A note is saved this long after the last keystroke (and on leaving the box). */
const NOTE_SAVE_MS = 1_200;

// Answers are tinted, not filled, so the one solid colour on screen stays the teal next action.
const resultOptions = (t: Strings): readonly SegmentOption<ChecklistResult>[] => [
  { value: "ok", label: t.checklist.results.ok, verdict: "pass" },
  { value: "attention", label: t.checklist.results.attention, verdict: "attention" },
  { value: "fail", label: t.checklist.results.fail, verdict: "fail" },
  { value: "na", label: t.checklist.results.na, verdict: "na" },
];

const resultTone: Record<ChecklistResult, BadgeTone> = { ok: "success", attention: "warning", fail: "danger", na: "neutral" };

type Props = {
  carId: string;
  regNumber: string;
  carTitle: string;
  finished: boolean;
  /** The car's fuel, for items that don't apply to electric cars. */
  fuel: string | null;
  initial: Partial<Record<ChecklistKey, { result: ChecklistResult; note: string }>>;
};

export function ChecklistForm({ carId, regNumber, carTitle, finished, fuel, initial }: Props) {
  const t = useT();
  const router = useRouter();
  const online = useOnline();
  const toast = useToast();
  const naReasons = usuallyNotApplicable({ fuel });
  const [items, setItems] = useState<Items>(() => {
    const entries = CHECKLIST_KEYS.map((key) => {
      const saved = initial[key];
      return [key, { result: saved?.result ?? null, note: saved?.note ?? "", noteOpen: Boolean(saved?.note), helpOpen: false, save: "idle" } satisfies Item];
    });
    return Object.fromEntries(entries) as Items;
  });
  // The latest values, read by queued saves, and one save chain per item so taps land in order.
  const itemsRef = useRef(items);
  const chains = useRef(new Map<ChecklistKey, Promise<void>>());
  const [finishing, setFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);
  const [confirmRest, setConfirmRest] = useState(false);
  // The item being worked on stays open; other answered items fold to one line.
  const [active, setActive] = useState<ChecklistKey | null>(() => CHECKLIST_KEYS.find((k) => !initial[k]) ?? null);

  const update = useCallback((key: ChecklistKey, patch: Partial<Item>) => {
    itemsRef.current = { ...itemsRef.current, [key]: { ...itemsRef.current[key], ...patch } };
    setItems(itemsRef.current);
  }, []);

  const persist = useCallback(
    (key: ChecklistKey) => {
      const previous = chains.current.get(key) ?? Promise.resolve();
      const next = previous.then(async () => {
        const { result, note } = itemsRef.current[key];
        if (!result) return;
        const value = { item_key: key, result, note: note.trim() || null };
        await checklistOutbox.put({ carId, itemKey: key, result, note: value.note });
        if (!navigator.onLine) {
          update(key, { save: "waiting" });
          return;
        }
        update(key, { save: "saving" });
        try {
          const res = await saveChecklistItem(carId, value);
          if (!res.ok) throw new Error(res.error);
          // Only clear the outbox if nothing newer was chosen while this was sending.
          const now = itemsRef.current[key];
          if (now.result === result && (now.note.trim() || null) === value.note) await checklistOutbox.remove(carId, key);
          update(key, { save: "saved" });
        } catch {
          update(key, { save: navigator.onLine ? "error" : "waiting" });
        }
      });
      chains.current.set(key, next);
      return next;
    },
    [carId, update],
  );

  const resendUnsaved = useCallback(() => {
    for (const key of CHECKLIST_KEYS) {
      const s = itemsRef.current[key].save;
      if (s === "waiting" || s === "error") void persist(key);
    }
  }, [persist]);

  // Answers left on the phone by an earlier visit win over the server's older copy; send them now.
  useEffect(() => {
    let cancelled = false;
    void checklistOutbox.list(carId).then((entries) => {
      if (cancelled) return;
      for (const e of entries) {
        if (!(CHECKLIST_KEYS as readonly string[]).includes(e.itemKey)) continue;
        const key = e.itemKey as ChecklistKey;
        update(key, { result: e.result, note: e.note ?? "", noteOpen: Boolean(e.note), save: "waiting" });
        void persist(key);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [carId, persist, update]);

  useEffect(() => {
    window.addEventListener("online", resendUnsaved);
    const timer = setInterval(() => navigator.onLine && resendUnsaved(), RETRY_MS);
    return () => {
      window.removeEventListener("online", resendUnsaved);
      clearInterval(timer);
    };
  }, [resendUnsaved]);

  // Back on a half-done checklist: start at the first unanswered item.
  useEffect(() => {
    const answered = CHECKLIST_KEYS.filter((k) => initial[k]);
    const first = CHECKLIST_KEYS.find((k) => !initial[k]);
    if (answered.length > 0 && first) document.getElementById(`item-${first}`)?.scrollIntoView({ block: "start" });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arrival
  }, []);

  const noteTimers = useRef(new Map<ChecklistKey, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const timers = noteTimers.current;
    return () => timers.forEach((timer) => clearTimeout(timer));
  }, []);

  function changeNote(key: ChecklistKey, note: string) {
    update(key, { note });
    clearTimeout(noteTimers.current.get(key));
    noteTimers.current.set(key, setTimeout(() => void persist(key), NOTE_SAVE_MS));
  }

  /** Jumps to an item and opens it, focusing its first answer so keyboard users land there too. */
  function goTo(key: ChecklistKey) {
    setActive(key);
    requestAnimationFrame(() => {
      const el = document.getElementById(`item-${key}`);
      el?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      el?.querySelector<HTMLElement>("[role=radio]")?.focus({ preventScroll: true });
    });
  }

  /** Opens an item's note box and puts the cursor in it. */
  function goToNote(key: ChecklistKey) {
    setActive(key);
    update(key, { noteOpen: true });
    requestAnimationFrame(() => {
      const el = document.getElementById(`item-${key}`);
      el?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      el?.querySelector<HTMLElement>("textarea")?.focus({ preventScroll: true });
    });
  }

  function choose(key: ChecklistKey, result: ChecklistResult) {
    setActive(key);
    // Attention and Fail need a note, so their note box opens straight away.
    const openNote = needsNote(result) ? { noteOpen: true } : {};
    update(key, { result, ...openNote });
    void persist(key);
  }

  async function markRestOk() {
    setConfirmRest(false);
    const rest = CHECKLIST_KEYS.filter((k) => !itemsRef.current[k].result && !isMustAnswer(k) && !naReasons[k]);
    if (rest.length === 0) return;
    for (const key of rest) {
      update(key, { result: "ok", save: "saving" });
      await checklistOutbox.put({ carId, itemKey: key, result: "ok", note: null });
    }
    try {
      if (!navigator.onLine) throw new Error("offline");
      const res = await saveChecklistItems(
        carId,
        rest.map((key) => ({ item_key: key, result: "ok", note: null })),
      );
      if (!res.ok) throw new Error(res.error);
      for (const key of rest) {
        await checklistOutbox.remove(carId, key);
        update(key, { save: "saved" });
      }
    } catch {
      for (const key of rest) update(key, { save: navigator.onLine ? "error" : "waiting" });
    }
  }

  async function onFinish() {
    setFinishError(null);
    if (!navigator.onLine) {
      setFinishError(t.checklist.finishOffline);
      return;
    }
    setFinishing(true);
    try {
      resendUnsaved();
      await Promise.all(chains.current.values());
      if (CHECKLIST_KEYS.some((k) => ["error", "waiting"].includes(itemsRef.current[k].save))) throw new Error("unsaved");
      const res = await finishInspection(carId);
      if (!res.ok) {
        setFinishError(res.error);
        return;
      }
      if (!finished) toast.show({ tone: "success", message: t.checklist.finished });
      router.push(`/app/cars/${carId}/report`);
      router.refresh();
    } catch {
      setFinishError(navigator.onLine ? t.checklist.saveFailed : t.common.offline);
    } finally {
      setFinishing(false);
    }
  }

  const progress = checklistProgress(CHECKLIST_KEYS.filter((k) => items[k].result));
  const remaining = progress.total - progress.done;
  const waiting = CHECKLIST_KEYS.filter((k) => items[k].save === "waiting").length;
  const label = t.checklist.progress(progress.done, progress.total);
  const nextKey = CHECKLIST_KEYS.find((k) => !items[k].result) ?? null;
  // Every Attention and Fail needs a note before finishing; the bottom bar walks through them.
  const noNote = missingNotes(CHECKLIST_KEYS.map((k) => ({ item_key: k, result: items[k].result, note: items[k].note })));
  const ready = progress.complete && noNote.length === 0;
  // What "Mark the rest OK" would answer: never the safety and legal checks, nor items that don't apply to this car.
  const restEligible = CHECKLIST_KEYS.filter((k) => !items[k].result && !isMustAnswer(k) && !naReasons[k]);

  const stepLabels = [t.car.stepPhotos, t.car.stepFindings, t.car.stepChecklist, t.car.stepReport];
  return (
    <div className="flex flex-1 flex-col gap-6">
      <RememberStep carId={carId} step="checklist" />
      <StepHeader
        step={3}
        labels={stepLabels}
        stepLabel={t.common.stepOf(3, 4)}
        back={{ href: `/app/cars/${carId}`, label: t.checklist.backToCar }}
        title={t.checklist.title}
        meta={
          <>
            <span className="type-code-strong tracking-[var(--tracking-wide)] text-text">{regNumber}</span>
            {carTitle && ` · ${carTitle}`}
          </>
        }
        description={
          <>
            {t.checklist.subtitle} <span className="block pt-1">{t.checklist.legend}</span>
          </>
        }
      />

      <Card className="flex flex-col gap-4" aria-label={label}>
        <p className="type-heading-1 tabular">{label}</p>
        <ProgressBar value={progress.done} max={progress.total} label={label} />
      </Card>

      {waiting > 0 && (
        <p role="status" className="flex animate-rise-in items-start gap-2 rounded-md bg-accent-tint px-4 py-3 type-body-sm text-text">
          <CloudUploadIcon size={18} className="mt-px text-accent" />
          {t.checklist.waitingCount(waiting)}
        </p>
      )}

      {CHECKLIST_GROUPS.map((group) => {
        const groupDone = group.items.filter((k) => items[k].result).length;
        return (
          <section key={group.key} aria-labelledby={`group-${group.key}`} className="flex flex-col gap-2">
            <div className="flex items-baseline justify-between gap-4 px-1">
              <h2 id={`group-${group.key}`} className="type-heading-2">
                {t.checklist.groups[group.key]}
              </h2>
              <span className={`tabular ${groupDone === group.items.length ? "type-label text-text" : "type-body-sm text-text-muted"}`}>
                {groupDone}/{group.items.length}
              </span>
            </div>
            <ul className="divide-y divide-border overflow-hidden rounded-lg bg-surface shadow-card">
              {group.items.map((key) => {
                const item = items[key];
                const folded = Boolean(item.result) && active !== key;
                return (
                  <li key={key} id={`item-${key}`} className={`scroll-mt-24 ${folded ? "" : "px-4 py-4 sm:px-6"}`}>
                    {folded ? (
                      <FoldedRow itemKey={key} item={item} onOpen={() => setActive(key)} onRetry={() => void persist(key)} />
                    ) : (
                      <ChecklistRow
                        itemKey={key}
                        item={item}
                        naReason={naReasons[key]}
                        onChoose={(r) => choose(key, r)}
                        onNoteChange={(note) => changeNote(key, note)}
                        onNoteBlur={() => {
                          clearTimeout(noteTimers.current.get(key));
                          void persist(key);
                        }}
                        onOpenNote={() => update(key, { noteOpen: true })}
                        onToggleHelp={() => update(key, { helpOpen: !item.helpOpen })}
                        onRetry={() => void persist(key)}
                      />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      {!progress.complete && progress.done > 0 && restEligible.length > 0 && (
        <div className="flex flex-col items-center gap-1 text-center">
          <TextButton tone="muted" onClick={() => setConfirmRest(true)}>
            <CheckIcon size={16} />
            {t.checklist.markRestOk(restEligible.length)}
          </TextButton>
          <p className="max-w-sm type-caption text-text-subtle">{t.checklist.markRestHint}</p>
        </div>
      )}

      <ConfirmSheet
        open={confirmRest}
        onClose={() => setConfirmRest(false)}
        title={t.checklist.markRestOk(restEligible.length)}
        description={
          <>
            <span className="block">{t.checklist.markRestConfirm(restEligible.length)}</span>
            <span className="mt-2 block type-title-sm text-text">{restEligible.map((k) => t.checklist.items[k].label).join(", ")}</span>
          </>
        }
        confirmLabel={t.checklist.markRestYes}
        cancelLabel={t.common.cancel}
        closeLabel={t.common.close}
        variant="primary"
        errorFallback={t.checklist.saveFailed}
        onConfirm={() => void markRestOk()}
      />

      <StickyBar>
        <p aria-live="polite" className={`flex items-center justify-center gap-2 text-center ${ready ? "type-label text-text" : "type-body-sm text-text-muted"}`}>
          {ready && <CheckIcon size={16} />}
          {ready ? (finished ? t.checklist.finished : t.checklist.allDone) : progress.complete ? t.checklist.notesNeeded(noNote.length) : t.checklist.finishHint(remaining)}
        </p>
        <FormError message={finishError ?? (!online && ready ? t.checklist.finishOffline : null)} />
        {ready ? (
          <Button onClick={() => void onFinish()} loading={finishing} disabled={!online}>
            {finished ? t.checklist.backToCarDone : t.checklist.finish}
            <ArrowRightIcon size={20} />
          </Button>
        ) : progress.complete ? (
          <Button onClick={() => goToNote(noNote[0])}>
            {t.checklist.addNoteTo(t.checklist.items[noNote[0]].label)}
            <ArrowRightIcon size={20} />
          </Button>
        ) : (
          nextKey && (
            <Button onClick={() => goTo(nextKey)}>
              {t.checklist.next(t.checklist.items[nextKey].label)}
              <ArrowRightIcon size={20} />
            </Button>
          )
        )}
      </StickyBar>
    </div>
  );
}

/** An answered item, folded to one line: what was checked and the answer. Tap to change it. */
function FoldedRow({ itemKey, item, onOpen, onRetry }: { itemKey: ChecklistKey; item: Item; onOpen: () => void; onRetry: () => void }) {
  const t = useT();
  const { label } = t.checklist.items[itemKey];
  const result = item.result!;
  return (
    <div className="flex items-center gap-2 pr-2">
      <button
        type="button"
        onClick={onOpen}
        aria-expanded={false}
        aria-label={`${label}: ${t.checklist.results[result]}.${needsNote(result) && !hasNote(item.note) ? ` ${t.checklist.noteNeeded}.` : ""} ${t.checklist.change}`}
        className="flex min-h-14 min-w-0 flex-1 items-center gap-4 py-2 pl-4 text-left transition-colors hover:bg-bg sm:pl-6"
      >
        <span className="min-w-0 flex-1">
          <span className="block type-title-sm break-words">{label}</span>
          {needsNote(result) && !hasNote(item.note) ? (
            <span className="flex items-center gap-1 type-caption-strong text-check-evidence">
              <PencilIcon size={14} />
              {t.checklist.noteNeeded}
            </span>
          ) : (
            item.note.trim() && <span className="block truncate type-body-sm text-text-muted">{item.note}</span>
          )}
        </span>
        <Badge tone={resultTone[result]}>{t.checklist.results[result]}</Badge>
        <ChevronDownIcon size={18} className="shrink-0 text-text-subtle" />
      </button>
      {(item.save === "error" || item.save === "waiting") && <SaveState state={item.save} onRetry={onRetry} />}
    </div>
  );
}

function ChecklistRow({
  itemKey,
  item,
  naReason,
  onChoose,
  onNoteChange,
  onNoteBlur,
  onOpenNote,
  onToggleHelp,
  onRetry,
}: {
  itemKey: ChecklistKey;
  item: Item;
  naReason?: NotApplicableReason;
  onChoose: (r: ChecklistResult) => void;
  onNoteChange: (note: string) => void;
  onNoteBlur: () => void;
  onOpenNote: () => void;
  onToggleHelp: () => void;
  onRetry: () => void;
}) {
  const t = useT();
  const { label, hint, how } = t.checklist.items[itemKey];
  const helpId = `how-${itemKey}`;
  return (
    <div className="flex flex-col gap-[var(--check-gap)]">
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <p className="[font:var(--check-name-font)]">{label}</p>
          <p className="type-caption text-check-hint">{hint}</p>
          {naReason && !item.result && <p className="type-caption-strong text-text">{t.checklist.usuallyNa[naReason]}</p>}
        </div>
        <div className="-mt-2.5 -mr-2 flex shrink-0 items-center gap-1">
          <SaveState state={item.save} onRetry={onRetry} />
          {/* "How to check" is one tap away on every item without taking a row of its own. */}
          <button
            type="button"
            onClick={onToggleHelp}
            aria-expanded={item.helpOpen}
            aria-controls={helpId}
            aria-label={`${t.checklist.howToCheck}: ${label}`}
            className={`flex size-11 items-center justify-center rounded-md transition-colors hover:bg-surface-sunken ${item.helpOpen ? "bg-accent-tint text-text" : "text-text-muted"}`}
          >
            <HelpIcon size={20} />
          </button>
        </div>
      </div>
      {item.helpOpen && (
        <p id={helpId} className="animate-rise-in rounded-md bg-accent-tint p-4 type-body-sm text-text">
          {how}
        </p>
      )}
      <Segmented label={label} options={resultOptions(t)} value={item.result} onChange={onChoose} />
      {/* A note is offered once there is a rating to explain; Attention and Fail open it straight away. */}
      {item.result && !item.noteOpen && (
        <TextButton onClick={onOpenNote} className="-my-2 self-start">
          <PlusIcon size={16} />
          {t.checklist.addNote}
        </TextButton>
      )}
      {item.noteOpen && (
        <TextAreaField
          label={needsNote(item.result) ? t.checklist.noteLabelNeeded : t.checklist.noteLabel}
          name={`note-${itemKey}`}
          value={item.note}
          onChange={(e) => onNoteChange(e.target.value)}
          onBlur={onNoteBlur}
          placeholder={t.checklist.notePlaceholder}
          maxLength={FINDING_LIMITS.noteChars}
        />
      )}
      {needsNote(item.result) && !hasNote(item.note) && (
        // The brand's evidence line: a rating below Pass should say what was found.
        <p className="-mt-1 flex items-center gap-2 type-caption-strong text-check-evidence">
          <PencilIcon size={16} />
          {t.checklist.evidence}
        </p>
      )}
    </div>
  );
}

function SaveState({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  const t = useT();
  if (state === "saving") return <span className="shrink-0 type-caption text-text-muted">{t.checklist.saving}</span>;
  if (state === "saved")
    return (
      <span className="inline-flex shrink-0 animate-fade-in items-center gap-1 type-caption-strong text-text-muted">
        <CheckIcon size={14} />
        {t.checklist.saved}
      </span>
    );
  if (state === "waiting")
    return (
      <span className="inline-flex shrink-0 items-center gap-1 type-caption-strong text-text-muted">
        <CloudUploadIcon size={14} />
        {t.checklist.waiting}
      </span>
    );
  if (state === "error")
    return (
      <button type="button" onClick={onRetry} className="min-h-11 shrink-0 text-right type-caption-strong text-fail">
        {t.checklist.saveFailed}
      </button>
    );
  return null;
}
