import { describe, expect, it } from "vitest";
import { resolveByCode, resolveByName } from "./krx-listings";

describe("krx-listings", () => {
  describe("resolveByCode", () => {
    it("returns Samsung Electronics for 005930", () => {
      const result = resolveByCode("005930");
      expect(result).not.toBeNull();
      expect(result?.name).toBe("삼성전자");
      expect(result?.market).toBe("KOSPI");
    });

    it("returns SK Hynix for 000660", () => {
      const result = resolveByCode("000660");
      expect(result?.name).toBe("SK하이닉스");
      expect(result?.market).toBe("KOSPI");
    });

    it("returns null for unregistered code", () => {
      expect(resolveByCode("999999")).toBeNull();
    });

    it("returns null for non-6-digit (no padding logic)", () => {
      expect(resolveByCode("5930")).toBeNull();
    });
  });

  describe("resolveByName", () => {
    it("returns 005930 for 삼성전자", () => {
      expect(resolveByName("삼성전자")?.code).toBe("005930");
    });

    it("trims surrounding whitespace and matches", () => {
      expect(resolveByName("  삼성전자  ")?.code).toBe("005930");
    });

    it("returns 000660 for SK하이닉스", () => {
      expect(resolveByName("SK하이닉스")?.code).toBe("000660");
    });

    it("matches case-insensitively", () => {
      expect(resolveByName("sk하이닉스")?.code).toBe("000660");
    });

    it("returns null for unknown name", () => {
      expect(resolveByName("존재하지않는종목")).toBeNull();
    });

    it("returns null for partial match", () => {
      expect(resolveByName("삼성")).toBeNull();
    });

    it("returns null for empty string", () => {
      expect(resolveByName("")).toBeNull();
    });
  });
});
