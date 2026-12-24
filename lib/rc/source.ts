/** True when a car's saved rc_raw came from a real RC provider. The mock's made-up details don't count. */
export function isFromRc(rcRaw: unknown): boolean {
  return typeof rcRaw === "object" && rcRaw !== null && (rcRaw as { source?: unknown }).source !== "mock";
}
