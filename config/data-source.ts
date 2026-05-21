import type { Market } from "@/types/stock";

export const DATA_SOURCE = {
  yahoo: {
    baseUrl: "https://query1.finance.yahoo.com/v8/finance/chart",
    range: "2mo",
    interval: "1d",
    timeoutMs: 5000,
  },
} as const;

export function toYahooSymbol(code: string, market: Market): string {
  const suffix = market === "KOSPI" ? ".KS" : ".KQ";
  return `${code}${suffix}`;
}
