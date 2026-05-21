import { describe, expect, it } from "vitest";

import { resolveStock } from "./resolve-stock";

describe("resolveStock", () => {
  it("returns ok with code for 6-digit code input", () => {
    const result = resolveStock("005930");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.code).toBe("005930");
      expect(result.listing.name).toBe("삼성전자");
      expect(result.listing.market).toBe("KOSPI");
    }
  });

  it("normalizes name input to code (삼성전자 → 005930)", () => {
    const result = resolveStock("삼성전자");
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.code).toBe("005930");
      expect(result.listing.name).toBe("삼성전자");
    }
  });

  it("trims whitespace before resolution", () => {
    const result = resolveStock("  삼성전자  ");
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.code).toBe("005930");
  });

  it("returns empty reason for empty input", () => {
    const result = resolveStock("");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("empty");
  });

  it("returns empty reason for whitespace-only input", () => {
    const result = resolveStock("   ");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("empty");
  });

  it("returns not_found for unregistered 6-digit code", () => {
    const result = resolveStock("999999");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_found");
  });

  it("returns not_found for unknown name", () => {
    const result = resolveStock("존재하지않는종목");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_found");
  });

  it("returns not_found for 5-digit input (not code pattern, not registered name)", () => {
    const result = resolveStock("12345");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_found");
  });
});
