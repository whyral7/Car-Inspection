import type { Strings } from "@/lib/strings";
import { PID_BY_KEY, type Reading } from "./pids";

/** "780 rpm", "14.1 V", "-3.1 %". Readings are shown in the reading font with tabular digits. */
export function formatReading(t: Strings, { key, value }: Reading): string {
  const def = PID_BY_KEY.get(key);
  const decimals = def?.decimals ?? 0;
  const number = value.toLocaleString("en-IN", { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  const unit = def ? t.obd.units[def.unit] : "";
  if (!unit) return number;
  return unit === "%" || unit.startsWith("°") ? `${number}${unit}` : `${number} ${unit}`;
}
