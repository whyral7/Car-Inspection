"use client";

import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { CheckIcon, ChevronDownIcon, PencilIcon, SearchIcon } from "@/components/icons";
import { useT } from "@/components/i18n-provider";
import { BottomSheet, FieldMessage, Label, inputClass } from "@/components/ui";
import { findMake, findModel, nameKey, searchMakes, searchModels, searchVariants, type CatalogueModel } from "@/lib/catalogue";

// Make, model and variant are picked from the India catalogue in a searchable sheet, or typed in
// when the car isn't listed. The value lives in an ordinary named <input>, so form posts, saved
// drafts and server errors work exactly as they do for a text field.

export type PickerKind = "make" | "model" | "variant";

type Props = {
  kind: PickerKind;
  label: string;
  name: string;
  defaultValue: string;
  placeholder: string;
  error?: string;
  hint?: ReactNode;
  /** Offers "No variant" in the list, for a field that may be left blank. */
  clearable?: boolean;
  required?: boolean;
  /** The current make and model, read from the form when the sheet opens. */
  context: () => { make: string; model: string };
  onPick: (value: string) => void;
};

/** A field that opens a list to choose from. Writes the choice into its input and fires `input`. */
export function PickerField({ kind, label, name, defaultValue, placeholder, error, hint, clearable, required, context, onPick }: Props) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = error ? `${name}-error` : undefined;
  const hintId = hint && !error ? `${name}-hint` : undefined;

  function show(input: HTMLInputElement) {
    setCurrent(input.value);
    setOpen(true);
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
      e.preventDefault();
      show(e.currentTarget);
    }
  }

  return (
    <div>
      <Label htmlFor={name}>
        {label}
      </Label>
      <span className="relative block">
        <input
          ref={inputRef}
          id={name}
          name={name}
          defaultValue={defaultValue}
          placeholder={placeholder}
          readOnly
          required={required}
          aria-haspopup="dialog"
          aria-invalid={Boolean(error)}
          aria-describedby={errorId ?? hintId}
          autoComplete="off"
          onClick={(e) => show(e.currentTarget)}
          onKeyDown={onKeyDown}
          className={`${inputClass} cursor-pointer pr-10`}
        />
        <ChevronDownIcon size={20} className="pointer-events-none absolute top-1/2 right-[var(--input-padding-x)] -translate-y-1/2 text-text-muted" />
      </span>
      {error ? <FieldMessage id={errorId} error={error} /> : hint ? <p id={hintId} className="mt-[var(--field-gap)] type-caption text-input-help">{hint}</p> : null}
      {open && (
        <PickerSheet
          kind={kind}
          current={current}
          clearable={Boolean(clearable)}
          context={context()}
          onClose={() => {
            setOpen(false);
            inputRef.current?.focus();
          }}
          onPick={(value) => {
            setOpen(false);
            onPick(value);
            inputRef.current?.focus();
          }}
          title={{ make: t.cars.picker.makeTitle, model: t.cars.picker.modelTitle, variant: t.cars.picker.variantTitle }[kind]}
        />
      )}
    </div>
  );
}

type Option = { value: string; caption?: string };

function PickerSheet({
  kind,
  title,
  current,
  clearable,
  context,
  onClose,
  onPick,
}: {
  kind: PickerKind;
  title: string;
  current: string;
  clearable: boolean;
  context: { make: string; model: string };
  onClose: () => void;
  onPick: (value: string) => void;
}) {
  const t = useT();
  const p = t.cars.picker;
  const [query, setQuery] = useState("");
  const typed = query.trim().replace(/\s+/g, " ").slice(0, 60);

  const make = findMake(context.make);
  const model = findModel(make, context.model);
  const years = (m: CatalogueModel) => p.years(m.from, m.to);

  let groups: { heading?: string; options: Option[] }[] = [];
  let note: string | null = null;
  if (kind === "make") {
    groups = [{ options: searchMakes(query).map((m) => ({ value: m.name })) }];
  } else if (kind === "model") {
    if (!context.make.trim()) note = p.makeFirst;
    else if (!make) note = p.noModels(context.make.trim());
    else {
      const { current: onSale, past } = searchModels(make, query);
      groups = [
        { heading: p.onSale, options: onSale.map((m) => ({ value: m.name, caption: years(m) })) },
        { heading: p.pastModels, options: past.map((m) => ({ value: m.name, caption: years(m) })) },
      ];
    }
  } else if (!model || model.variants.length === 0) {
    note = p.noVariants;
  } else {
    groups = [{ options: searchVariants(model, query).map((value) => ({ value })) }];
  }
  groups = groups.filter((g) => g.options.length > 0);

  const all = groups.flatMap((g) => g.options);
  const exact = typed ? all.find((o) => nameKey(o.value) === nameKey(typed)) : undefined;
  const offerTyped = typed && !exact;

  function submitSearch() {
    if (exact) onPick(exact.value);
    else if (all.length === 1 && typed) onPick(all[0].value);
    else if (typed) onPick(typed);
  }

  const searchLabel = { make: p.searchMake, model: p.searchModel, variant: p.searchVariant }[kind];
  const typedRow = offerTyped && (
    <li>
      <OptionButton onClick={() => onPick(typed)} leading={<PencilIcon size={18} className="text-text-muted" />} label={p.useTyped(typed)} />
    </li>
  );

  return (
    <BottomSheet open onClose={onClose} title={title} closeLabel={t.common.close}>
      {/* Not a <form>: the sheet sits inside the car form, and forms can't nest. */}
      <div role="search">
        <label htmlFor={`${kind}-search`} className="sr-only">
          {searchLabel}
        </label>
        <span className="relative block">
          <SearchIcon size={20} className="pointer-events-none absolute top-1/2 left-[var(--input-padding-x)] -translate-y-1/2 text-text-muted" />
          <input
            id={`${kind}-search`}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchLabel}
            autoComplete="off"
            autoCapitalize={kind === "variant" ? "characters" : "words"}
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
            maxLength={60}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              // Enter would submit the car form behind the sheet.
              e.preventDefault();
              submitSearch();
            }}
            className={`${inputClass} pl-11`}
          />
        </span>
      </div>

      {note && <p className="type-body-sm text-text-muted">{note}</p>}

      <div className="-mx-4 flex flex-col gap-4 sm:-mx-6">
        {all.length === 0 && typedRow && <ul>{typedRow}</ul>}
        {groups.map((g, i) => (
          <section key={g.heading ?? i} aria-label={g.heading}>
            {g.heading && <h3 className="px-4 pb-1 type-overline text-text-muted sm:px-6">{g.heading}</h3>}
            <ul className="divide-y divide-border">
              {g.options.map((o) => {
                const selected = nameKey(o.value) === nameKey(current);
                return (
                  <li key={o.value}>
                    <OptionButton
                      onClick={() => onPick(o.value)}
                      label={o.value}
                      caption={o.caption}
                      selected={selected}
                      trailing={selected ? <CheckIcon size={20} className="text-text" /> : null}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {all.length > 0 && typedRow && <ul>{typedRow}</ul>}
        {all.length === 0 && !typed && !note && <p className="px-4 type-body-sm text-text-muted sm:px-6">{p.noMatch}</p>}
        {clearable && current && (
          <ul>
            <li>
              <OptionButton onClick={() => onPick("")} label={p.clearVariant} />
            </li>
          </ul>
        )}
      </div>
    </BottomSheet>
  );
}

function OptionButton({ onClick, label, caption, leading, trailing, selected }: { onClick: () => void; label: string; caption?: string; leading?: ReactNode; trailing?: ReactNode; selected?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected || undefined}
      className={`flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left transition-colors hover:bg-surface-sunken active:bg-surface-sunken sm:px-6 ${selected ? "bg-accent-tint" : ""}`}
    >
      {leading}
      <span className="min-w-0 flex-1">
        <span className="block type-title-sm break-words">{label}</span>
        {caption && <span className="block type-caption text-text-muted">{caption}</span>}
      </span>
      {trailing}
    </button>
  );
}
