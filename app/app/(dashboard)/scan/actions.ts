"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getT } from "@/lib/i18n.server";
import { scanResultSchema, type ScanResult } from "@/lib/obd/scan";
import { getCurrentProfile } from "@/lib/profile";
import { ensureReportPdf } from "@/lib/report/pdf-store";
import { appBaseUrl } from "@/lib/url";

export type ScanSaveResult = { ok: true } | { ok: false; error: string };

/** The scan shows on the report and counts in the score, so every screen with a score is refreshed and a published report's PDF is rebuilt after the response. */
async function refreshReport(carId: string) {
  const baseUrl = await appBaseUrl();
  revalidatePath("/app", "layout");
  after(() => ensureReportPdf(carId, baseUrl).catch((error: unknown) => console.error(`[scan] car=${carId} PDF build failed`, error)));
}

/** Puts an OBD2 scan on the car's report, replacing an earlier one. Demo scans are refused here and by the table. */
export async function addScanToReport(carId: string, scan: ScanResult): Promise<ScanSaveResult> {
  const t = await getT();
  const parsed = scanResultSchema.safeParse(scan);
  if (!z.uuid().safeParse(carId).success || !parsed.success || parsed.data.demo) return { ok: false, error: t.obd.report.failed };

  const { supabase } = await getCurrentProfile();
  // RLS lets a user write a scan only on their own car.
  const { error } = await supabase.from("obd_scans").upsert({ car_id: carId, scan: parsed.data, scanned_at: parsed.data.scannedAt }, { onConflict: "car_id" });
  if (error) {
    console.error(`[scan] car=${carId} save failed`, error.code);
    return { ok: false, error: t.obd.report.failed };
  }
  await refreshReport(carId);
  return { ok: true };
}

export async function removeScanFromReport(carId: string): Promise<ScanSaveResult> {
  const t = await getT();
  if (!z.uuid().safeParse(carId).success) return { ok: false, error: t.obd.report.failed };
  const { supabase } = await getCurrentProfile();
  const { error } = await supabase.from("obd_scans").delete().eq("car_id", carId);
  if (error) return { ok: false, error: t.obd.report.failed };
  await refreshReport(carId);
  return { ok: true };
}
