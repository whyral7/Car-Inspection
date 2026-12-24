import { describe, expect, it } from "vitest";
import tokens from "@/brand/tokens/design-tokens.json";
import { ACCENT_COLOR, BACKGROUND_COLOR, THEME_COLOR, THEME_COLOR_DARK } from "@/lib/config";
import { C, VERDICT_COLORS } from "./colors";

type Ref = { $value: string };
const raw = tokens.primitive.color as Record<string, Ref>;
const resolve = (theme: Record<string, Ref>, name: string) => raw[theme[name].$value.replace(/^\{primitive\.color\.|\}$/g, "")].$value;
const light = (name: string) => resolve(tokens.semantic, name);

describe("hex copies of the brand tokens", () => {
  it("match the tokens in the PDF and link previews", () => {
    expect(C).toEqual({
      page: light("bg"),
      white: light("surface"),
      ink: light("text"),
      muted: light("text-muted"),
      border: light("border"),
      sunken: light("surface-sunken"),
      lime: resolve(tokens.lime, "bg"),
      art: [light("art-1"), light("art-2"), light("art-3")],
    });
    for (const v of ["pass", "attention", "fail"] as const) expect(VERDICT_COLORS[v]).toEqual({ fg: light(v), bg: light(`${v}-tint`) });
  });

  it("match the tokens in the browser and checkout chrome", () => {
    expect(THEME_COLOR).toBe(light("surface"));
    expect(THEME_COLOR_DARK).toBe(resolve(tokens.dark, "surface"));
    expect(BACKGROUND_COLOR).toBe(resolve(tokens.lime, "bg"));
    expect(ACCENT_COLOR).toBe(light("accent"));
  });
});
