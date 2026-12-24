import Anthropic from "@anthropic-ai/sdk";

/**
 * True when Claude can't be used at all until someone fixes the account or the settings: a rejected
 * key (401), no permission (403), an unknown model (404), or no credit left (402, or a 400 that says
 * so). Trying again or retaking a photo won't help, so the user is told the check is off instead.
 */
export function isSetupError(error: unknown): boolean {
  if (!(error instanceof Anthropic.APIError)) return false;
  if (error.status === 401 || error.status === 402 || error.status === 403 || error.status === 404) return true;
  return error.status === 400 && /credit balance|usage limits?/i.test(error.message);
}

/** What to log for a failed call: the message only, never the whole error object. */
export function errorDetail(error: unknown): string {
  return error instanceof Anthropic.APIError ? `${error.status ?? "network"}: ${error.message}` : String(error);
}
