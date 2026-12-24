// Does an OBD2 scan belong to the car it is being added to? The car's computer gives its VIN; the RC lookup
// may give the chassis number, which on modern cars is the same 17 characters. Only the owner is ever told
// about a mismatch, and neither number leaves the server.
import { isFromRc } from "@/lib/rc/source";

/** Characters VINs never use, which people type for the digit they look like. */
const plain = (s: string) => s.toUpperCase().replace(/[OQ]/g, "0").replace(/I/g, "1");

/** The chassis number in a saved RC response, whatever the provider calls it ("vehicle_chasi_number", "chassis_no"). */
export function rcChassisNumber(rcRaw: unknown): string | null {
  if (!isFromRc(rcRaw)) return null;
  for (const [key, value] of Object.entries(rcRaw as Record<string, unknown>)) {
    if (/chass?is?/i.test(key) && typeof value === "string" && value.trim()) return value.replace(/[\s-]/g, "").toUpperCase();
  }
  return null;
}

/**
 * True only when the two numbers clearly differ. Providers often mask part of the chassis number
 * ("MA3••••••••12345", or a run of X), so only the characters shown are compared, and at least 5 are needed.
 * Older chassis numbers that aren't 17 characters can't be compared, so they never raise a warning.
 */
export function vinMismatch(vin: string | null, rcRaw: unknown): boolean {
  const chassis = rcChassisNumber(rcRaw);
  if (!vin || !chassis || chassis.length !== vin.length) return false;
  const shown = chassis.replace(/X{3,}/g, (run) => "*".repeat(run.length));
  const a = plain(vin);
  const b = plain(shown);
  let compared = 0;
  let different = 0;
  for (let i = 0; i < a.length; i++) {
    if (!/[A-Z0-9]/.test(b[i])) continue;
    compared++;
    if (a[i] !== b[i]) different++;
  }
  return compared >= 5 && different > 0;
}
