export const STOCK_CODE_PATTERN = /^\d{6}$/;

export type StockCode = string & { readonly __brand: "StockCode" };

export type Market = "KOSPI" | "KOSDAQ";

export type ParsedInput =
  | { kind: "empty" }
  | { kind: "code"; value: StockCode }
  | { kind: "name"; value: string };

export interface KrxListing {
  code: StockCode;
  name: string;
  market: Market;
}

export interface Candle {
  date: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StockSnapshot {
  code: StockCode;
  name: string;
  market: Market;
  lastPrice: number;
  changeAmount: number;
  changePercent: number;
  candles: Candle[];
  tradingDays: number;
}

export interface AnalysisResult {
  interpretation: string;
  risk: string;
}
