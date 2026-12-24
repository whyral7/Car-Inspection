import { NextResponse } from "next/server";
import { z } from "zod";
import { adviseOnScan, type GuidanceOutcome } from "@/lib/ai/claude";
import { errorDetail } from "@/lib/ai/errors";
import type { Guidance } from "@/lib/ai/obd-guidance";
import { estimateCostUsd } from "@/lib/ai/pricing";
import { OBD } from "@/lib/config";
import { getLocale } from "@/lib/i18n.server";
import { scanResultSchema } from "@/lib/obd/scan";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

// Usually 15-40 s. Worst case is two attempts at 90 s each.
export const maxDuration = 200;

/** ai_usage.angle_key for these calls, so spend on guidance can be told apart from photo checks. */
const USAGE_KEY = "obd_guidance";

const bodySchema = z.object({
  scan: scanResultSchema,
  symptoms: z.string().max(OBD.symptomsChars).nullable().default(null),
  /** Optional: one of the user's cars, for make, model, year and fuel. */
  carId: z.uuid().nullable().default(null),
});

export type GuidanceResponse = { guidance: Guidance } | { error: "limit" | "invalid" | "unavailable" | "failed" };

const reply = (status: number, body: GuidanceResponse) => NextResponse.json<GuidanceResponse>(body, { status });

/** Fix guidance for an OBD2 scan the phone sends. Nothing is stored except the usage log. */
export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return reply(400, { error: "invalid" });
  const { scan, symptoms, carId } = parsed.data;

  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await admin.from("ai_usage").select("id", { count: "exact", head: true }).eq("dealer_id", auth.user.id).eq("angle_key", USAGE_KEY).gte("created_at", since);
  if ((count ?? 0) >= OBD.maxGuidancePerDay) return reply(429, { error: "limit" });

  // RLS limits this to the user's own cars; someone else's id simply gives no context.
  const car = carId ? (await supabase.from("cars").select("make, model, year, fuel").eq("id", carId).maybeSingle()).data : null;

  let outcome: GuidanceOutcome;
  try {
    outcome = await adviseOnScan(scan, symptoms, car, await getLocale());
  } catch (e) {
    // Setup problems only: a missing or rejected ANTHROPIC_API_KEY, an unknown ANTHROPIC_MODEL, or no credit left.
    console.error("[obd] guidance unavailable", errorDetail(e));
    return reply(503, { error: "unavailable" });
  }

  const rows = outcome.attempts.map((a) => ({
    dealer_id: auth.user.id,
    car_id: car ? carId : null,
    angle_key: USAGE_KEY,
    model: outcome.model,
    attempt: a.attempt,
    outcome: a.outcome,
    input_tokens: a.input_tokens,
    output_tokens: a.output_tokens,
    cache_creation_input_tokens: a.cache_creation_input_tokens,
    cache_read_input_tokens: a.cache_read_input_tokens,
    cost_usd: estimateCostUsd(outcome.model, a),
  }));
  const { error: logError } = await admin.from("ai_usage").insert(rows);
  if (logError) console.error("[obd] couldn't log token usage", logError);
  console.info(`[obd] guidance codes=${scan.codes.length} model=${outcome.model} result=${outcome.ok ? "ok" : outcome.reason} calls=${rows.length}`);

  if (!outcome.ok) {
    console.error("[obd] guidance failed", outcome.reason, outcome.detail);
    return reply(502, { error: "failed" });
  }
  return reply(200, { guidance: outcome.guidance });
}
