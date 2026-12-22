import "server-only";
import type Anthropic from "@anthropic-ai/sdk";
import type { TokenUsage } from "./pricing";

// Shared by the research calls that use live web search (price estimate, brochure specs).

type BetaMessage = Anthropic.Beta.Messages.BetaMessage;
type BetaContentBlock = Anthropic.Beta.Messages.BetaContentBlock;

/** Models with server-side refusal fallback ("default" routing) on the Claude API. */
export const FALLBACK_MODELS = new Set(["claude-fable-5-2", "claude-fable-5-1", "claude-opus-5-5", "claude-opus-5", "claude-sonnet-5-5"]);

export const noTokens: TokenUsage = { input_tokens: 0, output_tokens: 0, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };

export function usageOf(response: BetaMessage): TokenUsage & { webSearches: number } {
  const u = response.usage;
  return {
    input_tokens: u.input_tokens,
    output_tokens: u.output_tokens,
    cache_creation_input_tokens: u.cache_creation_input_tokens ?? 0,
    cache_read_input_tokens: u.cache_read_input_tokens ?? 0,
    webSearches: u.server_tool_use?.web_search_requests ?? 0,
  };
}

const URL_RE = /https?:\/\/[^\s"'<>\\)\]]+/g;

/** Every URL that came back from the web tools (search or fetch results, or code that filtered them). */
export function collectUrls(blocks: readonly BetaContentBlock[], into: Set<string>) {
  for (const block of blocks) {
    if (block.type === "tool_use" || block.type === "text" || block.type === "thinking") continue;
    for (const url of JSON.stringify(block).match(URL_RE) ?? []) into.add(url);
  }
}
