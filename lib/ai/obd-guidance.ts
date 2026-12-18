// Prompt, response schema and parsing for OBD2 fix guidance. No SDK or server code here, so it can be
// unit-tested; lib/ai/claude.ts makes the call.
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { OBD } from "@/lib/config";
import type { Locale } from "@/lib/i18n";
import { dtcCategory, dtcTitle } from "@/lib/obd/dtc-codes";
import { PID_BY_KEY } from "@/lib/obd/pids";
import { summarise, type ScanResult } from "@/lib/obd/scan";

export const GUIDANCE_SYSTEM_PROMPT = `You are an experienced car mechanic in India helping a car owner understand an OBD2 scan of their car and what to do next. Cars in India are mostly Maruti Suzuki, Hyundai, Tata, Mahindra, Honda, Toyota, Kia and Renault; many run on petrol, diesel or CNG.

Rules:
- Base everything on the scan you are given: the trouble codes and their status, the freeze frame, readiness monitors, live readings and what the owner says they notice. Say which reading supports each point, with its number.
- You cannot see or touch the car. Never present a cause as certain. Give the likely causes in order, the most likely first, and say how to tell them apart.
- List checks from cheapest and easiest to most expensive. Start with what the owner can check themselves (loose fuel cap, a cracked vacuum hose, a loose connector, swapping two ignition coils to see if a misfire moves) before parts a mechanic must replace.
- Say plainly when the car should not be driven: a misfire with the check engine light flashing, overheating, low oil pressure, or brakes and steering faults. Otherwise say how soon it should be fixed.
- Pending codes are faults seen once and not yet confirmed; stored codes are confirmed; permanent codes stay until the car's own tests pass after the repair, and cannot be cleared by a scanner.
- If readiness monitors are incomplete and the distance or warm-ups since codes were cleared are low, say that the codes may have been cleared recently, which can hide a fault. This matters to someone buying the car.
- Never advise clearing codes to hide a fault or to pass a check. Clearing is only for after a repair, to confirm the fix.
- If a code is manufacturer-specific (P1xxx, B, C or U codes), say the meaning differs by make and the owner should confirm it with the make's own scanner or service centre.
- Do not quote prices.
- Write in plain, friendly language a non-mechanic understands. Short sentences. No exclamation marks.

Reply with JSON only, no other text.`;

export const URGENCIES = ["stop", "soon", "monitor", "none"] as const;
export type Urgency = (typeof URGENCIES)[number];
const LIKELIHOODS = ["high", "medium", "low"] as const;

const issueProps = {
  codes: { type: "array", items: { type: "string" } },
  title: { type: "string" },
  meaning: { type: "string" },
  likely_causes: {
    type: "array",
    items: {
      type: "object",
      properties: { cause: { type: "string" }, likelihood: { type: "string", enum: [...LIKELIHOODS] } },
      required: ["cause", "likelihood"],
      additionalProperties: false,
    },
  },
  checks: { type: "array", items: { type: "string" } },
  diy: { type: "boolean" },
  tell_mechanic: { type: "string" },
};

const guidanceProps = {
  urgency: { type: "string", enum: [...URGENCIES] },
  summary: { type: "string" },
  issues: { type: "array", items: { type: "object", properties: issueProps, required: Object.keys(issueProps), additionalProperties: false } },
  after_repair: { type: "string" },
  buyer_note: { anyOf: [{ type: "string" }, { type: "null" }] },
};

export const GUIDANCE_JSON_SCHEMA: Record<string, unknown> = {
  type: "object",
  properties: guidanceProps,
  required: Object.keys(guidanceProps),
  additionalProperties: false,
};

export type CarContext = { make?: string | null; model?: string | null; year?: number | null; fuel?: string | null };

const fmt = (key: string, value: number) => {
  const def = PID_BY_KEY.get(key as never);
  return def ? `${key}=${value} ${def.unit}` : `${key}=${value}`;
};

/** The scan written out for the model: codes with their titles, then the readings it should reason from. */
export function scanBrief(scan: ScanResult, symptoms: string | null, car: CarContext | null): string {
  const s = summarise(scan);
  const lines: string[] = [];
  if (car && (car.make || car.model)) lines.push(`Car: ${[car.year, car.make, car.model].filter(Boolean).join(" ")}${car.fuel ? `, ${car.fuel}` : ""}`);
  if (scan.readiness) lines.push(`Ignition type: ${scan.readiness.ignition} (${scan.readiness.ignition === "compression" ? "diesel" : "petrol or CNG"})`);
  lines.push(`Check engine light: ${scan.readiness ? (scan.readiness.milOn ? "on" : "off") : "unknown"}`);
  lines.push("");
  lines.push("Trouble codes:");
  if (scan.codes.length === 0) lines.push("- none");
  for (const c of scan.codes) lines.push(`- ${c.code} (${c.status}): ${dtcTitle(c.code) ?? `not in the generic list; system: ${dtcCategory(c.code)}`}`);
  if (scan.freezeFrame) {
    lines.push("");
    lines.push(`Freeze frame, saved when ${scan.freezeFrame.code} set: ${scan.freezeFrame.readings.map((r) => fmt(r.key, r.value)).join(", ") || "no readings"}`);
  }
  if (scan.readiness) {
    lines.push("");
    lines.push(`Readiness monitors: ${scan.readiness.monitors.map((m) => `${m.key} ${m.status}`).join(", ")}`);
  }
  if (scan.history.length > 0) lines.push(`Since codes were last cleared, and with the light on: ${scan.history.map((r) => fmt(r.key, r.value)).join(", ")}`);
  if (s.recentlyCleared) lines.push("Note: few kilometres or warm-ups since the last clear.");
  lines.push("");
  lines.push(`Live readings at scan time (engine state as found): ${scan.snapshot.map((r) => fmt(r.key, r.value)).join(", ") || "none"}`);
  if (scan.batteryVoltage !== null) lines.push(`Battery voltage at the OBD port: ${scan.batteryVoltage} V`);
  lines.push("");
  lines.push(`What the owner notices: ${symptoms?.trim() || "not given"}`);
  return lines.join("\n");
}

export function guidanceUserPrompt(scan: ScanResult, symptoms: string | null, car: CarContext | null, locale: Locale) {
  const language =
    locale === "hi"
      ? "Write every text field in plain spoken Hindi in Devanagari, using formal आप. Keep codes, units, numbers and the part names people say in English (O2 sensor, spark plug, ignition coil, MAF sensor, EGR) in Latin script."
      : "Write every text field in plain English.";
  const example = `{"urgency": "soon", "summary": "...", "issues": [{"codes": ["P0302"], "title": "...", "meaning": "...", "likely_causes": [{"cause": "...", "likelihood": "high"}], "checks": ["..."], "diy": true, "tell_mechanic": "..."}], "after_repair": "...", "buyer_note": null}`;
  return `${scanBrief(scan, symptoms, car)}

${language}

Fields:
- urgency: "stop" (don't drive until checked), "soon" (fix within days), "monitor" (keep an eye on it) or "none" (no fault found).
- summary: two or three sentences: what is wrong, how serious, the first thing to do.
- issues: one per problem; codes that share a cause go in one issue. With no codes, an empty list, unless the readings show a clear problem.
- checks: in order, cheapest first. Each one action.
- diy: true if the owner can do the first check without tools beyond a screwdriver.
- tell_mechanic: one or two sentences the owner can read out to a mechanic.
- after_repair: how to confirm the fix: clear the codes, drive normally for a few days, scan again.
- buyer_note: only if codes look recently cleared or monitors are incomplete, what that means for someone buying this car; otherwise null.

Reply with JSON in exactly this shape:
${example}`;
}

export function buildGuidanceRequest(model: string, scan: ScanResult, symptoms: string | null, car: CarContext | null, locale: Locale): Anthropic.MessageCreateParamsNonStreaming {
  return {
    model,
    max_tokens: OBD.guidanceMaxTokens,
    system: GUIDANCE_SYSTEM_PROMPT,
    messages: [{ role: "user", content: guidanceUserPrompt(scan, symptoms, car, locale) }],
    output_config: {
      format: { type: "json_schema", schema: GUIDANCE_JSON_SCHEMA },
      ...(OBD.guidanceEffort ? { effort: OBD.guidanceEffort } : {}),
    },
  };
}

const text = (max: number) => z.string().transform((s) => s.trim().slice(0, max));

export const guidanceSchema = z.object({
  urgency: z.enum(URGENCIES),
  summary: text(800),
  issues: z
    .array(
      z.object({
        codes: z.array(z.string().trim().toUpperCase()).max(10),
        title: text(160),
        meaning: text(600),
        likely_causes: z.array(z.object({ cause: text(300), likelihood: z.enum(LIKELIHOODS) })).max(6),
        checks: z.array(text(300)).max(8),
        diy: z.boolean(),
        tell_mechanic: text(500),
      }),
    )
    .max(12),
  after_repair: text(600),
  buyer_note: text(600).nullable(),
});
export type Guidance = z.infer<typeof guidanceSchema>;

export function parseGuidance(reply: string): { ok: true; guidance: Guidance } | { ok: false; error: string } {
  const start = reply.indexOf("{");
  const end = reply.lastIndexOf("}");
  if (start === -1 || end < start) return { ok: false, error: "No JSON object in reply" };
  let json: unknown;
  try {
    json = JSON.parse(reply.slice(start, end + 1));
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Invalid JSON" };
  }
  const parsed = guidanceSchema.safeParse(json);
  return parsed.success ? { ok: true, guidance: parsed.data } : { ok: false, error: z.prettifyError(parsed.error) };
}
