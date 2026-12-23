// Lookups over the India car catalogue: the pickers, RC clean-up and fuel/gearbox hints use these.
import type { Fuel, Transmission } from "@/lib/cars";
import { CATALOGUE, type CatalogueMake, type CatalogueModel } from "./india";

export { CATALOGUE, type Body, type CatalogueMake, type CatalogueModel } from "./india";

/** Upper-case words and numbers only: "Wagon-R VXI+" becomes ["WAGON", "R", "VXI", "PLUS"]. */
export function tokens(raw: string): string[] {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/\+/g, " PLUS ")
    .replace(/&/g, " AND ")
    .split(/[^A-Z0-9.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);
}

/** A compact key for comparing names: "Wagon-R" and "WAGONR" both become "WAGONR". */
export function nameKey(raw: string) {
  return tokens(raw).join("");
}

function keysOf(item: { name: string; aliases?: readonly string[] }) {
  return [item.name, ...(item.aliases ?? [])].map(nameKey);
}

export function findMake(raw: string | null | undefined): CatalogueMake | null {
  if (!raw?.trim()) return null;
  const key = nameKey(raw);
  return CATALOGUE.find((make) => keysOf(make).includes(key)) ?? null;
}

/**
 * Makes named anywhere in an RC's maker text, in the order they appear. Usually one
 * ("MARUTI SUZUKI INDIA LTD"), but joint makers name two ("SKODA AUTO VOLKSWAGEN INDIA PVT LTD").
 */
export function makesInText(raw: string | null | undefined): CatalogueMake[] {
  if (!raw?.trim()) return [];
  const words = tokens(raw);
  const found: { make: CatalogueMake; at: number }[] = [];
  for (const make of CATALOGUE) {
    let at = -1;
    for (const name of [make.name, ...make.aliases]) {
      const nameWords = tokens(name);
      for (let i = 0; i + nameWords.length <= words.length; i++) {
        if (nameWords.every((w, j) => words[i + j] === w) && (at === -1 || i < at)) at = i;
      }
    }
    if (at !== -1) found.push({ make, at });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.make);
}

/** The catalogue's make, model and variant for an RC's maker and model text, or null. */
export function matchRc(makerRaw: string | null | undefined, modelRaw: string | null | undefined) {
  for (const make of makesInText(makerRaw)) {
    const split = splitRcModel(make, modelRaw);
    if (split) return { make, ...split };
  }
  return null;
}

export function findModel(make: CatalogueMake | null, raw: string | null | undefined): CatalogueModel | null {
  if (!make || !raw?.trim()) return null;
  const key = nameKey(raw);
  return make.models.find((model) => keysOf(model).includes(key)) ?? null;
}

/** The catalogue's spelling of a variant ("zxi+" becomes "ZXI Plus"), or null if it isn't listed. */
export function findVariant(model: CatalogueModel | null, raw: string | null | undefined): string | null {
  if (!model || !raw?.trim()) return null;
  const key = nameKey(raw);
  return model.variants.find((v) => nameKey(v) === key) ?? null;
}

/** Makes in catalogue order (most common first), filtered by what the person typed. */
export function searchMakes(query: string): CatalogueMake[] {
  return filterByName(CATALOGUE, query);
}

/** A make's models: on sale now first, then older ones, each alphabetical; filtered by the search. */
export function searchModels(make: CatalogueMake, query: string): { current: CatalogueModel[]; past: CatalogueModel[] } {
  const found = filterByName(make.models, query);
  const byName = (a: CatalogueModel, b: CatalogueModel) => a.name.localeCompare(b.name, "en", { numeric: true });
  return {
    current: found.filter((m) => m.to === null).sort(byName),
    past: found.filter((m) => m.to !== null).sort(byName),
  };
}

export function searchVariants(model: CatalogueModel, query: string): string[] {
  const q = nameKey(query);
  return model.variants.filter((v) => nameKey(v).includes(q));
}

function filterByName<T extends { name: string; aliases?: readonly string[] }>(items: readonly T[], query: string): T[] {
  const q = nameKey(query);
  if (!q) return [...items];
  // Names that start with the search come first, then names that only contain it.
  const starts = items.filter((i) => keysOf(i).some((k) => k.startsWith(q)));
  const contains = items.filter((i) => !starts.includes(i) && keysOf(i).some((k) => k.includes(q)));
  return [...starts, ...contains];
}

/** Whether the catalogue thinks this model was on sale in that year (1 year of slack each side). */
export function soldInYear(model: CatalogueModel, year: number, now = new Date()) {
  return year >= model.from - 1 && year <= (model.to ?? now.getFullYear() + 1) + 1;
}

/** Fuel and gearbox to fill in when the model (or the variant's name) leaves only one choice. */
export function impliedSpecs(model: CatalogueModel | null, variant?: string | null): { fuel: Fuel | null; transmission: Transmission | null } {
  const words = variant ? tokens(variant) : [];
  const fromVariantGearbox = words.some((w) => ["AMT", "AT", "CVT", "DCT", "DSG", "IVT", "TC", "AUTO", "AUTOMATIC"].includes(w))
    ? "automatic"
    : words.includes("MT")
      ? "manual"
      : null;
  const fromVariantFuel = words.includes("CNG") ? "petrol_cng" : null;
  return {
    fuel: fromVariantFuel ?? (model?.fuels.length === 1 ? model.fuels[0] : null),
    transmission: fromVariantGearbox ?? (model?.transmissions.length === 1 ? model.transmissions[0] : null),
  };
}

// Words RCs put before the model name.
const LEADING_NOISE = new Set(["NEW", "ALL", "THE", "NEXT", "GEN"]);

/**
 * Splits the RC's "maker model" text ("NEW SWIFT DZIRE VDI", "WAGON R VXI AMT") into the
 * catalogue's model and variant. Returns null when no catalogue model matches the start of it.
 */
export function splitRcModel(make: CatalogueMake | null, raw: string | null | undefined): { model: CatalogueModel; variant: string | null } | null {
  if (!make || !raw?.trim()) return null;
  let words = tokens(raw);

  // Drop the make's name if it's repeated ("MARUTI SWIFT VXI") and words like "NEW".
  for (const key of keysOf(make).map((k) => tokens(k)).sort((a, b) => b.length - a.length)) {
    if (key.length && key.every((w, i) => words[i] === w)) {
      words = words.slice(key.length);
      break;
    }
  }
  while (words.length > 1 && LEADING_NOISE.has(words[0])) words = words.slice(1);

  // Longest model name (in words) that the RC text starts with, so "SWIFT DZIRE" beats "SWIFT".
  let best: { model: CatalogueModel; used: number } | null = null;
  for (const model of make.models) {
    for (const name of [model.name, ...(model.aliases ?? [])]) {
      const nameWords = tokens(name);
      const used = matchPrefix(words, nameWords);
      if (used && (!best || used > best.used)) best = { model, used };
    }
  }
  if (!best) return null;

  const rest = words.slice(best.used);
  return { model: best.model, variant: pickVariant(best.model, rest) };
}

/** How many of `words` the name covers from the start, allowing "WAGONR" for "WAGON R". 0 if none. */
function matchPrefix(words: string[], nameWords: string[]): number {
  const joined = nameWords.join("");
  let acc = "";
  for (let i = 0; i < words.length; i++) {
    acc += words[i];
    if (acc === joined) return i + 1;
    if (!joined.startsWith(acc)) return 0;
  }
  return 0;
}

/** The longest listed variant found in what's left of the RC text, else that text as written. */
function pickVariant(model: CatalogueModel, rest: string[]): string | null {
  if (rest.length === 0) return null;
  let best: { variant: string; len: number } | null = null;
  for (const variant of model.variants) {
    const v = tokens(variant);
    for (let i = 0; i + v.length <= rest.length; i++) {
      if (v.every((w, j) => rest[i + j] === w) && (!best || v.length > best.len)) best = { variant, len: v.length };
    }
  }
  if (best) return best.variant;
  const text = rest.join(" ");
  return text.length <= 60 ? text : null;
}
