import "server-only";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cache } from "react";
import { REPORT, STORAGE_BUCKETS } from "@/lib/config";
import { isAngleKey, smallPhotoPath } from "@/lib/photos/angles";
import { logoUrl } from "@/lib/storage";
import { createAdminClient } from "@/lib/supabase/admin";
import type { CarRow, Database, ReportRow } from "@/lib/supabase/database.types";
import { buildReportView, forPublic, parseHiddenSections, type ReportInput, type ReportView } from "./view";
import { comparablesSchema, type Comparable } from "@/lib/price/estimate";
import { carSpecsSchema, specKey, specsSourceSchema } from "@/lib/specs/schema";
import { isValidSlug } from "./slug";

type Client = SupabaseClient<Database>;

export type LoadedReport = {
  car: CarRow;
  /** null until the first publish. */
  report: ReportRow | null;
  input: ReportInput;
  /** The stored image behind each photo (the small copy when it's current), for the PDF. */
  images: { angleKey: string; path: string; version: string }[];
  logoPath: string | null;
  /** AI notes the dealer hasn't accepted yet. They never show on the report. */
  unreviewed: number;
};

const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);

/**
 * Everything a report needs for one car. With the dealer's client RLS limits it to their own cars;
 * with the service-role client (public pages) the caller must already have checked the report is published.
 * `signUrls: false` skips photo links (PDF and preview image), and each photo's `url` is its storage path.
 */
export async function loadReport(client: Client, carId: string, { signUrls = true } = {}): Promise<LoadedReport | null> {
  const { data: car, error: carError } = await client.from("cars").select("*").eq("id", carId).maybeSingle();
  if (carError) throw carError;
  if (!car) return null;

  const bucket = client.storage.from(STORAGE_BUCKETS.inspectionPhotos);
  // Specs are stored per variant; a car shows the ones matching its current details.
  const key = car.make && car.model && car.year ? specKey({ make: car.make, model: car.model, variant: car.variant, year: car.year, fuel: car.fuel, transmission: car.transmission }) : null;
  const [profileRes, photosRes, findingsRes, checklistRes, reportRes, priceRes, specsRes, mainList, smallList] = await Promise.all([
    client.from("profiles").select("user_type, business_name, owner_name, phone, city, address, logo_path").eq("id", car.dealer_id).single(),
    client.from("inspection_photos").select("id, angle_key, storage_path, updated_at").eq("car_id", carId),
    client.from("findings").select("type, location, severity, note, accepted, photo_id").eq("car_id", carId).order("created_at"),
    client.from("checklist_items").select("item_key, result, note").eq("car_id", carId),
    client.from("reports").select("*").eq("car_id", carId).maybeSingle(),
    client.from("price_estimates").select("market_low_inr, market_high_inr, summary, comparables, searched_at").eq("car_id", carId).maybeSingle(),
    key ? client.from("car_specs").select("model, variant, matched_variant, year, specs, sources, researched_at").eq("spec_key", key).maybeSingle() : Promise.resolve({ data: null, error: null }),
    bucket.list(`cars/${carId}`, { limit: 100 }),
    bucket.list(`cars/${carId}/small`, { limit: 100 }),
  ]);
  for (const res of [profileRes, photosRes, findingsRes, checklistRes, reportRes, priceRes, specsRes]) if (res.error) throw res.error;
  const profile = profileRes.data!;
  // Logos are for dealers only. A logo left over from before switching type is never shown.
  const logoPath = profile.user_type === "dealer" || profile.user_type === null ? profile.logo_path : null;

  // A small copy is used only when it was uploaded after the current full photo. A retake whose
  // small copy failed to upload would otherwise show the old picture.
  const mainByPath = new Map((mainList.data ?? []).map((o) => [`cars/${carId}/${o.name}`, o]));
  const smallByName = new Map((smallList.data ?? []).map((o) => [o.name, o]));
  const photos = photosRes.data!.flatMap((p) => {
    if (!isAngleKey(p.angle_key)) return [];
    const main = mainByPath.get(p.storage_path);
    const mainTime = main?.updated_at ?? main?.created_at ?? p.updated_at;
    const small = smallByName.get(`${p.angle_key}.jpg`);
    const smallTime = small?.updated_at ?? small?.created_at;
    const smallPath = small && time(smallTime) >= time(mainTime) ? smallPhotoPath(carId, p.angle_key) : null;
    return [{ id: p.id, angleKey: p.angle_key, path: p.storage_path, smallPath, takenAt: p.updated_at, version: `${mainTime}|${smallPath ? smallTime : ""}` }];
  });

  const signed = new Map<string, string>();
  if (signUrls && photos.length > 0) {
    const paths = photos.flatMap((p) => (p.smallPath ? [p.path, p.smallPath] : [p.path]));
    const { data, error } = await bucket.createSignedUrls(paths, REPORT.photoUrlSeconds);
    if (error) throw error;
    for (const s of data) if (s.path && s.signedUrl) signed.set(s.path, s.signedUrl);
  }

  const input: ReportInput = {
    slug: reportRes.data?.slug ?? null,
    code: reportRes.data?.code ?? null,
    publishedAt: reportRes.data?.published_at ?? null,
    dealer: { ...profile, logoUrl: logoUrl(logoPath) },
    car: { ...car, fromRc: car.rc_raw !== null },
    photos: photos.flatMap((p) => {
      if (!signUrls) return [{ id: p.id, angle_key: p.angleKey, url: p.path, thumbUrl: p.smallPath, takenAt: p.takenAt }];
      const url = signed.get(p.path);
      return url ? [{ id: p.id, angle_key: p.angleKey, url, thumbUrl: (p.smallPath && signed.get(p.smallPath)) || null, takenAt: p.takenAt }] : [];
    }),
    findings: findingsRes.data!,
    checklist: checklistRes.data!,
    price: priceRes.data ? { ...priceRes.data, comparables: parseComparables(priceRes.data.comparables) } : null,
    specs: parseSpecs(specsRes.data),
  };

  return {
    car,
    report: reportRes.data,
    input,
    images: photos.map((p) => ({ angleKey: p.angleKey, path: p.smallPath ?? p.path, version: p.version })),
    logoPath,
    unreviewed: findingsRes.data!.filter((f) => !f.accepted).length,
  };
}

/**
 * A published report by its public slug, read with the service role, with hidden sections already
 * removed. null for an unknown or unpublished slug. Cached per request so the page and its metadata
 * share one lookup.
 */
export const getPublishedReport = cache(async (slug: string, signUrls: boolean = true): Promise<{ loaded: LoadedReport; view: ReportView } | null> => {
  if (!isValidSlug(slug)) return null;
  const admin = createAdminClient();
  const { data: report, error } = await admin.from("reports").select("car_id").eq("slug", slug).not("published_at", "is", null).maybeSingle();
  if (error) throw error;
  if (!report) return null;

  const loaded = await loadReport(admin, report.car_id, { signUrls });
  if (!loaded?.report) return null;
  return { loaded, view: forPublic(buildReportView(loaded.input, parseHiddenSections(loaded.report.hidden_sections))) };
});

/** Short hash of what a report shows, for cache-busting the PDF and the link preview image. */
export function contentVersion(value: unknown) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);
}

/** Stored comparables, re-checked on the way out (they're shown as links on a public page). */
function parseComparables(value: unknown): Comparable[] {
  const parsed = comparablesSchema.safeParse(value);
  return parsed.success ? parsed.data : [];
}

/** Stored specs, re-checked on the way out (the sources are shown as links on a public page). */
function parseSpecs(row: { model: string; variant: string | null; matched_variant: string | null; year: number; specs: unknown; sources: unknown; researched_at: string } | null) {
  if (!row) return null;
  const specs = carSpecsSchema.safeParse(row.specs);
  const sources = specsSourceSchema.array().safeParse(row.sources);
  if (!specs.success) return null;
  return { ...row, specs: specs.data, sources: sources.success ? sources.data : [] };
}
