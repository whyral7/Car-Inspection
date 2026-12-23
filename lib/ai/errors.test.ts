import Anthropic from "@anthropic-ai/sdk";
import { describe, expect, it } from "vitest";
import { isSetupError } from "./errors";

const apiError = (status: number, message: string) => Anthropic.APIError.generate(status, { type: "error", error: { type: "x", message } }, message, new Headers());

describe("isSetupError", () => {
  it.each([
    [401, "invalid x-api-key"],
    [403, "Your API key does not have permission"],
    [404, "model: not-a-model"],
    [400, "Your credit balance is too low to access the Anthropic API."],
    [400, "You have reached your specified API usage limits."],
  ])("is true for %i %s", (status, message) => {
    expect(isSetupError(apiError(status, message))).toBe(true);
  });

  it.each([
    [400, "image exceeds 5 MB maximum"],
    [429, "Rate limited"],
    [500, "Internal server error"],
    [529, "Overloaded"],
  ])("is false for %i %s", (status, message) => {
    expect(isSetupError(apiError(status, message))).toBe(false);
  });

  it("is false for network and other errors", () => {
    expect(isSetupError(new Anthropic.APIConnectionError({ message: "Connection error." }))).toBe(false);
    expect(isSetupError(new Error("401"))).toBe(false);
  });
});
