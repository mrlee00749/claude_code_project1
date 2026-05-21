import { DATA_SOURCE, toYahooSymbol } from "@/config/data-source";
import type { Candle, KrxListing, StockSnapshot } from "@/types/stock";

export type FetchSnapshotResult =
  | { ok: true; data: StockSnapshot }
  | { ok: false; reason: "not_found" | "fetch_failed" };

interface YahooQuote {
  open: (number | null)[];
  high: (number | null)[];
  low: (number | null)[];
  close: (number | null)[];
  volume: (number | null)[];
}

interface YahooResult {
  meta: {
    symbol: string;
    shortName?: string;
    longName?: string;
    regularMarketPrice?: number;
    chartPreviousClose?: number;
  };
  timestamp?: number[];
  indicators: { quote: YahooQuote[] };
}

interface YahooResponse {
  chart: {
    result?: YahooResult[] | null;
    error?: { code: string; description: string } | null;
  };
}

const MAX_CANDLES = 30;

export async function fetchSnapshot(
  listing: KrxListing,
): Promise<FetchSnapshotResult> {
  const symbol = toYahooSymbol(listing.code, listing.market);
  const url = `${DATA_SOURCE.yahoo.baseUrl}/${symbol}?range=${DATA_SOURCE.yahoo.range}&interval=${DATA_SOURCE.yahoo.interval}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(
      () => controller.abort(),
      DATA_SOURCE.yahoo.timeoutMs,
    );
    const response = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (response.status === 404) {
      return { ok: false, reason: "not_found" };
    }
    if (!response.ok) {
      return { ok: false, reason: "fetch_failed" };
    }

    const json = (await response.json()) as YahooResponse;
    const result = json.chart.result?.[0];
    if (!result) {
      return { ok: false, reason: "not_found" };
    }

    const candles = extractCandles(result);
    if (candles.length === 0) {
      return { ok: false, reason: "not_found" };
    }

    const recent = candles.slice(-MAX_CANDLES);
    const last = recent[recent.length - 1];
    const previousClose =
      result.meta.chartPreviousClose ??
      recent[recent.length - 2]?.close ??
      last.close;
    const lastPrice = result.meta.regularMarketPrice ?? last.close;
    const changeAmount = lastPrice - previousClose;
    const changePercent =
      previousClose === 0 ? 0 : (changeAmount / previousClose) * 100;

    return {
      ok: true,
      data: {
        code: listing.code,
        name: listing.name,
        market: listing.market,
        lastPrice,
        changeAmount,
        changePercent,
        candles: recent,
        tradingDays: recent.length,
      },
    };
  } catch {
    return { ok: false, reason: "fetch_failed" };
  }
}

function extractCandles(result: YahooResult): Candle[] {
  const timestamps = result.timestamp ?? [];
  const quote = result.indicators.quote[0];
  const candles: Candle[] = [];
  for (let i = 0; i < timestamps.length; i++) {
    const open = quote.open[i];
    const high = quote.high[i];
    const low = quote.low[i];
    const close = quote.close[i];
    const volume = quote.volume[i];
    if (
      open == null ||
      high == null ||
      low == null ||
      close == null ||
      volume == null
    ) {
      continue;
    }
    const date = new Date(timestamps[i] * 1000).toISOString().slice(0, 10);
    candles.push({ date, open, high, low, close, volume });
  }
  return candles;
}
