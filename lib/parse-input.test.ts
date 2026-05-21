import { describe, expect, it } from "vitest";
import { parseInput } from "./parse-input";

describe("parseInput", () => {
  it("returns empty for empty string", () => {
    expect(parseInput("")).toEqual({ kind: "empty" });
  });

  it("returns empty for whitespace only", () => {
    expect(parseInput("   ")).toEqual({ kind: "empty" });
  });

  it("returns code for 6-digit string", () => {
    expect(parseInput("005930")).toEqual({ kind: "code", value: "005930" });
  });

  it("returns code for 6-digit with surrounding whitespace (trim applied)", () => {
    expect(parseInput(" 005930 ")).toEqual({ kind: "code", value: "005930" });
  });

  it("returns name for Korean text", () => {
    expect(parseInput("삼성전자")).toEqual({ kind: "name", value: "삼성전자" });
  });

  it("returns name for Korean text with surrounding whitespace", () => {
    expect(parseInput("  삼성전자  ")).toEqual({
      kind: "name",
      value: "삼성전자",
    });
  });

  it("returns name for 5-digit number (code pattern miss → name candidate)", () => {
    expect(parseInput("12345")).toEqual({ kind: "name", value: "12345" });
  });

  it("returns name for 7-digit number", () => {
    expect(parseInput("1234567")).toEqual({ kind: "name", value: "1234567" });
  });

  it("returns name for alphanumeric", () => {
    expect(parseInput("ABCDEF")).toEqual({ kind: "name", value: "ABCDEF" });
  });
});
