// Recent scans kept on this phone (localStorage), so a rescan after a repair can be compared and a scan
// can be read again without the scanner. Nothing here is sent anywhere.

import { z } from "zod";
import { guidanceSchema, type Guidance } from "@/lib/ai/obd-guidance";
import { OBD } from "@/lib/config";
import { scanResultSchema, type ScanResult } from "./scan";

const KEY = "tm_obd_scans_v1";

const entrySchema = z.object({ scan: scanResultSchema, guidance: guidanceSchema.nullable() });
export type SavedScan = z.infer<typeof entrySchema>;

export function loadScans(): SavedScan[] {
  if (typeof localStorage === "undefined") return [];
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(raw)) return [];
    // An entry from an older version that no longer parses is dropped, not shown broken.
    return raw.flatMap((e) => {
      const r = entrySchema.safeParse(e);
      return r.success ? [r.data] : [];
    });
  } catch {
    return [];
  }
}

function store(scans: SavedScan[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(scans.slice(0, OBD.historySize)));
  } catch {
    // Storage full or blocked: the scan still shows, it just isn't kept.
  }
}

/** Adds a scan at the top, or updates it (same scannedAt) when its guidance arrives. */
export function saveScan(scan: ScanResult, guidance: Guidance | null = null): SavedScan[] {
  const others = loadScans().filter((s) => s.scan.scannedAt !== scan.scannedAt);
  const next = [{ scan, guidance }, ...others];
  store(next);
  return next.slice(0, OBD.historySize);
}

/** Puts a list back as it was (Undo after a delete). */
export function restoreScans(scans: SavedScan[]) {
  store(scans);
}

export function clearSavedScans() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to do.
  }
}
