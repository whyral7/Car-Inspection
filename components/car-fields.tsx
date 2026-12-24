"use client";

import { useRef, useState } from "react";
import type { CarFormValues } from "@/app/app/(dashboard)/cars/new/actions";
import { PickerField } from "@/components/car-picker";
import { Field, SelectField } from "@/components/ui";
import { useT } from "@/components/i18n-provider";
import { FUELS, TRANSMISSIONS } from "@/lib/cars";
import { findMake, findModel, impliedSpecs, nameKey, soldInYear } from "@/lib/catalogue";

type Control = HTMLInputElement | HTMLSelectElement;

/** Make, model, variant, fuel, transmission, year, owners and insurance: used by Add car and Edit car. */
export function CarFields({ values, errors }: { values: CarFormValues; errors: Partial<Record<keyof CarFormValues, string>> }) {
  const t = useT();
  const rootRef = useRef<HTMLDivElement>(null);
  // Fuel and gearbox the picker filled in, so a later pick can change them but never what was typed.
  const filled = useRef<Partial<Record<"fuel" | "transmission", string>>>({});
  const picker = t.cars.picker;
  /** A gentle check, never an error: catalogue years are approximate and imports exist. */
  const yearHintFor = (make: string, modelName: string, year: string) => {
    const model = findModel(findMake(make), modelName);
    if (!model || !/^\d{4}$/.test(year) || soldInYear(model, Number(year))) return null;
    return picker.yearOutside(model.name, picker.years(model.from, model.to));
  };
  // The edit form opens with a saved car: say so straight away if its year looks off.
  const [yearHint, setYearHint] = useState(() => yearHintFor(values.make, values.model, values.year));
  const fuelOptions = FUELS.map((value) => ({ value, label: t.cars.fuels[value] }));
  const transmissionOptions = TRANSMISSIONS.map((value) => ({ value, label: t.cars.transmissions[value] }));

  function control(name: keyof CarFormValues): Control | null {
    const el = rootRef.current?.closest("form")?.elements.namedItem(name);
    return el instanceof HTMLInputElement || el instanceof HTMLSelectElement ? el : null;
  }
  const read = (name: keyof CarFormValues) => control(name)?.value ?? "";

  /** Sets a field and fires the events a person's typing would, so drafts save and errors clear. */
  function write(name: keyof CarFormValues, value: string) {
    const el = control(name);
    if (!el || el.value === value) return;
    el.value = value;
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function fillSpecs(specs: { fuel: string | null; transmission: string | null }) {
    for (const name of ["fuel", "transmission"] as const) {
      const now = read(name);
      const mine = filled.current[name];
      if (now && now !== mine) continue; // Chosen by the person: leave it.
      const next = specs[name] ?? "";
      if (!next && !mine) continue;
      write(name, next);
      filled.current[name] = next || undefined;
    }
  }

  const checkYear = () => setYearHint(yearHintFor(read("make"), read("model"), read("year")));

  const context = () => ({ make: read("make"), model: read("model") });

  return (
    <div ref={rootRef} className="contents">
      <PickerField
        kind="make"
        label={t.cars.make}
        name="make"
        defaultValue={values.make}
        placeholder={t.cars.makePlaceholder}
        error={errors.make}
        required
        context={context}
        onPick={(make) => {
          if (nameKey(make) !== nameKey(read("make"))) {
            write("model", "");
            write("variant", "");
            fillSpecs({ fuel: null, transmission: null });
          }
          write("make", make);
          checkYear();
        }}
      />
      <PickerField
        kind="model"
        label={t.cars.model}
        name="model"
        defaultValue={values.model}
        placeholder={t.cars.modelPlaceholder}
        error={errors.model}
        required
        context={context}
        onPick={(model) => {
          if (nameKey(model) !== nameKey(read("model"))) write("variant", "");
          write("model", model);
          fillSpecs(impliedSpecs(findModel(findMake(read("make")), model)));
          checkYear();
        }}
      />
      <PickerField
        kind="variant"
        label={t.cars.variant}
        name="variant"
        defaultValue={values.variant}
        placeholder={t.cars.variantPlaceholder}
        error={errors.variant}
        clearable
        context={context}
        onPick={(variant) => {
          write("variant", variant);
          fillSpecs(impliedSpecs(findModel(findMake(read("make")), read("model")), variant));
        }}
      />
      <div className="grid grid-cols-1 gap-6 min-[360px]:grid-cols-2 min-[360px]:gap-4">
        <SelectField label={t.cars.fuel} name="fuel" options={fuelOptions} placeholder={t.cars.choose} defaultValue={values.fuel} error={errors.fuel} />
        <SelectField label={t.cars.transmission} name="transmission" options={transmissionOptions} placeholder={t.cars.choose} defaultValue={values.transmission} error={errors.transmission} />
      </div>
      <div className="flex flex-col gap-2">
        <div className="grid grid-cols-2 gap-4">
          {/* Text with a number keypad: type="number" adds spinners on desktop and accepts "e". */}
          <Field label={t.cars.year} name="year" inputMode="numeric" pattern="[0-9]*" maxLength={4} autoComplete="off" defaultValue={values.year} placeholder="2019" error={errors.year} onBlur={checkYear} onChange={() => yearHint && checkYear()} required />
          <Field label={t.cars.owners} name="owners" inputMode="numeric" pattern="[0-9]*" maxLength={2} autoComplete="off" defaultValue={values.owners} placeholder="1" error={errors.owners} />
        </div>
        {yearHint && !errors.year && (
          <p role="status" className="rounded-md bg-surface-sunken px-4 py-3 type-body-sm text-text">
            {yearHint}
          </p>
        )}
      </div>
      <Field label={t.cars.insurance} name="insurance_valid_upto" type="date" defaultValue={values.insurance_valid_upto} error={errors.insurance_valid_upto} />
    </div>
  );
}

/** Reads the CarFields inputs from a submitted form. */
export function carFormValues(form: FormData): CarFormValues {
  const get = (k: keyof CarFormValues) => String(form.get(k) ?? "");
  return {
    make: get("make"),
    model: get("model"),
    variant: get("variant"),
    fuel: get("fuel"),
    transmission: get("transmission"),
    year: get("year"),
    owners: get("owners"),
    insurance_valid_upto: get("insurance_valid_upto"),
  };
}
