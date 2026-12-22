import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { SPECS } from "@/lib/config";
import { serverEnv } from "@/lib/env.server";
import { SUBMIT_SPECS_SCHEMA, specsFactCount, submittedSpecsSchema, verifiedSources, type SpecsCar, type SubmittedSpecs } from "@/lib/specs/schema";
import { FALLBACK_MODELS, collectUrls, noTokens, usageOf } from "./research";
import type { TokenUsage } from "./pricing";

type BetaMessage = Anthropic.Beta.Messages.BetaMessage;
type BetaMessageParam = Anthropic.Beta.Messages.BetaMessageParam;

const SUBMIT = "submit_car_specs";

let client: Anthropic | null = null;
function getClient() {
  client ??= new Anthropic({ apiKey: serverEnv("ANTHROPIC_API_KEY"), timeout: SPECS.requestTimeoutMs, maxRetries: 1 });
  return client;
}

/** One API request in the research loop, for the usage log. */
export type SpecsAttempt = TokenUsage & { attempt: number; outcome: "ok" | "invalid_json" | "refused" | "api_error"; webSearches: number };

export type SpecsOutcome =
  | { ok: true; model: string; specs: SubmittedSpecs; attempts: SpecsAttempt[] }
  | { ok: false; model: string; reason: "not_found" | "invalid" | "refused" | "api_error"; detail: string; attempts: SpecsAttempt[] };

const SYSTEM = `You look up the published specifications and features of one car sold in India, for a used-car inspection report.

Search for the car's spec sheet: the maker's Indian website or brochure first, then established Indian car sites (CarDekho, CarWale, ZigWheels, Autocar India, V3Cars, CarAndBike). Fetch the most relevant spec or features page to read the details. For crash tests, use Global NCAP or Bharat NCAP results.

Match the car exactly:
- The model year matters: models change between generations and facelifts. Use the version on sale in India in that year.
- If a variant is given, report that variant's specs and features. The same name can cover several engines; use the fuel and gearbox to pick the right one. If no variant is given, report what every variant shares and only the features standard on the base variant.
- Use Indian-market figures (ARAI/MIDC fuel economy and range), not other countries'.

When you have read enough, call ${SUBMIT} exactly once:
- Fill a field only with a figure or feature a source states for this car. Leave it null, or the feature list short, rather than guess. Never fill a field from a different variant, model year or market.
- Features are short names as a brochure lists them ("Automatic climate control", "Rear parking camera"), up to 15 per group.
- sources: the pages you relied on, with URLs copied exactly from the search or fetch results.
- If you could not find reliable specs for this model and year, set found to false.`;

function describeCar(car: SpecsCar) {
  const lines = [
    `Make: ${car.make}`,
    `Model: ${car.model}`,
    `Variant: ${car.variant ?? "not given"}`,
    `Model year: ${car.year}`,
    car.fuel ? `Fuel: ${car.fuel}` : null,
    car.transmission ? `Gearbox: ${car.transmission}` : null,
  ];
  return `Find the published specifications and features of this car.\n\n${lines.filter(Boolean).join("\n")}`;
}

/**
 * Researches one car's brochure specs with Claude and live web search and fetch. Every API request
 * is returned in `attempts` for the usage log, including failed ones.
 */
export async function lookUpCarSpecs(car: SpecsCar): Promise<SpecsOutcome> {
  const model = serverEnv("ANTHROPIC_MODEL");
  const attempts: SpecsAttempt[] = [];
  const seenUrls = new Set<string>();
  const messages: BetaMessageParam[] = [{ role: "user", content: describeCar(car) }];
  let nudged = false;

  const tools: Anthropic.Beta.Messages.BetaToolUnion[] = [
    { type: "web_search_20260318", name: "web_search", max_uses: SPECS.maxSearches, user_location: { type: "approximate", country: "IN" } },
    { type: "web_fetch_20260318", name: "web_fetch", max_uses: SPECS.maxFetches, max_content_tokens: 30_000 },
    {
      name: SUBMIT,
      description: "Submit the car's specifications and features once you have read the spec pages. Call this exactly once.",
      input_schema: SUBMIT_SPECS_SCHEMA as unknown as Anthropic.Beta.Messages.BetaTool.InputSchema,
      strict: true,
      // Streams the long input as it's written; the zod check below validates it either way.
      eager_input_streaming: true,
    },
  ];
  const fallback = FALLBACK_MODELS.has(model);
  const deadline = Date.now() + SPECS.totalTimeoutMs;

  for (let attempt = 1; attempt <= SPECS.maxContinuations + 2; attempt++) {
    const timeLeft = deadline - Date.now();
    if (timeLeft < 5_000) return { ok: false, model, reason: "api_error", detail: "Out of time", attempts };
    let response: BetaMessage;
    try {
      // Streamed, so a long research turn can't hit an HTTP timeout; the SDK assembles the message.
      response = await getClient()
        .beta.messages.stream({
          model,
          max_tokens: SPECS.maxTokens,
          system: SYSTEM,
          messages,
          tools,
          tool_choice: { type: "auto" },
          output_config: { effort: SPECS.effort },
          ...(fallback ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
        }, { timeout: Math.min(SPECS.requestTimeoutMs, timeLeft) })
        .finalMessage();
    } catch (error) {
      attempts.push({ ...noTokens, webSearches: 0, attempt, outcome: "api_error" });
      const detail = error instanceof Anthropic.APIError ? `${error.status ?? "network"}: ${error.message}` : String(error);
      return { ok: false, model, reason: "api_error", detail, attempts };
    }

    const usage = usageOf(response);
    collectUrls(response.content, seenUrls);

    if (response.stop_reason === "refusal") {
      attempts.push({ ...usage, attempt, outcome: "refused" });
      return { ok: false, model, reason: "refused", detail: response.stop_details?.explanation ?? "Refused", attempts };
    }

    const call = response.content.find((b): b is Anthropic.Beta.Messages.BetaToolUseBlock => b.type === "tool_use" && b.name === SUBMIT);
    if (call) {
      const parsed = submittedSpecsSchema.safeParse(call.input);
      if (!parsed.success) {
        attempts.push({ ...usage, attempt, outcome: "invalid_json" });
        return { ok: false, model, reason: "invalid", detail: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "), attempts };
      }
      attempts.push({ ...usage, attempt, outcome: "ok" });
      const specs = { ...parsed.data, sources: verifiedSources(parsed.data.sources, seenUrls, SPECS.maxSources) };
      // Specs with no page behind them, or almost nothing in them, aren't worth showing a buyer.
      if (!specs.found || specs.sources.length === 0 || specsFactCount(specs) < SPECS.minFacts) {
        return { ok: false, model, reason: "not_found", detail: `found=${specs.found} sources=${specs.sources.length} facts=${specsFactCount(specs)}`, attempts };
      }
      return { ok: true, model, specs, attempts };
    }

    attempts.push({ ...usage, attempt, outcome: "invalid_json" });
    messages.push({ role: "assistant", content: response.content });
    if (response.stop_reason === "pause_turn") continue; // the server-side tool loop paused; resume it
    if (nudged || response.stop_reason === "max_tokens") break;
    // Finished without submitting: ask once more, then give up.
    nudged = true;
    messages.push({ role: "user", content: `Please call ${SUBMIT} now with what you found.` });
  }

  return { ok: false, model, reason: "invalid", detail: "No specs were submitted", attempts };
}
