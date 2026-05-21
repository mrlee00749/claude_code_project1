import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchSnapshot } from "./ohlcv-source";
import type { KrxListing, StockCode } from "@/types/stock";

const SAMSUNG: KrxListing = {
  code: "005930" as StockCode,
  name: "삼성전자",
  market: "KOSPI",
};

const ECOPRO_BM: KrxListing = {
  code: "247540" as StockCode,
  name: "에코프로비엠",
  market: "KOSDAQ",
};

interface YahooMockOpts {
  timestamps: number[];
  opens: (number | null)[];
  highs: (number | null)[];
  lows: (number | null)[];
  closes: (number | null)[];
  volumes: (number | null)[];
  shortName?: string;
  regularMarketPrice?: number;
  chartPreviousClose?: number;
}

function makeYahooResponse(opts: YahooMockOpts) {
  return {
    chart: {
      result: [
        {
          meta: {
            symbol: "005930.KS",
            shortName: opts.shortName ?? "Samsung Electronics",
            regularMarketPrice: opts.regularMarketPrice ?? opts.closes.at(-1),
            chartPreviousClose:
              opts.chartPreviousClose ?? opts.closes.at(-2) ?? opts.closes[0],
          },
          timestamp: opts.timestamps,
          indicators: {
            quote: [
              {
                open: opts.opens,
                high: opts.highs,
                low: opts.lows,
                close: opts.closes,
                volume: opts.volumes,
              },
            ],
          },
        },
      ],
      error: null,
    },
  };
}

function mockYahoo(body: unknown, status = 200) {
  return vi
    .spyOn(global, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("fetchSnapshot", () => {
  it("calls Yahoo with .KS suffix for KOSPI listing", async () => {
    const spy = mockYahoo(
      makeYahooResponse({
        timestamps: [Date.UTC(2026, 0, 5) / 1000],
        opens: [70000],
        highs: [71000],
        lows: [69500],
        closes: [70500],
        volumes: [1000],
        regularMarketPrice: 70500,
        chartPreviousClose: 70000,
      }),
    );

    await fetchSnapshot(SAMSUNG);
    const calledUrl = String(spy.mock.calls[0][0]);
    expect(calledUrl).toContain("005930.KS");
    expect(calledUrl).toContain("range=2mo");
    expect(calledUrl).toContain("interval=1d");
  });

  it("calls Yahoo with .KQ suffix for KOSDAQ listing", async () => {
    const spy = mockYahoo(
      makeYahooResponse({
        timestamps: [Date.UTC(2026, 0, 5) / 1000],
        opens: [50000],
        highs: [51000],
        lows: [49000],
        closes: [50500],
        volumes: [500],
      }),
    );

    await fetchSnapshot(ECOPRO_BM);
    expect(String(spy.mock.calls[0][0])).toContain("247540.KQ");
  });

  it("returns snapshot with KRX name (not Yahoo shortName) when fetch succeeds", async () => {
    mockYahoo(
      makeYahooResponse({
        timestamps: [
          Date.UTC(2026, 0, 5) / 1000,
          Date.UTC(2026, 0, 6) / 1000,
        ],
        opens: [70000, 70500],
        highs: [71000, 71500],
        lows: [69500, 70000],
        closes: [70500, 71000],
        volumes: [1000, 1100],
        shortName: "Samsung Electronics",
        regularMarketPrice: 71000,
        chartPreviousClose: 70500,
      }),
    );

    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.name).toBe("삼성전자");
      expect(result.data.code).toBe("005930");
      expect(result.data.market).toBe("KOSPI");
      expect(result.data.candles).toHaveLength(2);
      expect(result.data.tradingDays).toBe(2);
      expect(result.data.lastPrice).toBe(71000);
      expect(result.data.changeAmount).toBe(500);
      expect(result.data.changePercent).toBeCloseTo(0.709, 2);
    }
  });

  it("truncates to most recent 30 candles when more are returned", async () => {
    const count = 50;
    const timestamps = Array.from(
      { length: count },
      (_, i) => Date.UTC(2026, 0, 5 + i) / 1000,
    );
    const values = Array.from({ length: count }, (_, i) => 70000 + i);
    const volumes = Array(count).fill(1000);

    mockYahoo(
      makeYahooResponse({
        timestamps,
        opens: values,
        highs: values,
        lows: values,
        closes: values,
        volumes,
      }),
    );

    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.data.candles).toHaveLength(30);
      expect(result.data.tradingDays).toBe(30);
      expect(result.data.candles.at(-1)?.close).toBe(70000 + count - 1);
    }
  });

  it("yields trading-day-only candles when Yahoo response contains only weekdays", async () => {
    const tradingDays = [
      Date.UTC(2026, 0, 5) / 1000, // Mon
      Date.UTC(2026, 0, 6) / 1000, // Tue
      Date.UTC(2026, 0, 7) / 1000, // Wed
      Date.UTC(2026, 0, 8) / 1000, // Thu
      Date.UTC(2026, 0, 9) / 1000, // Fri
      Date.UTC(2026, 0, 12) / 1000, // next Mon
    ];
    mockYahoo(
      makeYahooResponse({
        timestamps: tradingDays,
        opens: [1, 2, 3, 4, 5, 6],
        highs: [1, 2, 3, 4, 5, 6],
        lows: [1, 2, 3, 4, 5, 6],
        closes: [1, 2, 3, 4, 5, 6],
        volumes: [1, 1, 1, 1, 1, 1],
      }),
    );
    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(true);
    if (result.ok) {
      const weekdays = result.data.candles.map((c) =>
        new Date(c.date).getUTCDay(),
      );
      expect(weekdays.every((d) => d >= 1 && d <= 5)).toBe(true);
      expect(result.data.candles).toHaveLength(6);
    }
  });

  it("skips entries with null OHLCV (halts/partial data)", async () => {
    mockYahoo(
      makeYahooResponse({
        timestamps: [
          Date.UTC(2026, 0, 5) / 1000,
          Date.UTC(2026, 0, 6) / 1000,
          Date.UTC(2026, 0, 7) / 1000,
        ],
        opens: [100, null, 200],
        highs: [100, null, 200],
        lows: [100, null, 200],
        closes: [100, null, 200],
        volumes: [10, null, 20],
      }),
    );

    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.data.candles).toHaveLength(2);
  });

  it("returns not_found on Yahoo 404", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("", { status: 404 }),
    );
    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_found");
  });

  it("returns fetch_failed on Yahoo 500", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("", { status: 500 }),
    );
    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("fetch_failed");
  });

  it("returns fetch_failed on network error", async () => {
    vi.spyOn(global, "fetch").mockRejectedValue(new Error("network"));
    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("fetch_failed");
  });

  it("returns not_found when Yahoo result is missing (Korean stub delisting)", async () => {
    mockYahoo({ chart: { result: null, error: { code: "Not Found" } } });
    const result = await fetchSnapshot(SAMSUNG);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.reason).toBe("not_found");
  });
});
