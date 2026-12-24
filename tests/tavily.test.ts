import { describe, expect, it } from "vitest";
import { tavilyHeaders, tavilyMode } from "../lib/tavily";

describe("Tavily auth header selection", () => {
  it("uses Bearer auth when an API key is set", () => {
    expect(tavilyMode("tvly-test")).toBe("api-key");
    expect(tavilyHeaders("tvly-test")).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer tvly-test",
    });
  });

  it("falls back to keyless mode when no key is set", () => {
    for (const missing of [undefined, null, "", "   "]) {
      expect(tavilyMode(missing)).toBe("keyless");
      expect(tavilyHeaders(missing)).toEqual({
        "Content-Type": "application/json",
        "X-Tavily-Access-Mode": "keyless",
      });
    }
  });
});
