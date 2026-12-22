import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import type { AiUsageRow } from "@/lib/supabase/database.types";

/**
 * Research runs (price estimates or spec lookups) for a car in the last 24 hours, first attempts
 * only (retries don't count). Read with the service role: ai_usage isn't readable by users. Callers
 * check the car is theirs first.
 */
export async function researchRunsUsed(carId: string, purpose: Exclude<AiUsageRow["purpose"], "photo_analysis">): Promise<number | null> {
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error } = await createAdminClient()
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("car_id", carId)
    .eq("purpose", purpose)
    .eq("attempt", 1)
    .gte("created_at", since);
  return error ? null : (count ?? 0);
}

export const priceSearchesUsed = (carId: string) => researchRunsUsed(carId, "price_estimate");
export const specLookupsUsed = (carId: string) => researchRunsUsed(carId, "specs_lookup");
