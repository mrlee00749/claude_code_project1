import { afterEach, describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

import { useStockSnapshot } from "./use-stock-snapshot";
import type { StockCode, StockSnapshot } from "@/types/stock";

const SAMSUNG_SNAPSHOT: StockSnapshot = {
  code: "005930" as StockCode,
  name: "삼성전자",
  market: "KOSPI",
  lastPrice: 73500,
  changeAmount: 900,
  changePercent: 1.23,
  candles: [],
  tradingDays: 0,
};

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useStockSnapshot", () => {
  it("returns idle when rawInput is null", () => {
    const { result } = renderHook(() => useStockSnapshot(null));
    expect(result.current.status.kind).toBe("idle");
  });

  it("returns success after fetching for valid code", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
    );
    const { result } = renderHook(() => useStockSnapshot("005930"));
    await waitFor(() => expect(result.current.status.kind).toBe("success"));
    if (result.current.status.kind === "success") {
      expect(result.current.status.data.name).toBe("삼성전자");
    }
  });

  it("normalizes name input to code for fetch (삼성전자 → /api/stock/005930)", async () => {
    const spy = vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
    );
    const { result } = renderHook(() => useStockSnapshot("삼성전자"));
    await waitFor(() => expect(result.current.status.kind).toBe("success"));
    expect(String(spy.mock.calls[0][0])).toContain("/api/stock/005930");
  });

  it("returns not_found for unregistered code without making a fetch", async () => {
    const spy = vi.spyOn(global, "fetch");
    const { result } = renderHook(() => useStockSnapshot("999999"));
    await waitFor(() => expect(result.current.status.kind).toBe("not_found"));
    expect(spy).not.toHaveBeenCalled();
  });

  it("returns not_found for unknown name without making a fetch", async () => {
    const spy = vi.spyOn(global, "fetch");
    const { result } = renderHook(() => useStockSnapshot("존재하지않는종목"));
    await waitFor(() => expect(result.current.status.kind).toBe("not_found"));
    expect(spy).not.toHaveBeenCalled();
  });

  it("returns fetch_failed when API responds with 502", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response("", { status: 502 }),
    );
    const { result } = renderHook(() => useStockSnapshot("005930"));
    await waitFor(() =>
      expect(result.current.status.kind).toBe("fetch_failed"),
    );
  });

  it("re-fetches on refetch() and recovers from failure", async () => {
    const spy = vi
      .spyOn(global, "fetch")
      .mockResolvedValueOnce(new Response("", { status: 502 }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SAMSUNG_SNAPSHOT), { status: 200 }),
      );

    const { result } = renderHook(() => useStockSnapshot("005930"));
    await waitFor(() =>
      expect(result.current.status.kind).toBe("fetch_failed"),
    );

    act(() => result.current.refetch());
    await waitFor(() => expect(result.current.status.kind).toBe("success"));
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
