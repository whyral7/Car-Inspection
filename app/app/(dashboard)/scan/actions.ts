"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getT } from "@/lib/i18n.server";
import { scanResultSchema, type ScanResult } from "@/lib/obd/scan";
import { vinMismatch } from "@/lib/obd/vin-check";
import { getCurrentProfile } from "@/lib/profile";
import { ensureReportPdf } from "@/lib/report/pdf-store";
import { appBaseUrl } from "@/lib/url";

/** `otherCar`: the scan's chassis number doesn't match the RC, so nothing was saved until the user confirms. */
export type ScanSaveResult = { ok: true } | { ok: false; error: string; otherCar?: boolean };

/** The scan shows on the report and counts in the score, so every screen with a score is refreshed and a published report's PDF is rebuilt after the response. */
async function refreshReport(carId: string) {
  const baseUrl = await appBaseUrl();
  revalidatePath("/app", "layout");
  after(() => ensureReportPdf(carId, baseUrl).catch((error: unknown) => console.error(`[scan] car=${carId} PDF build failed`, error)));
}

/**
 * Puts an OBD2 scan on the car's report, replacing an earlier one. Demo scans are refused here and by the table.
 * A scan that looks like another car's is saved only with `confirmed`: a published report shows it to buyers at once.
 */
export async function addScanToReport(carId: string, scan: ScanResult, confirmed = false): Promise<ScanSaveResult> {
  const t = await getT();
  const parsed = scanResultSchema.safeParse(scan);
  if (!z.uuid().safeParse(carId).success || !parsed.success || parsed.data.demo) return { ok: false, error: t.obd.report.failed };

  const { supabase } = await getCurrentProfile();
  if (!confirmed && parsed.data.vin) {
    // If the RC can't be read, the scan is still saved; the report screen checks again.
    const { data: car } = await supabase.from("cars").select("reg_number, rc_raw").eq("id", carId).maybeSingle();
    if (car && vinMismatch(parsed.data.vin, car.rc_raw)) return { ok: false, error: t.obd.report.otherCarConfirm(car.reg_number), otherCar: true };
  }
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
