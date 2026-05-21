import { STOCK_CODE_PATTERN, type ParsedInput, type StockCode } from "@/types/stock";

export function parseInput(raw: string): ParsedInput {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { kind: "empty" };
  }
  if (STOCK_CODE_PATTERN.test(trimmed)) {
    return { kind: "code", value: trimmed as StockCode };
  }
  return { kind: "name", value: trimmed };
}
