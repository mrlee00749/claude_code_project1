import { resolveByCode, resolveByName } from "@/lib/krx-listings";
import { parseInput } from "@/lib/parse-input";
import type { KrxListing, StockCode } from "@/types/stock";

export type ResolveResult =
  | { ok: true; code: StockCode; listing: KrxListing }
  | { ok: false; reason: "empty" | "not_found" };

export function resolveStock(rawInput: string): ResolveResult {
  const parsed = parseInput(rawInput);
  if (parsed.kind === "empty") {
    return { ok: false, reason: "empty" };
  }
  const listing =
    parsed.kind === "code"
      ? resolveByCode(parsed.value)
      : resolveByName(parsed.value);
  if (!listing) {
    return { ok: false, reason: "not_found" };
  }
  return { ok: true, code: listing.code, listing };
}
